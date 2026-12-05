use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq)]
pub struct BoundingBox {
    pub x1: f32,
    pub y1: f32,
    pub x2: f32,
    pub y2: f32,
    pub score: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Candidate {
    pub id: String,
    pub embedding: Vec<f32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MatchOutcome {
    pub matched: bool,
    pub student_id: Option<String>,
    pub similarity: f32,
}

pub fn iou(a: &BoundingBox, b: &BoundingBox) -> f32 {
    let ix1 = a.x1.max(b.x1);
    let iy1 = a.y1.max(b.y1);
    let ix2 = a.x2.min(b.x2);
    let iy2 = a.y2.min(b.y2);

    let iw = (ix2 - ix1).max(0.0);
    let ih = (iy2 - iy1).max(0.0);
    let inter = iw * ih;
    if inter <= 0.0 {
        return 0.0;
    }

    let area_a = (a.x2 - a.x1).max(0.0) * (a.y2 - a.y1).max(0.0);
    let area_b = (b.x2 - b.x1).max(0.0) * (b.y2 - b.y1).max(0.0);
    let union = area_a + area_b - inter;
    if union <= 0.0 {
        0.0
    } else {
        inter / union
    }
}

pub fn non_max_suppression(mut boxes: Vec<BoundingBox>, iou_threshold: f32) -> Vec<BoundingBox> {
    boxes.sort_by(|a, b| b.score.total_cmp(&a.score));
    let mut kept: Vec<BoundingBox> = Vec::new();
    for candidate in boxes {
        if kept.iter().all(|k| iou(k, &candidate) <= iou_threshold) {
            kept.push(candidate);
        }
    }
    kept
}

/// Computes a padded square crop rectangle clamped within `[0, img_w) x [0, img_h)`.
/// shortcut: bounding-box square crop instead of 5-point affine landmark alignment;
/// upgrade to SCRFD+Umeyama alignment if strong head-tilt accuracy is needed.
pub fn square_crop_rect(
    bbox: &BoundingBox,
    img_w: u32,
    img_h: u32,
    pad_ratio: f32,
) -> (u32, u32, u32, u32) {
    let w = img_w as f32;
    let h = img_h as f32;

    let x1 = (bbox.x1.clamp(0.0, 1.0)) * w;
    let y1 = (bbox.y1.clamp(0.0, 1.0)) * h;
    let x2 = (bbox.x2.clamp(0.0, 1.0)) * w;
    let y2 = (bbox.y2.clamp(0.0, 1.0)) * h;

    let bw = (x2 - x1).max(1.0);
    let bh = (y2 - y1).max(1.0);
    let side = bw.max(bh) * (1.0 + pad_ratio * 2.0);
    let cx = (x1 + x2) * 0.5;
    let cy = (y1 + y2) * 0.5;

    let half = side * 0.5;
    let left = (cx - half).max(0.0).floor() as u32;
    let top = (cy - half).max(0.0).floor() as u32;
    let right = (cx + half).min(w).ceil() as u32;
    let bottom = (cy + half).min(h).ceil() as u32;

    let crop_w = right.saturating_sub(left).max(1).min(img_w.saturating_sub(left));
    let crop_h = bottom.saturating_sub(top).max(1).min(img_h.saturating_sub(top));
    (left, top, crop_w.max(1), crop_h.max(1))
}

pub fn l2_normalize(values: &[f32]) -> Option<Vec<f32>> {
    if values.is_empty() {
        return None;
    }
    let norm_sq: f32 = values.iter().map(|v| v * v).sum();
    let norm = norm_sq.sqrt();
    if !norm.is_finite() || norm <= 1e-12 {
        return None;
    }
    Some(values.iter().map(|v| v / norm).collect())
}

pub fn cosine_similarity(a: &[f32], b: &[f32]) -> Option<f32> {
    if a.is_empty() || a.len() != b.len() {
        return None;
    }
    let (mut dot, mut na, mut nb) = (0.0f32, 0.0f32, 0.0f32);
    for (x, y) in a.iter().zip(b.iter()) {
        dot += x * y;
        na += x * x;
        nb += y * y;
    }
    let denom = (na * nb).sqrt();
    if !denom.is_finite() || denom <= 1e-12 {
        return None;
    }
    Some((dot / denom).clamp(-1.0, 1.0))
}

pub fn average_embeddings(embeddings: &[Vec<f32>]) -> Option<Vec<f32>> {
    let first = embeddings.first()?;
    let dim = first.len();
    if dim == 0 || embeddings.iter().any(|e| e.len() != dim) {
        return None;
    }
    let mut sum = vec![0.0f32; dim];
    for emb in embeddings {
        for (acc, v) in sum.iter_mut().zip(emb.iter()) {
            *acc += *v;
        }
    }
    l2_normalize(&sum)
}

pub fn find_best_match(
    probe: &[f32],
    candidates: &[Candidate],
    threshold: f32,
) -> MatchOutcome {
    let mut best_id: Option<String> = None;
    let mut best_sim = -1.0f32;

    for candidate in candidates {
        if let Some(sim) = cosine_similarity(probe, &candidate.embedding) {
            if sim > best_sim {
                best_sim = sim;
                best_id = Some(candidate.id.clone());
            }
        }
    }

    if best_sim >= threshold {
        MatchOutcome {
            matched: true,
            student_id: best_id,
            similarity: best_sim,
        }
    } else {
        MatchOutcome {
            matched: false,
            student_id: None,
            similarity: best_sim.max(0.0),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn nms_suppresses_overlapping_lower_score_box() {
        let boxes = vec![
            BoundingBox { x1: 0.1, y1: 0.1, x2: 0.5, y2: 0.5, score: 0.95 },
            BoundingBox { x1: 0.12, y1: 0.12, x2: 0.48, y2: 0.48, score: 0.80 },
            BoundingBox { x1: 0.6, y1: 0.6, x2: 0.9, y2: 0.9, score: 0.85 },
        ];
        let kept = non_max_suppression(boxes, 0.35);
        assert_eq!(kept.len(), 2);
        assert!((kept[0].score - 0.95).abs() < 1e-6);
        assert!((kept[1].score - 0.85).abs() < 1e-6);
    }

    #[test]
    fn cosine_and_average_behave_predictably() {
        let a = l2_normalize(&[1.0, 0.0, 0.0]).unwrap();
        let b = l2_normalize(&[0.0, 1.0, 0.0]).unwrap();
        assert!((cosine_similarity(&a, &a).unwrap() - 1.0).abs() < 1e-6);
        assert!(cosine_similarity(&a, &b).unwrap().abs() < 1e-6);

        let avg = average_embeddings(&[a.clone(), b.clone()]).unwrap();
        let norm: f32 = avg.iter().map(|v| v * v).sum::<f32>().sqrt();
        assert!((norm - 1.0).abs() < 1e-5);
    }

    #[test]
    fn find_best_match_respects_threshold() {
        let probe = l2_normalize(&[0.9, 0.1, 0.0]).unwrap();
        let candidates = vec![
            Candidate { id: "s1".into(), embedding: l2_normalize(&[0.0, 1.0, 0.0]).unwrap() },
            Candidate { id: "s2".into(), embedding: l2_normalize(&[0.88, 0.12, 0.0]).unwrap() },
        ];

        let hit = find_best_match(&probe, &candidates, 0.55);
        assert!(hit.matched);
        assert_eq!(hit.student_id.as_deref(), Some("s2"));
        assert!(hit.similarity > 0.99);

        let miss = find_best_match(&probe, &candidates, 0.9999);
        assert!(!miss.matched);
        assert_eq!(miss.student_id, None);
    }

    #[test]
    fn square_crop_rect_clamps_to_image_bounds() {
        let bbox = BoundingBox { x1: 0.0, y1: 0.0, x2: 0.2, y2: 0.3, score: 0.9 };
        let (x, y, w, h) = square_crop_rect(&bbox, 640, 480, 0.15);
        assert_eq!(x, 0);
        assert_eq!(y, 0);
        assert!(x + w <= 640);
        assert!(y + h <= 480);
        assert!(w > 0 && h > 0);
    }
}

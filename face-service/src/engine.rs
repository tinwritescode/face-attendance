use std::path::Path;
use std::sync::Mutex;

use base64::Engine as _;
use image::imageops::FilterType;
use image::DynamicImage;
use ort::session::builder::GraphOptimizationLevel;
use ort::session::Session;
use ort::value::Tensor;
use serde::Serialize;
use thiserror::Error;

use crate::matching::{
    average_embeddings, cosine_similarity, l2_normalize, non_max_suppression, square_crop_rect,
    BoundingBox,
};

const DETECTOR_W: u32 = 320;
const DETECTOR_H: u32 = 240;
const EMBEDDER_SIZE: u32 = 112;
const SCORE_THRESHOLD: f32 = 0.72;
const NMS_IOU_THRESHOLD: f32 = 0.35;
const MIN_FACE_FRACTION: f32 = 0.05;
const CROP_PAD_RATIO: f32 = 0.12;
const MIN_INTER_FRAME_SIMILARITY: f32 = 0.45;

#[derive(Debug, Error)]
pub enum FaceError {
    #[error("No images provided")]
    EmptyImages,
    #[error("Too many images provided (maximum 5)")]
    TooManyImages,
    #[error("Invalid base64 image payload")]
    InvalidBase64,
    #[error("Failed to decode image bytes: {0}")]
    InvalidImage(String),
    #[error("No face detected in camera frame")]
    NoFaceDetected,
    #[error("Multiple faces detected ({0}); please ensure only one person is in frame")]
    MultipleFacesDetected(usize),
    #[error("Captured frames do not appear to be the same person; please hold still")]
    InconsistentFrames,
    #[error("Inference failed: {0}")]
    Inference(String),
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExtractedFace {
    pub embedding: Vec<f32>,
    pub bbox: BoundingBox,
    pub confidence: f32,
    pub frames_used: usize,
}

pub struct FaceEngine {
    detector: Mutex<Session>,
    embedder: Mutex<Session>,
}

impl FaceEngine {
    pub fn load(detector_path: &Path, embedder_path: &Path) -> Result<Self, FaceError> {
        let env = ort::init()
            .build()
            .map_err(|e| FaceError::Inference(format!("init ort env: {e}")))?;

        let detector = Session::builder(&env)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .with_optimization_level(GraphOptimizationLevel::Level3)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .with_intra_threads(2)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .commit_from_file(detector_path)
            .map_err(|e| FaceError::Inference(format!("load detector: {e}")))?;

        let embedder = Session::builder(&env)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .with_optimization_level(GraphOptimizationLevel::Level3)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .with_intra_threads(2)
            .map_err(|e| FaceError::Inference(e.to_string()))?
            .commit_from_file(embedder_path)
            .map_err(|e| FaceError::Inference(format!("load embedder: {e}")))?;

        Ok(Self {
            detector: Mutex::new(detector),
            embedder: Mutex::new(embedder),
        })
    }

    pub fn decode_base64_image(raw: &str) -> Result<DynamicImage, FaceError> {
        let payload = raw
            .split_once(',')
            .map(|(_, b64)| b64)
            .unwrap_or(raw)
            .trim();
        let bytes = base64::engine::general_purpose::STANDARD
            .decode(payload)
            .map_err(|_| FaceError::InvalidBase64)?;
        image::load_from_memory(&bytes).map_err(|e| FaceError::InvalidImage(e.to_string()))
    }

    pub fn detect_faces(&self, img: &DynamicImage) -> Result<Vec<BoundingBox>, FaceError> {
        let resized = img
            .resize_exact(DETECTOR_W, DETECTOR_H, FilterType::Triangle)
            .to_rgb8();

        let plane = (DETECTOR_W * DETECTOR_H) as usize;
        let mut data = vec![0.0f32; 3 * plane];
        for (idx, pixel) in resized.pixels().enumerate() {
            data[idx] = (pixel[0] as f32 - 127.0) / 128.0;
            data[plane + idx] = (pixel[1] as f32 - 127.0) / 128.0;
            data[2 * plane + idx] = (pixel[2] as f32 - 127.0) / 128.0;
        }

        let input_tensor = Tensor::from_array(([1usize, 3, DETECTOR_H as usize, DETECTOR_W as usize], data))
            .map_err(|e| FaceError::Inference(e.to_string()))?;

        let mut session = self
            .detector
            .lock()
            .map_err(|_| FaceError::Inference("detector lock poisoned".into()))?;
        let outputs = session
            .run(ort::inputs![input_tensor])
            .map_err(|e| FaceError::Inference(format!("detector run: {e}")))?;

        if outputs.len() < 2 {
            return Err(FaceError::Inference("detector returned fewer than 2 outputs".into()));
        }

        let (shape0, data0) = outputs[0]
            .try_extract_tensor::<f32>()
            .map_err(|e| FaceError::Inference(format!("extract output 0: {e}")))?;
        let (shape1, data1) = outputs[1]
            .try_extract_tensor::<f32>()
            .map_err(|e| FaceError::Inference(format!("extract output 1: {e}")))?;

        let (scores_data, boxes_data, num_anchors) = if shape0.last().copied() == Some(2) {
            let anchors = shape0.get(1).copied().unwrap_or(0) as usize;
            (data0, data1, anchors)
        } else if shape1.last().copied() == Some(2) {
            let anchors = shape1.get(1).copied().unwrap_or(0) as usize;
            (data1, data0, anchors)
        } else {
            return Err(FaceError::Inference(format!(
                "unexpected detector output shapes: {:?}, {:?}",
                shape0, shape1
            )));
        };

        let mut candidates = Vec::new();
        for i in 0..num_anchors {
            let score = scores_data[i * 2 + 1];
            if score < SCORE_THRESHOLD {
                continue;
            }
            let x1 = boxes_data[i * 4].clamp(0.0, 1.0);
            let y1 = boxes_data[i * 4 + 1].clamp(0.0, 1.0);
            let x2 = boxes_data[i * 4 + 2].clamp(0.0, 1.0);
            let y2 = boxes_data[i * 4 + 3].clamp(0.0, 1.0);

            if (x2 - x1) < MIN_FACE_FRACTION || (y2 - y1) < MIN_FACE_FRACTION {
                continue;
            }
            candidates.push(BoundingBox {
                x1,
                y1,
                x2,
                y2,
                score,
            });
        }

        Ok(non_max_suppression(candidates, NMS_IOU_THRESHOLD))
    }

    fn embed_cropped_face(&self, img: &DynamicImage, bbox: &BoundingBox) -> Result<Vec<f32>, FaceError> {
        let (x, y, w, h) = square_crop_rect(bbox, img.width(), img.height(), CROP_PAD_RATIO);
        let cropped = img.crop_imm(x, y, w, h);
        let resized = cropped
            .resize_exact(EMBEDDER_SIZE, EMBEDDER_SIZE, FilterType::Triangle)
            .to_rgb8();

        let plane = (EMBEDDER_SIZE * EMBEDDER_SIZE) as usize;
        let mut data = vec![0.0f32; 3 * plane];
        for (idx, pixel) in resized.pixels().enumerate() {
            data[idx] = (pixel[0] as f32 - 127.5) / 127.5;
            data[plane + idx] = (pixel[1] as f32 - 127.5) / 127.5;
            data[2 * plane + idx] = (pixel[2] as f32 - 127.5) / 127.5;
        }

        let input_tensor = Tensor::from_array((
            [1usize, 3, EMBEDDER_SIZE as usize, EMBEDDER_SIZE as usize],
            data,
        ))
        .map_err(|e| FaceError::Inference(e.to_string()))?;

        let mut session = self
            .embedder
            .lock()
            .map_err(|_| FaceError::Inference("embedder lock poisoned".into()))?;
        let outputs = session
            .run(ort::inputs![input_tensor])
            .map_err(|e| FaceError::Inference(format!("embedder run: {e}")))?;

        let (_, raw_embedding) = outputs[0]
            .try_extract_tensor::<f32>()
            .map_err(|e| FaceError::Inference(format!("extract embedding: {e}")))?;

        l2_normalize(raw_embedding)
            .ok_or_else(|| FaceError::Inference("zero-norm embedding returned".into()))
    }

    pub fn extract_single(&self, image_b64: &str) -> Result<ExtractedFace, FaceError> {
        let img = Self::decode_base64_image(image_b64)?;
        let faces = self.detect_faces(&img)?;
        match faces.len() {
            0 => Err(FaceError::NoFaceDetected),
            1 => {
                let bbox = faces[0];
                let embedding = self.embed_cropped_face(&img, &bbox)?;
                Ok(ExtractedFace {
                    embedding,
                    bbox,
                    confidence: bbox.score,
                    frames_used: 1,
                })
            }
            n => Err(FaceError::MultipleFacesDetected(n)),
        }
    }

    pub fn extract_average(&self, images_b64: &[String]) -> Result<ExtractedFace, FaceError> {
        if images_b64.is_empty() {
            return Err(FaceError::EmptyImages);
        }
        if images_b64.len() > 5 {
            return Err(FaceError::TooManyImages);
        }

        let mut extracted = Vec::with_capacity(images_b64.len());
        for raw in images_b64 {
            extracted.push(self.extract_single(raw)?);
        }

        if extracted.len() > 1 {
            let reference = &extracted[0].embedding;
            for item in &extracted[1..] {
                let sim = cosine_similarity(reference, &item.embedding).unwrap_or(0.0);
                if sim < MIN_INTER_FRAME_SIMILARITY {
                    return Err(FaceError::InconsistentFrames);
                }
            }
        }

        let embeddings: Vec<Vec<f32>> = extracted.iter().map(|e| e.embedding.clone()).collect();
        let avg = average_embeddings(&embeddings)
            .ok_or_else(|| FaceError::Inference("failed to average embeddings".into()))?;
        let best = extracted
            .iter()
            .max_by(|a, b| a.confidence.total_cmp(&b.confidence))
            .expect("non-empty extracted faces");

        Ok(ExtractedFace {
            embedding: avg,
            bbox: best.bbox,
            confidence: best.confidence,
            frames_used: extracted.len(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::path::PathBuf;

    #[test]
    fn onnx_models_load_and_run_on_blank_image() {
        let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        let detector = manifest_dir.join("models/version-RFB-320.onnx");
        let embedder = manifest_dir.join("models/w600k_mbf.onnx");
        if !detector.exists() || !embedder.exists() {
            return;
        }

        let engine = FaceEngine::load(&detector, &embedder).expect("load ONNX sessions");
        let blank = DynamicImage::new_rgb8(320, 240);
        let faces = engine.detect_faces(&blank).expect("run detector");
        assert!(faces.is_empty(), "blank image should have 0 faces");

        let dummy_box = BoundingBox { x1: 0.2, y1: 0.2, x2: 0.8, y2: 0.8, score: 1.0 };
        let emb = engine.embed_cropped_face(&blank, &dummy_box).expect("run embedder");
        assert_eq!(emb.len(), 512, "w600k_mbf must output 512-dim vector");
        let norm: f32 = emb.iter().map(|v| v * v).sum::<f32>().sqrt();
        assert!((norm - 1.0).abs() < 1e-4, "embedding must be L2-normalized");
    }
}

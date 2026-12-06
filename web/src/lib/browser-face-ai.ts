"use client";

import type * as OrtModule from "onnxruntime-web/wasm";
import { cosineSimilarity, l2Normalize } from "./domain";

export type FaceAiErrorCode =
  | "NO_FACE_DETECTED"
  | "MULTIPLE_FACES"
  | "INCONSISTENT_FRAMES"
  | "OTHER";

export class FaceAiError extends Error {
  readonly code: FaceAiErrorCode;

  constructor(code: FaceAiErrorCode, message: string) {
    super(message);
    this.name = "FaceAiError";
    this.code = code;
  }
}

const DETECTOR_W = 320;
const DETECTOR_H = 240;
const EMBEDDER_SIZE = 112;
const SCORE_THRESHOLD = 0.72;
const NMS_IOU_THRESHOLD = 0.35;
const MIN_FACE_FRACTION = 0.05;
const CROP_PAD_RATIO = 0.12;
const MIN_INTER_FRAME_SIMILARITY = 0.45;

type BoundingBox = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  score: number;
};

type LoadedModels = {
  ort: typeof OrtModule;
  detector: OrtModule.InferenceSession;
  embedder: OrtModule.InferenceSession;
};

let modelsPromise: Promise<LoadedModels> | null = null;

async function loadModels(): Promise<LoadedModels> {
  if (!modelsPromise) {
    modelsPromise = (async () => {
      const ort = await import("onnxruntime-web/wasm");
      ort.env.wasm.wasmPaths = "/ort/";
      ort.env.wasm.numThreads = 1;

      const sessionOptions: OrtModule.InferenceSession.SessionOptions = {
        executionProviders: ["wasm"],
        graphOptimizationLevel: "all",
      };

      const [detector, embedder] = await Promise.all([
        ort.InferenceSession.create("/models/version-RFB-320.onnx", sessionOptions),
        ort.InferenceSession.create("/models/w600k_mbf.onnx", sessionOptions),
      ]);

      return { ort, detector, embedder };
    })().catch((err) => {
      modelsPromise = null;
      throw err;
    });
  }
  return modelsPromise;
}

function iou(a: BoundingBox, b: BoundingBox): number {
  const ix1 = Math.max(a.x1, b.x1);
  const iy1 = Math.max(a.y1, b.y1);
  const ix2 = Math.min(a.x2, b.x2);
  const iy2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, ix2 - ix1) * Math.max(0, iy2 - iy1);
  if (inter <= 0) return 0;
  const areaA = Math.max(0, a.x2 - a.x1) * Math.max(0, a.y2 - a.y1);
  const areaB = Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
  const union = areaA + areaB - inter;
  return union <= 0 ? 0 : inter / union;
}

function nonMaxSuppression(boxes: BoundingBox[], iouThreshold: number): BoundingBox[] {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const kept: BoundingBox[] = [];
  for (const candidate of sorted) {
    if (kept.every((k) => iou(k, candidate) <= iouThreshold)) {
      kept.push(candidate);
    }
  }
  return kept;
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Ảnh từ camera không hợp lệ."));
    img.src = dataUrl;
  });
}

function extractRgbTensorData(params: {
  source: HTMLImageElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  targetW: number;
  targetH: number;
  mean: number;
  scale: number;
}): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = params.targetW;
  canvas.height = params.targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Trình duyệt không hỗ trợ Canvas 2D.");
  }
  ctx.drawImage(
    params.source,
    params.sx,
    params.sy,
    params.sw,
    params.sh,
    0,
    0,
    params.targetW,
    params.targetH,
  );
  const rgba = ctx.getImageData(0, 0, params.targetW, params.targetH).data;
  const plane = params.targetW * params.targetH;
  const out = new Float32Array(3 * plane);

  for (let i = 0; i < plane; i++) {
    out[i] = ((rgba[i * 4] ?? 0) - params.mean) / params.scale;
    out[plane + i] = ((rgba[i * 4 + 1] ?? 0) - params.mean) / params.scale;
    out[2 * plane + i] = ((rgba[i * 4 + 2] ?? 0) - params.mean) / params.scale;
  }
  return out;
}

function toFloatArray(data: unknown): Float32Array | null {
  if (data instanceof Float32Array) return data;
  return null;
}

async function extractSingleFrame(
  models: LoadedModels,
  dataUrl: string,
): Promise<{ embedding: number[]; confidence: number }> {
  const img = await loadImageElement(dataUrl);
  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;

  const detInput = extractRgbTensorData({
    source: img,
    sx: 0,
    sy: 0,
    sw: imgW,
    sh: imgH,
    targetW: DETECTOR_W,
    targetH: DETECTOR_H,
    mean: 127.0,
    scale: 128.0,
  });

  const detInputName = models.detector.inputNames[0];
  if (!detInputName) {
    throw new Error("Model phát hiện khuôn mặt thiếu input.");
  }

  const detOutputs = await models.detector.run({
    [detInputName]: new models.ort.Tensor("float32", detInput, [1, 3, DETECTOR_H, DETECTOR_W]),
  });

  const outputTensors = Object.values(detOutputs);
  const first = outputTensors[0];
  const second = outputTensors[1];
  if (!first || !second) {
    throw new Error("Model phát hiện khuôn mặt trả về kết quả không hợp lệ.");
  }

  const isFirstScores = first.dims[first.dims.length - 1] === 2;
  const scoresTensor = isFirstScores ? first : second;
  const boxesTensor = isFirstScores ? second : first;
  const scoresData = toFloatArray(scoresTensor.data);
  const boxesData = toFloatArray(boxesTensor.data);
  if (!scoresData || !boxesData) {
    throw new Error("Dữ liệu tensor đầu ra không phải float32.");
  }

  const anchors = scoresTensor.dims[1] ?? 0;
  const candidates: BoundingBox[] = [];
  for (let i = 0; i < anchors; i++) {
    const score = scoresData[i * 2 + 1] ?? 0;
    if (score < SCORE_THRESHOLD) continue;

    const x1 = Math.max(0, Math.min(1, boxesData[i * 4] ?? 0));
    const y1 = Math.max(0, Math.min(1, boxesData[i * 4 + 1] ?? 0));
    const x2 = Math.max(0, Math.min(1, boxesData[i * 4 + 2] ?? 0));
    const y2 = Math.max(0, Math.min(1, boxesData[i * 4 + 3] ?? 0));
    if (x2 - x1 < MIN_FACE_FRACTION || y2 - y1 < MIN_FACE_FRACTION) continue;

    candidates.push({ x1, y1, x2, y2, score });
  }

  const faces = nonMaxSuppression(candidates, NMS_IOU_THRESHOLD);
  if (faces.length === 0) {
    throw new FaceAiError(
      "NO_FACE_DETECTED",
      "Không phát hiện khuôn mặt nào trong khung hình. Hãy nhìn thẳng vào camera và thử lại.",
    );
  }
  if (faces.length > 1) {
    throw new FaceAiError(
      "MULTIPLE_FACES",
      "Phát hiện nhiều hơn 1 khuôn mặt. Vui lòng chỉ đứng một mình trước camera.",
    );
  }

  const bbox = faces[0]!;
  // shortcut: bounding-box square crop instead of 5-point affine landmark alignment;
  // upgrade to SCRFD+Umeyama alignment if strong head-tilt accuracy is needed.
  const bx1 = bbox.x1 * imgW;
  const by1 = bbox.y1 * imgH;
  const bx2 = bbox.x2 * imgW;
  const by2 = bbox.y2 * imgH;
  const side = Math.max(bx2 - bx1, by2 - by1, 1) * (1 + CROP_PAD_RATIO * 2);
  const cx = (bx1 + bx2) * 0.5;
  const cy = (by1 + by2) * 0.5;

  const left = Math.max(0, Math.floor(cx - side * 0.5));
  const top = Math.max(0, Math.floor(cy - side * 0.5));
  const right = Math.min(imgW, Math.ceil(cx + side * 0.5));
  const bottom = Math.min(imgH, Math.ceil(cy + side * 0.5));

  const embInput = extractRgbTensorData({
    source: img,
    sx: left,
    sy: top,
    sw: Math.max(1, right - left),
    sh: Math.max(1, bottom - top),
    targetW: EMBEDDER_SIZE,
    targetH: EMBEDDER_SIZE,
    mean: 127.5,
    scale: 127.5,
  });

  const embInputName = models.embedder.inputNames[0];
  if (!embInputName) {
    throw new Error("Model nhận diện khuôn mặt thiếu input.");
  }

  const embOutputs = await models.embedder.run({
    [embInputName]: new models.ort.Tensor("float32", embInput, [
      1,
      3,
      EMBEDDER_SIZE,
      EMBEDDER_SIZE,
    ]),
  });

  const embTensor = Object.values(embOutputs)[0];
  const rawVector = embTensor ? toFloatArray(embTensor.data) : null;
  if (!rawVector) {
    throw new Error("Không thể trích xuất vector khuôn mặt.");
  }

  const normalized = l2Normalize(Array.from(rawVector));
  if (!normalized) {
    throw new Error("Vector khuôn mặt không hợp lệ.");
  }

  return { embedding: normalized, confidence: bbox.score };
}

export async function extractFaceInBrowser(
  frames: readonly string[],
  onStatus?: (message: string) => void,
): Promise<{ embedding: number[]; confidence: number; framesUsed: number }> {
  if (frames.length === 0) {
    throw new Error("Không có khung hình nào được chụp.");
  }

  onStatus?.("Đang tải mô hình AI nhận diện (chỉ tải 1 lần đầu)...");
  const models = await loadModels();

  onStatus?.("Đang phân tích khuôn mặt bằng ONNX AI...");
  const results: { embedding: number[]; confidence: number }[] = [];
  for (const frame of frames) {
    results.push(await extractSingleFrame(models, frame));
  }

  const first = results[0]!;
  if (results.length > 1) {
    for (let i = 1; i < results.length; i++) {
      const sim = cosineSimilarity(first.embedding, results[i]!.embedding);
      if (sim < MIN_INTER_FRAME_SIMILARITY) {
        throw new FaceAiError(
          "INCONSISTENT_FRAMES",
          "Các ảnh chụp không khớp cùng một khuôn mặt. Hãy giữ yên đầu khi quét.",
        );
      }
    }
  }

  const dim = first.embedding.length;
  const sum = new Array<number>(dim).fill(0);
  let bestConfidence = first.confidence;

  for (const item of results) {
    if (item.confidence > bestConfidence) bestConfidence = item.confidence;
    for (let i = 0; i < dim; i++) {
      sum[i] = (sum[i] ?? 0) + (item.embedding[i] ?? 0);
    }
  }

  const averaged = l2Normalize(sum);
  if (!averaged) {
    throw new Error("Không thể gộp dữ liệu khuôn mặt.");
  }

  return {
    embedding: averaged,
    confidence: bestConfidence,
    framesUsed: results.length,
  };
}

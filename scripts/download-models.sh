#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS_DIR="${ROOT_DIR}/face-service/models"
PUBLIC_MODELS_DIR="${ROOT_DIR}/web/public/models"
PUBLIC_ORT_DIR="${ROOT_DIR}/web/public/ort"
mkdir -p "${MODELS_DIR}" "${PUBLIC_MODELS_DIR}" "${PUBLIC_ORT_DIR}"

DETECTOR_PATH="${MODELS_DIR}/version-RFB-320.onnx"
EMBEDDER_PATH="${MODELS_DIR}/w600k_mbf.onnx"

if [ ! -f "${DETECTOR_PATH}" ]; then
  echo "Downloading UltraFace detector (version-RFB-320.onnx)..."
  curl -fL -o "${DETECTOR_PATH}" \
    "https://github.com/onnx/models/raw/main/validated/vision/body_analysis/ultraface/models/version-RFB-320.onnx"
else
  echo "Detector already present: ${DETECTOR_PATH}"
fi

if [ ! -f "${EMBEDDER_PATH}" ]; then
  echo "Downloading MobileFaceNet embedder (w600k_mbf.onnx)..."
  curl -fL -o "${EMBEDDER_PATH}" \
    "https://huggingface.co/deepghs/insightface/resolve/4e1f33d3fe0e50a0945f3a53ab94ae8977ae7ddb/buffalo_s/w600k_mbf.onnx"
else
  echo "Embedder already present: ${EMBEDDER_PATH}"
fi

cp -f "${DETECTOR_PATH}" "${EMBEDDER_PATH}" "${PUBLIC_MODELS_DIR}/"

ORT_DIST="${ROOT_DIR}/web/node_modules/onnxruntime-web/dist"
if [ -d "${ORT_DIST}" ]; then
  cp -f "${ORT_DIST}/ort-wasm-simd-threaded.wasm" "${ORT_DIST}/ort-wasm-simd-threaded.mjs" "${PUBLIC_ORT_DIR}/"
fi

ls -lh "${DETECTOR_PATH}" "${EMBEDDER_PATH}" "${PUBLIC_MODELS_DIR}" "${PUBLIC_ORT_DIR}"

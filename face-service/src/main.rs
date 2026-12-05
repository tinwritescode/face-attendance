mod engine;
mod matching;

use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;

use axum::extract::{DefaultBodyLimit, State};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::{Deserialize, Serialize};
use tower_http::cors::CorsLayer;
use tracing::{error, info};

use crate::engine::{ExtractedFace, FaceEngine, FaceError};
use crate::matching::{find_best_match, BoundingBox, Candidate};

const DEFAULT_THRESHOLD: f32 = 0.55;
const MAX_BODY_BYTES: usize = 20 * 1024 * 1024;

#[derive(Clone)]
struct AppState {
    engine: Arc<FaceEngine>,
    default_threshold: f32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct HealthResponse {
    status: &'static str,
    embedding_dim: usize,
    default_threshold: f32,
}

#[derive(Deserialize)]
struct ExtractRequest {
    images: Vec<String>,
}

#[derive(Deserialize)]
struct MatchRequest {
    image: String,
    candidates: Vec<Candidate>,
    threshold: Option<f32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct MatchResponse {
    matched: bool,
    student_id: Option<String>,
    similarity: f32,
    bbox: BoundingBox,
    confidence: f32,
}

#[derive(Serialize)]
struct ErrorBody {
    code: &'static str,
    error: String,
}

struct ApiError(FaceError);

impl From<FaceError> for ApiError {
    fn from(value: FaceError) -> Self {
        Self(value)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let (status, code) = match &self.0 {
            FaceError::EmptyImages | FaceError::TooManyImages | FaceError::InvalidBase64 | FaceError::InvalidImage(_) => {
                (StatusCode::BAD_REQUEST, "INVALID_IMAGE")
            }
            FaceError::NoFaceDetected => (StatusCode::UNPROCESSABLE_ENTITY, "NO_FACE_DETECTED"),
            FaceError::MultipleFacesDetected(_) => (StatusCode::UNPROCESSABLE_ENTITY, "MULTIPLE_FACES"),
            FaceError::InconsistentFrames => (StatusCode::UNPROCESSABLE_ENTITY, "INCONSISTENT_FRAMES"),
            FaceError::Inference(_) => (StatusCode::INTERNAL_SERVER_ERROR, "INFERENCE_ERROR"),
        };

        if status.is_server_error() {
            error!(error = %self.0, "face-service inference failure");
        }

        (
            status,
            Json(ErrorBody {
                code,
                error: self.0.to_string(),
            }),
        )
            .into_response()
    }
}

async fn health(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        embedding_dim: 512,
        default_threshold: state.default_threshold,
    })
}

async fn extract(
    State(state): State<AppState>,
    Json(req): Json<ExtractRequest>,
) -> Result<Json<ExtractedFace>, ApiError> {
    let engine = state.engine.clone();
    let result = tokio::task::spawn_blocking(move || engine.extract_average(&req.images))
        .await
        .map_err(|e| FaceError::Inference(format!("worker join error: {e}")))??;
    Ok(Json(result))
}

async fn match_face(
    State(state): State<AppState>,
    Json(req): Json<MatchRequest>,
) -> Result<Json<MatchResponse>, ApiError> {
    let engine = state.engine.clone();
    let threshold = req.threshold.unwrap_or(state.default_threshold).clamp(0.1, 0.99);
    let result = tokio::task::spawn_blocking(move || {
        let extracted = engine.extract_single(&req.image)?;
        let outcome = find_best_match(&extracted.embedding, &req.candidates, threshold);
        Ok::<MatchResponse, FaceError>(MatchResponse {
            matched: outcome.matched,
            student_id: outcome.student_id,
            similarity: outcome.similarity,
            bbox: extracted.bbox,
            confidence: extracted.confidence,
        })
    })
    .await
    .map_err(|e| FaceError::Inference(format!("worker join error: {e}")))??;

    Ok(Json(result))
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt::init();

    let port: u16 = std::env::var("FACE_SERVICE_PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(8001);

    let default_threshold: f32 = std::env::var("FACE_MATCH_THRESHOLD")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(DEFAULT_THRESHOLD);

    let models_dir = std::env::var("FACE_MODELS_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("models"));

    let detector_path = models_dir.join("version-RFB-320.onnx");
    let embedder_path = models_dir.join("w600k_mbf.onnx");

    let engine = FaceEngine::load(&detector_path, &embedder_path).unwrap_or_else(|err| {
        panic!(
            "Failed to load ONNX models from {}: {err}. Run scripts/download-models.sh first.",
            models_dir.display()
        )
    });

    let state = AppState {
        engine: Arc::new(engine),
        default_threshold,
    };

    let app = Router::new()
        .route("/health", get(health))
        .route("/extract", post(extract))
        .route("/match", post(match_face))
        .layer(DefaultBodyLimit::max(MAX_BODY_BYTES))
        .layer(CorsLayer::permissive())
        .with_state(state);

    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    info!(%addr, default_threshold, "face-service listening");

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("bind TCP listener");
    axum::serve(listener, app)
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await
        .expect("serve HTTP");
}

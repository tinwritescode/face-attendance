import { z } from "zod";
import { getAppConfig } from "./config";

const bboxSchema = z.object({
  x1: z.number(),
  y1: z.number(),
  x2: z.number(),
  y2: z.number(),
  score: z.number(),
});

const extractResponseSchema = z.object({
  embedding: z.array(z.number().finite()).min(1),
  bbox: bboxSchema,
  confidence: z.number(),
  framesUsed: z.number().int().positive(),
});

const matchResponseSchema = z.object({
  matched: z.boolean(),
  studentId: z.string().nullable(),
  similarity: z.number(),
  bbox: bboxSchema,
  confidence: z.number(),
});

const serviceErrorSchema = z.object({
  code: z.string(),
  error: z.string(),
});

export type FaceClientResult<T> =
  | { kind: "ok"; data: T }
  | { kind: "error"; status: number; code: string; message: string };

const ERROR_MESSAGES_VI: Record<string, string> = {
  NO_FACE_DETECTED: "Không phát hiện khuôn mặt nào trong khung hình. Hãy nhìn thẳng vào camera và thử lại.",
  MULTIPLE_FACES: "Phát hiện nhiều hơn 1 khuôn mặt. Vui lòng chỉ đứng một mình trước camera.",
  INCONSISTENT_FRAMES: "Các ảnh chụp không khớp cùng một khuôn mặt. Hãy giữ yên đầu khi quét.",
  INVALID_IMAGE: "Ảnh từ camera không hợp lệ. Vui lòng thử chụp lại.",
  SERVICE_UNAVAILABLE: "Không thể kết nối tới module AI Rust (port 8001). Hãy kiểm tra dịch vụ đang chạy.",
};

function mapServiceError(code: string, fallback: string): string {
  return ERROR_MESSAGES_VI[code] ?? fallback;
}

async function postFaceService<T>(
  path: string,
  payload: unknown,
  schema: z.ZodType<T>,
): Promise<FaceClientResult<T>> {
  const baseUrl = getAppConfig().faceServiceUrl;
  if (!baseUrl) {
    return {
      kind: "error",
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: mapServiceError("SERVICE_UNAVAILABLE", "Face AI service unavailable"),
    };
  }
  const url = `${baseUrl}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch {
    return {
      kind: "error",
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: mapServiceError("SERVICE_UNAVAILABLE", "Face AI service unavailable"),
    };
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return {
      kind: "error",
      status: 502,
      code: "BAD_RESPONSE",
      message: "Phản hồi từ module AI không hợp lệ.",
    };
  }

  if (!response.ok) {
    const parsedErr = serviceErrorSchema.safeParse(body);
    const code = parsedErr.success ? parsedErr.data.code : "AI_ERROR";
    const rawMsg = parsedErr.success ? parsedErr.data.error : "Lỗi xử lý khuôn mặt";
    return {
      kind: "error",
      status: response.status,
      code,
      message: mapServiceError(code, rawMsg),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      kind: "error",
      status: 502,
      code: "BAD_RESPONSE",
      message: "Dữ liệu trả về từ module AI không đúng định dạng.",
    };
  }

  return { kind: "ok", data: parsed.data };
}

export async function extractFaceEmbedding(images: string[]) {
  return postFaceService("/extract", { images }, extractResponseSchema);
}

export async function matchFaceAgainstCandidates(params: {
  image: string;
  candidates: { id: string; embedding: number[] }[];
  threshold?: number;
}) {
  const threshold = params.threshold ?? getAppConfig().faceMatchThreshold;
  return postFaceService(
    "/match",
    {
      image: params.image,
      candidates: params.candidates,
      threshold,
    },
    matchResponseSchema,
  );
}

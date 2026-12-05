function readNumber(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getAppConfig() {
  const rawFaceServiceUrl = process.env.FACE_SERVICE_URL?.trim();
  return {
    faceServiceUrl: rawFaceServiceUrl ? rawFaceServiceUrl.replace(/\/+$/, "") : null,
    faceMatchThreshold: readNumber(process.env.FACE_MATCH_THRESHOLD, 0.55),
    faceDuplicateThreshold: readNumber(process.env.FACE_DUPLICATE_THRESHOLD, 0.65),
    sessionSecret:
      process.env.SESSION_SECRET ?? "dev-change-this-secret-at-least-32-chars-long",
    timeZone: process.env.APP_TIMEZONE ?? "Asia/Ho_Chi_Minh",
  };
}

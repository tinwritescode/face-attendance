import type { D1DatabaseLike } from "./src/lib/store";

declare global {
  interface CloudflareEnv {
    DB: D1DatabaseLike;
    SESSION_SECRET?: string;
    FACE_SERVICE_URL?: string;
    FACE_MATCH_THRESHOLD?: string;
    FACE_DUPLICATE_THRESHOLD?: string;
    APP_TIMEZONE?: string;
  }
}

export {};

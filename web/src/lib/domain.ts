import { z } from "zod";
import { getAppConfig } from "./config";

export const EMBEDDING_DIM = 512;

export const studentCodeSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .pipe(
    z
      .string()
      .min(2, "Mã số học sinh phải có ít nhất 2 ký tự")
      .max(32, "Mã số học sinh tối đa 32 ký tự")
      .regex(/^[A-Z0-9_-]+$/, "Mã số học sinh chỉ được chứa chữ, số, dấu - hoặc _"),
  );

export const fullNameSchema = z
  .string()
  .trim()
  .max(80, "Họ tên tối đa 80 ký tự")
  .transform((value) => (value.length > 0 ? value : null))
  .optional()
  .transform((value) => value ?? null);

export const attendanceDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày không hợp lệ (YYYY-MM-DD)");

const embeddingArraySchema = z.array(z.number().finite()).min(1);

export const probeEmbeddingSchema = z
  .array(z.number().finite())
  .length(EMBEDDING_DIM, `Vector khuôn mặt phải gồm đúng ${EMBEDDING_DIM} chiều`);

export function l2Normalize(values: readonly number[]): number[] | null {
  if (values.length === 0) return null;
  let normSq = 0;
  for (const v of values) {
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq);
  if (!Number.isFinite(norm) || norm <= 1e-12) return null;
  return values.map((v) => v / norm);
}

export function parseEmbedding(raw: string): number[] | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    const result = embeddingArraySchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function formatAttendanceDate(date: Date = new Date(), timeZone?: string): string {
  const tz = timeZone ?? getAppConfig().timeZone;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    dot += av * bv;
    normA += av * av;
    normB += bv * bv;
  }
  const denom = Math.sqrt(normA * normB);
  if (!Number.isFinite(denom) || denom <= 1e-12) return 0;
  return Math.max(-1, Math.min(1, dot / denom));
}

export type FaceMatch = {
  studentId: string;
  studentCode: string;
  similarity: number;
};

export function findBestFaceMatch(
  probe: readonly number[],
  existing: readonly { id: string; studentCode: string; faceEmbedding: string }[],
  threshold: number,
): { matched: true; match: FaceMatch } | { matched: false; bestSimilarity: number } {
  let best: FaceMatch | null = null;
  let highestSimilarity = 0;

  for (const student of existing) {
    const vector = parseEmbedding(student.faceEmbedding);
    if (!vector) continue;
    const similarity = cosineSimilarity(probe, vector);
    if (similarity > highestSimilarity) {
      highestSimilarity = similarity;
    }
    if (similarity >= threshold && (!best || similarity > best.similarity)) {
      best = {
        studentId: student.id,
        studentCode: student.studentCode,
        similarity,
      };
    }
  }

  if (best) {
    return { matched: true, match: best };
  }
  return { matched: false, bestSimilarity: highestSimilarity };
}

export function findDuplicateFace(
  probe: readonly number[],
  existing: readonly { id: string; studentCode: string; faceEmbedding: string }[],
  threshold: number,
): FaceMatch | null {
  const result = findBestFaceMatch(probe, existing, threshold);
  return result.matched ? result.match : null;
}

export type DailyStudentStatus = {
  id: string;
  studentCode: string;
  fullName: string | null;
  present: boolean;
  checkedInAt: string | null;
  confidence: number | null;
};

export function buildDailyAttendanceReport(params: {
  students: readonly { id: string; studentCode: string; fullName: string | null }[];
  attendances: readonly { studentId: string; checkedInAt: Date; confidence: number }[];
}) {
  const byStudent = new Map(params.attendances.map((a) => [a.studentId, a]));
  const rows: DailyStudentStatus[] = params.students.map((student) => {
    const record = byStudent.get(student.id);
    return {
      id: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      present: Boolean(record),
      checkedInAt: record ? record.checkedInAt.toISOString() : null,
      confidence: record ? record.confidence : null,
    };
  });

  const presentCount = rows.filter((r) => r.present).length;
  return {
    totalStudents: rows.length,
    presentCount,
    absentCount: rows.length - presentCount,
    rows,
  };
}

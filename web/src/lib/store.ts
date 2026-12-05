import { getCloudflareContext } from "@opennextjs/cloudflare";
import { z } from "zod";
import { buildDailyAttendanceReport, formatAttendanceDate } from "./domain";

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

const studentSummarySchema = z.object({
  id: z.string(),
  studentCode: z.string(),
  fullName: z.string().nullable(),
  createdAt: z.string(),
});

const studentWithEmbeddingSchema = studentSummarySchema.extend({
  faceEmbedding: z.string(),
});

const attendanceRowSchema = z.object({
  id: z.string(),
  studentId: z.string(),
  date: z.string(),
  checkedInAt: z.string(),
  confidence: z.number(),
});

const recentAttendanceRowSchema = z.object({
  id: z.string(),
  date: z.string(),
  checkedInAt: z.string(),
  confidence: z.number(),
  studentCode: z.string(),
  fullName: z.string().nullable(),
});

const adminRowSchema = z.object({
  id: z.string(),
  username: z.string(),
  passwordHash: z.string(),
});

export type StudentSummary = z.infer<typeof studentSummarySchema>;
export type StudentWithEmbedding = z.infer<typeof studentWithEmbeddingSchema>;
export type AttendanceRecord = z.infer<typeof attendanceRowSchema>;
export type AdminRecord = z.infer<typeof adminRowSchema>;

function isD1Database(value: unknown): value is D1DatabaseLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "prepare" in value &&
    typeof value.prepare === "function"
  );
}

function normalizeIsoTimestamp(value: string): string {
  // SQLite CURRENT_TIMESTAMP returns "YYYY-MM-DD HH:MM:SS" in UTC; convert to ISO-8601 UTC.
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    return `${value.replace(" ", "T")}Z`;
  }
  return value;
}

export function createD1Store(db: D1DatabaseLike) {
  return {
    async findStudentByCode(studentCode: string): Promise<StudentSummary | null> {
      const row = await db
        .prepare(
          'SELECT id, studentCode, fullName, createdAt FROM "Student" WHERE studentCode = ? LIMIT 1',
        )
        .bind(studentCode)
        .first();
      if (!row) return null;
      const parsed = studentSummarySchema.safeParse(row);
      return parsed.success
        ? { ...parsed.data, createdAt: normalizeIsoTimestamp(parsed.data.createdAt) }
        : null;
    },

    async findStudentById(id: string): Promise<StudentSummary | null> {
      const row = await db
        .prepare('SELECT id, studentCode, fullName, createdAt FROM "Student" WHERE id = ? LIMIT 1')
        .bind(id)
        .first();
      if (!row) return null;
      const parsed = studentSummarySchema.safeParse(row);
      return parsed.success
        ? { ...parsed.data, createdAt: normalizeIsoTimestamp(parsed.data.createdAt) }
        : null;
    },

    async listStudentsWithEmbeddings(): Promise<StudentWithEmbedding[]> {
      const { results } = await db
        .prepare(
          'SELECT id, studentCode, fullName, faceEmbedding, createdAt FROM "Student" ORDER BY studentCode ASC',
        )
        .all();
      return results.flatMap((row) => {
        const parsed = studentWithEmbeddingSchema.safeParse(row);
        return parsed.success
          ? [{ ...parsed.data, createdAt: normalizeIsoTimestamp(parsed.data.createdAt) }]
          : [];
      });
    },

    async createStudent(params: {
      studentCode: string;
      fullName: string | null;
      faceEmbedding: string;
    }): Promise<StudentSummary> {
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      await db
        .prepare(
          'INSERT INTO "Student" (id, studentCode, fullName, faceEmbedding, createdAt) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(id, params.studentCode, params.fullName, params.faceEmbedding, createdAt)
        .run();

      return {
        id,
        studentCode: params.studentCode,
        fullName: params.fullName,
        createdAt,
      };
    },

    async deleteStudent(id: string): Promise<boolean> {
      await db.prepare('DELETE FROM "Attendance" WHERE studentId = ?').bind(id).run();
      const result = await db.prepare('DELETE FROM "Student" WHERE id = ?').bind(id).run();
      return (result.meta?.changes ?? 0) > 0;
    },

    async recordDailyAttendance(params: {
      studentId: string;
      confidence: number;
      now?: Date;
      timeZone?: string;
    }): Promise<{ attendance: AttendanceRecord; alreadyCheckedIn: boolean }> {
      const now = params.now ?? new Date();
      const date = formatAttendanceDate(now, params.timeZone);
      const id = crypto.randomUUID();
      const checkedInAt = now.toISOString();

      const insertResult = await db
        .prepare(
          'INSERT OR IGNORE INTO "Attendance" (id, studentId, date, checkedInAt, confidence) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(id, params.studentId, date, checkedInAt, params.confidence)
        .run();

      const alreadyCheckedIn = (insertResult.meta?.changes ?? 0) === 0;
      const row = await db
        .prepare(
          'SELECT id, studentId, date, checkedInAt, confidence FROM "Attendance" WHERE studentId = ? AND date = ? LIMIT 1',
        )
        .bind(params.studentId, date)
        .first();

      const parsed = attendanceRowSchema.parse(row);
      return {
        attendance: {
          ...parsed,
          checkedInAt: normalizeIsoTimestamp(parsed.checkedInAt),
        },
        alreadyCheckedIn,
      };
    },

    async listStudentAttendances(studentId: string, limit: number = 30): Promise<AttendanceRecord[]> {
      const { results } = await db
        .prepare(
          'SELECT id, studentId, date, checkedInAt, confidence FROM "Attendance" WHERE studentId = ? ORDER BY date DESC, checkedInAt DESC LIMIT ?',
        )
        .bind(studentId, limit)
        .all();
      return results.flatMap((row) => {
        const parsed = attendanceRowSchema.safeParse(row);
        return parsed.success
          ? [{ ...parsed.data, checkedInAt: normalizeIsoTimestamp(parsed.data.checkedInAt) }]
          : [];
      });
    },

    async getAdminAttendanceReport(date: string) {
      const [studentsRes, dayRes, recentRes] = await Promise.all([
        db
          .prepare('SELECT id, studentCode, fullName, createdAt FROM "Student" ORDER BY studentCode ASC')
          .all(),
        db
          .prepare('SELECT id, studentId, date, checkedInAt, confidence FROM "Attendance" WHERE date = ?')
          .bind(date)
          .all(),
        db
          .prepare(
            'SELECT a.id, a.date, a.checkedInAt, a.confidence, s.studentCode, s.fullName FROM "Attendance" a INNER JOIN "Student" s ON s.id = a.studentId ORDER BY a.checkedInAt DESC LIMIT 30',
          )
          .all(),
      ]);

      const students = studentsRes.results.flatMap((row) => {
        const parsed = studentSummarySchema.safeParse(row);
        return parsed.success ? [parsed.data] : [];
      });

      const dayAttendances = dayRes.results.flatMap((row) => {
        const parsed = attendanceRowSchema.safeParse(row);
        return parsed.success
          ? [
              {
                studentId: parsed.data.studentId,
                checkedInAt: new Date(normalizeIsoTimestamp(parsed.data.checkedInAt)),
                confidence: parsed.data.confidence,
              },
            ]
          : [];
      });

      const recentAttendances = recentRes.results.flatMap((row) => {
        const parsed = recentAttendanceRowSchema.safeParse(row);
        return parsed.success
          ? [
              {
                ...parsed.data,
                checkedInAt: normalizeIsoTimestamp(parsed.data.checkedInAt),
              },
            ]
          : [];
      });

      const report = buildDailyAttendanceReport({
        students,
        attendances: dayAttendances,
      });

      return {
        date,
        ...report,
        recentAttendances,
      };
    },

    async findAdminByUsername(username: string): Promise<AdminRecord | null> {
      const row = await db
        .prepare('SELECT id, username, passwordHash FROM "Admin" WHERE username = ? LIMIT 1')
        .bind(username)
        .first();
      if (!row) return null;
      const parsed = adminRowSchema.safeParse(row);
      return parsed.success ? parsed.data : null;
    },
  };
}

export async function getStore() {
  const { env } = await getCloudflareContext({ async: true });
  const envObj: unknown = env;
  if (typeof envObj === "object" && envObj !== null && "DB" in envObj && isD1Database(envObj.DB)) {
    return createD1Store(envObj.DB);
  }
  throw new Error("Cloudflare D1 binding `DB` is not configured.");
}

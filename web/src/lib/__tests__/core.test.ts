import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getAdminAttendanceReport, recordDailyAttendance } from "../attendance";
import {
  decodeSessionToken,
  encodeSessionToken,
  hashPassword,
  verifyPassword,
} from "../auth";
import {
  cosineSimilarity,
  findDuplicateFace,
  formatAttendanceDate,
  studentCodeSchema,
} from "../domain";

describe("domain validation and similarity", () => {
  it("normalizes valid student codes and rejects invalid ones", () => {
    expect(studentCodeSchema.parse("  hs2026-01 ")).toBe("HS2026-01");
    expect(studentCodeSchema.safeParse("a").success).toBe(false);
    expect(studentCodeSchema.safeParse("hs 001").success).toBe(false);
  });

  it("detects duplicate faces above threshold", () => {
    const existing = [
      { id: "s1", studentCode: "HS01", faceEmbedding: JSON.stringify([1, 0, 0]) },
      { id: "s2", studentCode: "HS02", faceEmbedding: JSON.stringify([0, 1, 0]) },
    ];
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 5);
    const match = findDuplicateFace([0.99, 0.14, 0], existing, 0.65);
    expect(match?.studentCode).toBe("HS01");
    expect(findDuplicateFace([0, 0, 1], existing, 0.65)).toBeNull();
  });

  it("formats attendance dates in the configured timezone", () => {
    const utcInstant = new Date("2026-12-05T18:30:00.000Z"); // 01:30 Dec 6 in Asia/Ho_Chi_Minh
    expect(formatAttendanceDate(utcInstant, "Asia/Ho_Chi_Minh")).toBe("2026-12-06");
    expect(formatAttendanceDate(utcInstant, "UTC")).toBe("2026-12-05");
  });
});

describe("auth password hashing and signed session tokens", () => {
  it("hashes and verifies passwords safely", async () => {
    const hash = await hashPassword("secret-admin-pass");
    expect(await verifyPassword("secret-admin-pass", hash)).toBe(true);
    expect(await verifyPassword("wrong-pass", hash)).toBe(false);
  });

  it("round-trips valid tokens and rejects tampered or expired tokens", async () => {
    const now = 1_700_000_000;
    const token = await encodeSessionToken(
      { kind: "student", studentId: "stu_1", studentCode: "HS01" },
      now,
    );

    expect(await decodeSessionToken(token, now + 60)).toEqual({
      kind: "student",
      studentId: "stu_1",
      studentCode: "HS01",
      exp: now + 60 * 60 * 12,
    });

    const tampered = `${token.slice(0, -2)}xx`;
    expect(await decodeSessionToken(tampered, now + 60)).toBeNull();
    expect(await decodeSessionToken(token, now + 60 * 60 * 13)).toBeNull();
  });
});

describe("SQLite attendance idempotency and admin report", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "face-attendance-test-"));
  const dbPath = path.join(tempDir, "test.db");
  const dbUrl = `file:${dbPath}`;
  let db: PrismaClient;

  beforeAll(() => {
    execFileSync(
      path.resolve(process.cwd(), "node_modules/.bin/prisma"),
      ["db", "push", "--skip-generate"],
      {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: dbUrl },
        stdio: "pipe",
      },
    );
    db = new PrismaClient({ datasources: { db: { url: dbUrl } } });
  });

  afterAll(async () => {
    await db.$disconnect();
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it("records attendance once per student per day and aggregates admin report", async () => {
    const s1 = await db.student.create({
      data: {
        studentCode: "HS001",
        fullName: "Nguyễn Văn A",
        faceEmbedding: JSON.stringify([1, 0, 0]),
      },
    });
    await db.student.create({
      data: {
        studentCode: "HS002",
        fullName: null,
        faceEmbedding: JSON.stringify([0, 1, 0]),
      },
    });

    const day1 = new Date("2026-12-06T01:00:00.000Z"); // 08:00 VN
    const first = await recordDailyAttendance({
      db,
      studentId: s1.id,
      confidence: 0.88,
      now: day1,
      timeZone: "Asia/Ho_Chi_Minh",
    });
    expect(first.alreadyCheckedIn).toBe(false);
    expect(first.attendance.date).toBe("2026-12-06");

    const second = await recordDailyAttendance({
      db,
      studentId: s1.id,
      confidence: 0.91,
      now: new Date("2026-12-06T03:00:00.000Z"),
      timeZone: "Asia/Ho_Chi_Minh",
    });
    expect(second.alreadyCheckedIn).toBe(true);
    expect(second.attendance.id).toBe(first.attendance.id);

    const report = await getAdminAttendanceReport({ db, date: "2026-12-06" });
    expect(report.totalStudents).toBe(2);
    expect(report.presentCount).toBe(1);
    expect(report.absentCount).toBe(1);
    expect(report.rows.find((r) => r.studentCode === "HS001")?.present).toBe(true);
    expect(report.rows.find((r) => r.studentCode === "HS002")?.present).toBe(false);
    expect(report.recentAttendances).toHaveLength(1);
  });
});

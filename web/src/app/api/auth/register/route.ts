import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie } from "@/lib/auth";
import { getAppConfig } from "@/lib/config";
import {
  findDuplicateFace,
  fullNameSchema,
  l2Normalize,
  probeEmbeddingSchema,
  studentCodeSchema,
} from "@/lib/domain";
import { extractFaceEmbedding } from "@/lib/face-client";
import { getStore } from "@/lib/store";

const registerBodySchema = z
  .object({
    studentCode: studentCodeSchema,
    fullName: fullNameSchema,
    embedding: probeEmbeddingSchema.optional(),
    confidence: z.number().min(0).max(1).optional(),
    images: z.array(z.string().min(32)).min(1).max(5).optional(),
  })
  .refine((data) => Boolean(data.embedding || data.images), {
    message: "Cần dữ liệu khuôn mặt để đăng ký.",
  });

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const parsed = registerBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Thông tin đăng ký chưa hợp lệ.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { studentCode, fullName, embedding: clientEmbedding, confidence, images } = parsed.data;
  const store = await getStore();

  const existingByCode = await store.findStudentByCode(studentCode);
  if (existingByCode) {
    return NextResponse.json(
      { error: `Mã số học sinh ${studentCode} đã được đăng ký trước đó.` },
      { status: 409 },
    );
  }

  let normalizedEmbedding: number[] | null = null;
  let faceConfidence = confidence ?? 1;

  if (clientEmbedding) {
    normalizedEmbedding = l2Normalize(clientEmbedding);
  } else if (images) {
    const extracted = await extractFaceEmbedding(images);
    if (extracted.kind === "error") {
      return NextResponse.json(
        { code: extracted.code, error: extracted.message },
        { status: extracted.status },
      );
    }
    normalizedEmbedding = l2Normalize(extracted.data.embedding);
    faceConfidence = extracted.data.confidence;
  }

  if (!normalizedEmbedding) {
    return NextResponse.json({ error: "Vector khuôn mặt không hợp lệ." }, { status: 400 });
  }

  const existingStudents = await store.listStudentsWithEmbeddings();
  const duplicate = findDuplicateFace(
    normalizedEmbedding,
    existingStudents,
    getAppConfig().faceDuplicateThreshold,
  );
  if (duplicate) {
    return NextResponse.json(
      {
        error: `Khuôn mặt này trùng với học sinh đã đăng ký (${duplicate.studentCode}).`,
      },
      { status: 409 },
    );
  }

  const student = await store.createStudent({
    studentCode,
    fullName,
    faceEmbedding: JSON.stringify(normalizedEmbedding),
  });

  await setSessionCookie({
    kind: "student",
    studentId: student.id,
    studentCode: student.studentCode,
  });

  return NextResponse.json(
    {
      student,
      confidence: faceConfidence,
    },
    { status: 201 },
  );
}

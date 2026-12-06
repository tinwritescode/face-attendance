import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie } from "@/lib/auth";
import { getAppConfig } from "@/lib/config";
import {
  findBestFaceMatch,
  l2Normalize,
  parseEmbedding,
  probeEmbeddingSchema,
} from "@/lib/domain";
import { matchFaceAgainstCandidates } from "@/lib/face-client";
import { getStore } from "@/lib/store";

const faceLoginBodySchema = z
  .object({
    embedding: probeEmbeddingSchema.optional(),
    image: z.string().min(32).optional(),
    mode: z.enum(["login", "kiosk"]).optional().default("login"),
  })
  .refine((data) => Boolean(data.embedding || data.image), {
    message: "Thiếu dữ liệu khuôn mặt.",
  });

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const parsed = faceLoginBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu gửi lên chưa hợp lệ." },
      { status: 400 },
    );
  }

  const store = await getStore();
  const students = await store.listStudentsWithEmbeddings();
  if (students.length === 0) {
    return NextResponse.json(
      { error: "Chưa có học sinh nào đăng ký khuôn mặt trong cơ sở dữ liệu." },
      { status: 404 },
    );
  }

  let matchedStudentId: string | null = null;
  let similarity = 0;

  if (parsed.data.embedding) {
    const probe = l2Normalize(parsed.data.embedding);
    if (!probe) {
      return NextResponse.json({ error: "Vector khuôn mặt không hợp lệ." }, { status: 400 });
    }
    const result = findBestFaceMatch(probe, students, getAppConfig().faceMatchThreshold);
    if (result.matched) {
      matchedStudentId = result.match.studentId;
      similarity = result.match.similarity;
    } else {
      similarity = result.bestSimilarity;
    }
  } else if (parsed.data.image) {
    const candidates = students.flatMap((student) => {
      const embedding = parseEmbedding(student.faceEmbedding);
      return embedding ? [{ id: student.id, embedding }] : [];
    });
    const match = await matchFaceAgainstCandidates({
      image: parsed.data.image,
      candidates,
    });
    if (match.kind === "error") {
      return NextResponse.json(
        { code: match.code, error: match.message },
        { status: match.status },
      );
    }
    matchedStudentId = match.data.matched ? match.data.studentId : null;
    similarity = match.data.similarity;
  }

  if (!matchedStudentId) {
    return NextResponse.json(
      {
        error: "Không nhận diện được khuôn mặt trong cơ sở dữ liệu. Hãy thử lại hoặc đăng ký mới.",
        similarity,
      },
      { status: 401 },
    );
  }

  const matchedStudent = students.find((s) => s.id === matchedStudentId);
  if (!matchedStudent) {
    return NextResponse.json(
      { error: "Không tìm thấy hồ sơ học sinh khớp trong cơ sở dữ liệu." },
      { status: 404 },
    );
  }

  const { attendance, alreadyCheckedIn } = await store.recordDailyAttendance({
    studentId: matchedStudent.id,
    confidence: similarity,
  });

  if (parsed.data.mode !== "kiosk") {
    await setSessionCookie({
      kind: "student",
      studentId: matchedStudent.id,
      studentCode: matchedStudent.studentCode,
    });
  }

  return NextResponse.json({
    student: {
      id: matchedStudent.id,
      studentCode: matchedStudent.studentCode,
      fullName: matchedStudent.fullName,
    },
    attendance,
    alreadyCheckedIn,
    similarity,
  });
}

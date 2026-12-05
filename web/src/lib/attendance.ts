import type { PrismaClient } from "@prisma/client";
import { buildDailyAttendanceReport, formatAttendanceDate } from "./domain";

export async function recordDailyAttendance(params: {
  db: PrismaClient;
  studentId: string;
  confidence: number;
  now?: Date;
  timeZone?: string;
}) {
  const date = formatAttendanceDate(params.now ?? new Date(), params.timeZone);
  const existing = await params.db.attendance.findUnique({
    where: {
      studentId_date: {
        studentId: params.studentId,
        date,
      },
    },
  });

  if (existing) {
    return {
      attendance: existing,
      alreadyCheckedIn: true,
    };
  }

  // Upsert keeps concurrent check-ins on the same day idempotent and preserves first check-in time.
  const attendance = await params.db.attendance.upsert({
    where: {
      studentId_date: {
        studentId: params.studentId,
        date,
      },
    },
    update: {},
    create: {
      studentId: params.studentId,
      date,
      confidence: params.confidence,
    },
  });

  return {
    attendance,
    alreadyCheckedIn: false,
  };
}

export async function getAdminAttendanceReport(params: {
  db: PrismaClient;
  date: string;
}) {
  const [students, dayAttendances, recentAttendances] = await Promise.all([
    params.db.student.findMany({
      orderBy: { studentCode: "asc" },
      select: { id: true, studentCode: true, fullName: true },
    }),
    params.db.attendance.findMany({
      where: { date: params.date },
      select: { studentId: true, checkedInAt: true, confidence: true },
    }),
    params.db.attendance.findMany({
      orderBy: { checkedInAt: "desc" },
      take: 30,
      include: {
        student: { select: { studentCode: true, fullName: true } },
      },
    }),
  ]);

  const report = buildDailyAttendanceReport({
    students,
    attendances: dayAttendances,
  });

  return {
    date: params.date,
    ...report,
    recentAttendances: recentAttendances.map((item) => ({
      id: item.id,
      date: item.date,
      checkedInAt: item.checkedInAt.toISOString(),
      confidence: item.confidence,
      studentCode: item.student.studentCode,
      fullName: item.student.fullName,
    })),
  };
}

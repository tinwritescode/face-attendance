import { PrismaClient } from "@prisma/client";

declare global {
  var __faceAttendancePrisma: PrismaClient | undefined;
}

export const prisma = globalThis.__faceAttendancePrisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__faceAttendancePrisma = prisma;
}

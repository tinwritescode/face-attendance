import { NextResponse } from "next/server";
import { z } from "zod";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { getStore } from "@/lib/store";

const adminLoginSchema = z.object({
  username: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Thiếu thông tin đăng nhập." },
      { status: 400 },
    );
  }

  const store = await getStore();
  const admin = await store.findAdminByUsername(parsed.data.username);

  if (!admin || !(await verifyPassword(parsed.data.password, admin.passwordHash))) {
    return NextResponse.json(
      { error: "Sai tên đăng nhập hoặc mật khẩu Admin." },
      { status: 401 },
    );
  }

  await setSessionCookie({
    kind: "admin",
    adminId: admin.id,
    username: admin.username,
  });

  return NextResponse.json({ username: admin.username });
}

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { attendanceDateSchema, formatAttendanceDate } from "@/lib/domain";
import { getStore } from "@/lib/store";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.kind !== "admin") {
    return NextResponse.json({ error: "Cần đăng nhập tài khoản Admin." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawDate = searchParams.get("date");
  let date = formatAttendanceDate();

  if (rawDate) {
    const parsedDate = attendanceDateSchema.safeParse(rawDate);
    if (!parsedDate.success) {
      return NextResponse.json({ error: "Định dạng ngày phải là YYYY-MM-DD." }, { status: 400 });
    }
    date = parsedDate.data;
  }

  const store = await getStore();
  const payload = await store.getAdminAttendanceReport(date);
  return NextResponse.json(payload);
}

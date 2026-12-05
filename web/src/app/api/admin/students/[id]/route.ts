import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getStore } from "@/lib/store";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.kind !== "admin") {
    return NextResponse.json({ error: "Cần đăng nhập tài khoản Admin." }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "Thiếu mã định danh học sinh." }, { status: 400 });
  }

  const store = await getStore();
  const deleted = await store.deleteStudent(id);
  if (!deleted) {
    return NextResponse.json({ error: "Không tìm thấy học sinh." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

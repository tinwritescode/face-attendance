import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { getSession } from "@/lib/auth";
import { getAppConfig } from "@/lib/config";
import { formatAttendanceDate } from "@/lib/domain";
import { getStore } from "@/lib/store";

function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

export default async function StudentDashboardPage() {
  const session = await getSession();
  if (!session || session.kind !== "student") {
    redirect("/");
  }

  const store = await getStore();
  const student = await store.findStudentById(session.studentId);
  if (!student) {
    redirect("/");
  }

  const attendances = await store.listStudentAttendances(student.id, 30);
  const { timeZone } = getAppConfig();
  const today = formatAttendanceDate(new Date(), timeZone);
  const todayAttendance = attendances.find((a) => a.date === today) ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Hồ sơ học sinh
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {student.fullName ?? student.studentCode}
          </h1>
          <p className="text-sm text-slate-500">
            Mã số học sinh: <strong className="text-slate-800">{student.studentCode}</strong>
          </p>
        </div>
        <LogoutButton />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Trạng thái điểm danh hôm nay ({today})
        </h2>

        {todayAttendance ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-emerald-900">
            <div>
              <p className="font-semibold">Đã điểm danh thành công</p>
              <p className="text-sm text-emerald-700">
                Giờ check-in: {formatTime(todayAttendance.checkedInAt, timeZone)}
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              Độ khớp AI: {(todayAttendance.confidence * 100).toFixed(1)}%
            </span>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-900">
            Bạn chưa điểm danh ngày hôm nay. Hãy bấm <strong>Đăng xuất</strong> để quay về trang
            chủ và dùng nút <strong>Đăng nhập khuôn mặt</strong> để điểm danh.
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Lịch sử điểm danh gần đây</h2>

        {attendances.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Chưa có bản ghi điểm danh nào.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Ngày</th>
                  <th className="py-2 pr-4">Giờ điểm danh</th>
                  <th className="py-2">Độ khớp AI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendances.map((record) => (
                  <tr key={record.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{record.date}</td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {formatTime(record.checkedInAt, timeZone)}
                    </td>
                    <td className="py-2.5 text-slate-600">
                      {(record.confidence * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

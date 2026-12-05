"use client";

import { useCallback, useState } from "react";
import { z } from "zod";
import { LogoutButton } from "./LogoutButton";

const dailyRowSchema = z.object({
  id: z.string(),
  studentCode: z.string(),
  fullName: z.string().nullable(),
  present: z.boolean(),
  checkedInAt: z.string().nullable(),
  confidence: z.number().nullable(),
});

const recentAttendanceSchema = z.object({
  id: z.string(),
  date: z.string(),
  checkedInAt: z.string(),
  confidence: z.number(),
  studentCode: z.string(),
  fullName: z.string().nullable(),
});

const attendancePayloadSchema = z.object({
  date: z.string(),
  totalStudents: z.number(),
  presentCount: z.number(),
  absentCount: z.number(),
  rows: z.array(dailyRowSchema),
  recentAttendances: z.array(recentAttendanceSchema),
});

export type AdminAttendancePayload = z.infer<typeof attendancePayloadSchema>;

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export function AdminAttendanceView({
  username,
  initialData,
}: {
  username: string;
  initialData: AdminAttendancePayload;
}) {
  const [data, setData] = useState<AdminAttendancePayload>(initialData);
  const [selectedDate, setSelectedDate] = useState<string>(initialData.date);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadForDate = useCallback(async (date: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/attendance?date=${encodeURIComponent(date)}`, {
        cache: "no-store",
      });
      const json: unknown = await response.json();
      if (!response.ok) {
        setError("Không thể tải dữ liệu điểm danh.");
        return;
      }
      const parsed = attendancePayloadSchema.safeParse(json);
      if (parsed.success) {
        setData(parsed.data);
      }
    } catch {
      setError("Lỗi kết nối khi tải lịch điểm danh.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDateChange = (nextDate: string) => {
    setSelectedDate(nextDate);
    if (nextDate) {
      void loadForDate(nextDate);
    }
  };

  const handleDeleteStudent = async (id: string, studentCode: string) => {
    if (!window.confirm(`Xóa học sinh ${studentCode} và toàn bộ lịch sử điểm danh của em ấy?`)) {
      return;
    }
    setDeletingId(id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/students/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        setError("Xóa học sinh thất bại.");
        return;
      }
      await loadForDate(selectedDate);
    } catch {
      setError("Lỗi kết nối khi xóa học sinh.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Quản trị điểm danh ({username})
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Lịch điểm danh học sinh</h1>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadForDate(selectedDate)}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            {loading ? "Đang tải..." : "Làm mới"}
          </button>
          <LogoutButton />
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-500">Tổng học sinh đã đăng ký</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.totalStudents}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-emerald-700">
            Đã điểm danh ({data.date})
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-900">{data.presentCount}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-amber-700">
            Chưa điểm danh ({data.date})
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{data.absentCount}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">
          Chi tiết ngày {data.date}
        </h2>

        {data.rows.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Chưa có học sinh nào đăng ký trong hệ thống.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Mã số HS</th>
                  <th className="py-2 pr-4">Họ tên</th>
                  <th className="py-2 pr-4">Trạng thái</th>
                  <th className="py-2 pr-4">Giờ check-in</th>
                  <th className="py-2 pr-4">Độ khớp</th>
                  <th className="py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{row.studentCode}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{row.fullName ?? "—"}</td>
                    <td className="py-2.5 pr-4">
                      {row.present ? (
                        <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          Đã điểm danh
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                          Chưa điểm danh
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">{formatTime(row.checkedInAt)}</td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {row.confidence !== null ? `${(row.confidence * 100).toFixed(1)}%` : "—"}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() => void handleDeleteStudent(row.id, row.studentCode)}
                        className="text-xs font-medium text-rose-600 hover:underline disabled:opacity-50"
                      >
                        {deletingId === row.id ? "Đang xóa..." : "Xóa"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Lượt điểm danh gần nhất</h2>

        {data.recentAttendances.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">Chưa có lượt điểm danh nào.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-4">Ngày</th>
                  <th className="py-2 pr-4">Giờ</th>
                  <th className="py-2 pr-4">Mã số HS</th>
                  <th className="py-2 pr-4">Họ tên</th>
                  <th className="py-2">Độ khớp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentAttendances.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{item.date}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{formatTime(item.checkedInAt)}</td>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{item.studentCode}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{item.fullName ?? "—"}</td>
                    <td className="py-2.5 text-slate-600">{(item.confidence * 100).toFixed(1)}%</td>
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

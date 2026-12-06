"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
  UserX,
  Users,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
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

type StatusFilter = "all" | "present" | "absent";

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const attendanceRate =
    data.totalStudents > 0 ? Math.round((data.presentCount / data.totalStudents) * 100) : 0;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.rows.filter((row) => {
      if (statusFilter === "present" && !row.present) return false;
      if (statusFilter === "absent" && row.present) return false;
      if (!q) return true;
      return (
        row.studentCode.toLowerCase().includes(q) ||
        (row.fullName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [data.rows, search, statusFilter]);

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

  const handleExportCsv = () => {
    const headers = ["Ngày", "Mã số HS", "Họ và tên", "Trạng thái", "Giờ check-in", "Độ khớp AI"];
    const lines = [
      headers.map(escapeCsv).join(","),
      ...data.rows.map((row) =>
        [
          data.date,
          row.studentCode,
          row.fullName ?? "",
          row.present ? "Đã điểm danh" : "Chưa điểm danh",
          formatTime(row.checkedInAt),
          row.confidence !== null ? `${(row.confidence * 100).toFixed(1)}%` : "",
        ]
          .map(escapeCsv)
          .join(","),
      ),
    ];

    // UTF-8 BOM ensures Microsoft Excel renders Vietnamese diacritics cleanly.
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `diem-danh-thpt-can-duoc-${data.date}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header Bar */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-4 sm:p-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="info">THPT Cần Đước</Badge>
              <Badge variant="outline">Quản trị: {username}</Badge>
            </div>
            <h1 className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Bảng theo dõi chuyên cần
            </h1>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <input
              type="date"
              aria-label="Chọn ngày điểm danh"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-base font-medium text-foreground shadow-xs outline-none focus:border-ring sm:h-9 sm:w-auto sm:text-sm"
            />

            <div className="grid grid-cols-3 gap-2 sm:flex sm:items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full whitespace-nowrap px-2 gap-1.5 sm:w-auto sm:px-3"
                disabled={loading}
                onClick={() => void loadForDate(selectedDate)}
              >
                <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                <span>Làm mới</span>
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="w-full whitespace-nowrap px-2 gap-1.5 sm:w-auto sm:px-3"
                disabled={data.rows.length === 0}
                onClick={handleExportCsv}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Xuất CSV</span>
              </Button>

              <div className="flex [&>button]:w-full [&>button]:whitespace-nowrap [&>button]:px-2 [&>button]:gap-1.5 sm:[&>button]:px-3">
                <LogoutButton compactMobile />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
              <span className="truncate">Tổng học sinh</span>
              <Users className="h-4 w-4 shrink-0 text-blue-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {data.totalStudents}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Đã đăng ký mặt</p>
          </CardContent>
        </Card>

        <Card className="border-emerald-200/80 bg-emerald-50/40">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-emerald-700">
              <span className="truncate">Có mặt</span>
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-900 tabular-nums sm:text-3xl">
              {data.presentCount}
            </p>
            <p className="mt-1 text-xs text-emerald-700/80">Đã quét thành công</p>
          </CardContent>
        </Card>

        <Card className="border-amber-200/80 bg-amber-50/40">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-amber-800">
              <span className="truncate">Chưa điểm danh</span>
              <UserX className="h-4 w-4 shrink-0 text-amber-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-amber-950 tabular-nums sm:text-3xl">
              {data.absentCount}
            </p>
            <p className="mt-1 text-xs text-amber-800/80">Vắng / chưa quét</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
              <span className="truncate">Tỷ lệ chuyên cần</span>
              <TrendingUp className="h-4 w-4 shrink-0 text-indigo-600" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums sm:text-3xl">
              {attendanceRate}%
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${attendanceRate}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Daily Attendance List */}
      <Card>
        <CardHeader className="gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-base">Danh sách điểm danh ({data.date})</CardTitle>
            <CardDescription>
              Tìm nhanh theo mã số, tên học sinh hoặc lọc theo trạng thái chuyên cần.
            </CardDescription>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã số hoặc họ tên..."
                className="h-10 pl-8 text-base sm:h-9 sm:text-xs"
              />
            </div>

            <div className="grid w-full grid-cols-3 rounded-lg border border-border bg-secondary/60 p-1 text-xs sm:inline-flex sm:w-auto">
              {(
                [
                  { id: "all", label: "Tất cả" },
                  { id: "present", label: "Có mặt" },
                  { id: "absent", label: "Chưa quét" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={cn(
                    "min-h-10 rounded-md px-2.5 py-1 font-medium transition cursor-pointer sm:min-h-[28px]",
                    statusFilter === tab.id
                      ? "bg-white text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredRows.length === 0 ? (
            <p className="px-4 pb-5 text-sm text-muted-foreground sm:px-6 sm:pb-6">
              {data.rows.length === 0
                ? "Chưa có học sinh nào đăng ký trong hệ thống."
                : "Không tìm thấy học sinh phù hợp bộ lọc."}
            </p>
          ) : (
            <>
              {/* Mobile Card View (< md): zero clipping, zero horizontal scroll */}
              <div className="divide-y divide-border/80 md:hidden">
                {filteredRows.map((row) => (
                  <div key={row.id} className="space-y-2.5 px-4 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-foreground">
                          {row.studentCode}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {row.fullName ?? "Chưa nhập họ tên"}
                        </div>
                      </div>
                      {row.present ? (
                        <Badge variant="success">Đã điểm danh</Badge>
                      ) : (
                        <Badge variant="secondary">Chưa điểm danh</Badge>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <div className="flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatTime(row.checkedInAt)}
                        </span>
                        {row.confidence !== null && (
                          <span>Khớp {(row.confidence * 100).toFixed(1)}%</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === row.id}
                        onClick={() => void handleDeleteStudent(row.id, row.studentCode)}
                        className="min-h-10 px-3 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === row.id ? "Đang xóa..." : "Xóa"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (md+) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã số HS</TableHead>
                      <TableHead>Họ và tên</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Giờ check-in</TableHead>
                      <TableHead>Độ khớp AI</TableHead>
                      <TableHead className="text-right">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="whitespace-nowrap font-semibold text-foreground">
                          {row.studentCode}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {row.fullName ?? "—"}
                        </TableCell>
                        <TableCell>
                          {row.present ? (
                            <Badge variant="success">Đã điểm danh</Badge>
                          ) : (
                            <Badge variant="secondary">Chưa điểm danh</Badge>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {formatTime(row.checkedInAt)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {row.confidence !== null ? `${(row.confidence * 100).toFixed(1)}%` : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={deletingId === row.id}
                            onClick={() => void handleDeleteStudent(row.id, row.studentCode)}
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {deletingId === row.id ? "Đang xóa..." : "Xóa"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Recent Check-ins */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nhật ký điểm danh gần nhất</CardTitle>
          <CardDescription>30 lượt quét khuôn mặt gần đây nhất trên hệ thống.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.recentAttendances.length === 0 ? (
            <p className="px-4 pb-5 text-sm text-muted-foreground sm:px-6 sm:pb-6">
              Chưa có lượt điểm danh nào.
            </p>
          ) : (
            <>
              {/* Mobile Card View (< md) */}
              <div className="divide-y divide-border/80 md:hidden">
                {data.recentAttendances.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-foreground">
                          {item.studentCode}
                        </span>
                        {item.fullName && (
                          <span className="truncate text-xs text-muted-foreground">
                            • {item.fullName}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {item.date} lúc {formatTime(item.checkedInAt)}
                      </div>
                    </div>
                    <Badge variant="success" className="tabular-nums">
                      {(item.confidence * 100).toFixed(1)}%
                    </Badge>
                  </div>
                ))}
              </div>

              {/* Desktop Table View (md+) */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Giờ</TableHead>
                      <TableHead>Mã số HS</TableHead>
                      <TableHead>Họ và tên</TableHead>
                      <TableHead className="text-right">Độ khớp AI</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentAttendances.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="whitespace-nowrap font-medium tabular-nums">
                          {item.date}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {formatTime(item.checkedInAt)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap font-semibold">
                          {item.studentCode}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.fullName ?? "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <Badge variant="success">{(item.confidence * 100).toFixed(1)}%</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

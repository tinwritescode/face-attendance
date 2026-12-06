import { CalendarCheck2, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/LogoutButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

function getInitials(name: string | null, code: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    const last = parts[parts.length - 1] ?? "";
    const first = parts[0] ?? "";
    return ((first[0] ?? "") + (last[0] ?? "")).toUpperCase() || code.slice(0, 2);
  }
  return code.slice(0, 2).toUpperCase();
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
  const latestConfidence = attendances[0]?.confidence ?? null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-lg font-bold text-white shadow-sm">
              {getInitials(student.fullName, student.studentCode)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-foreground sm:text-2xl">
                  {student.fullName ?? student.studentCode}
                </h1>
                <Badge variant="info">{student.studentCode}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Học sinh Trường THPT Cần Đước • Đã đăng ký nhận diện khuôn mặt AI
              </p>
            </div>
          </div>
          <LogoutButton />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Hôm nay ({today})
              </span>
              <CalendarCheck2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-lg font-bold text-foreground">
              {todayAttendance ? "Đã điểm danh" : "Chưa điểm danh"}
            </div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {todayAttendance
                ? `Lúc ${formatTime(todayAttendance.checkedInAt, timeZone)}`
                : "Đăng xuất để quét điểm danh"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Tổng buổi đã điểm danh
              </span>
              <Clock className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-foreground tabular-nums">
              {attendances.length}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">30 lượt gần nhất</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Độ khớp AI gần nhất
              </span>
              <Sparkles className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-foreground tabular-nums">
              {latestConfidence !== null ? `${(latestConfidence * 100).toFixed(1)}%` : "—"}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Ngưỡng xác nhận &ge; 55%</p>
          </CardContent>
        </Card>
      </div>

      {todayAttendance ? (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          <div>
            <AlertTitle>Điểm danh hôm nay đã được ghi nhận</AlertTitle>
            <AlertDescription>
              Bạn đã điểm danh lúc{" "}
              <strong className="tabular-nums">
                {formatTime(todayAttendance.checkedInAt, timeZone)}
              </strong>{" "}
              với độ khớp AI{" "}
              <strong className="tabular-nums">
                {(todayAttendance.confidence * 100).toFixed(1)}%
              </strong>
              .
            </AlertDescription>
          </div>
        </Alert>
      ) : (
        <Alert variant="warning">
          <Clock className="h-4 w-4" />
          <div>
            <AlertTitle>Chưa có lượt điểm danh hôm nay</AlertTitle>
            <AlertDescription>
              Hãy bấm <strong>Đăng xuất</strong> để quay về trang chủ và dùng chức năng{" "}
              <strong>Kiosk cửa lớp</strong> hoặc <strong>Đăng nhập khuôn mặt</strong> để ghi nhận
              điểm danh ngày {today}.
            </AlertDescription>
          </div>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lịch sử điểm danh cá nhân</CardTitle>
          <CardDescription>Các ngày bạn đã quét khuôn mặt thành công tại lớp.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {attendances.length === 0 ? (
            <p className="px-4 pb-5 text-sm text-muted-foreground sm:px-6 sm:pb-6">
              Chưa có bản ghi điểm danh nào.
            </p>
          ) : (
            <>
              <div className="divide-y divide-border/80 md:hidden">
                {attendances.map((record) => (
                  <div
                    key={record.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-semibold text-foreground tabular-nums">
                        {record.date}
                      </div>
                      <div className="text-xs text-muted-foreground tabular-nums">
                        {formatTime(record.checkedInAt, timeZone)} • Khớp{" "}
                        {(record.confidence * 100).toFixed(1)}%
                      </div>
                    </div>
                    <Badge variant="success">Có mặt</Badge>
                  </div>
                ))}
              </div>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Giờ check-in</TableHead>
                      <TableHead>Độ khớp AI</TableHead>
                      <TableHead className="text-right">Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {attendances.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell className="whitespace-nowrap font-medium tabular-nums">
                          {record.date}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums">
                          {formatTime(record.checkedInAt, timeZone)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {(record.confidence * 100).toFixed(1)}%
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="success">Có mặt</Badge>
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

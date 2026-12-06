"use client";

import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Info,
  MonitorSmartphone,
  ScanFace,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { extractFaceInBrowser, FaceAiError } from "@/lib/browser-face-ai";
import { playCheckInChime } from "@/lib/sound";
import { cn } from "@/lib/utils";
import { WebcamCapture } from "./WebcamCapture";

const faceLoginResultSchema = z.object({
  student: z.object({
    id: z.string(),
    studentCode: z.string(),
    fullName: z.string().nullable(),
  }),
  attendance: z.object({
    date: z.string(),
    checkedInAt: z.string(),
    confidence: z.number(),
  }),
  alreadyCheckedIn: z.boolean(),
  similarity: z.number(),
});

const errorBodySchema = z.object({
  error: z.string(),
});

type FaceLoginResult = z.infer<typeof faceLoginResultSchema>;
type ScanMode = "kiosk" | "login";

type LiveFeedItem = {
  key: string;
  studentCode: string;
  fullName: string | null;
  checkedInAt: string;
  similarity: number;
  alreadyCheckedIn: boolean;
};

function LiveSchoolClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!now) {
    return (
      <div className="h-12 w-44 animate-pulse rounded-xl bg-secondary" aria-hidden="true" />
    );
  }

  const timeText = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);

  const dateText = new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(now);

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-2.5 shadow-xs">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
        <Clock className="h-4 w-4" />
      </div>
      <div className="leading-tight">
        <div className="text-lg font-bold tracking-tight text-foreground tabular-nums">
          {timeText}
        </div>
        <div className="text-xs capitalize text-muted-foreground">{dateText}</div>
      </div>
    </div>
  );
}

function formatShortTime(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

export function FaceLoginPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<ScanMode>("kiosk");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [kioskHint, setKioskHint] = useState<string>(
    "Đang chờ học sinh nhìn vào camera để tự động điểm danh...",
  );
  const [error, setError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<FaceLoginResult | null>(null);
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>([]);

  const lastChimeRef = useRef<{ studentId: string; at: number } | null>(null);

  const handleCapture = useCallback(
    async (frames: string[]) => {
      const image = frames[0];
      if (!image) return;

      setBusy(true);
      if (mode === "login") {
        setError(null);
        setLastSuccess(null);
      }

      try {
        const extracted = await extractFaceInBrowser(
          [image],
          mode === "login"
            ? setStatusMessage
            : (msg) => {
                if (msg.includes("tải mô hình")) setStatusMessage(msg);
              },
        );
        setStatusMessage(mode === "login" ? "Đang so khớp khuôn mặt và điểm danh..." : null);

        const response = await fetch("/api/auth/face-login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            embedding: extracted.embedding,
            mode,
          }),
        });

        const data: unknown = await response.json();
        if (!response.ok) {
          const parsedError = errorBodySchema.safeParse(data);
          const msg = parsedError.success
            ? parsedError.data.error
            : "Không nhận diện được khuôn mặt trong danh sách lớp.";
          setError(msg);
          if (mode === "kiosk") {
            setKioskHint("Chưa khớp hồ sơ học sinh — hãy đứng gần hơn hoặc đăng ký mới.");
          }
          return;
        }

        const parsed = faceLoginResultSchema.safeParse(data);
        if (!parsed.success) {
          if (mode === "login") {
            router.push("/dashboard");
            router.refresh();
          }
          return;
        }

        const result = parsed.data;
        setError(null);
        setLastSuccess(result);

        const nowMs = Date.now();
        const recentlyGreeted =
          lastChimeRef.current?.studentId === result.student.id &&
          nowMs - lastChimeRef.current.at < 5000;

        if (!recentlyGreeted) {
          lastChimeRef.current = { studentId: result.student.id, at: nowMs };
          if (soundEnabled) {
            playCheckInChime();
          }
          setLiveFeed((prev) => {
            const next: LiveFeedItem = {
              key: `${result.student.id}-${nowMs}`,
              studentCode: result.student.studentCode,
              fullName: result.student.fullName,
              checkedInAt: result.attendance.checkedInAt,
              similarity: result.similarity,
              alreadyCheckedIn: result.alreadyCheckedIn,
            };
            return [next, ...prev.filter((item) => item.studentCode !== next.studentCode)].slice(
              0,
              8,
            );
          });
        }

        if (mode === "kiosk") {
          setKioskHint(
            `Đã xác nhận ${result.student.fullName ?? result.student.studentCode}. Mời học sinh tiếp theo!`,
          );
        } else {
          setTimeout(() => {
            router.push("/dashboard");
            router.refresh();
          }, 750);
        }
      } catch (err) {
        if (mode === "kiosk" && err instanceof FaceAiError && err.code === "NO_FACE_DETECTED") {
          setError(null);
          setKioskHint("Đang chờ học sinh nhìn vào camera trước cửa lớp...");
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Lỗi khi gọi hệ thống nhận diện. Vui lòng thử lại.",
        );
      } finally {
        setBusy(false);
        setStatusMessage(null);
      }
    },
    [mode, router, soundEnabled],
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">
              <Sparkles className="h-3 w-3" />
              Trường THPT Cần Đước
            </Badge>
            <Badge variant="outline">Phạm vi lớp học • ONNX AI</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Điểm danh học sinh bằng khuôn mặt
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Học sinh chỉ cần nhìn vào camera trước lớp để AI nhận diện và tự động ghi nhận điểm
            danh — nhanh gọn, không cần thẻ từ hay mật khẩu.
          </p>
        </div>
        <LiveSchoolClock />
      </section>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Camera & Scanner Card */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ScanFace className="h-5 w-5 text-primary" />
                  Trạm quét khuôn mặt
                </CardTitle>
                <CardDescription className="mt-1">
                  Chọn chế độ Kiosk cửa lớp (tự quét liên tục) hoặc đăng nhập cá nhân.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSoundEnabled((v) => !v)}
                title={soundEnabled ? "Tắt âm báo" : "Bật âm báo"}
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-xs">Âm báo bật</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-4 w-4 text-muted-foreground" />
                    <span className="text-xs">Đã tắt tiếng</span>
                  </>
                )}
              </Button>
            </div>

            {/* Segmented Mode Tabs */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-secondary/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("kiosk");
                  setError(null);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer",
                  mode === "kiosk"
                    ? "bg-white text-foreground shadow-xs ring-1 ring-black/5"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <MonitorSmartphone className="h-4 w-4 text-emerald-600" />
                Kiosk cửa lớp (Tự động)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer",
                  mode === "login"
                    ? "bg-white text-foreground shadow-xs ring-1 ring-black/5"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <UserCheck className="h-4 w-4 text-blue-600" />
                Đăng nhập khuôn mặt
              </button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {!cameraOpen ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-secondary/35 px-6 py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-200/80">
                  <ScanFace className="h-8 w-8" />
                </div>
                <h2 className="mt-4 text-base font-semibold text-foreground">
                  {mode === "kiosk"
                    ? "Sẵn sàng mở trạm Kiosk điểm danh không chạm"
                    : "Sẵn sàng đăng nhập bằng khuôn mặt"}
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                  {mode === "kiosk"
                    ? "Sau khi bật, học sinh chỉ cần đứng trước camera 1 giây — AI tự nhận diện, phát tiếng bíp và điểm danh ngay."
                    : "Quét khuôn mặt 1 lần để vào trang hồ sơ học sinh và tự động điểm danh hôm nay."}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    size="lg"
                    variant={mode === "kiosk" ? "success" : "default"}
                    onClick={() => {
                      setError(null);
                      setLastSuccess(null);
                      setCameraOpen(true);
                    }}
                  >
                    <ScanFace className="h-4 w-4" />
                    {mode === "kiosk" ? "Bật Kiosk điểm danh tự động" : "Mở camera đăng nhập"}
                  </Button>
                  <Link href="/register">
                    <Button type="button" size="lg" variant="outline">
                      <UserPlus className="h-4 w-4" />
                      Đăng ký học sinh
                    </Button>
                  </Link>
                  <Link href="/docs">
                    <Button type="button" size="lg" variant="ghost">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      Hướng dẫn sử dụng
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <WebcamCapture
                  actionLabel="Quét khuôn mặt & Điểm danh"
                  frameCount={1}
                  busy={busy}
                  autoScan={mode === "kiosk"}
                  autoScanIntervalMs={2000}
                  statusPill={
                    statusMessage
                      ? "Đang nạp AI..."
                      : mode === "kiosk"
                        ? "Tự động mỗi 2s"
                        : "Chế độ cá nhân"
                  }
                  onCapture={handleCapture}
                />

                {statusMessage && (
                  <Alert variant="info">
                    <Info className="h-4 w-4" />
                    <div>
                      <AlertTitle>Đang xử lý AI</AlertTitle>
                      <AlertDescription>{statusMessage}</AlertDescription>
                    </div>
                  </Alert>
                )}

                {lastSuccess && (
                  <Alert variant="success">
                    <CheckCircle2 className="h-4 w-4" />
                    <div className="w-full">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <AlertTitle>
                          Chào mừng {lastSuccess.student.fullName ?? lastSuccess.student.studentCode}
                        </AlertTitle>
                        <Badge variant="success" className="tabular-nums">
                          Khớp {(lastSuccess.similarity * 100).toFixed(1)}%
                        </Badge>
                      </div>
                      <AlertDescription className="mt-1">
                        Mã số: <strong>{lastSuccess.student.studentCode}</strong> •{" "}
                        {lastSuccess.alreadyCheckedIn
                          ? "Đã ghi nhận điểm danh trước đó trong hôm nay."
                          : `Điểm danh thành công lúc ${formatShortTime(lastSuccess.attendance.checkedInAt)}.`}
                      </AlertDescription>
                    </div>
                  </Alert>
                )}

                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <div>
                      <AlertTitle>Chưa nhận diện được</AlertTitle>
                      <AlertDescription>{error}</AlertDescription>
                    </div>
                  </Alert>
                )}

                {mode === "kiosk" && !error && !statusMessage && (
                  <p className="text-center text-xs text-muted-foreground">{kioskHint}</p>
                )}

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCameraOpen(false);
                      setError(null);
                    }}
                  >
                    Tắt camera
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Live Check-in Feed + Quick Actions */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Vừa điểm danh trực tiếp</CardTitle>
                <Badge variant="secondary" className="tabular-nums">
                  {liveFeed.length} lượt
                </Badge>
              </div>
              <CardDescription>
                Danh sách học sinh vừa quét thành công trong phiên hiện tại.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {liveFeed.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-secondary/35 px-4 py-8 text-center text-xs text-muted-foreground">
                  Chưa có học sinh nào quét trong phiên này. Bật camera để bắt đầu điểm danh.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {liveFeed.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-secondary/30 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-foreground">
                          {item.fullName ?? item.studentCode}
                        </div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          {item.studentCode} • {formatShortTime(item.checkedInAt)}
                        </div>
                      </div>
                      <Badge variant="success" className="shrink-0 tabular-nums">
                        {(item.similarity * 100).toFixed(0)}%
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Lối tắt &amp; Hướng dẫn nhanh</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/register" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <UserPlus className="h-4 w-4 text-blue-600" />
                    Đăng ký mới
                  </Button>
                </Link>
                <Link href="/admin" className="block">
                  <Button variant="outline" className="w-full justify-start">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    Giáo viên / Admin
                  </Button>
                </Link>
                <Link href="/docs" className="col-span-2 block">
                  <Button variant="secondary" className="w-full justify-start">
                    <BookOpen className="h-4 w-4 text-indigo-600" />
                    Xem hướng dẫn sử dụng chi tiết (/docs)
                  </Button>
                </Link>
              </div>

              <div className="space-y-2 rounded-xl border border-border/80 bg-secondary/40 p-3.5 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">Mẹo quét chính xác nhất tại lớp:</p>
                <ul className="list-disc space-y-1 pl-4">
                  <li>Đặt khuôn mặt gọn vào giữa khung ngắm, tránh ngược sáng cửa sổ.</li>
                  <li>Nếu lớp dùng camera USB rời, chọn đúng thiết bị ở thanh phía trên camera.</li>
                  <li>Nhấn phím <kbd className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-foreground ring-1 ring-border">F11</kbd> để chạy toàn màn hình như máy Kiosk cửa lớp.</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

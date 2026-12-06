"use client";

import { AlertCircle, ArrowLeft, CheckCircle2, Info, Sparkles, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { extractFaceInBrowser } from "@/lib/browser-face-ai";
import { WebcamCapture } from "./WebcamCapture";

const errorBodySchema = z.object({
  error: z.string(),
});

export function RegisterForm() {
  const router = useRouter();
  const [studentCode, setStudentCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const trimmedCode = studentCode.trim();
  const isCodeReady = trimmedCode.length >= 2;

  const handleCapture = async (frames: string[]) => {
    if (!isCodeReady) {
      setError("Vui lòng nhập mã số học sinh (ít nhất 2 ký tự) trước khi quét mặt.");
      return;
    }

    setBusy(true);
    setError(null);
    setStatusMessage(null);

    try {
      const extracted = await extractFaceInBrowser(frames, setStatusMessage);
      setStatusMessage("Đang lưu hồ sơ khuôn mặt vào cơ sở dữ liệu lớp...");

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentCode: trimmedCode,
          fullName: fullName.trim() || undefined,
          embedding: extracted.embedding,
          confidence: extracted.confidence,
        }),
      });

      const data: unknown = await response.json();
      if (!response.ok) {
        const parsedError = errorBodySchema.safeParse(data);
        setError(parsedError.success ? parsedError.data.error : "Đăng ký thất bại.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Đăng ký khuôn mặt thất bại. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="info" className="mb-2">
            <Sparkles className="h-3 w-3" />
            Trường THPT Cần Đước • Ghi danh khuôn mặt
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Đăng ký hồ sơ học sinh mới
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Chỉ cần nhập mã số học sinh và quét khuôn mặt một lần duy nhất — không cần tạo mật
            khẩu.
          </p>
        </div>
        <Link href="/">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang điểm danh
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Form & Steps */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <UserPlus className="h-4 w-4 text-primary" />
              Thông tin học sinh
            </CardTitle>
            <CardDescription>
              Mã số học sinh sẽ được tự động chuẩn hóa viết hoa (ví dụ: 12A1-01).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="studentCode" className="text-sm font-medium text-foreground">
                  Mã số học sinh <span className="text-rose-600">*</span>
                </label>
                <Input
                  id="studentCode"
                  type="text"
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  placeholder="Ví dụ: 12A1-01 hoặc HS001"
                  autoComplete="off"
                  className="uppercase placeholder:normal-case"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="fullName" className="text-sm font-medium text-foreground">
                  Họ và tên{" "}
                  <span className="text-xs font-normal text-muted-foreground">(Tuỳ chọn)</span>
                </label>
                <Input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Minh Duy"
                />
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-border/80 bg-secondary/40 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Quy trình 3 bước
              </p>
              <ol className="space-y-2 text-xs leading-relaxed text-foreground/90">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    className={
                      isCodeReady
                        ? "mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                        : "mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50"
                    }
                  />
                  <span>Nhập mã số học sinh (bắt buộc)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                  <span>Nhìn thẳng vào camera — AI lấy trung bình 3 ảnh liên tiếp</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" />
                  <span>Lưu vector khuôn mặt (không lưu ảnh thô) &amp; sẵn sàng điểm danh</span>
                </li>
              </ol>
            </div>

            {statusMessage && (
              <Alert variant="info">
                <Info className="h-4 w-4" />
                <AlertDescription>{statusMessage}</AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <div>
                  <AlertTitle>Không thể đăng ký</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </div>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Right: Camera Capture */}
        <Card className="lg:col-span-7">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Quét khuôn mặt đăng ký (3 mẫu)</CardTitle>
            <CardDescription>
              Giữ đầu thẳng, ánh sáng đều và đảm bảo chỉ có một mình bạn trong khung hình.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WebcamCapture
              actionLabel={
                isCodeReady
                  ? `Quét 3 mẫu & Đăng ký (${trimmedCode.toUpperCase()})`
                  : "Nhập mã số HS để bắt đầu quét"
              }
              frameCount={3}
              disabled={!isCodeReady}
              busy={busy}
              statusPill="Chụp 3 mẫu AI"
              onCapture={handleCapture}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

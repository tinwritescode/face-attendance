"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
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

  const handleCapture = async (frames: string[]) => {
    if (!trimmedCode) {
      setError("Vui lòng nhập mã số học sinh trước khi quét mặt.");
      return;
    }

    setBusy(true);
    setError(null);
    setStatusMessage(null);

    try {
      const extracted = await extractFaceInBrowser(frames, setStatusMessage);
      setStatusMessage("Đang lưu hồ sơ vào Cloudflare D1...");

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
      setError(err instanceof Error ? err.message : "Đăng ký khuôn mặt thất bại. Vui lòng thử lại.");
    } finally {
      setBusy(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-slate-900">Đăng ký học sinh</h1>
          <p className="text-sm text-slate-600">
            Chỉ cần nhập mã số học sinh và quét khuôn mặt — không cần tạo mật khẩu.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label htmlFor="studentCode" className="block text-sm font-medium text-slate-700">
              Mã số học sinh <span className="text-rose-600">*</span>
            </label>
            <input
              id="studentCode"
              type="text"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              placeholder="Ví dụ: HS2026001"
              autoComplete="off"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
              Họ và tên <span className="text-xs font-normal text-slate-400">(Tuỳ chọn)</span>
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Văn An"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Hệ thống sẽ chụp nhanh 3 khung hình liên tiếp để tăng độ chính xác nhận diện. Hãy nhìn
            thẳng vào camera đủ sáng.
          </p>
          <WebcamCapture
            actionLabel="Quét khuôn mặt & Đăng ký"
            frameCount={3}
            disabled={trimmedCode.length < 2}
            busy={busy}
            onCapture={handleCapture}
          />
        </div>

        {statusMessage && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <p className="text-center text-sm text-slate-500">
          Đã đăng ký khuôn mặt rồi?{" "}
          <Link href="/" className="font-medium text-indigo-600 hover:underline">
            Về trang chủ đăng nhập khuôn mặt
          </Link>
        </p>
      </section>
    </div>
  );
}

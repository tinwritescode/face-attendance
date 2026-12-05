"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { extractFaceInBrowser } from "@/lib/browser-face-ai";
import { WebcamCapture } from "./WebcamCapture";

const faceLoginResultSchema = z.object({
  student: z.object({
    studentCode: z.string(),
    fullName: z.string().nullable(),
  }),
  alreadyCheckedIn: z.boolean(),
  similarity: z.number(),
});

const errorBodySchema = z.object({
  error: z.string(),
});

type FaceLoginResult = z.infer<typeof faceLoginResultSchema>;

export function FaceLoginPanel() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<FaceLoginResult | null>(null);

  const handleCapture = async (frames: string[]) => {
    const image = frames[0];
    if (!image) return;

    setBusy(true);
    setError(null);
    setSuccess(null);
    setStatusMessage(null);

    try {
      const extracted = await extractFaceInBrowser([image], setStatusMessage);
      setStatusMessage("Đang so khớp khuôn mặt và điểm danh...");

      const response = await fetch("/api/auth/face-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ embedding: extracted.embedding }),
      });

      const data: unknown = await response.json();
      if (!response.ok) {
        const parsedError = errorBodySchema.safeParse(data);
        setError(parsedError.success ? parsedError.data.error : "Đăng nhập khuôn mặt thất bại.");
        return;
      }

      const parsed = faceLoginResultSchema.safeParse(data);
      if (parsed.success) {
        setSuccess(parsed.data);
        setTimeout(() => {
          router.push("/dashboard");
          router.refresh();
        }, 700);
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Lỗi khi gọi hệ thống nhận diện. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Điểm danh bằng khuôn mặt</h1>
          <p className="text-sm text-slate-600">
            Quét khuôn mặt qua camera để đăng nhập và tự động ghi nhận điểm danh hôm nay.
          </p>
        </div>

        {!scanning ? (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setScanning(true);
              }}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 text-base font-semibold text-white transition hover:bg-indigo-700"
            >
              Đăng nhập khuôn mặt
            </button>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/register"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Đăng ký học sinh mới
              </Link>
              <Link
                href="/admin"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Trang Admin
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <WebcamCapture
              actionLabel="Quét khuôn mặt & Điểm danh"
              frameCount={1}
              busy={busy}
              onCapture={handleCapture}
            />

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

            {success && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                Xin chào <strong>{success.student.fullName ?? success.student.studentCode}</strong>{" "}
                ({success.student.studentCode}) — độ khớp{" "}
                <strong>{(success.similarity * 100).toFixed(1)}%</strong>.{" "}
                {success.alreadyCheckedIn
                  ? "Bạn đã điểm danh hôm nay trước đó."
                  : "Đã điểm danh hôm nay thành công!"}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setScanning(false);
                setError(null);
              }}
              className="w-full rounded-lg py-2 text-sm font-medium text-slate-500 hover:text-slate-800"
            >
              Đóng camera
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type WebcamCaptureProps = {
  actionLabel: string;
  frameCount?: number;
  disabled?: boolean;
  busy?: boolean;
  onCapture: (frames: string[]) => Promise<void> | void;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function WebcamCapture({
  actionLabel,
  frameCount = 1,
  disabled = false,
  busy = false,
  onCapture,
}: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraState, setCameraState] = useState<"starting" | "ready" | "error">("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturingStep, setCapturingStep] = useState<number | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraState("starting");
    setCameraError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraState("error");
      setCameraError("Trình duyệt không hỗ trợ truy cập camera (cần HTTPS hoặc localhost).");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraState("ready");
    } catch {
      setCameraState("error");
      setCameraError("Không thể mở camera. Vui lòng cấp quyền truy cập camera rồi thử lại.");
    }
  }, [stopCamera]);

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const grabFrame = (): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }
    const maxWidth = 640;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.88);
  };

  const handleCaptureClick = async () => {
    if (cameraState !== "ready" || disabled || busy || capturingStep !== null) return;

    const frames: string[] = [];
    for (let i = 0; i < frameCount; i++) {
      setCapturingStep(i + 1);
      const frame = grabFrame();
      if (frame) {
        frames.push(frame);
      }
      if (i + 1 < frameCount) {
        await sleep(250);
      }
    }
    setCapturingStep(null);

    if (frames.length > 0) {
      await onCapture(frames);
    }
  };

  const isWorking = busy || capturingStep !== null;

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
        <video
          ref={videoRef}
          playsInline
          muted
          className="h-full w-full -scale-x-100 object-cover"
        />

        {cameraState === "ready" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-56 w-44 rounded-full border-2 border-dashed border-white/75 shadow-[0_0_0_9999px_rgba(15,23,42,0.28)]" />
          </div>
        )}

        {cameraState === "starting" && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-sm text-white">
            Đang khởi động camera...
          </div>
        )}

        {cameraState === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/90 p-6 text-center text-sm text-white">
            <p>{cameraError}</p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="rounded-lg bg-white px-4 py-2 font-medium text-slate-900 hover:bg-slate-100"
            >
              Thử mở lại camera
            </button>
          </div>
        )}

        {capturingStep !== null && frameCount > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-medium text-white">
            Đang quét mẫu {capturingStep}/{frameCount}...
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={cameraState !== "ready" || disabled || isWorking}
        onClick={() => void handleCaptureClick()}
        className="w-full rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isWorking ? "AI đang quét khuôn mặt..." : actionLabel}
      </button>
    </div>
  );
}

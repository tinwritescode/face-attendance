"use client";

import { Camera, Loader2, RefreshCw, VideoOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type WebcamCaptureProps = {
  actionLabel: string;
  frameCount?: number;
  disabled?: boolean;
  busy?: boolean;
  autoScan?: boolean;
  autoScanIntervalMs?: number;
  statusPill?: string;
  onCapture: (frames: string[]) => Promise<void> | void;
};

type CameraDevice = {
  deviceId: string;
  label: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function WebcamCapture({
  actionLabel,
  frameCount = 1,
  disabled = false,
  busy = false,
  autoScan = false,
  autoScanIntervalMs = 2200,
  statusPill,
  onCapture,
}: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const busyRef = useRef(false);
  const onCaptureRef = useRef(onCapture);

  const [cameraState, setCameraState] = useState<"starting" | "ready" | "error">("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturingStep, setCapturingStep] = useState<number | null>(null);
  const [devices, setDevices] = useState<CameraDevice[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  onCaptureRef.current = onCapture;
  busyRef.current = busy || capturingStep !== null;

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const all = await navigator.mediaDevices.enumerateDevices();
      const cams = all
        .filter((d) => d.kind === "videoinput")
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1}`,
        }));
      setDevices(cams);
    } catch {
      // Ignore device enumeration errors if blocked.
    }
  }, []);

  const startCamera = useCallback(
    async (deviceId?: string) => {
      stopCamera();
      setCameraState("starting");
      setCameraError(null);

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState("error");
        setCameraError("Trình duyệt không hỗ trợ truy cập camera (cần HTTPS hoặc localhost).");
        return;
      }

      try {
        const videoConstraint: MediaTrackConstraints = deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
          : { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: false,
        });
        streamRef.current = stream;

        const activeTrack = stream.getVideoTracks()[0];
        const activeId = activeTrack?.getSettings().deviceId;
        if (activeId) {
          setSelectedDeviceId(activeId);
        }

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraState("ready");
        void refreshDevices();
      } catch {
        setCameraState("error");
        setCameraError(
          "Không thể mở camera. Hãy kiểm tra quyền truy cập camera trên trình duyệt hoặc cắm lại camera USB.",
        );
      }
    },
    [refreshDevices, stopCamera],
  );

  useEffect(() => {
    void startCamera();
    return () => {
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const grabFrame = useCallback((): string | null => {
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
  }, []);

  useEffect(() => {
    if (!autoScan || cameraState !== "ready" || disabled) return;

    const timer = window.setInterval(() => {
      if (busyRef.current) return;
      const frame = grabFrame();
      if (frame) {
        void onCaptureRef.current([frame]);
      }
    }, autoScanIntervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [autoScan, autoScanIntervalMs, cameraState, disabled, grabFrame]);

  const handleCaptureClick = async () => {
    if (cameraState !== "ready" || disabled || busyRef.current) return;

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
    <div className="space-y-3.5">
      {devices.length > 1 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <Camera className="h-3.5 w-3.5 text-primary" />
            <span>Nguồn camera</span>
          </div>
          <select
            aria-label="Chọn camera"
            value={selectedDeviceId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedDeviceId(nextId);
              void startCamera(nextId);
            }}
            className="min-h-10 max-w-[185px] truncate rounded-lg border border-input bg-card px-2.5 py-1.5 text-base font-medium text-foreground outline-none focus:border-ring sm:min-h-0 sm:max-w-[240px] sm:py-1 sm:text-xs"
          >
            {devices.map((cam) => (
              <option key={cam.deviceId} value={cam.deviceId}>
                {cam.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-zinc-800/15 bg-zinc-950 shadow-inner">
        <video
          ref={videoRef}
          playsInline
          muted
          className="h-full w-full -scale-x-100 object-cover"
        />

        {cameraState === "ready" && (
          <>
            {/* Top HUD bar */}
            <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    autoScan ? "animate-pulse bg-emerald-400" : "bg-blue-400",
                  )}
                />
                <span>{autoScan ? "Kiosk tự động quét" : "Camera trực tiếp"}</span>
              </div>
              {statusPill && (
                <div className="truncate whitespace-nowrap rounded-full bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-zinc-100 backdrop-blur-md">
                  {statusPill}
                </div>
              )}
            </div>

            {/* Face framing guide */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center pt-5 sm:pt-0">
              <div className="relative h-40 w-32 sm:h-56 sm:w-44">
                <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-2xl border-l-2 border-t-2 border-white/90" />
                <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-2xl border-r-2 border-t-2 border-white/90" />
                <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-2xl border-b-2 border-l-2 border-white/90" />
                <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-2xl border-b-2 border-r-2 border-white/90" />

                {(isWorking || autoScan) && (
                  <div className="animate-scan-beam absolute inset-x-2 top-0 h-0.5 rounded-full bg-gradient-to-r from-transparent via-blue-400 to-transparent shadow-[0_0_12px_rgba(96,165,250,0.9)]" />
                )}
              </div>
            </div>
          </>
        )}

        {cameraState === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950/85 text-sm text-zinc-200">
            <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
            <span>Đang khởi động camera...</span>
          </div>
        )}

        {cameraState === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-zinc-950/92 p-6 text-center text-sm text-zinc-200">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-800 text-zinc-300">
              <VideoOff className="h-5 w-5" />
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-300">{cameraError}</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void startCamera(selectedDeviceId || undefined)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử mở lại camera
            </Button>
          </div>
        )}

        {capturingStep !== null && frameCount > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-zinc-950/85 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md">
            Đang lấy mẫu khuôn mặt {capturingStep}/{frameCount}...
          </div>
        )}
      </div>

      {!autoScan && (
        <Button
          type="button"
          size="lg"
          disabled={cameraState !== "ready" || disabled || isWorking}
          onClick={() => void handleCaptureClick()}
          className="w-full"
        >
          {isWorking ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              AI đang xử lý khuôn mặt...
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" />
              {actionLabel}
            </>
          )}
        </Button>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import type { ReactNode } from "react";
import { LiquidGlassBoot } from "@/components/LiquidGlassBoot";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  title: "THPT Cần Đước — Hệ thống Điểm danh Khuôn mặt AI",
  description:
    "Hệ thống đăng ký, nhận diện khuôn mặt AI và điểm danh học sinh Trường Trung học Phổ thông Cần Đước — Thực hiện bởi Duy.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="relative flex min-h-screen flex-col overflow-x-clip antialiased">
        <LiquidGlassBoot />
        <div aria-hidden="true" className="liquid-backdrop pointer-events-none fixed inset-0 -z-20" />
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-white/60 bg-white/55 py-5 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1.5 px-4 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
            <p className="font-medium text-foreground/85">
              Trường THPT Cần Đước • Điểm danh Khuôn mặt AI
            </p>
            <p>
              Phát triển bởi <strong className="font-semibold text-foreground">Duy</strong> • Liquid
              Glass, ONNX AI &amp; Cloudflare D1
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

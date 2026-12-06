"use client";

import { BookOpen, GraduationCap, ScanFace, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Điểm danh", icon: ScanFace },
  { href: "/register", label: "Đăng ký HS", icon: UserPlus },
  { href: "/admin", label: "Quản trị", icon: ShieldCheck },
  { href: "/docs", label: "Hướng dẫn", icon: BookOpen },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 text-white shadow-sm ring-1 ring-blue-900/10 transition group-hover:scale-[1.02]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-tight text-foreground sm:text-base">
              THPT Cần Đước
            </div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Hệ thống Điểm danh Khuôn mặt AI
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 rounded-xl border border-border/80 bg-secondary/60 p-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all sm:text-sm",
                  active
                    ? "bg-white text-foreground shadow-xs ring-1 ring-black/5"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

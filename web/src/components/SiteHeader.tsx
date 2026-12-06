"use client";

import { BookOpen, GraduationCap, ScanFace, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Điểm danh", mobileLabel: "Điểm danh", icon: ScanFace },
  { href: "/register", label: "Đăng ký HS", mobileLabel: "Đăng ký", icon: UserPlus },
  { href: "/admin", label: "Quản trị", mobileLabel: "Quản trị", icon: ShieldCheck },
  { href: "/docs", label: "Hướng dẫn", mobileLabel: "Hướng dẫn", icon: BookOpen },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" || pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/92 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Row: Brand + Desktop Nav */}
        <div className="flex h-14 items-center justify-between gap-3 md:h-16">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-indigo-800 text-white shadow-sm ring-1 ring-blue-900/10 transition group-hover:scale-[1.02] md:h-10 md:w-10">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                THPT Cần Đước
              </div>
              <div className="truncate text-[11px] font-medium text-muted-foreground">
                Điểm danh Khuôn mặt AI
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 rounded-xl border border-border/80 bg-secondary/60 p-1 md:flex"
          >
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all",
                    active
                      ? "bg-white text-foreground shadow-xs ring-1 ring-black/5"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Mobile subtle AI status pill */}
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 md:hidden">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            AI Sẵn sàng
          </span>
        </div>

        {/* Mobile 4-Column Tab Bar (Zero overflow, >= 44px touch targets) */}
        <nav
          aria-label="Điều hướng di động"
          className="grid grid-cols-4 gap-1 border-t border-border/60 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map(({ href, mobileLabel, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium transition-all",
                  active
                    ? "bg-blue-50 font-semibold text-blue-700 ring-1 ring-blue-200/80"
                    : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{mobileLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

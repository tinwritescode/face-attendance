"use client";

import { BookOpen, GraduationCap, ScanFace, ShieldCheck, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { GlassBadge, GlassTabs } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

type NavRoute = "/" | "/register" | "/admin" | "/docs";

const NAV_ITEMS: readonly {
  href: NavRoute;
  label: string;
  mobileLabel: string;
  icon: typeof ScanFace;
}[] = [
  { href: "/", label: "Điểm danh", mobileLabel: "Điểm danh", icon: ScanFace },
  { href: "/register", label: "Đăng ký HS", mobileLabel: "Đăng ký", icon: UserPlus },
  { href: "/admin", label: "Quản trị", mobileLabel: "Quản trị", icon: ShieldCheck },
  { href: "/docs", label: "Hướng dẫn", mobileLabel: "Hướng dẫn", icon: BookOpen },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const activeRoute: NavRoute =
    pathname.startsWith("/register")
      ? "/register"
      : pathname.startsWith("/admin")
        ? "/admin"
        : pathname.startsWith("/docs")
          ? "/docs"
          : "/";

  return (
    <header className="sticky top-0 z-40 border-b border-white/65 bg-white/68 shadow-[0_6px_28px_rgba(15,23,42,0.05)] backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Top Row: Brand + Desktop GlassTabs Nav */}
        <div className="flex h-14 items-center justify-between gap-3 md:h-16">
          <Link href="/" className="group flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-[0_4px_14px_rgba(37,99,235,0.35)] ring-1 ring-white/40 transition group-hover:scale-[1.03] md:h-10 md:w-10">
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

          {/* Desktop Liquid Glass Travelling Lens Tabs */}
          <nav aria-label="Điều hướng chính" className="hidden md:block">
            <GlassTabs<NavRoute>
              aria-label="Điều hướng chính"
              size="lg"
              value={activeRoute}
              onValueChange={(next) => {
                if (next !== activeRoute) {
                  router.push(next);
                }
              }}
              highlightClassName="bg-white/95 shadow-xs"
              className="border border-white/75 bg-white/45 backdrop-blur-md"
              options={NAV_ITEMS.map(({ href, label, icon: Icon }) => ({
                value: href,
                label,
                icon: <Icon className="h-4 w-4" />,
              }))}
            />
          </nav>

          {/* Mobile Liquid Glass Flowing Badge */}
          <div className="shrink-0 md:hidden">
            <GlassBadge
              speed={0.3}
              tint={0.85}
              className="w-20 bg-emerald-600 text-[11px] text-white"
            >
              AI Live
            </GlassBadge>
          </div>
        </div>

        {/* Mobile 4-Column Frosted Tab Bar (Zero overflow, >= 44px touch targets) */}
        <nav
          aria-label="Điều hướng di động"
          className="grid grid-cols-4 gap-1 border-t border-white/55 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map(({ href, mobileLabel, icon: Icon }) => {
            const active = activeRoute === href;
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-all",
                  active
                    ? "bg-white/85 font-semibold text-blue-700 shadow-xs ring-1 ring-blue-200/80"
                    : "text-muted-foreground hover:bg-white/55 hover:text-foreground",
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

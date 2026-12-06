import type * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, type, ...props }: InputProps) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-white/80 bg-white/75 px-3.5 py-2 text-base text-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)] ring-1 ring-slate-900/8 backdrop-blur-md transition-all placeholder:text-muted-foreground focus-visible:border-blue-400 focus-visible:bg-white/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium backdrop-blur-md transition-colors",
  {
    variants: {
      variant: {
        default: "border-blue-500/30 bg-blue-600/90 text-white",
        secondary: "border-white/70 bg-white/60 text-foreground/85",
        outline: "border-white/80 bg-white/55 text-foreground",
        success: "border-emerald-300/70 bg-emerald-500/15 text-emerald-800",
        warning: "border-amber-300/70 bg-amber-500/15 text-amber-900",
        destructive: "border-rose-300/70 bg-rose-500/15 text-rose-800",
        info: "border-blue-300/70 bg-blue-500/15 text-blue-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}

"use client";

import { GlassButton, type GlassButtonProps, type GlassMaterial } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "destructive" | "outline" | "secondary" | "ghost" | "success";
type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps extends Omit<GlassButtonProps, "size" | "material"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CONFIG: Record<
  ButtonVariant,
  { material: GlassMaterial; tint?: number; pull?: boolean; classes: string }
> = {
  default: {
    material: "tinted",
    classes: "bg-blue-600 text-white hover:bg-blue-700",
  },
  success: {
    material: "tinted",
    classes: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
  destructive: {
    material: "tinted",
    classes: "bg-rose-600 text-white hover:bg-rose-700",
  },
  outline: {
    material: "clear",
    tint: 0.68,
    classes: "border border-white/80 bg-white/65 text-foreground",
  },
  secondary: {
    material: "clear",
    tint: 0.56,
    classes: "border border-white/70 bg-white/55 text-foreground",
  },
  ghost: {
    material: "clear",
    tint: 0.35,
    pull: false,
    classes: "border-transparent bg-white/25 text-foreground shadow-none",
  },
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: "h-auto min-h-10 px-4! py-2 text-sm!",
  sm: "h-auto min-h-10 px-3.5! py-1.5 text-xs! sm:min-h-9",
  lg: "h-auto min-h-11 px-5! py-2.5 text-sm! sm:px-6!",
  icon: "h-10 w-10 p-0! px-0! sm:h-9 sm:w-9",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  tint,
  pull,
  children,
  ...props
}: ButtonProps) {
  const cfg = VARIANT_CONFIG[variant];

  return (
    <GlassButton
      type={type}
      material={cfg.material}
      tint={tint ?? cfg.tint}
      pull={pull ?? cfg.pull ?? true}
      size={size === "lg" ? "lg" : size === "sm" ? "sm" : "md"}
      className={cn(
        "max-w-full rounded-full font-semibold",
        cfg.classes,
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    >
      {children}
    </GlassButton>
  );
}

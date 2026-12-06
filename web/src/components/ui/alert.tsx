import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-sm backdrop-blur-md [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-white/75 bg-white/65 text-foreground",
        info: "border-blue-300/65 bg-blue-50/75 text-blue-950 [&>svg]:text-blue-600",
        success: "border-emerald-300/65 bg-emerald-50/80 text-emerald-950 [&>svg]:text-emerald-600",
        warning: "border-amber-300/65 bg-amber-50/80 text-amber-950 [&>svg]:text-amber-600",
        destructive: "border-rose-300/65 bg-rose-50/80 text-rose-950 [&>svg]:text-rose-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps) {
  return <div role="alert" className={cn(alertVariants({ variant, className }))} {...props} />;
}

export function AlertTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h5 className={cn("font-semibold leading-snug", className)} {...props} />;
}

export function AlertDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <div className={cn("text-sm leading-relaxed opacity-90", className)} {...props} />;
}

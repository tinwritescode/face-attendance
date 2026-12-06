"use client";

import { useEffect } from "react";
import { GlassStyles, setGlassTempo } from "@/components/liquid-glass";

export function LiquidGlassBoot() {
  useEffect(() => {
    setGlassTempo("quick");
  }, []);

  return <GlassStyles />;
}

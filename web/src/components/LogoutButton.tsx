"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function LogoutButton({
  label = "Đăng xuất",
  compactMobile = false,
}: {
  label?: string;
  compactMobile?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={loading}
      onClick={() => void handleLogout()}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>
        {compactMobile ? (
          <span className="sm:hidden">{loading ? "Thoát..." : "Thoát"}</span>
        ) : null}
        <span className={compactMobile ? "hidden sm:inline" : undefined}>
          {loading ? "Đang thoát..." : label}
        </span>
      </span>
    </Button>
  );
}

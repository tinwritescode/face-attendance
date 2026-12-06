"use client";

import { AlertCircle, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const errorSchema = z.object({ error: z.string() });

export function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data: unknown = await response.json();
      if (!response.ok) {
        const parsed = errorSchema.safeParse(data);
        setError(parsed.success ? parsed.data.error : "Đăng nhập Admin thất bại.");
        return;
      }

      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <Card>
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-200/80">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <Badge variant="outline">Trường THPT Cần Đước</Badge>
            <CardTitle className="pt-1 text-xl">Cổng Quản trị &amp; Giáo viên</CardTitle>
            <CardDescription>
              Đăng nhập để theo dõi chuyên cần theo ngày, xuất danh sách CSV và quản lý học sinh.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-user" className="text-sm font-medium text-foreground">
                Tên đăng nhập
              </label>
              <Input
                id="admin-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="text-sm font-medium text-foreground">
                Mật khẩu
              </label>
              <Input
                id="admin-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị"
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang xác thực...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Đăng nhập quản trị
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

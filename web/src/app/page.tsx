import { redirect } from "next/navigation";
import { FaceLoginPanel } from "@/components/FaceLoginPanel";
import { getSession } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSession();
  if (session?.kind === "student") {
    redirect("/dashboard");
  }
  if (session?.kind === "admin") {
    redirect("/admin");
  }
  return <FaceLoginPanel />;
}

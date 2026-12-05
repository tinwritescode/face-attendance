import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/RegisterForm";
import { getSession } from "@/lib/auth";

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.kind === "student") {
    redirect("/dashboard");
  }
  return <RegisterForm />;
}

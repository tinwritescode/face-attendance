import { AdminAttendanceView } from "@/components/AdminAttendanceView";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { getSession } from "@/lib/auth";
import { formatAttendanceDate } from "@/lib/domain";
import { getStore } from "@/lib/store";

export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.kind !== "admin") {
    return <AdminLoginForm />;
  }

  const today = formatAttendanceDate();
  const store = await getStore();
  const initialData = await store.getAdminAttendanceReport(today);

  return <AdminAttendanceView username={session.username} initialData={initialData} />;
}

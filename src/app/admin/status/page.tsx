import AdminStatusClient from "./AdminStatusClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/status");
  return <AdminStatusClient />;
}

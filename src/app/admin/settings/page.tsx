import AdminSettingsClient from "./AdminSettingsClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/settings");
  return <AdminSettingsClient />;
}

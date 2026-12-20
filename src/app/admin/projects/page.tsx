import AdminProjectsClient from "./AdminProjectsClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/projects");
  return <AdminProjectsClient />;
}

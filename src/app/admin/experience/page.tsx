import AdminExperienceClient from "./AdminExperienceClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/experience");
  return <AdminExperienceClient />;
}

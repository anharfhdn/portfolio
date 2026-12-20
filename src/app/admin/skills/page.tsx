import AdminSkillsClient from "./AdminSkillsClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/skills");
  return <AdminSkillsClient />;
}

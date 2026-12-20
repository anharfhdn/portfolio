import AdminBlogClient from "./AdminBlogClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/blog");
  return <AdminBlogClient />;
}

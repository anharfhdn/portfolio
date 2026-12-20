import AdminClient from "./AdminClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin");
  return <AdminClient />;
}

import AdminAnalyticsClient from "./AdminAnalyticsClient";
import { requireAdminPage } from "@/lib/admin";

export default async function Page() {
  await requireAdminPage("/admin/analytics");
  return <AdminAnalyticsClient />;
}

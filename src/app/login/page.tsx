import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin";
import LoginClient from "./LoginClient";

function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/admin";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const destination = safeNext(next);
  const cookieStore = await cookies();

  if (isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) {
    redirect(destination);
  }

  return <LoginClient next={destination} />;
}

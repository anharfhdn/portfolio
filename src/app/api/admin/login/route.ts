import { NextResponse } from "next/server";
import { ADMIN_COOKIE, createAdminToken, isAdminPassword } from "@/lib/admin";
import { logEvent, logEventThrottled } from "@/lib/logger";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

  if (!isAdminPassword(password)) {
    logEventThrottled(
      `login-fail:${ip}`,
      10_000,
      "warn",
      "admin/login",
      "Failed admin login attempt",
      { ip },
    );
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  logEvent("info", "admin/login", "Admin login succeeded", { ip });

  const token = createAdminToken();
  if (!token) {
    return NextResponse.json(
      { error: "Admin password is not configured" },
      { status: 500 },
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

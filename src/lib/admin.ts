import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE = "admin_session";

const TOKEN_MESSAGE = "portfolio-admin-session";

function configuredPassword(): string {
  return process.env.ADMIN_PASSWORD || "";
}

function expectedToken(): string | null {
  const password = configuredPassword();
  if (!password) return null;
  return createHmac("sha256", password).update(TOKEN_MESSAGE).digest("hex");
}

export function isAdminPassword(password: string): boolean {
  const expected = configuredPassword();
  if (!expected) return false;
  const provided = Buffer.from(password);
  const expectedBytes = Buffer.from(expected);
  if (provided.length !== expectedBytes.length) return false;
  return timingSafeEqual(provided, expectedBytes);
}

export function createAdminToken(): string | null {
  return expectedToken();
}

export function isAdminToken(value: string | undefined | null): boolean {
  const expected = expectedToken();
  if (!expected || !value) return false;
  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(value);
  if (providedBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(providedBytes, expectedBytes);
}

function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

export function isAdminRequest(req: Request): boolean {
  return isAdminToken(readCookie(req.headers.get("cookie"), ADMIN_COOKIE));
}

export async function requireAdminPage(next: string): Promise<void> {
  const cookieStore = await cookies();
  if (!isAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
}

import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminRequest } from "@/lib/admin";
import { logError } from "@/lib/logger";

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ data }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status = 500): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * GET /api/admin/analytics?range=7|30|90&tz=<IANA timezone>
 * Rollups from the analytics_summary() SQL function.
 */
export async function GET(req: Request): Promise<Response> {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);

    const url = new URL(req.url);
    const requested = Number.parseInt(url.searchParams.get("range") ?? "30", 10);
    const range = Number.isFinite(requested)
      ? Math.min(365, Math.max(1, requested))
      : 30;

    const startAt = new Date(
      Date.now() - range * 24 * 60 * 60 * 1000,
    ).toISOString();

    // The browser knows the admin's timezone; use it for daily buckets.
    let tz = url.searchParams.get("tz") ?? "UTC";
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
    } catch {
      tz = "UTC";
    }

    const supabase = await getSupabaseAdmin();
    const { data, error } = await supabase.rpc("analytics_summary", {
      start_at: startAt,
      tz,
    });

    if (error) {
      logError("admin/analytics", error, { range });
      return jsonError(
        error.message.includes("analytics_summary")
          ? "Analytics tables missing — run scripts/create_analytics.sql in Supabase"
          : error.message,
        500,
      );
    }

    return jsonResponse({ range, ...(data as Record<string, unknown>) });
  } catch (err) {
    logError("admin/analytics", err);
    return jsonError((err as Error)?.message || "Unknown error", 500);
  }
}

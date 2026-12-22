import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminRequest } from "@/lib/admin";

// GET /api/admin/stats — small payload for the admin home cards.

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

export async function GET(req: Request): Promise<Response> {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const supabase = await getSupabaseAdmin();

    const started = Date.now();
    const [summaryRes, logsRes] = await Promise.all([
      supabase.rpc("analytics_summary", { start_at: dayAgo }),
      supabase
        .from("app_logs")
        .select("level", { count: "exact", head: true })
        .eq("level", "error")
        .gte("created_at", dayAgo),
    ]);
    const dbLatencyMs = Date.now() - started;

    const summary = (summaryRes.data ?? {}) as {
      totals?: { views?: number; visitors?: number };
    };

    const dataReady = !summaryRes.error && !logsRes.error;
    const health: "ok" | "warn" | "fail" = !dataReady
      ? "warn"
      : dbLatencyMs > 1500
        ? "warn"
        : "ok";

    return jsonResponse({
      viewsToday: summary.totals?.views ?? 0,
      visitorsToday: summary.totals?.visitors ?? 0,
      errorsToday: logsRes.count ?? 0,
      dbLatencyMs,
      health,
      analyticsReady: !summaryRes.error,
      errorsTodayReady: !logsRes.error,
    });
  } catch (err) {
    return jsonError((err as Error)?.message || "Unknown error", 500);
  }
}

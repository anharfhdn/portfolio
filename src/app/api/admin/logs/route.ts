import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminRequest } from "@/lib/admin";

// GET /api/admin/logs?level=all|info|warn|error&q=search&limit=50&cursor=<id>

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

type LogRow = {
  id: number;
  level: string;
  source: string;
  message: string;
  meta: Record<string, unknown> | null;
  created_at: string;
};

export async function GET(req: Request): Promise<Response> {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);

    const url = new URL(req.url);
    const level = url.searchParams.get("level") ?? "all";
    const query = (url.searchParams.get("q") ?? "")
      .trim()
      .slice(0, 200)
      // Commas and parentheses are PostgREST OR-syntax: strip them.
      .replace(/[,%()]/g, " ");
    const requestedLimit = Number.parseInt(
      url.searchParams.get("limit") ?? "50",
      10,
    );
    const limit = Math.min(200, Math.max(1, requestedLimit || 50));
    const cursor = Number.parseInt(url.searchParams.get("cursor") ?? "0", 10);

    const supabase = await getSupabaseAdmin();

    let select = supabase
      .from("app_logs")
      .select("*")
      .order("id", { ascending: false })
      .limit(limit + 1);

    if (level === "info" || level === "warn" || level === "error") {
      select = select.eq("level", level);
    }
    if (cursor > 0) select = select.lt("id", cursor);
    if (query) {
      select = select.or(`message.ilike.%${query}%,source.ilike.%${query}%`);
    }

    const { data, error } = await select;
    if (error) {
      return jsonError(
        error.message.includes("app_logs")
          ? "Logs table missing — run scripts/create_analytics.sql in Supabase"
          : error.message,
        500,
      );
    }

    const rows = (data ?? []) as LogRow[];
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    // Level counts for the last 24h, for the filter badges.
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: countRows } = await supabase
      .from("app_logs")
      .select("level")
      .gte("created_at", dayAgo)
      .limit(1000);

    const counts = { info: 0, warn: 0, error: 0 };
    for (const row of (countRows ?? []) as { level: string }[]) {
      if (row.level in counts) counts[row.level as keyof typeof counts]++;
    }

    return jsonResponse({
      items,
      hasMore,
      nextCursor: hasMore ? items[items.length - 1]?.id ?? null : null,
      counts24h: counts,
    });
  } catch (err) {
    return jsonError((err as Error)?.message || "Unknown error", 500);
  }
}

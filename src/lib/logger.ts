import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type LogLevel = "info" | "warn" | "error";

type LogMeta = Record<string, unknown>;

/**
 * Record an event in the app_logs table (viewable at /admin/logs) and mirror
 * it to the server console. Fire-and-forget: must never break the caller.
 */
export function logEvent(
  level: LogLevel,
  source: string,
  message: string,
  meta?: LogMeta,
): void {
  const line = `[${level}] ${source}: ${message}`;
  if (level === "error") console.error(line, meta ?? "");
  else if (level === "warn") console.warn(line, meta ?? "");
  else console.log(line, meta ?? "");

  void (async () => {
    try {
      if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
      const supabase = await getSupabaseAdmin();
      await supabase.from("app_logs").insert({
        level,
        source: source.slice(0, 100),
        message: message.slice(0, 2000),
        meta: meta ? JSON.parse(safeJson(meta)) : null,
      });
    } catch {
      // Swallow: a broken log table must not take down a request.
    }
  })();
}

function safeJson(meta: LogMeta): string {
  try {
    return JSON.stringify(meta);
  } catch {
    return JSON.stringify({ note: "unserializable meta" });
  }
}

export function logError(source: string, err: unknown, meta?: LogMeta): void {
  const errObj = err as Error;
  logEvent("error", source, errObj?.message || String(err), {
    ...meta,
    stack: errObj?.stack?.slice(0, 1000),
  });
}

// Simple in-memory cooldown so repeated events (e.g. login attempts from one
// IP) cannot flood the app_logs table.
const throttleMap = new Map<string, number>();

export function logEventThrottled(
  key: string,
  cooldownMs: number,
  level: LogLevel,
  source: string,
  message: string,
  meta?: LogMeta,
): void {
  const now = Date.now();
  const last = throttleMap.get(key) ?? 0;
  if (now - last < cooldownMs) return;
  // Keep the map from growing without bound.
  if (throttleMap.size > 500) {
    for (const [k, t] of throttleMap) {
      if (now - t > cooldownMs * 10) throttleMap.delete(k);
    }
  }
  throttleMap.set(key, now);
  logEvent(level, source, message, meta);
}

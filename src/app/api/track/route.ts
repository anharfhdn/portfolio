import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

// Public endpoint: accepts beacon batches from AnalyticsProvider.
// Validates strictly, drops bots, and never leaks anything back to the client.

const eventSchema = z.object({
  type: z.literal("event"),
  name: z.string().min(1).max(100),
  path: z.string().max(300).optional().default(""),
  meta: z
    .record(
      z.string(),
      z.union([z.string().max(500), z.number(), z.boolean(), z.null()]),
    )
    .optional()
    .default({}),
});

const viewSchema = z.object({
  type: z.literal("view"),
  path: z.string().min(1).max(300),
  referrer: z.string().max(500).optional().default(""),
});

const payloadSchema = z.object({
  visitorId: z.string().uuid(),
  sessionId: z.string().max(100).optional(),
  items: z.array(z.union([viewSchema, eventSchema])).min(1).max(50),
});

const BOT_PATTERN =
  /bot|crawler|spider|slurp|headless|preview|monitor|lighthouse|pingdom|facebookexternalhit|w3validator|validator|curl|wget|python-requests|googlesearch|ai-|gpt|claude|perplexity|magpie|bytespider|ccbot/i;

// Browsing your own admin area should not show up in the public stats.
function isTrackedPath(path: string): boolean {
  if (!path.startsWith("/")) return false;
  return !/^\/(admin|api|login|_next|favicon)/.test(path);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: Request): Promise<Response> {
  try {
    const userAgent = req.headers.get("user-agent") ?? "";
    if (!userAgent || BOT_PATTERN.test(userAgent)) {
      return new Response(null, { status: 204 });
    }

    const parsed = payloadSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return new Response(null, { status: 400 });
    }

    const country = req.headers.get("x-vercel-ip-country") || null;
    const now = new Date().toISOString();
    const items = parsed.data.items;

    const views = items
      .filter(
        (i): i is z.infer<typeof viewSchema> =>
          i.type === "view" && isTrackedPath(i.path),
      )
      .map((i) => ({
        path: i.path,
        visitor_id: parsed.data.visitorId,
        referrer: i.referrer,
        country,
        user_agent: userAgent.slice(0, 500),
        created_at: now,
      }));

    const events = items
      .filter((i) => i.type === "event")
      .map((i) => ({
        name: i.name,
        path: isTrackedPath(i.path) ? i.path : null,
        meta: i.meta,
        visitor_id: parsed.data.visitorId,
        created_at: now,
      }))
      .filter((e) => e.name !== "scroll_depth" || e.path !== null);

    if (views.length === 0 && events.length === 0) {
      return new Response(null, { status: 204 });
    }

    const supabase = await getSupabaseAdmin();

    if (views.length > 0) {
      const { error } = await supabase.from("page_views").insert(views);
      if (error) console.error("[track] page_views insert failed:", error.message);
    }
    if (events.length > 0) {
      const { error } = await supabase.from("events").insert(events);
      if (error) console.error("[track] events insert failed:", error.message);
    }

    return new Response(null, { status: 204 });
  } catch (err) {
    // Tracking must never surface an error to the visitor.
    console.error("[track] unexpected error:", (err as Error)?.message);
    return new Response(null, { status: 204 });
  }
}

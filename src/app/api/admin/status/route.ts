import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isAdminRequest } from "@/lib/admin";
import { logError } from "@/lib/logger";

// GET /api/admin/status — health checks for the System Status page.

type CheckStatus = "ok" | "warn" | "fail";

type Check = {
  id: string;
  label: string;
  status: CheckStatus;
  detail: string;
  latencyMs?: number;
};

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

const REQUIRED_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ADMIN_PASSWORD",
];

const OPTIONAL_ENV = ["NEXT_PUBLIC_BASE_URL", "NEXT_PUBLIC_WC_PROJECT_ID"];

async function checkSupabase(): Promise<Check> {
  const started = Date.now();
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return {
        id: "supabase",
        label: "Supabase connection",
        status: "fail",
        detail: "NEXT_PUBLIC_SUPABASE_URL is not set",
      };
    }
    const supabase = await getSupabaseAdmin();
    const { error } = await supabase
      .from("site_settings")
      .select("key", { head: true, count: "exact" });
    const latencyMs = Date.now() - started;
    if (error) {
      return {
        id: "supabase",
        label: "Supabase connection",
        status: "fail",
        detail: error.message,
        latencyMs,
      };
    }
    return {
      id: "supabase",
      label: "Supabase connection",
      status: latencyMs > 1500 ? "warn" : "ok",
      detail:
        latencyMs > 1500
          ? `Connected but slow (${latencyMs} ms)`
          : `Connected (${latencyMs} ms)`,
      latencyMs,
    };
  } catch (err) {
    return {
      id: "supabase",
      label: "Supabase connection",
      status: "fail",
      detail: (err as Error)?.message || "Connection failed",
      latencyMs: Date.now() - started,
    };
  }
}

async function checkEnv(): Promise<Check> {
  const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
  return {
    id: "env",
    label: "Environment variables",
    status: missing.length === 0 ? "ok" : "fail",
    detail:
      missing.length === 0
        ? `${REQUIRED_ENV.length} required variables set`
        : `Missing: ${missing.join(", ")}`,
  };
}

async function checkPublicRoutes(origin: string): Promise<Check[]> {
  const routes = ["/api/blog", "/api/projects", "/api/skills", "/api/settings"];
  return Promise.all(
    routes.map(async (route) => {
      const started = Date.now();
      try {
        const res = await fetch(`${origin}${route}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        const latencyMs = Date.now() - started;
        return {
          id: `route${route}`,
          label: `GET ${route}`,
          status: (res.ok ? "ok" : "fail") as CheckStatus,
          detail: res.ok ? `HTTP ${res.status}` : `HTTP ${res.status}`,
          latencyMs,
        } satisfies Check;
      } catch (err) {
        return {
          id: `route${route}`,
          label: `GET ${route}`,
          status: "fail" as CheckStatus,
          detail: (err as Error)?.message || "Request failed",
          latencyMs: Date.now() - started,
        } satisfies Check;
      }
    }),
  );
}

export async function GET(req: Request): Promise<Response> {
  try {
    if (!isAdminRequest(req)) return jsonError("Unauthorized", 401);

    const origin = new URL(req.url).origin;
    const [supabaseCheck, envCheck, routeChecks] = await Promise.all([
      checkSupabase(),
      checkEnv(),
      checkPublicRoutes(origin),
    ]);

    const checks: Check[] = [envCheck, supabaseCheck, ...routeChecks];
    const failed = checks.filter((c) => c.status === "fail").length;
    const warned = checks.filter((c) => c.status === "warn").length;

    return jsonResponse({
      overall: failed > 0 ? "fail" : warned > 0 ? "warn" : "ok",
      checks,
      runtime: {
        nodeEnv: process.env.NODE_ENV,
        nodeVersion: process.version,
        onVercel: process.env.VERCEL === "1",
        vercelEnv: process.env.VERCEL_ENV || null,
        region: process.env.VERCEL_REGION || null,
        uptimeSeconds: Math.round(process.uptime()),
        serverTime: new Date().toISOString(),
      },
      optionalEnv: OPTIONAL_ENV.map((name) => ({
        name,
        set: Boolean(process.env[name]),
      })),
    });
  } catch (err) {
    logError("admin/status", err);
    return jsonError((err as Error)?.message || "Unknown error", 500);
  }
}

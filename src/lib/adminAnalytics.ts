// Fetch helpers for the admin analytics / status / logs pages.
// All endpoints are protected by the admin session cookie.

export type AnalyticsSummary = {
  range: number;
  totals: { views: number; visitors: number; views_today: number };
  daily: { day: string; views: number; visitors: number }[];
  top_pages: { path: string; views: number; visitors: number }[];
  referrers: { referrer: string; views: number }[];
  events: { name: string; count: number }[];
  scroll_depth: { p25: number; p50: number; p75: number; p100: number };
};

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body.data as T;
}

export async function fetchAnalytics(range: number): Promise<AnalyticsSummary> {
  let tz = "UTC";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    // fall back to UTC
  }
  return getJson<AnalyticsSummary>(
    `/api/admin/analytics?range=${range}&tz=${encodeURIComponent(tz)}`,
  );
}

export type DashboardStats = {
  viewsToday: number;
  visitorsToday: number;
  errorsToday: number;
  dbLatencyMs: number;
  health: "ok" | "warn" | "fail";
  analyticsReady: boolean;
  errorsTodayReady: boolean;
};

export async function fetchDashboardStats(): Promise<DashboardStats> {
  return getJson<DashboardStats>("/api/admin/stats");
}

export type StatusCheck = {
  id: string;
  label: string;
  status: "ok" | "warn" | "fail";
  detail: string;
  latencyMs?: number;
};

export type StatusReport = {
  overall: "ok" | "warn" | "fail";
  checks: StatusCheck[];
  runtime: {
    nodeEnv: string;
    nodeVersion: string;
    onVercel: boolean;
    vercelEnv: string | null;
    region: string | null;
    uptimeSeconds: number;
    serverTime: string;
  };
  optionalEnv: { name: string; set: boolean }[];
};

export async function fetchStatus(): Promise<StatusReport> {
  return getJson<StatusReport>("/api/admin/status");
}

export type LogItem = {
  id: number;
  level: "info" | "warn" | "error";
  source: string;
  message: string;
  meta: Record<string, unknown> | null;
  created_at: string;
};

export type LogsResult = {
  items: LogItem[];
  hasMore: boolean;
  nextCursor: number | null;
  counts24h: { info: number; warn: number; error: number };
};

export async function fetchLogs(params: {
  level?: string;
  q?: string;
  limit?: number;
  cursor?: number;
}): Promise<LogsResult> {
  const search = new URLSearchParams();
  if (params.level && params.level !== "all") search.set("level", params.level);
  if (params.q) search.set("q", params.q);
  if (params.limit) search.set("limit", String(params.limit));
  if (params.cursor) search.set("cursor", String(params.cursor));
  const qs = search.toString();
  return getJson<LogsResult>(`/api/admin/logs${qs ? `?${qs}` : ""}`);
}

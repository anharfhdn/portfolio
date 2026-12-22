"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  MousePointerClick,
  Users,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  fetchAnalytics,
  type AnalyticsSummary,
} from "@/lib/adminAnalytics";

const RANGES = [7, 30, 90] as const;

function formatDay(day: string): string {
  const date = new Date(`${day}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function prettyPath(path: string): string {
  if (path === "/") return "/ (home)";
  return path.length > 42 ? `${path.slice(0, 41)}…` : path;
}

function prettyReferrer(referrer: string): string {
  if (referrer === "Direct") return referrer;
  try {
    return new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return referrer.length > 40 ? `${referrer.slice(0, 39)}…` : referrer;
  }
}

const EVENT_LABELS: Record<string, string> = {
  cta_click: "CTA clicks",
  nav_click: "Navbar clicks",
  project_click: "Project card clicks",
  project_source_click: "Source code clicks",
  blog_card_click: "Blog card clicks",
  blog_share: "Blog link shares",
  code_copy: "Code block copies",
  link_click: "Contact/social link clicks",
  scroll_depth: "Scroll milestones",
};

function eventLabel(name: string): string {
  return EVENT_LABELS[name] ?? name;
}

export default function AdminAnalyticsClient() {
  const [range, setRange] = useState<number>(30);
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (activeRange: number) => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchAnalytics(activeRange));
    } catch (err) {
      setError((err as Error).message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(range);
  }, [range, load]);

  const totals = data?.totals;
  const daily = data?.daily ?? [];
  const avgPerDay =
    daily.length > 0 && totals
      ? Math.round(totals.views / daily.length)
      : 0;
  const maxScroll = Math.max(
    1,
    data?.scroll_depth.p25 ?? 0,
    data?.scroll_depth.p50 ?? 0,
    data?.scroll_depth.p75 ?? 0,
    data?.scroll_depth.p100 ?? 0,
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-grow grid-bg pt-32 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
              >
                <ArrowLeft size={16} /> Back to Admin
              </Link>
              <h1 className="text-4xl font-bold tracking-tight">Analytics</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Page views, visitors and clicks across the site
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-border overflow-hidden">
                {RANGES.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
                    className={`px-3 py-2 text-sm font-medium transition-colors ${
                      range === r
                        ? "bg-emerald-600 text-background"
                        : "bg-muted/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {r}d
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void load(range)}
                disabled={loading}
              >
                <RefreshCw
                  size={14}
                  className={`mr-2 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </div>

          {error && (
            <Card className="p-6 mb-8 gap-0 border-amber-500/40">
              <p className="font-medium mb-1">Could not load analytics</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </Card>
          )}

          {loading && !data ? (
            <div className="flex items-center justify-center py-32">
              <Spinner className="size-8 text-emerald-500" />
            </div>
          ) : data ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
                <Card className="p-5 gap-0">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">Page views</p>
                    <Eye size={16} className="text-emerald-500" />
                  </div>
                  <p className="text-3xl font-bold">
                    {(totals?.views ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    last {range} days
                  </p>
                </Card>

                <Card className="p-5 gap-0">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">
                      Unique visitors
                    </p>
                    <Users size={16} className="text-emerald-500" />
                  </div>
                  <p className="text-3xl font-bold">
                    {(totals?.visitors ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    anonymous visitor ids
                  </p>
                </Card>

                <Card className="p-5 gap-0">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">Views today</p>
                    <TrendingUp size={16} className="text-emerald-500" />
                  </div>
                  <p className="text-3xl font-bold">
                    {(totals?.views_today ?? 0).toLocaleString()}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    rolling 24 hours
                  </p>
                </Card>

                <Card className="p-5 gap-0">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">
                      Avg. views / day
                    </p>
                    <MousePointerClick size={16} className="text-emerald-500" />
                  </div>
                  <p className="text-3xl font-bold">{avgPerDay}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    over active days
                  </p>
                </Card>
              </div>

              <Card className="p-6 mb-6 gap-0">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold">Daily activity</h2>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-emerald-500" />
                      Views
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-full bg-sky-500" />
                      Visitors
                    </span>
                  </div>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={daily}>
                      <defs>
                        <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient
                          id="visitorsFill"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" />
                      <XAxis
                        dataKey="day"
                        tickFormatter={formatDay}
                        tick={{ fontSize: 11 }}
                        stroke="currentColor"
                        className="text-muted-foreground"
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11 }}
                        stroke="currentColor"
                        className="text-muted-foreground"
                        width={32}
                      />
                      <Tooltip
                        labelFormatter={(label) => formatDay(String(label))}
                        contentStyle={{
                          background: "var(--popover, #111)",
                          border: "1px solid var(--border, #333)",
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="views"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#viewsFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="visitors"
                        stroke="#0ea5e9"
                        strokeWidth={2}
                        fill="url(#visitorsFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <div className="grid gap-6 lg:grid-cols-2 mb-6">
                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-6">Top pages</h2>
                  {data.top_pages.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">
                      No views recorded yet.
                    </p>
                  ) : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={data.top_pages}
                          layout="vertical"
                          margin={{ left: 8, right: 16 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" horizontal={false} />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fontSize: 11 }}
                            stroke="currentColor"
                            className="text-muted-foreground"
                          />
                          <YAxis
                            type="category"
                            dataKey="path"
                            tickFormatter={prettyPath}
                            tick={{ fontSize: 11 }}
                            stroke="currentColor"
                            className="text-muted-foreground"
                            width={140}
                          />
                          <Tooltip
                            cursor={{ fill: "rgba(16,185,129,0.08)" }}
                            contentStyle={{
                              background: "var(--popover, #111)",
                              border: "1px solid var(--border, #333)",
                              borderRadius: 8,
                              fontSize: 12,
                            }}
                            labelFormatter={(label) => prettyPath(String(label))}
                          />
                          <Bar dataKey="views" fill="#10b981" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card>

                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-4">Scroll depth</h2>
                  <p className="text-sm text-muted-foreground mb-6">
                    How far down the page visitors got
                  </p>
                  <div className="space-y-4">
                    {[
                      { label: "25%", value: data.scroll_depth.p25 ?? 0 },
                      { label: "50%", value: data.scroll_depth.p50 ?? 0 },
                      { label: "75%", value: data.scroll_depth.p75 ?? 0 },
                      { label: "100%", value: data.scroll_depth.p100 ?? 0 },
                    ].map((step) => (
                      <div key={step.label}>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-muted-foreground">
                            Scrolled {step.label}
                          </span>
                          <span className="font-medium">{step.value}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{
                              width: `${Math.round((step.value / maxScroll) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-4">Top referrers</h2>
                  {data.referrers.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No referrer data yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {data.referrers.map((ref) => (
                        <div
                          key={ref.referrer}
                          className="flex items-center justify-between py-2 border-b border-border last:border-0 text-sm"
                        >
                          <span className="truncate pr-3">
                            {prettyReferrer(ref.referrer)}
                          </span>
                          <span className="font-medium shrink-0">
                            {ref.views}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-4">Clicks & interactions</h2>
                  {data.events.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">
                      No clicks recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {data.events.map((event) => (
                        <div
                          key={event.name}
                          className="flex items-center justify-between py-2 border-b border-border last:border-0 text-sm"
                        >
                          <span className="truncate pr-3">
                            {eventLabel(event.name)}
                          </span>
                          <span className="font-medium shrink-0">
                            {event.count.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            </>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  );
}

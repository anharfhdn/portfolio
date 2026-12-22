"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  RefreshCw,
  Server,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchStatus, type StatusReport, type StatusCheck } from "@/lib/adminAnalytics";

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${seconds % 60}s`;
}

function StatusIcon({ status }: { status: StatusCheck["status"] }) {
  if (status === "ok")
    return <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />;
  if (status === "warn")
    return <AlertTriangle size={18} className="text-amber-500 shrink-0" />;
  return <XCircle size={18} className="text-red-500 shrink-0" />;
}

const STATUS_TEXT: Record<StatusCheck["status"], string> = {
  ok: "text-emerald-500",
  warn: "text-amber-500",
  fail: "text-red-500",
};

export default function AdminStatusClient() {
  const [report, setReport] = useState<StatusReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReport(await fetchStatus());
    } catch (err) {
      setError((err as Error).message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const overall = report?.overall;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-grow grid-bg pt-32 pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
              >
                <ArrowLeft size={16} /> Back to Admin
              </Link>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-bold tracking-tight">System Status</h1>
                {overall && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                      overall === "ok"
                        ? "border-emerald-500/40 text-emerald-500 bg-emerald-500/10"
                        : overall === "warn"
                          ? "border-amber-500/40 text-amber-500 bg-amber-500/10"
                          : "border-red-500/40 text-red-500 bg-red-500/10"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        overall === "ok"
                          ? "bg-emerald-500"
                          : overall === "warn"
                            ? "bg-amber-500"
                            : "bg-red-500"
                      }`}
                    />
                    {overall === "ok"
                      ? "All systems operational"
                      : overall === "warn"
                        ? "Degraded"
                        : "Issues detected"}
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                Environment, database and API health checks
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                className={`mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Re-check
            </Button>
          </div>

          {error && (
            <Card className="p-6 gap-0 mb-8 border-amber-500/40">
              <p className="font-medium mb-1">Could not load status</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </Card>
          )}

          {loading && !report ? (
            <div className="flex items-center justify-center py-32">
              <Spinner className="size-8 text-emerald-500" />
            </div>
          ) : report ? (
            <>
              <Card className="p-6 gap-0 mb-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <Server size={18} className="text-emerald-500" />
                    Health checks
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    {report.checks.filter((c) => c.status === "ok").length}/
                    {report.checks.length} passing
                  </span>
                </div>
                <div className="divide-y divide-border">
                  {report.checks.map((check) => (
                    <div
                      key={check.id}
                      className="flex items-center gap-3 py-3"
                    >
                      <StatusIcon status={check.status} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{check.label}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {check.detail}
                        </p>
                      </div>
                      {check.latencyMs !== undefined && (
                        <span
                          className={`text-xs font-medium tabular-nums shrink-0 ${
                            check.latencyMs > 1500
                              ? "text-amber-500"
                              : "text-muted-foreground"
                          }`}
                        >
                          {check.latencyMs} ms
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <div className="grid gap-6 md:grid-cols-2">
                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-4">Runtime</h2>
                  <dl className="space-y-2.5 text-sm">
                    {[
                      ["Environment", report.runtime.nodeEnv],
                      ["Node", report.runtime.nodeVersion],
                      [
                        "Hosting",
                        report.runtime.onVercel
                          ? `Vercel (${report.runtime.region ?? "unknown region"})`
                          : "Self-hosted / local",
                      ],
                      [
                        "Vercel stage",
                        report.runtime.vercelEnv ?? "—",
                      ],
                      ["Server uptime", formatUptime(report.runtime.uptimeSeconds)],
                      [
                        "Server time",
                        new Date(report.runtime.serverTime).toLocaleString(),
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-4"
                      >
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="font-medium text-right truncate">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </Card>

                <Card className="p-6 gap-0">
                  <h2 className="text-lg font-bold mb-4">Configuration</h2>
                  <div className="space-y-2.5 text-sm">
                    {report.optionalEnv.map((env) => (
                      <div
                        key={env.name}
                        className="flex items-center justify-between gap-4"
                      >
                        <code className="text-muted-foreground truncate">
                          {env.name}
                        </code>
                        <span
                          className={`font-medium shrink-0 ${
                            env.set ? "text-emerald-500" : "text-muted-foreground"
                          }`}
                        >
                          {env.set ? "set" : "not set"}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-5 border-t border-border">
                    <p className="text-xs text-muted-foreground mb-3">
                      Runtime console output lives in Vercel&apos;s own logs —
                      the app cannot read it back.
                    </p>
                    <a
                      href="https://vercel.com/account/logs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-500 transition-colors"
                    >
                      Open Vercel live logs
                      <ExternalLink size={14} />
                    </a>
                  </div>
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

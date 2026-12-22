"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchLogs, type LogItem } from "@/lib/adminAnalytics";

const LEVELS = ["all", "error", "warn", "info"] as const;
type Level = (typeof LEVELS)[number];

const LEVEL_STYLES: Record<string, string> = {
  error: "border-red-500/40 bg-red-500/10 text-red-500",
  warn: "border-amber-500/40 bg-amber-500/10 text-amber-500",
  info: "border-sky-500/40 bg-sky-500/10 text-sky-500",
};

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function LogRow({ item }: { item: LogItem }) {
  const [open, setOpen] = useState(false);
  const hasMeta = item.meta && Object.keys(item.meta).length > 0;

  return (
    <div className="py-3 border-b border-border last:border-0">
      <div className="flex items-start gap-3">
        <span
          className={`shrink-0 px-2 py-0.5 rounded-md border text-[11px] font-medium uppercase tracking-wide ${
            LEVEL_STYLES[item.level] ?? LEVEL_STYLES.info
          }`}
        >
          {item.level}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <code className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {item.source}
            </code>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatTime(item.created_at)}
            </span>
          </div>
          <p className="text-sm break-words mt-1">{item.message}</p>
        </div>

        {hasMeta && (
          <button
            onClick={() => setOpen((v) => !v)}
            className="shrink-0 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label={open ? "Hide details" : "Show details"}
          >
            {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>

      {open && hasMeta && (
        <pre className="mt-2 ml-16 p-3 rounded-lg bg-muted/60 text-xs overflow-x-auto max-h-64">
          {JSON.stringify(item.meta, null, 2)}
        </pre>
      )}
    </div>
  );
}

export default function AdminLogsClient() {
  const [level, setLevel] = useState<Level>("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [items, setItems] = useState<LogItem[]>([]);
  const [counts, setCounts] = useState({ info: 0, warn: 0, error: 0 });
  const [cursor, setCursor] = useState<number | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce the search box.
  useEffect(() => {
    const handle = setTimeout(() => setDebouncedQuery(query), 350);
    return () => clearTimeout(handle);
  }, [query]);

  const load = useCallback(
    async (append = false, fromCursor?: number | null) => {
      setLoading(true);
      setError(null);
      try {
        const result = await fetchLogs({
          level,
          q: debouncedQuery,
          limit: 50,
          cursor: append ? (fromCursor ?? cursor) ?? undefined : undefined,
        });
        setItems((prev) =>
          append ? [...prev, ...result.items] : result.items,
        );
        setCounts(result.counts24h);
        setCursor(result.nextCursor);
        setHasMore(result.hasMore);
      } catch (err) {
        setError((err as Error).message);
        if (!append) setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [level, debouncedQuery, cursor],
  );

  // Reload from scratch whenever the filter or search changes.
  useEffect(() => {
    void load(false);
  }, [level, debouncedQuery]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-grow grid-bg pt-32 pb-24">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-3"
              >
                <ArrowLeft size={16} /> Back to Admin
              </Link>
              <h1 className="text-4xl font-bold tracking-tight">Logs</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Errors and events recorded by the application
              </p>
            </div>

            <a
              href="https://vercel.com/account/logs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-500 transition-colors"
            >
              Vercel runtime logs
              <ExternalLink size={14} />
            </a>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="flex rounded-lg border border-border overflow-hidden">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  onClick={() => setLevel(l)}
                  className={`px-3 py-2 text-sm font-medium transition-colors ${
                    level === l
                      ? "bg-emerald-600 text-background"
                      : "bg-muted/50 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l === "all" ? "All" : l}
                  {l !== "all" && (
                    <span className="ml-1.5 text-xs opacity-80">
                      {counts[l]}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative flex-1">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search messages or sources…"
                className="pl-9 pr-9"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => void load(false)}
              disabled={loading}
            >
              <RefreshCw
                size={14}
                className={`mr-2 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>

          {error && (
            <Card className="p-6 gap-0 mb-6 border-amber-500/40">
              <p className="font-medium mb-1">Could not load logs</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </Card>
          )}

          <Card className="p-6 gap-0">
            {loading && items.length === 0 ? (
              <div className="flex items-center justify-center py-24">
                <Spinner className="size-8 text-emerald-500" />
              </div>
            ) : items.length === 0 ? (
              <p className="text-sm text-muted-foreground py-16 text-center">
                No log entries{level !== "all" ? ` at level "${level}"` : ""}
                {debouncedQuery ? ` matching "${debouncedQuery}"` : ""}.
              </p>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {items.map((item) => (
                    <LogRow key={item.id} item={item} />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-4 mt-1 border-t border-border">
                  <span className="text-xs text-muted-foreground">
                    {items.length} entr{items.length === 1 ? "y" : "ies"}
                    {hasMore ? " (more available)" : ""}
                  </span>
                  {hasMore && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void load(true, cursor)}
                      disabled={loading}
                    >
                      {loading ? "Loading…" : "Load more"}
                    </Button>
                  )}
                </div>
              </>
            )}
          </Card>

          <p className="text-xs text-muted-foreground mt-4">
            These are events the app records deliberately (API errors, logins,
            tracking failures). Full serverless console output is only available
            in Vercel&apos;s logs.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

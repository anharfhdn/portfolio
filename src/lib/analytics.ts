// Anonymous pageview + event tracking to /api/track. Fire-and-forget: failures
// are swallowed so tracking never breaks the UI.

type EventMeta = Record<string, string | number | boolean | null | undefined>;

type PendingItem =
  | { type: "view"; path: string; referrer: string }
  | { type: "event"; name: string; path: string; meta: EventMeta };

const QUEUE_KEY = "pv_queue";
const VISITOR_KEY = "pv_visitor";

// Tracking is off in dev unless explicitly enabled, so local work does not
// pollute the production numbers.
function isEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_TRACKING_ENABLED;
  if (flag === "false") return false;
  if (flag === "true") return true;
  return process.env.NODE_ENV === "production";
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getVisitorId(): string {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = uuid();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return uuid();
  }
}

function flush(): void {
  if (typeof navigator === "undefined") return;
  let raw: string | null = null;
  try {
    raw = sessionStorage.getItem(QUEUE_KEY);
    if (!raw) return;
    sessionStorage.removeItem(QUEUE_KEY);
  } catch {
    return;
  }

  let items: PendingItem[];
  try {
    items = JSON.parse(raw);
  } catch {
    return;
  }
  if (!Array.isArray(items) || items.length === 0) return;

  const body = JSON.stringify({
    visitorId: getVisitorId(),
    items,
    sessionId: getSessionId(),
  });

  try {
    // sendBeacon keeps the request alive across page unloads.
    if (typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(
        "/api/track",
        new Blob([body], { type: "application/json" }),
      );
      return;
    }
  } catch {
    // fall through to fetch
  }

  void fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

function getSessionId(): string {
  const key = "pv_session";
  try {
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = uuid();
      sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

function enqueue(item: PendingItem): void {
  if (!isEnabled() || typeof window === "undefined") return;
  try {
    const raw = sessionStorage.getItem(QUEUE_KEY);
    const queue: PendingItem[] = raw ? JSON.parse(raw) : [];
    queue.push(item);
    // Cap the queue so a failing endpoint cannot grow storage unbounded.
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-50)));
  } catch {
    return;
  }
  window.setTimeout(flush, 300);
}

export function trackPageview(path: string): void {
  // document.referrer is constant for the whole document, so only record it on
  // the first view of a session — otherwise every SPA navigation would look
  // like a fresh arrival from that referrer.
  let referrer = "";
  try {
    if (!sessionStorage.getItem("pv_ref_done")) {
      sessionStorage.setItem("pv_ref_done", "1");
      const raw = document.referrer;
      if (raw && !raw.startsWith(window.location.origin)) {
        referrer = raw.slice(0, 500);
      }
    }
  } catch {
    // storage unavailable — send without a referrer
  }
  enqueue({
    type: "view",
    path,
    referrer,
  });
}

export function trackEvent(name: string, meta: EventMeta = {}): void {
  if (typeof window === "undefined") return;
  enqueue({
    type: "event",
    name: name.slice(0, 100),
    path: window.location.pathname,
    meta,
  });
}

export function trackLinkClick(label: string, url?: string): void {
  trackEvent("link_click", { label, url: (url ?? "").slice(0, 300) });
}

export function bindLifecycleFlush(): () => void {
  const onHide = () => flush();
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", onHide);
  return () => {
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", onHide);
  };
}

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { bindLifecycleFlush, trackPageview, trackEvent } from "@/lib/analytics";

const SCROLL_STEPS = [25, 50, 75, 100];

/**
 * Records a pageview on every route change and scroll depth
 * (25/50/75/100%) once per page view.
 */
export default function AnalyticsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const firedSteps = useRef<Set<number>>(new Set());
  const activePath = useRef<string>("");

  useEffect(() => bindLifecycleFlush(), []);

  useEffect(() => {
    if (!pathname) return;

    activePath.current = pathname;
    firedSteps.current = new Set();
    trackPageview(pathname);

    const reportScroll = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const depth = Math.min(
        100,
        Math.round(((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100),
      );
      for (const step of SCROLL_STEPS) {
        if (depth >= step && !firedSteps.current.has(step)) {
          firedSteps.current.add(step);
          trackEvent("scroll_depth", { depth: step, path: activePath.current });
        }
      }
    };

    // A small delay lets layout (and lazy images) settle before measuring.
    const startTimer = window.setTimeout(() => {
      reportScroll();
      window.addEventListener("scroll", reportScroll, { passive: true });
      window.addEventListener("resize", reportScroll);
    }, 800);

    return () => {
      window.clearTimeout(startTimer);
      window.removeEventListener("scroll", reportScroll);
      window.removeEventListener("resize", reportScroll);
    };
  }, [pathname]);

  return <>{children}</>;
}

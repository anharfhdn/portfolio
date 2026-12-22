"use client";

import { ThemeProvider } from "@/components/theme-provider";
import ErrorReporter from "@/components/ErrorReporter";
import { Toaster } from "@/components/ui/sonner";
import Aurora from "@/components/bits/Aurora";
import ClickSpark from "@/components/bits/ClickSpark";
import AnalyticsProvider from "@/components/AnalyticsProvider";

export default function ClientProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <div className="fixed inset-0 -z-10" aria-hidden="true">
        <Aurora />
      </div>
      <AnalyticsProvider>{children}</AnalyticsProvider>
      <ClickSpark />
      <ErrorReporter />
      <Toaster />
    </ThemeProvider>
  );
}

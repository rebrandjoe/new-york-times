"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/header/Header";
import { Footer } from "@/components/footer/Footer";
import type { ActiveTicker } from "@/lib/cms/ticker";

/**
 * Admin routes get their own work-focused shell (see /admin/layout.tsx).
 * Public routes keep the standard site chrome.
 * Medical disclaimer is rendered from ArticleView when the editor turns it on for that story.
 */
export function SiteChrome({
  ticker,
  children,
}: {
  ticker: ActiveTicker | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");
  const isResearch = pathname?.startsWith("/research");

  if (isAdmin || isResearch) {
    return <main id="main-content">{children}</main>;
  }

  return (
    <>
      <Header ticker={ticker} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}

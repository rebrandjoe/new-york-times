"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { researchSignOutAction } from "@/lib/research/auth";

export type InvestigationLink = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export function ResearchShell({
  email,
  investigations,
  children,
}: {
  email: string;
  investigations: InvestigationLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/research";
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = (localStorage.getItem("rd-theme") as "dark" | "light" | null) || "dark";
    document.documentElement.dataset.theme = saved;
    // Keep React state in sync only via the toggle handler; initial render uses default.
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("rd-theme", next);
    document.documentElement.dataset.theme = next;
  }

  const filtered = investigations.filter((inv) =>
    inv.title.toLowerCase().includes(search.toLowerCase()) ||
    inv.status.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="rd-shell" data-theme={theme}>
      <header className="rd-header">
        <Link href="/research" className="rd-brand">
          <span className="rd-monogram">M</span>
          <span className="rd-wordmark">THE MMWA HEALTH NETWORK</span>
          <span className="rd-desk-id">Research Desk</span>
        </Link>
        <nav className="rd-nav">
          <a href="https://josephmmwa.com" className="rd-nav-link rd-nav-site">Site</a>
          <a href="https://josephmmwa.com/admin-portal" className="rd-nav-link">Portal</a>
          <a href="https://josephmmwa.com/admin" className="rd-nav-link">Website</a>
          <Link href="/research" className="rd-nav-link rd-nav-current">Research</Link>
          <Link href="/research" className="rd-nav-link">New</Link>
          <button
            type="button"
            className="rd-nav-btn"
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((o) => !o)}
          >
            History
          </button>
          <Link href="/research/training" className="rd-nav-link">
            Training
          </Link>
          <button type="button" className="rd-theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <div className="rd-auth">
            <span>{email}</span>
            <form action={researchSignOutAction}>
              <button type="submit" className="rd-nav-btn">Sign out</button>
            </form>
          </div>
        </nav>
      </header>

      {historyOpen && (
        <div className="rd-history-panel">
          <input
            className="rd-history-search"
            placeholder="Search investigations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          {filtered.length === 0 && <p style={{ padding: 8, color: "var(--muted)" }}>No investigations yet.</p>}
          {filtered.map((inv) => (
            <Link
              key={inv.id}
              href={`/research?session=${inv.id}`}
              className="rd-history-item"
              onClick={() => setHistoryOpen(false)}
            >
              <span className="rd-history-title">{inv.title || "Untitled investigation"}</span>
              <span className="rd-history-meta">
                {new Date(inv.updatedAt).toLocaleString()} · {inv.status}
              </span>
            </Link>
          ))}
        </div>
      )}

      <main>{children}</main>
    </div>
  );
}

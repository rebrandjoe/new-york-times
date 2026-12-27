"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { researchSignOutAction } from "@/lib/research/auth";
import { startBlankInvestigation } from "@/lib/research/workspace";
import { investigationGroup } from "@/lib/research/workspace-text";

const NAV = [
  { href: "/research/training", label: "Training" },
  { href: "/research/history", label: "History" },
];

export type InvestigationLink = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

function isCurrent(pathname: string, href: string) {
  if (href === "/research") return pathname === "/research";
  return pathname === href || pathname.startsWith(`${href}/`);
}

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
  const params = useSearchParams();
  const selected = params.get("session") ?? "";
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return investigations.filter((item) => {
      if (!showArchived && item.status === "archived") return false;
      if (showArchived && item.status !== "archived") return false;
      return !needle || item.title.toLowerCase().includes(needle);
    });
  }, [investigations, query, showArchived]);

  const groups = ["Today", "Yesterday", "This week", "Older"] as const;

  return (
    <>
      <header className="rd-header">
        <Link href="/research" className="rd-brand">
          <span className="rd-mark" aria-hidden="true" />
          <span>
            <span className="rd-brand-name">THE MMWA</span>
            <span className="rd-brand-sub">Research Desk</span>
          </span>
        </Link>
        <nav className="rd-section-nav" aria-label="Research Desk sections">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="rd-header-actions">
          <span className="rd-email">{email}</span>
          <button type="button" className="rd-menu-btn" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {open ? "Close" : "History"}
          </button>
          <form action={researchSignOutAction}>
            <button type="submit" className="rd-btn-ghost">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <div className="rd-shell">
        <aside className={open ? "rd-sidebar is-open" : "rd-sidebar"}>
          <nav className="rd-side-nav" aria-label="Research Desk sections">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                {item.label}
              </Link>
            ))}
          </nav>
          <form action={startBlankInvestigation}>
            <button type="submit" className="rd-btn" style={{ width: "100%" }}>
              New investigation
            </button>
          </form>
          <label className="rd-muted" style={{ display: "block", marginTop: 12 }}>
            Search history
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title" />
          </label>
          <button type="button" className="rd-btn-ghost" style={{ marginTop: 8 }} onClick={() => setShowArchived((value) => !value)}>
            {showArchived ? "Show active" : "Show archived"}
          </button>
          {groups.map((group) => {
            const items = visible.filter((item) => investigationGroup(item.updatedAt) === group);
            if (items.length === 0) return null;
            return (
              <section key={group}>
                <p className="rd-kicker" style={{ marginTop: 16 }}>{group}</p>
                <ul className="rd-list">
                  {items.map((item) => {
                    const current = item.id === selected || (!selected && pathname === "/research" && item.id === investigations.find((row) => row.status !== "archived")?.id);
                    return (
                      <li key={item.id} className={current ? "rd-row is-current" : "rd-row"}>
                        <Link href={`/research?session=${item.id}`} onClick={() => setOpen(false)}>
                          <strong>{item.title}</strong>
                        </Link>
                        <p className="rd-muted">{new Date(item.updatedAt).toLocaleDateString()}</p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {visible.length === 0 && <p className="rd-muted">No investigations in this list.</p>}
        </aside>
        <div className="rd-main">{children}</div>
      </div>
    </>
  );
}

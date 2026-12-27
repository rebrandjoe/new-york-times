"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { researchSignOutAction } from "@/lib/research/auth";

const NAV = [
  { href: "/research", label: "Dashboard" },
  { href: "/research/new", label: "Research input" },
  { href: "/research/activity", label: "Activity" },
  { href: "/research/sources", label: "Sources" },
  { href: "/research/evidence", label: "Evidence" },
  { href: "/research/reports", label: "Reports" },
  { href: "/research/sessions", label: "Sessions" },
  { href: "/research/settings", label: "Settings" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/research") return pathname === "/research";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ResearchShell({
  email,
  children,
}: {
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/research";
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="rd-header">
        <Link href="/research" className="rd-brand">
          <span className="rd-mark" aria-hidden="true" />
          <span>
            <span className="rd-brand-name">RESEARCH DESK</span>
            <span className="rd-brand-sub">Mmwa Health Network</span>
          </span>
        </Link>
        <div className="rd-header-actions">
          <span className="rd-email">{email}</span>
          <button type="button" className="rd-menu-btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? "Close" : "Menu"}
          </button>
          <form action={researchSignOutAction}>
            <button type="submit" className="rd-btn-ghost">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <div className="rd-shell">
        <nav className={open ? "rd-sidebar is-open" : "rd-sidebar"} aria-label="Research Desk">
          <div className="rd-nav">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <div className="rd-main">{children}</div>
      </div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";

export function DashboardsMenu({ current }: { current: "portal" | "website" | "research" }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button type="button" className="rd-nav-btn" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Dashboards
      </button>
      {open && (
        <div className="rd-history-panel" style={{ right: 0, left: "auto", minWidth: 220 }}>
          <Link href="/admin-portal" className="rd-history-item" onClick={() => setOpen(false)}>
            <span className="rd-history-title">Admin Portal{current === "portal" ? " · current" : ""}</span>
          </Link>
          <Link href="/admin" className="rd-history-item" onClick={() => setOpen(false)}>
            <span className="rd-history-title">Website Administration{current === "website" ? " · current" : ""}</span>
          </Link>
          <Link href="/research" className="rd-history-item" onClick={() => setOpen(false)}>
            <span className="rd-history-title">Research Desk{current === "research" ? " · current" : ""}</span>
          </Link>
        </div>
      )}
    </div>
  );
}

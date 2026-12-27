"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { researchSignOutAction } from "@/lib/research/auth";

const NAV = [
  { href: "/research/history", label: "History" },
  { href: "/research/training", label: "Training" },
];

export type InvestigationLink = {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

function isCurrent(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function ResearchShell({
  email,
  children,
}: {
  email: string;
  investigations: InvestigationLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? "/research";

  return (
    <>
      <header className="rd-header">
        <Link href="/research" className="rd-brand">
          <span className="rd-mark" aria-hidden="true">M</span>
          <span className="rd-brand-name">The Mmwa Desk</span>
        </Link>
        <div className="rd-header-actions">
          <nav className="rd-section-nav" aria-label="Research Desk">
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>
          <span className="rd-email">{email}</span>
          <form action={researchSignOutAction}>
            <button type="submit" className="rd-btn-ghost">Sign out</button>
          </form>
        </div>
      </header>
      <main className="rd-main">{children}</main>
    </>
  );
}

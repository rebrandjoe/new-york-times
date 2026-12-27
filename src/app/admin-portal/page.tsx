import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { DashboardsMenu } from "@/components/portal/DashboardsMenu";
import { connectResearchDeskAction, portalSignOutAction } from "./actions";
import { createResearchClient } from "@/lib/research/supabase-server";
import { portalAuthorized, researchPortalAuthorized } from "@/lib/portal/handoff";
import "@/app/research/research.css";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ error?: string }> };

export default async function AdminPortalPage({ searchParams }: Props) {
  const { user } = await requireAdmin("/admin-portal");
  const params = await searchParams;
  const research = await createResearchClient().catch(() => null);
  const researchUser = research ? (await research.auth.getUser()).data.user : null;
  const researchReady = Boolean(researchUser && researchPortalAuthorized(researchUser));

  return (
    <div className="rd-shell">
      <header className="rd-header">
        <Link href="/admin-portal" className="rd-brand">
          <span className="rd-monogram">M</span>
          <span className="rd-wordmark">THE MMWA HEALTH NETWORK</span>
          <span className="rd-desk-id">Admin Portal</span>
        </Link>
        <nav className="rd-nav">
          <DashboardsMenu current="portal" />
          <form action={portalSignOutAction}>
            <button type="submit" className="rd-nav-btn">Sign out</button>
          </form>
        </nav>
      </header>

      <main style={{ maxWidth: 880, margin: "0 auto", padding: "40px 16px" }}>
        <h1 style={{ fontSize: 22, fontWeight: 650, margin: "0 0 8px" }}>Admin Portal</h1>
        <p style={{ color: "var(--muted)", margin: "0 0 28px", fontSize: 14 }}>
          Signed in as {portalAuthorized(user.email) ? user.email : "unauthorized"}. Choose a dashboard.
        </p>

        {params.error && (
          <p style={{ color: "var(--accent)", fontSize: 13, marginBottom: 20 }}>{params.error}</p>
        )}

        {!researchReady && (
          <form action={connectResearchDeskAction} style={{ marginBottom: 24 }}>
            <button type="submit" className="rd-btn-primary">Connect Research Desk</button>
            <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 8 }}>
              Uses your verified website administrator session. No second password is requested.
            </p>
          </form>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
          <Link href="/admin" className="rd-source" style={{ display: "block", textDecoration: "none", color: "inherit", padding: 20 }}>
            <div style={{ fontSize: 12, color: "var(--accent)", marginBottom: 6 }}>Dashboard</div>
            <div style={{ fontWeight: 650, marginBottom: 6 }}>Website Administration</div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>Manage the public website: articles, media, ticker, comments, subscriptions and newsletter.</div>
          </Link>
          <Link href="/research" className="rd-source" style={{ display: "block", textDecoration: "none", color: "inherit", padding: 20 }}>
            <div style={{ fontSize: 12, color: "var(--accent)", marginBottom: 6 }}>Dashboard</div>
            <div style={{ fontWeight: 650, marginBottom: 6 }}>Research Desk</div>
            <div style={{ color: "var(--muted)", fontSize: 13 }}>
              {researchReady ? "Open the research and editorial intelligence workspace." : "Connect the Research Desk session first."}
            </div>
          </Link>
        </div>
      </main>
    </div>
  );
}

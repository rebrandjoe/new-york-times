import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { connectResearchDeskAction } from "./actions";
import { createResearchClient } from "@/lib/research/supabase-server";
import { ResearchConfigError } from "@/lib/research/runtime-env";
import { researchPortalAuthorized } from "@/lib/portal/handoff";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ error?: string }> };

const cardStyle = {
  display: "block",
  width: "100%",
  minHeight: 176,
  padding: 24,
  border: "1px solid #dedede",
  borderRadius: 12,
  background: "#ffffff",
  color: "#171717",
  textAlign: "left" as const,
  textDecoration: "none",
  cursor: "pointer",
};

export default async function AdminPortalPage({ searchParams }: Props) {
  const { user } = await requireAdmin("/admin-portal");
  const params = await searchParams;
  let researchReady = false;
  let configWarning = "";
  try {
    const research = await createResearchClient();
    const researchUser = (await research.auth.getUser()).data.user;
    researchReady = Boolean(researchUser && researchPortalAuthorized(researchUser));
  } catch (error) {
    if (error instanceof ResearchConfigError) configWarning = error.message;
  }

  return (
    <main style={{ minHeight: "100vh", background: "#f6f7f8", color: "#171717", padding: "56px 20px" }}>
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <header style={{ marginBottom: 32 }}>
          <p style={{ margin: "0 0 8px", color: "#666", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em" }}>
            THE MMWA HEALTH NETWORK
          </p>
          <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 700 }}>Admin dashboards</h1>
          <p style={{ margin: "10px 0 0", color: "#666", fontSize: 14 }}>
            Signed in as {user.email}. Choose where you want to work.
          </p>
        </header>

        {(params.error || configWarning) && (
          <p role="alert" style={{ margin: "0 0 20px", padding: 12, borderRadius: 8, background: "#fff1f1", color: "#a01818", fontSize: 13 }}>
            {params.error || configWarning}
          </p>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
          <Link href="/admin" style={cardStyle}>
            <span style={{ display: "block", marginBottom: 12, color: "#777", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>WEBSITE</span>
            <span style={{ display: "block", marginBottom: 8, fontSize: 19, fontWeight: 700 }}>Website Administration</span>
            <span style={{ display: "block", color: "#666", fontSize: 13, lineHeight: 1.6 }}>
              Open the existing website administration dashboard.
            </span>
          </Link>

          {researchReady ? (
            <Link href="/research" style={cardStyle}>
              <span style={{ display: "block", marginBottom: 12, color: "#777", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>DESK</span>
              <span style={{ display: "block", marginBottom: 8, fontSize: 19, fontWeight: 700 }}>Research Desk</span>
              <span style={{ display: "block", color: "#666", fontSize: 13, lineHeight: 1.6 }}>
                Your Research Desk session is already connected.
              </span>
            </Link>
          ) : (
            <form action={connectResearchDeskAction}>
              <button type="submit" style={cardStyle}>
                <span style={{ display: "block", marginBottom: 12, color: "#777", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em" }}>DESK</span>
                <span style={{ display: "block", marginBottom: 8, fontSize: 19, fontWeight: 700 }}>Research Desk</span>
                <span style={{ display: "block", color: "#666", fontSize: 13, lineHeight: 1.6 }}>
                  Continue with your existing administrator sign-in. No second login.
                </span>
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}
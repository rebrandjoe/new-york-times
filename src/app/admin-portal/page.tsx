import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

type Props = { searchParams: Promise<{ error?: string }> };

const RESEARCH_DESK_PREVIEW_URL =
  "https://new-york-times-git-feat-mmwa-research-desk-new-york-times1.vercel.app/research";

const cardStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: "100%",
  minHeight: 176,
  padding: 24,
  border: "1px solid #dedede",
  borderRadius: 12,
  background: "#ffffff",
  color: "#171717",
  textAlign: "center" as const,
  textDecoration: "none",
  cursor: "pointer",
};

export default async function AdminPortalPage({ searchParams }: Props) {
  const { user } = await requireAdmin("/admin-portal");
  const params = await searchParams;

  return (
    <main style={{ minHeight: "100vh", background: "#f6f7f8", color: "#171717", padding: "56px 20px" }}>
      <section style={{ maxWidth: 760, margin: "0 auto" }}>
        <header style={{ marginBottom: 32 }}>
          <p style={{ margin: "0 0 8px", color: "#666", fontSize: 12, fontWeight: 700, letterSpacing: "0.12em" }}>
            THE MMWA HEALTH NETWORK
          </p>
          <h1 style={{ margin: 0, fontSize: 30, lineHeight: 1.2, fontWeight: 700 }}>Admin dashboards</h1>
          <p style={{ margin: "10px 0 0", color: "#666", fontSize: 14 }}>
            Signed in as {user.email}.
          </p>
        </header>

        {params.error && (
          <p role="alert" style={{ margin: "0 0 20px", padding: 12, borderRadius: 8, background: "#fff1f1", color: "#a01818", fontSize: 13 }}>
            {params.error}
          </p>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
          <Link href="/admin" style={cardStyle}>
            <span style={{ fontSize: 19, fontWeight: 700 }}>Website Administration</span>
          </Link>

          <a href={RESEARCH_DESK_PREVIEW_URL} style={cardStyle}>
            <span style={{ fontSize: 19, fontWeight: 700 }}>Research Desk</span>
          </a>
        </div>
      </section>
    </main>
  );
}

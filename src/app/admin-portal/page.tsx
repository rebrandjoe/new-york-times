import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Portal",
  robots: { index: false, follow: false },
};

const cardStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  minHeight: 220,
  padding: 28,
  border: "1px solid #333333",
  borderRadius: 14,
  background: "#111111",
  color: "#ffffff",
  textAlign: "center" as const,
  textDecoration: "none",
  fontSize: 20,
  fontWeight: 700,
  cursor: "pointer",
};

const RESEARCH_DESK_URL =
  "https://new-york-times-git-feat-mmwa-research-desk-new-york-times1.vercel.app/research";

export default function AdminPortalPage() {
  return (
    <main
      aria-label="Admin dashboards"
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#080808",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: 20,
          width: "100%",
          maxWidth: 760,
        }}
      >
        <a href="/admin" style={cardStyle}>
          Website Administration
        </a>
        <a
          href={RESEARCH_DESK_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={cardStyle}
        >
          Research Desk
        </a>
      </div>
    </main>
  );
}

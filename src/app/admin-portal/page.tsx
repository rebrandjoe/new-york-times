import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin Portal | The Mmwa Health Network",
  robots: { index: false, follow: false },
};

const RESEARCH_DESK_URL =
  "https://new-york-times-git-feat-mmwa-research-desk-new-york-times1.vercel.app/research";

const cardStyle = {
  position: "relative" as const,
  display: "flex",
  flexDirection: "column" as const,
  justifyContent: "space-between",
  minHeight: 260,
  padding: "30px 30px 26px",
  overflow: "hidden",
  border: "1px solid rgba(202, 166, 92, 0.28)",
  borderRadius: 18,
  background:
    "linear-gradient(145deg, rgba(30, 29, 25, 0.98) 0%, rgba(15, 15, 14, 0.98) 68%, rgba(22, 19, 13, 0.98) 100%)",
  color: "#F7F4EC",
  textDecoration: "none",
  boxShadow: "0 18px 55px rgba(0,0,0,0.28)",
  transition: "transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease",
};

function DashboardIcon({ kind }: { kind: "website" | "research" }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: 54,
        height: 54,
        display: "grid",
        placeItems: "center",
        border: "1px solid rgba(202,166,92,0.42)",
        borderRadius: 15,
        background: "rgba(202,166,92,0.09)",
        color: "#D8B66C",
      }}
    >
      {kind === "website" ? (
        <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M3 9h18M7 6.5h.01M10 6.5h.01M7 13h4M7 16h10" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10.8" cy="10.8" r="6.8" />
          <path d="m16 16 4.5 4.5M8 10.8h5.6M10.8 8v5.6" />
        </svg>
      )}
    </div>
  );
}

function DashboardCard({
  href,
  title,
  kind,
  external = false,
}: {
  href: string;
  title: string;
  kind: "website" | "research";
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      style={cardStyle}
      className="portal-dashboard-card"
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 30,
          right: 30,
          height: 2,
          background: "linear-gradient(90deg, #B9944E, rgba(185,148,78,0.05))",
        }}
      />
      <DashboardIcon kind={kind} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          marginTop: 32,
        }}
      >
        <h2
          style={{
            margin: 0,
            color: "#F7F4EC",
            fontSize: "clamp(20px, 2.4vw, 25px)",
            lineHeight: 1.25,
            letterSpacing: "-0.035em",
            fontWeight: 650,
          }}
        >
          {title}
        </h2>
        <span
          aria-hidden="true"
          style={{
            flex: "0 0 38px",
            width: 38,
            height: 38,
            display: "grid",
            placeItems: "center",
            borderRadius: "50%",
            border: "1px solid rgba(202,166,92,0.35)",
            color: "#D8B66C",
            fontSize: 20,
          }}
        >
          ↗
        </span>
      </div>
    </a>
  );
}

export default function AdminPortalPage() {
  return (
    <main
      aria-label="Admin dashboards"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "clamp(28px, 6vw, 76px) 24px",
        background:
          "radial-gradient(ellipse at 50% 0%, rgba(177,137,64,0.12) 0%, rgba(11,11,11,0) 48%), #0B0B0B",
      }}
    >
      <div style={{ width: "100%", maxWidth: 920, margin: "0 auto" }}>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            gap: 15,
            marginBottom: 48,
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: 46,
              height: 46,
              display: "grid",
              placeItems: "center",
              border: "1px solid rgba(202,166,92,0.6)",
              borderRadius: 12,
              color: "#D8B66C",
              fontFamily: "Georgia, serif",
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: "-0.08em",
            }}
          >
            M
          </div>
          <div>
            <div
              style={{
                color: "#F7F4EC",
                fontSize: 14,
                fontWeight: 750,
                letterSpacing: "0.13em",
              }}
            >
              THE MMWA HEALTH NETWORK
            </div>
            <div
              style={{
                marginTop: 5,
                color: "#A49B88",
                fontSize: 11,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
              }}
            >
              Administration
            </div>
          </div>
        </header>

        <section
          aria-label="Choose a dashboard"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
            gap: 22,
          }}
        >
          <DashboardCard href="/admin" title="Website Administration" kind="website" />
          <DashboardCard href={RESEARCH_DESK_URL} title="Research Desk" kind="research" external />
        </section>

        <footer
          style={{
            marginTop: 34,
            color: "#716B5E",
            fontSize: 11,
            letterSpacing: "0.12em",
            textAlign: "center",
            textTransform: "uppercase",
          }}
        >
          The Mmwa Health Network
        </footer>
      </div>
      <style>{`
        .portal-dashboard-card:hover {
          transform: translateY(-4px);
          border-color: rgba(216, 182, 108, 0.72) !important;
          box-shadow: 0 24px 65px rgba(0,0,0,0.42), 0 0 28px rgba(202,166,92,0.08);
        }
        .portal-dashboard-card:focus-visible {
          outline: 2px solid #D8B66C;
          outline-offset: 4px;
        }
        @media (prefers-reduced-motion: reduce) {
          .portal-dashboard-card { transition: none !important; }
        }
      `}</style>
    </main>
  );
}

import type { Metadata } from "next";
import { openResearchDeskAction } from "./actions";

export const metadata: Metadata = {
  title: "Admin Portal | The Mmwa Health Network",
  robots: { index: false, follow: false },
};

function Mark({ kind }: { kind: "website" | "research" }) {
  return (
    <span className="portal-mark" aria-hidden="true">
      {kind === "website" ? (
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="3" y="4" width="18" height="16" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 8h18M7 6h.01M10 6h.01M13 6h.01M6 12h6M6 15h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none">
          <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="m15.5 15.5 4 4M8 10.5h5M10.5 8v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )}
    </span>
  );
}

function DashboardCard({
  href,
  title,
  description,
  kind,
}: {
  href: string;
  title: string;
  description: string;
  kind: "website" | "research";
}) {
  return (
    <a href={href} className={`portal-card portal-card-${kind}`}>
      <Mark kind={kind} />
      <span className="portal-card-copy">
        <span className="portal-card-title">{title}</span>
        <span className="portal-card-description">{description}</span>
      </span>
      <span className="portal-card-arrow" aria-hidden="true">→</span>
    </a>
  );
}

export default async function AdminPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  return (
    <main className="portal-shell">
      <header className="portal-header">
        <div className="portal-brand">
          <span className="portal-monogram">M</span>
          <div>
            <div className="portal-brand-name">The Mmwa Health Network</div>
            <div className="portal-brand-sub">Admin portal</div>
          </div>
        </div>
        <nav className="portal-switch" aria-label="Workspaces">
          <a href="/">Site</a>
          <span aria-current="page">Portal</span>
          <a href="/admin">Website</a>
          <form action={openResearchDeskAction}>
            <button type="submit">Research Desk</button>
          </form>
        </nav>
      </header>

      <section className="portal-body" aria-label="Choose a dashboard">
        <h1>Choose a workspace</h1>
        <p className="portal-lead">Open the publication dashboard or the research desk.</p>
        {params.error ? (
          <p role="alert" className="portal-error">{params.error}</p>
        ) : null}
        <div className="portal-cards">
          <DashboardCard
            href="/admin"
            title="Website portal"
            description="Articles, pages and publication settings."
            kind="website"
          />
          <form action={openResearchDeskAction} className="portal-card-form">
            <button type="submit" className="portal-card portal-card-research">
              <Mark kind="research" />
              <span className="portal-card-copy">
                <span className="portal-card-title">Research desk</span>
                <span className="portal-card-description">Research workspace and editorial intelligence.</span>
              </span>
              <span className="portal-card-arrow" aria-hidden="true">→</span>
            </button>
          </form>
        </div>
      </section>

      <style>{`
        * { box-sizing: border-box; }
        .portal-shell {
          --gold: #D8B66C;
          --ink: #080808;
          min-height: 100vh;
          padding: 40px clamp(20px, 5vw, 72px) 48px;
          color: #F5F1E8;
          background: var(--ink);
          font-family: Arial, Helvetica, sans-serif;
          display: flex;
          flex-direction: column;
        }
        .portal-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          padding-bottom: 28px;
          border-bottom: 1px solid #2A2824;
        }
        .portal-switch { display: flex; align-items: center; gap: 4px; }
        .portal-switch a, .portal-switch button, .portal-switch span {
          background: none; border: none; color: #A9A39A; font: inherit; font-size: 13px;
          padding: 6px 10px; text-decoration: none; cursor: pointer;
        }
        .portal-switch a:hover, .portal-switch button:hover { color: var(--gold); }
        .portal-switch span { color: #F5F1E8; }
        .portal-brand { display: flex; align-items: center; gap: 12px; }
        .portal-monogram {
          width: 36px; height: 36px; display: grid; place-items: center;
          border: 1px solid var(--gold); color: #F5F1E8;
          font: 600 18px Georgia, serif;
        }
        .portal-brand-name { font-size: 15px; font-weight: 600; letter-spacing: .01em; }
        .portal-brand-sub { margin-top: 2px; font-size: 12px; color: #A9A39A; }
        .portal-body { width: 100%; max-width: 680px; margin: 72px auto 0; }
        .portal-body h1 {
          margin: 0;
          font-family: Georgia, "Times New Roman", serif;
          font-size: 32px;
          font-weight: 600;
          letter-spacing: 0;
          line-height: 1.2;
        }
        .portal-lead { margin: 10px 0 32px; font-size: 15px; line-height: 1.5; color: #A9A39A; }
        .portal-error { margin: 0 0 16px; padding: 12px 14px; border: 1px solid #5A2A2A; background: #1A1010; color: #F0C7C7; font-size: 13px; }
        .portal-cards { display: flex; flex-direction: column; gap: 12px; }
        .portal-card-form { margin: 0; }
        .portal-card {
          display: flex; align-items: center; gap: 16px;
          width: 100%;
          padding: 20px 22px;
          border: 1px solid #2A2824;
          background: #111111;
          color: inherit;
          text-decoration: none;
          text-align: left;
          font: inherit;
          cursor: pointer;
          transition: border-color .15s ease, background .15s ease;
        }
        .portal-card:hover { border-color: var(--gold); background: #161616; }
        .portal-mark {
          width: 40px; height: 40px; flex: 0 0 40px;
          display: grid; place-items: center;
          border: 1px solid #3A342C; color: var(--gold);
        }
        .portal-mark svg { width: 20px; height: 20px; }
        .portal-card-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
        .portal-card-title { font-size: 16px; font-weight: 600; }
        .portal-card-description { font-size: 13px; color: #A9A39A; }
        .portal-card-arrow { margin-left: auto; color: #A9A39A; font-size: 18px; }
        .portal-card:hover .portal-card-arrow { color: var(--gold); }
        @media (max-width: 640px) {
          .portal-shell { padding: 24px 16px 32px; }
          .portal-body { margin-top: 40px; }
          .portal-body h1 { font-size: 26px; }
        }
      `}</style>
    </main>
  );
}

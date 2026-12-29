import type { Metadata } from "next";
import { connectResearchDeskAction } from "./actions";

export const metadata: Metadata = {
  title: "Admin Portal | The Mmwa Health Network",
  robots: { index: false, follow: false },
};

function Mark({ kind }: { kind: "website" | "research" }) {
  return (
    <div className="portal-mark" aria-hidden="true">
      {kind === "website" ? (
        <svg viewBox="0 0 64 64" fill="none">
          <rect x="7" y="9" width="50" height="45" stroke="currentColor" strokeWidth="2" />
          <path d="M7 20h50M15 15h2m7 0h2m7 0h2M16 29h17M16 36h31M16 43h24" stroke="currentColor" strokeWidth="2" />
          <path d="M43 29h4" stroke="currentColor" strokeWidth="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="27" cy="27" r="17" stroke="currentColor" strokeWidth="2" />
          <path d="m40 40 15 15M19 27h16M27 19v16M48 9h8M52 5v8" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}
    </div>
  );
}

function DashboardCard({
  href,
  title,
  eyebrow,
  kind,
  number,
  action,
}: {
  href?: string;
  title: string;
  eyebrow: string;
  kind: "website" | "research";
  number: string;
  action?: typeof connectResearchDeskAction;
}) {
  const className = `portal-card portal-card-${kind}`;
  const content = (
    <>
      <div className="portal-card-top">
        <span className="portal-card-number">{number}</span>
        <span className="portal-card-open" aria-hidden="true">↗</span>
      </div>
      <Mark kind={kind} />
      <div className="portal-card-bottom">
        <div>
          <div className="portal-card-eyebrow">{eyebrow}</div>
          <h2>{title}</h2>
        </div>
        <span className="portal-card-enter">ENTER <span aria-hidden="true">→</span></span>
      </div>
      <span className="portal-card-watermark" aria-hidden="true">{number}</span>
    </>
  );

  if (action) {
    return (
      <form action={action} className="portal-card-form">
        <button type="submit" className={className}>{content}</button>
      </form>
    );
  }

  return <a href={href ?? "/admin"} className={className}>{content}</a>;
}

export default function AdminPortalPage() {
  return (
    <main className="portal-shell">
      <div className="portal-grain" aria-hidden="true" />
      <header className="portal-header">
        <div className="portal-brand">
          <div className="portal-monogram">M<span>.</span></div>
          <div>
            <div className="portal-brand-name">THE MMWA HEALTH NETWORK</div>
            <div className="portal-brand-sub">INDEPENDENT HEALTH JOURNALISM</div>
          </div>
        </div>
        <div className="portal-header-tag"><span /> SECURE ADMINISTRATION</div>
      </header>

      <section className="portal-intro">
        <div className="portal-kicker"><span>THE NEWSROOM</span><i /></div>
        <h1>THE<br /><em>CONTROL</em> ROOM<span className="portal-period">.</span></h1>
        <div className="portal-intro-bottom">
          <p>One network. Two workspaces.<br />Choose where you want to work.</p>
          <div className="portal-edition">MMWA <b>／</b> ADMIN PORTAL <b>／</b> 2026</div>
        </div>
      </section>

      <section className="portal-dashboards" aria-label="Choose a dashboard">
        <DashboardCard href="/admin" title="Website Administration" eyebrow="PUBLICATION MANAGEMENT" kind="website" number="01" />
        <DashboardCard action={connectResearchDeskAction} title="Research Desk" eyebrow="EDITORIAL INTELLIGENCE" kind="research" number="02" />
      </section>

      <footer className="portal-footer">
        <span>THE MMWA HEALTH NETWORK</span>
        <span>IF IT’S HEALTH, IT’S HERE.</span>
        <span>EST. <b>MMWA</b></span>
      </footer>

      <style>{`
        * { box-sizing: border-box; }
        .portal-shell {
          --gold: #D8B66C;
          --gold-bright: #F0D18B;
          --ink: #080808;
          position: relative; isolation: isolate; overflow: hidden;
          min-height: 100vh; padding: 34px clamp(22px, 6vw, 88px) 24px;
          color: #F5F1E8; background: var(--ink);
          display: flex; flex-direction: column;
          font-family: Arial, Helvetica, sans-serif;
        }
        .portal-grain {
          position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .19;
          background-image: repeating-linear-gradient(0deg, transparent 0, transparent 3px, rgba(255,255,255,.025) 4px);
        }
        .portal-shell:before {
          content: ""; position: absolute; z-index: -1; width: 65vw; height: 65vw;
          right: -25vw; top: -34vw; border: 1px solid rgba(216,182,108,.14);
          border-radius: 50%; box-shadow: 0 0 0 70px rgba(216,182,108,.025), 0 0 0 140px rgba(216,182,108,.018);
        }
        .portal-header { display:flex; align-items:center; justify-content:space-between; gap:20px; padding-bottom:23px; border-bottom:1px solid #393329; }
        .portal-brand { display:flex; align-items:center; gap:13px; }
        .portal-monogram { width:43px; height:43px; display:grid; place-items:center; border:1px solid var(--gold); color:#F5F1E8; font: bold 27px Georgia,serif; }
        .portal-monogram span { color:var(--gold); }
        .portal-brand-name { font-size:12px; font-weight:800; letter-spacing:.16em; }
        .portal-brand-sub { margin-top:5px; color:#A79B83; font-size:8px; letter-spacing:.22em; }
        .portal-header-tag { color:#B8AD99; font-size:9px; letter-spacing:.18em; display:flex; align-items:center; gap:9px; }
        .portal-header-tag span { width:7px; height:7px; background:var(--gold); box-shadow:0 0 12px var(--gold); }
        .portal-intro { max-width:1100px; width:100%; margin:clamp(54px,8vh,92px) auto 42px; }
        .portal-kicker { display:flex; align-items:center; gap:14px; color:var(--gold); font-size:10px; font-weight:800; letter-spacing:.28em; }
        .portal-kicker i { display:block; width:72px; height:1px; background:var(--gold); }
        .portal-intro h1 { margin:22px 0 15px; font-size:clamp(62px,11vw,148px); line-height:.78; letter-spacing:-.085em; font-weight:900; }
        .portal-intro h1 em { color:var(--gold); font-style:normal; }
        .portal-period { color:#F5F1E8; }
        .portal-intro-bottom { display:flex; align-items:flex-end; justify-content:space-between; gap:20px; margin-top:30px; }
        .portal-intro-bottom p { margin:0; color:#BDB5A7; font:16px/1.5 Georgia,serif; }
        .portal-edition { color:#817867; font-size:9px; letter-spacing:.17em; }
        .portal-edition b { color:var(--gold); padding:0 6px; }
        .portal-dashboards { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; max-width:1100px; width:100%; margin:0 auto; }
        .portal-card {
          min-height:300px; position:relative; isolation:isolate; overflow:hidden;
          display:flex; flex-direction:column; justify-content:space-between;
          padding:25px 27px 24px; text-decoration:none; color:#F5F1E8;
          border:1px solid #51442D; background:#15130F;
          transition:transform .2s ease,border-color .2s ease,background .2s ease;
        }
        .portal-card:before { content:""; position:absolute; inset:0; z-index:-1; opacity:.5; background:linear-gradient(130deg,rgba(216,182,108,.12),transparent 48%),repeating-linear-gradient(135deg,transparent 0,transparent 28px,rgba(216,182,108,.035) 29px,transparent 30px); }
        .portal-card-research { background:#111211; border-color:#4C4C3D; }
        .portal-card-research:before { background:linear-gradient(130deg,rgba(216,182,108,.09),transparent 50%),repeating-linear-gradient(45deg,transparent 0,transparent 32px,rgba(216,182,108,.035) 33px,transparent 34px); }
        .portal-card:hover { transform:translateY(-5px); border-color:var(--gold-bright); background:#1D1911; }
        .portal-card:focus-visible { outline:2px solid var(--gold-bright); outline-offset:5px; }
        .portal-card-top { display:flex; justify-content:space-between; align-items:center; }
        .portal-card-number { color:var(--gold); font-size:12px; font-weight:800; letter-spacing:.2em; }
        .portal-card-open { width:38px; height:38px; display:grid; place-items:center; border:1px solid #77613A; color:var(--gold); font-size:22px; }
        .portal-mark { width:76px; height:76px; color:var(--gold); margin-top:20px; }
        .portal-mark svg { width:100%; height:100%; }
        .portal-card-bottom { display:flex; justify-content:space-between; align-items:flex-end; gap:15px; margin-top:25px; }
        .portal-card-eyebrow { color:var(--gold); font-size:9px; font-weight:800; letter-spacing:.2em; margin-bottom:10px; }
        .portal-card h2 { margin:0; max-width:360px; font-size:clamp(23px,3vw,34px); line-height:1.04; letter-spacing:-.055em; font-weight:800; }
        .portal-card-enter { flex:none; color:#D4C8B2; font-size:9px; font-weight:800; letter-spacing:.16em; white-space:nowrap; }
        .portal-card-enter span { color:var(--gold); font-size:16px; margin-left:6px; }
        .portal-card-watermark { position:absolute; right:14px; bottom:-62px; z-index:-1; color:rgba(216,182,108,.045); font-size:220px; line-height:1; font-weight:900; letter-spacing:-.1em; }
        .portal-footer { max-width:1100px; width:100%; margin: auto auto 0; padding-top:24px; display:flex; justify-content:space-between; gap:16px; color:#756D60; font-size:8px; letter-spacing:.2em; }
        .portal-footer b { color:var(--gold); }
        @media(max-width:700px) {
          .portal-shell { padding:22px 18px 20px; }
          .portal-header-tag { font-size:7px; letter-spacing:.1em; }
          .portal-brand-name { font-size:10px; letter-spacing:.1em; }
          .portal-intro { margin:64px auto 34px; }
          .portal-intro h1 { font-size:clamp(58px,15vw,100px); }
          .portal-intro-bottom { align-items:flex-start; flex-direction:column; }
          .portal-dashboards { grid-template-columns:1fr; }
          .portal-card { min-height:260px; }
          .portal-footer { flex-wrap:wrap; font-size:7px; }
        }
        @media(prefers-reduced-motion:reduce) { .portal-card { transition:none; } }
      `}</style>
    </main>
  );
}

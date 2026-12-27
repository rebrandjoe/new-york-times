import { researchSignOutAction } from "@/lib/research/auth";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Settings | Research Desk" };

export default async function ResearchSettingsPage() {
  const { user } = await requireResearchUser();

  return (
    <>
      <p className="rd-kicker">Settings</p>
      <h1 className="rd-title">Desk account</h1>
      <p className="rd-lead">
        This account belongs to the Research Desk project. Signing out here does not use the public
        website sign-out.
      </p>
      <section className="rd-panel" style={{ marginTop: 18, maxWidth: 640 }}>
        <h2>What this desk can reach</h2>
        <ul className="rd-list">
          <li>The public JosephMmwa.com search page and up to three article pages.</li>
          <li>The WHO English news feed.</li>
          <li>
            {process.env.DEEPSEEK_API_KEY
              ? "DeepSeek live web search is configured for this deployment. Searches are capped at three queries and six sources."
              : "DeepSeek live web search is not configured. Add DEEPSEEK_API_KEY to the Vercel Preview environment. No live sources will be invented."}
          </li>
          <li>Search Console is not connected, so no traffic figures are shown.</li>
        </ul>
      </section>
      <section className="rd-panel" style={{ marginTop: 18, maxWidth: 640 }}>
        <h2>Signed in</h2>
        <p className="rd-muted" style={{ marginTop: 8 }}>
          {user.email}
        </p>
        <form action={researchSignOutAction} style={{ marginTop: 16 }}>
          <button type="submit" className="rd-btn">
            Sign out of the Research Desk
          </button>
        </form>
      </section>
    </>
  );
}

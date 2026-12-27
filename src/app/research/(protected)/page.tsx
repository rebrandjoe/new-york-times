import Link from "next/link";
import { SessionList, type DeskSession } from "@/components/research/SessionList";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Dashboard | Research Desk",
};

export default async function ResearchDeskPage() {
  const { supabase, user } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .select("id, title, topic, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(5);

  const sessions = (data ?? []) as DeskSession[];
  const inProgress = sessions.filter((session) => session.status === "investigating").length;

  return (
    <>
      <p className="rd-kicker">Dashboard</p>
      <h1 className="rd-title">Newsroom workspace</h1>
      <p className="rd-lead">
        Signed in as {user.email}. This desk is separate from the public website. It shows only
        Research Desk records.
      </p>

      <div className="rd-grid">
        <section className="rd-panel">
          <h2>Recent sessions</h2>
          <p className="rd-stat">{sessions.length}</p>
          <p className="rd-muted">Showing the latest five records.</p>
        </section>
        <section className="rd-panel">
          <h2>In progress</h2>
          <p className="rd-stat">{inProgress}</p>
          <p className="rd-muted">Sessions marked in progress among those five.</p>
        </section>
        <section className="rd-panel">
          <h2>Collection</h2>
          <p className="rd-stat">Off</p>
          <p className="rd-muted">Source discovery and automated checks are not running.</p>
        </section>
      </div>

      {error && (
        <div className="rd-alert" role="alert">
          <strong>Error</strong>
          Sessions could not be loaded.
        </div>
      )}

      <section className="rd-panel" style={{ marginTop: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <h2>Latest sessions</h2>
          <Link href="/research/new" className="rd-btn" style={{ textDecoration: "none" }}>
            New session
          </Link>
        </div>
        <SessionList sessions={sessions} />
      </section>
    </>
  );
}

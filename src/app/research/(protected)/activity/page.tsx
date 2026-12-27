import { SessionList, type DeskSession } from "@/components/research/SessionList";
import { StatusBadge } from "@/components/research/StatusBadge";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Activity | Research Desk" };

export default async function ActivityPage() {
  const { supabase } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .select("id, title, topic, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(20);
  const sessions = (data ?? []) as DeskSession[];

  return (
    <>
      <p className="rd-kicker">Activity</p>
      <h1 className="rd-title">What changed</h1>
      <p className="rd-lead">
        This list is the Research Desk session record. There is no separate automated monitor yet.
      </p>
      <div className="rd-panel" style={{ marginTop: 18 }}>
        <h2>Monitor</h2>
        <p className="rd-muted" style={{ marginTop: 8 }}>
          <StatusBadge tone="idle" label="Automated collection is off" />
        </p>
        {error && (
          <div className="rd-alert" role="alert">
            <strong>Error</strong>
            Activity could not be loaded.
          </div>
        )}
        <SessionList sessions={sessions} />
      </div>
    </>
  );
}

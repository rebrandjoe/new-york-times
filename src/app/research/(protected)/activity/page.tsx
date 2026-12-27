import Link from "next/link";
import { LiveRefresh } from "@/components/research/LiveRefresh";
import { requireResearchUser } from "@/lib/research/guard";
import { readActivity, safeHttpUrl } from "@/lib/research/workspace-text";

export const metadata = { title: "Activity | Research Desk" };

export default async function ActivityPage() {
  const { supabase } = await requireResearchUser();
  const [{ data: sessions }, { data: notes }] = await Promise.all([
    supabase.from("research_sessions").select("id, title, status, updated_at").order("updated_at", { ascending: false }).limit(40),
    supabase.from("editorial_memory").select("session_id, note").eq("topic", "desk:activity"),
  ]);
  const titles = new Map((sessions ?? []).map((session) => [session.id, session.title]));
  const running = (sessions ?? []).some((session) => session.status === "investigating");
  const rows = (notes ?? []).flatMap((note) =>
    readActivity(note.note).map((event) => ({
      ...event,
      sessionId: note.session_id,
      title: titles.get(note.session_id ?? "") ?? "Investigation",
    }))
  );

  return (
    <>
      <LiveRefresh active={running} />
      <p className="rd-kicker">Activity</p>
      <h1 className="rd-title">Research timeline</h1>
      <p className="rd-lead">Each line is a saved operation. A step stays pending until the desk actually starts it.</p>
      <ul className="rd-list">
        {rows.length === 0 && <li className="rd-muted">No research has been started.</li>}
        {rows.map((event) => {
          const href = safeHttpUrl(event.detail);
          return (
            <li key={`${event.sessionId}-${event.id}`} className="rd-row">
              <Link href={event.sessionId ? `/research?session=${event.sessionId}` : "/research"}>{event.title}</Link>
              <strong style={{ display: "block", marginTop: 6 }}>{event.label}</strong>
              <div className={`rd-status rd-status-${event.status === "completed" ? "ok" : event.status === "failed" ? "bad" : event.status === "running" ? "warn" : "idle"}`}>
                {event.status}
                {event.at ? ` · ${new Date(event.at).toLocaleString()}` : ""}
              </div>
              {href ? (
                <a href={href} target="_blank" rel="noreferrer">View source</a>
              ) : (
                event.detail && <p className="rd-muted">{event.detail}</p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

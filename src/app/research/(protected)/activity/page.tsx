import Link from "next/link";
import { archiveInvestigation, deleteInvestigation, duplicateInvestigation } from "@/lib/research/workspace";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Activity | Research Desk" };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function ActivityPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const { supabase } = await requireResearchUser();
  const { data } = await supabase
    .from("research_sessions")
    .select("id, title, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(50);
  const sessions = (data ?? []).filter((session) => !query || session.title.toLowerCase().includes(query));

  return (
    <>
      <p className="rd-kicker">Activity</p>
      <h1 className="rd-title">Investigations</h1>
      <form className="rd-form" action="/research/activity">
        <label>
          Search history
          <input name="q" defaultValue={q ?? ""} placeholder="Title" />
        </label>
      </form>
      <ul className="rd-list">
        {sessions.length === 0 && <li className="rd-muted">No saved investigations.</li>}
        {sessions.map((session) => (
          <li key={session.id} className="rd-row">
            <Link href={`/research?session=${session.id}`}>
              <strong>{session.title}</strong>
            </Link>
            <p className="rd-muted">
              {session.status} · {new Date(session.updated_at).toLocaleString()}
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              <form action={duplicateInvestigation}>
                <input type="hidden" name="id" value={session.id} />
                <button className="rd-btn-ghost" type="submit">
                  Duplicate
                </button>
              </form>
              <form action={archiveInvestigation}>
                <input type="hidden" name="id" value={session.id} />
                <button className="rd-btn-ghost" type="submit">
                  Archive
                </button>
              </form>
              <form action={deleteInvestigation}>
                <input type="hidden" name="id" value={session.id} />
                <input name="confirm" placeholder="type delete" aria-label="Type delete to confirm" />
                <button className="rd-btn-ghost" type="submit">
                  Delete
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

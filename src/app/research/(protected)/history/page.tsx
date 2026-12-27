import Link from "next/link";
import { requireResearchUser } from "@/lib/research/guard";
import { archiveInvestigation, deleteInvestigation, renameInvestigation } from "@/lib/research/workspace";
import { investigationGroup } from "@/lib/research/workspace-text";

export const metadata = { title: "History | Research Desk" };

export default async function HistoryPage() {
  const { supabase } = await requireResearchUser();
  const { data } = await supabase
    .from("research_sessions")
    .select("id, title, status, updated_at")
    .order("updated_at", { ascending: false })
    .limit(80);
  const groups = ["Today", "Yesterday", "This week", "Older"] as const;

  return (
    <>
      <h1 className="rd-title">History</h1>
      <p className="rd-lead">Open an investigation to continue it. Rename, archive or delete it here.</p>
      {groups.map((group) => {
        const items = (data ?? []).filter((item) => investigationGroup(item.updated_at) === group);
        if (items.length === 0) return null;
        return (
          <section key={group}>
            <p className="rd-kicker">{group}</p>
            <ul className="rd-list">
              {items.map((item) => (
                <li key={item.id} className="rd-history">
                  <Link href={`/research?session=${item.id}`}><strong>{item.title}</strong></Link>
                  <p className="rd-muted">{item.status} · {new Date(item.updated_at).toLocaleString()}</p>
                  <form action={renameInvestigation} className="rd-inline">
                    <input type="hidden" name="id" value={item.id} />
                    <input name="title" defaultValue={item.title} aria-label={`Rename ${item.title}`} />
                    <button type="submit" className="rd-btn-ghost">Rename</button>
                  </form>
                  <form action={archiveInvestigation}>
                    <input type="hidden" name="id" value={item.id} />
                    <button type="submit" className="rd-btn-ghost">Archive</button>
                  </form>
                  <form action={deleteInvestigation} className="rd-inline">
                    <input type="hidden" name="id" value={item.id} />
                    <input name="confirm" placeholder="type delete" aria-label="Type delete to confirm" />
                    <button type="submit" className="rd-btn-ghost">Delete</button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {(data ?? []).length === 0 && <p className="rd-muted">No investigations yet.</p>}
    </>
  );
}

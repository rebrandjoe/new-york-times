import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/research/StatusBadge";
import { sessionStatus } from "@/components/research/SessionList";
import { requireResearchUser } from "@/lib/research/guard";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return { title: `Session ${id.slice(0, 8)} | Research Desk` };
}

export default async function SessionDetailPage({ params }: Props) {
  const { id } = await params;
  const { supabase } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .select("id, title, topic, status, seed_url, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) notFound();
  const status = sessionStatus(data.status);

  return (
    <>
      <p className="rd-kicker">Session</p>
      <h1 className="rd-title">{data.title}</h1>
      <p className="rd-lead">{data.topic || "No topic recorded."}</p>
      <p style={{ marginTop: 14 }}>
        <StatusBadge tone={status.tone} label={status.label} />
      </p>
      <div className="rd-split">
        <section className="rd-panel">
          <h2>Record</h2>
          <p className="rd-muted" style={{ marginTop: 8 }}>
            Opened {new Date(data.created_at).toLocaleString()}
          </p>
          <p className="rd-muted">Updated {new Date(data.updated_at).toLocaleString()}</p>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            {data.seed_url ? (
              <a href={data.seed_url} style={{ color: "#d71920" }}>
                Seed link
              </a>
            ) : (
              "No seed link."
            )}
          </p>
        </section>
        <section className="rd-panel">
          <h2>Evidence</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            <StatusBadge tone="idle" label="No passages saved" />
          </p>
        </section>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Reports | Research Desk" };

export default async function ReportsPage() {
  const { supabase } = await requireResearchUser();
  const { data } = await supabase
    .from("research_reports")
    .select("id, session_id, summary, created_at")
    .order("created_at", { ascending: false });

  return (
    <>
      <p className="rd-kicker">Reports</p>
      <h1 className="rd-title">Saved reports</h1>
      <ul className="rd-list">
        {(data ?? []).length === 0 && <li className="rd-muted">No report has been saved yet.</li>}
        {(data ?? []).map((report) => (
          <li key={report.id} className="rd-row">
            <Link href={`/research?session=${report.session_id}`}>Open investigation</Link>
            <p className="rd-muted">{new Date(report.created_at).toLocaleString()}</p>
            <p className="rd-lead">{report.summary.slice(0, 280)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

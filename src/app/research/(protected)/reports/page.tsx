import Link from "next/link";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Reports | Research Desk" };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function ReportsPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const query = (q ?? "").trim().toLowerCase();
  const { supabase } = await requireResearchUser();
  const { data } = await supabase
    .from("research_reports")
    .select("id, session_id, summary, created_at")
    .order("created_at", { ascending: false });
  const reports = (data ?? []).filter((report) => !query || report.summary.toLowerCase().includes(query));

  return (
    <>
      <p className="rd-kicker">Reports</p>
      <h1 className="rd-title">Saved reports</h1>
      <form className="rd-form" action="/research/reports">
        <label>
          Search reports
          <input name="q" defaultValue={q ?? ""} placeholder="Summary" />
        </label>
      </form>
      <ul className="rd-list">
        {reports.length === 0 && <li className="rd-muted">No report has been saved yet.</li>}
        {reports.map((report) => (
          <li key={report.id} className="rd-row">
            <Link href={`/research/reports/${report.id}`}>Open report</Link>
            <p className="rd-muted">{new Date(report.created_at).toLocaleString()}</p>
            <p className="rd-lead">{report.summary.slice(0, 280)}</p>
            <p>
              <Link href={`/research?session=${report.session_id}`}>Open investigation</Link>
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

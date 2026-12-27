import Link from "next/link";
import { notFound } from "next/navigation";
import { requireResearchUser } from "@/lib/research/guard";
import { isResearchSessionId } from "@/lib/research/session-id";
import { safeHttpUrl } from "@/lib/research/workspace-text";

export const metadata = { title: "Report | Research Desk" };

type Props = { params: Promise<{ id: string }> };

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  if (!isResearchSessionId(id)) notFound();
  const { supabase } = await requireResearchUser();
  const { data: report } = await supabase
    .from("research_reports")
    .select("id, session_id, summary, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!report) notFound();

  const [{ data: items }, { data: sources }, { data: claims }, { data: assessments }, { data: seo }] = await Promise.all([
    supabase.from("research_report_items").select("kind, body, position").eq("report_id", report.id).order("position"),
    supabase.from("research_sources").select("id, title, url, institution, published_at, kind").eq("session_id", report.session_id),
    supabase.from("research_claims").select("id, statement, position").eq("session_id", report.session_id).order("position"),
    supabase.from("claim_assessments").select("claim_id, status, rationale").eq("session_id", report.session_id),
    supabase.from("seo_observations").select("provider, recommendation").eq("session_id", report.session_id).order("created_at", { ascending: false }).limit(1),
  ]);
  const byClaim = new Map((assessments ?? []).map((row) => [row.claim_id, row]));

  return (
    <>
      <p className="rd-kicker">Report</p>
      <h1 className="rd-title">Research report</h1>
      <p className="rd-muted">{new Date(report.created_at).toLocaleString()}</p>
      <p><Link href={`/research?session=${report.session_id}`}>Open the original investigation</Link></p>
      {report.summary.split("\n\n").map((paragraph) => (
        <p key={paragraph.slice(0, 48)} className="rd-lead">{paragraph}</p>
      ))}
      <h2>Findings</h2>
      <ul className="rd-list">
        {(items ?? []).map((item) => (
          <li key={`${item.position}-${item.body.slice(0, 24)}`} className="rd-row">
            <strong>{item.kind === "finding" ? "Finding" : "Recommendation"}</strong>
            <p className="rd-muted">{item.body}</p>
          </li>
        ))}
      </ul>
      <h2>Sources</h2>
      <ul className="rd-list">
        {(sources ?? []).length === 0 && <li className="rd-muted">No source was saved for this report.</li>}
        {(sources ?? []).map((source) => {
          const href = safeHttpUrl(source.url);
          return (
            <li key={source.id} className="rd-row">
              <strong>{source.institution || source.kind}</strong>
              <p className="rd-muted">{source.title}</p>
              {source.published_at && <p className="rd-muted">Published {new Date(source.published_at).toLocaleDateString()}</p>}
              {href && <a href={href} target="_blank" rel="noreferrer">View source</a>}
            </li>
          );
        })}
      </ul>
      <h2>Claims</h2>
      <ul className="rd-list">
        {(claims ?? []).map((claim) => {
          const assessment = byClaim.get(claim.id);
          return (
            <li key={claim.id} className="rd-row">
              <p>{claim.statement}</p>
              <p className="rd-muted">{assessment ? `${assessment.status}. ${assessment.rationale}` : "No assessment was saved."}</p>
            </li>
          );
        })}
      </ul>
      {seo?.[0] && (
        <>
          <h2>SEO</h2>
          <p className="rd-muted">Provider: {seo[0].provider}. {seo[0].recommendation}</p>
        </>
      )}
    </>
  );
}

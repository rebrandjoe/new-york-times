import { createResearchClient } from "@/lib/research/supabase-server";
import { requireResearchUser } from "@/lib/research/guard";
import { isResearchSessionId } from "@/lib/research/session-id";

export async function GET(request: Request) {
  await requireResearchUser();
  const sessionId = new URL(request.url).searchParams.get("session") ?? "";
  if (!isResearchSessionId(sessionId)) return Response.json({ ok: false }, { status: 400 });
  const supabase = await createResearchClient();
  const [{ data: session }, { data: memory }, { data: sources }, { data: report }] = await Promise.all([
    supabase.from("research_sessions").select("status, updated_at, title").eq("id", sessionId).maybeSingle(),
    supabase
      .from("editorial_memory")
      .select("note")
      .eq("session_id", sessionId)
      .eq("topic", "desk:activity")
      .order("created_at", { ascending: false })
      .limit(1),
    supabase.from("research_sources").select("id, title, url, institution, kind, retrieved_at").eq("session_id", sessionId),
    supabase.from("research_reports").select("id, summary, created_at").eq("session_id", sessionId).order("created_at", { ascending: false }).limit(1),
  ]);
  if (!session) return Response.json({ ok: false }, { status: 404 });
  const reportRow = report?.[0] ?? null;
  let items: { kind: string; body: string }[] = [];
  if (reportRow) {
    const { data } = await supabase
      .from("research_report_items")
      .select("kind, body, position")
      .eq("report_id", reportRow.id)
      .order("position");
    items = data ?? [];
  }
  const { data: seo } = await supabase
    .from("seo_observations")
    .select("provider, subject, recommendation, measured")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(1);
  return Response.json({
    ok: true,
    status: session.status,
    updatedAt: session.updated_at,
    activity: memory?.[0]?.note ?? "",
    sources: sources ?? [],
    report: reportRow ? { summary: reportRow.summary, items } : null,
    seo: seo?.[0] ?? null,
  });
}

import { createResearchClient } from "@/lib/research/supabase-server";
import { requireResearchUser } from "@/lib/research/guard";
import { isResearchSessionId } from "@/lib/research/session-id";
import { describeSources } from "@/lib/research/panel";
import { readActivity } from "@/lib/research/workspace-text";

export async function GET(request: Request) {
  await requireResearchUser();
  const sessionId = new URL(request.url).searchParams.get("session") ?? "";
  if (!isResearchSessionId(sessionId)) return Response.json({ ok: false }, { status: 400 });
  const supabase = await createResearchClient();
  const [{ data: session }, { data: memory }, { data: sources }, { data: passages }, { data: report }] = await Promise.all([
    supabase.from("research_sessions").select("status, updated_at, title").eq("id", sessionId).maybeSingle(),
    supabase
      .from("editorial_memory")
      .select("note")
      .eq("session_id", sessionId)
      .eq("topic", "desk:activity")
      .order("created_at", { ascending: false })
      .limit(1),
    supabase.from("research_sources").select("id, title, url, institution, published_at").eq("session_id", sessionId),
    supabase.from("research_passages").select("source_id, body, locator").eq("session_id", sessionId),
    supabase.from("research_reports").select("id, summary, created_at").eq("session_id", sessionId).order("created_at", { ascending: false }).limit(1),
  ]);
  if (!session) return Response.json({ ok: false }, { status: 404 });
  const activity = memory?.[0]?.note ?? "";
  const failedUrls = readActivity(activity)
    .filter((event) => event.status === "failed")
    .map((event) => event.detail)
    .filter((detail) => detail.startsWith("http"));
  const reportRow = report?.[0] ?? null;
  return Response.json({
    ok: true,
    status: session.status,
    updatedAt: session.updated_at,
    activity,
    sources: describeSources(sources ?? [], passages ?? [], failedUrls),
    report: reportRow ? { id: reportRow.id, summary: reportRow.summary } : null,
  });
}
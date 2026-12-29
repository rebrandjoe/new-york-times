import { after } from "next/server";
import { runInvestigation } from "@/lib/research/investigate";
import { isResearchSessionId } from "@/lib/research/session-id";
import { authorizeResearchApi } from "@/lib/research/guard";

export const maxDuration = 60;

export async function POST(request: Request) {
  const auth = await authorizeResearchApi();
  if (!auth.ok) return auth.response;

  const body = (await request.json()) as { sessionId?: string };
  const sessionId = body.sessionId ?? "";
  if (!isResearchSessionId(sessionId)) {
    return Response.json({ ok: false, message: "Missing investigation." }, { status: 400 });
  }

  const { data } = await auth.supabase.from("research_sessions").select("id").eq("id", sessionId).maybeSingle();
  if (!data) return Response.json({ ok: false, message: "Investigation not found." }, { status: 404 });

  await auth.supabase.from("research_sessions").update({ status: "investigating" }).eq("id", sessionId);
  const work = runInvestigation(auth.supabase, auth.user.id, sessionId);
  after(() => work);
  return Response.json({ ok: true });
}
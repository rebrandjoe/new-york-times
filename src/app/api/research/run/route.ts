import { after } from "next/server";
import { runInvestigation } from "@/lib/research/investigate";
import { isResearchSessionId } from "@/lib/research/session-id";
import { createResearchClient } from "@/lib/research/supabase-server";
import { requireResearchUser } from "@/lib/research/guard";

export const maxDuration = 60;

export async function POST(request: Request) {
  const { user } = await requireResearchUser();
  const body = (await request.json()) as { sessionId?: string };
  const sessionId = body.sessionId ?? "";
  if (!isResearchSessionId(sessionId)) {
    return Response.json({ ok: false, message: "Missing investigation." }, { status: 400 });
  }

  const supabase = await createResearchClient();
  const { data } = await supabase.from("research_sessions").select("id").eq("id", sessionId).maybeSingle();
  if (!data) return Response.json({ ok: false, message: "Investigation not found." }, { status: 404 });

  // Mark investigating before the response so a client remount after
  // navigation loads the session in the researching state and starts polling.
  await supabase.from("research_sessions").update({ status: "investigating" }).eq("id", sessionId);
  const work = runInvestigation(supabase, user.id, sessionId);
  after(() => work);
  return Response.json({ ok: true });
}

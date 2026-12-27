"use server";

import { redirect } from "next/navigation";
import type { ResearchAuthState } from "./auth-state";
import { requireResearchUser } from "./guard";
import { newResearchSessionId } from "./session-id";

function httpUrl(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function createResearchSessionAction(
  _prev: ResearchAuthState,
  formData: FormData
): Promise<ResearchAuthState> {
  const title = String(formData.get("title") ?? "").trim();
  const topic = String(formData.get("topic") ?? "").trim();
  const seed = String(formData.get("seedUrl") ?? "").trim();

  if (!title) return { status: "error", message: "Enter a session title." };
  if (seed && !httpUrl(seed)) {
    return { status: "error", message: "The seed link must start with http:// or https://." };
  }

  const { supabase, user } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .insert({
      id: newResearchSessionId(),
      owner_id: user.id,
      owner_email: user.email ?? "",
      title,
      topic: topic || null,
      seed_url: seed ? httpUrl(seed) : null,
      status: "open",
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      status: "error",
      message: "The session was not created. You must be signed in to the Research Desk.",
    };
  }

  redirect(`/research/sessions/${data.id}`);
}

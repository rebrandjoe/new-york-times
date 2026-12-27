"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireResearchUser } from "./guard";

const MATERIAL = "desk:material";
const INSTRUCTIONS = "desk:instructions";
const ACTIVITY = "desk:activity";

export type WorkspaceData = {
  id: string;
  title: string;
  status: string;
  material: string;
  instructions: string;
  activity: string;
  updatedAt: string;
};

async function memoryNote(
  supabase: Awaited<ReturnType<typeof requireResearchUser>>["supabase"],
  sessionId: string,
  topic: string
) {
  const { data } = await supabase
    .from("editorial_memory")
    .select("id, note")
    .eq("session_id", sessionId)
    .eq("topic", topic)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

async function upsertMemory(
  supabase: Awaited<ReturnType<typeof requireResearchUser>>["supabase"],
  userId: string,
  sessionId: string,
  topic: string,
  note: string
) {
  const existing = await memoryNote(supabase, sessionId, topic);
  if (existing) {
    const { error } = await supabase.from("editorial_memory").update({ note }).eq("id", existing.id);
    return error?.message ?? null;
  }
  const { error } = await supabase.from("editorial_memory").insert({
    owner_id: userId,
    session_id: sessionId,
    topic,
    note,
  });
  return error?.message ?? null;
}

export async function loadWorkspace(sessionId?: string): Promise<WorkspaceData> {
  const { supabase, user } = await requireResearchUser();
  let session: { id: string; title: string; status: string; updated_at: string } | null = null;

  if (sessionId) {
    const { data } = await supabase
      .from("research_sessions")
      .select("id, title, status, updated_at")
      .eq("id", sessionId)
      .maybeSingle();
    session = data;
  } else {
    const { data } = await supabase
      .from("research_sessions")
      .select("id, title, status, updated_at")
      .neq("status", "archived")
      .order("updated_at", { ascending: false })
      .limit(1);
    session = data?.[0] ?? null;
  }

  if (!session) {
    const { data, error } = await supabase
      .from("research_sessions")
      .insert({
        owner_id: user.id,
        owner_email: user.email ?? "",
        title: "Untitled investigation",
        status: "open",
      })
      .select("id, title, status, updated_at")
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? "The investigation could not be opened.");
    }
    session = data;
  }

  const [material, instructions, activity] = await Promise.all([
    memoryNote(supabase, session.id, MATERIAL),
    memoryNote(supabase, session.id, INSTRUCTIONS),
    memoryNote(supabase, session.id, ACTIVITY),
  ]);

  return {
    id: session.id,
    title: session.title,
    status: session.status,
    material: material?.note ?? "",
    instructions: instructions?.note ?? "",
    activity: activity?.note ?? "",
    updatedAt: session.updated_at,
  };
}

export async function saveWorkspace(input: {
  id: string;
  material: string;
  instructions: string;
}): Promise<{ ok: true; savedAt: string } | { ok: false; message: string }> {
  const { supabase, user } = await requireResearchUser();
  const title = input.material.trim().split("\n")[0]?.slice(0, 140) || "Untitled investigation";
  const { error: sessionError, data } = await supabase
    .from("research_sessions")
    .update({ title })
    .eq("id", input.id)
    .select("updated_at")
    .maybeSingle();
  if (sessionError || !data) {
    return { ok: false, message: "Save failed. The investigation was not updated." };
  }
  const materialError = await upsertMemory(supabase, user.id, input.id, MATERIAL, input.material);
  if (materialError) return { ok: false, message: "Save failed. The article text was not stored." };
  const instructionError = await upsertMemory(supabase, user.id, input.id, INSTRUCTIONS, input.instructions);
  if (instructionError) return { ok: false, message: "Save failed. The instructions were not stored." };
  return { ok: true, savedAt: data.updated_at };
}

export async function startBlankInvestigation() {
  const { supabase, user } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .insert({
      owner_id: user.id,
      owner_email: user.email ?? "",
      title: "Untitled investigation",
      status: "open",
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("A new investigation could not be created.");
  redirect(`/research?session=${data.id}`);
}

export async function archiveInvestigation(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase } = await requireResearchUser();
  await supabase.from("research_sessions").update({ status: "archived" }).eq("id", id);
  revalidatePath("/research/activity");
}

export async function deleteInvestigation(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (confirm !== "delete") return;
  const { supabase } = await requireResearchUser();
  await supabase.from("research_sessions").delete().eq("id", id);
  revalidatePath("/research/activity");
  redirect("/research");
}

export async function duplicateInvestigation(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase, user } = await requireResearchUser();
  const current = await loadWorkspace(id);
  const { data, error } = await supabase
    .from("research_sessions")
    .insert({
      owner_id: user.id,
      owner_email: user.email ?? "",
      title: `Copy of ${current.title}`.slice(0, 180),
      status: "open",
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("The investigation could not be duplicated.");
  await upsertMemory(supabase, user.id, data.id, MATERIAL, current.material);
  await upsertMemory(supabase, user.id, data.id, INSTRUCTIONS, current.instructions);
  redirect(`/research?session=${data.id}`);
}

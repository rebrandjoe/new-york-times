"use server";

import { revalidatePath } from "next/cache";
import { resultsMatchMaterial } from "./topic-match";
import { redirect } from "next/navigation";
import { requireResearchUser } from "./guard";
import { isResearchSessionId, newResearchSessionId, sessionSaveAction } from "./session-id";
import { editorText, composeEditor, keepReplacedInstructions, readActivity, readTurns, retainedSource, splitWorkspace } from "./workspace-text";
import { describeSources, type PanelSource } from "./panel";

const MATERIAL = "desk:material";
const INSTRUCTIONS = "desk:instructions";
const SOURCE = "desk:source";
const TURNS = "desk:turns";
const ACTIVITY = "desk:activity";

export type WorkspaceData = {
  id: string;
  title: string;
  status: string;
  material: string;
  instructions: string;
  activity: string;
  updatedAt: string;
  report: string;
  reportId: string;
  sources: PanelSource[];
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

function blankWorkspace(): WorkspaceData {
  return {
    id: "",
    title: "",
    status: "open",
    material: "",
    instructions: "",
    activity: "",
    updatedAt: "",
    report: "",
    reportId: "",
    sources: [],
  };
}

export async function loadWorkspace(sessionId?: string): Promise<WorkspaceData> {
  const { supabase } = await requireResearchUser();
  let session: { id: string; title: string; status: string; updated_at: string } | null = null;

  if (sessionId) {
    if (!isResearchSessionId(sessionId)) return blankWorkspace();
    const { data } = await supabase
      .from("research_sessions")
      .select("id, title, status, updated_at")
      .eq("id", sessionId)
      .maybeSingle();
    session = data;
  } else {
    // A bare /research is a new investigation. Past work stays in History.
    return blankWorkspace();
  }

  if (!session) return blankWorkspace();

  const [material, instructions, activity, source, turns, reportRows, sourceRows, passageRows] = await Promise.all([
    memoryNote(supabase, session.id, MATERIAL),
    memoryNote(supabase, session.id, INSTRUCTIONS),
    memoryNote(supabase, session.id, ACTIVITY),
    memoryNote(supabase, session.id, SOURCE),
    memoryNote(supabase, session.id, TURNS),
    supabase.from("research_reports").select("id, summary").eq("session_id", session.id).order("created_at", { ascending: false }).limit(1),
    supabase.from("research_sources").select("id, title, url, institution, published_at").eq("session_id", session.id),
    supabase.from("research_passages").select("source_id, body, locator").eq("session_id", session.id),
  ]);
  const savedTurns = readTurns(turns?.note ?? "");
  const report = reportRows.data?.[0] ?? null;
  const failedUrls = readActivity(activity?.note ?? "")
    .filter((event) => event.status === "failed")
    .map((event) => event.detail)
    .filter((detail) => detail.startsWith("http"));

  const editor = composeEditor({
    material: editorText(material?.note ?? "", instructions?.note ?? ""),
    source: source?.note ?? "",
    instructions: instructions?.note ?? "",
    turns: savedTurns,
  });
  const described = describeSources(sourceRows.data ?? [], passageRows.data ?? [], failedUrls);
  const haystack = [report?.summary ?? "", ...described.map((item) => `${item.title} ${item.institution}`)].join(" ");
  const matched = resultsMatchMaterial(editor, haystack);
  if (!matched && (described.length > 0 || report)) {
    await clearResearchResults(session.id);
  }
  return {
    id: session.id,
    title: session.title,
    status: matched ? session.status : "open",
    material: editor,
    instructions: instructions?.note ?? "",
    activity: matched ? activity?.note ?? "" : "",
    updatedAt: session.updated_at,
    report: matched ? report?.summary ?? "" : "",
    reportId: matched ? report?.id ?? "" : "",
    sources: matched ? described : [],
  };
}

export async function saveWorkspace(input: {
  id: string;
  material: string;
  instructions: string;
  expectedUpdatedAt: string;
}): Promise<{ ok: true; id: string; savedAt: string } | { ok: false; message: string; stale?: boolean }> {
  if (!isResearchSessionId(input.id)) {
    return { ok: false, message: "Save failed. The investigation id is not valid." };
  }

  const { supabase, user } = await requireResearchUser();
  const parts = splitWorkspace(input.material);
  const [storedSource, storedInstructions, storedTurns] = await Promise.all([
    memoryNote(supabase, input.id, SOURCE),
    memoryNote(supabase, input.id, INSTRUCTIONS),
    memoryNote(supabase, input.id, TURNS),
  ]);
  const source = retainedSource(storedSource?.note ?? "", parts.source);
  const turns = keepReplacedInstructions(readTurns(storedTurns?.note ?? ""), storedInstructions?.note ?? "", input.material);
  const { data: existing, error: readError } = await supabase
    .from("research_sessions")
    .select("id, title, updated_at")
    .eq("id", input.id)
    .maybeSingle();
  if (readError) return { ok: false, message: "Save failed. The investigation could not be read." };
  const derived = parts.source.trim().split("\n")[0]?.slice(0, 140) || input.material.trim().split("\n")[0]?.slice(0, 140) || "Untitled investigation";
  const currentTitle = existing?.title ?? "";
  const title = !existing || !currentTitle || currentTitle === "Untitled investigation" ? derived : currentTitle;

  const action = sessionSaveAction({
    rowExists: Boolean(existing),
    expectedUpdatedAt: input.expectedUpdatedAt,
    actualUpdatedAt: existing?.updated_at ?? "",
  });
  if (action === "stale") {
    return {
      ok: false,
      stale: true,
      message: "Save failed. A newer copy exists. Reload this investigation.",
    };
  }

  let savedAt = "";
  if (action === "insert") {
    const { data, error } = await supabase
      .from("research_sessions")
      .insert({
        id: input.id,
        owner_id: user.id,
        owner_email: user.email ?? "",
        title,
        status: "open",
      })
      .select("updated_at")
      .single();
    if (error || !data) return { ok: false, message: "Save failed. The investigation was not created." };
    savedAt = data.updated_at;
  } else {
    const { data, error } = await supabase
      .from("research_sessions")
      .update({ title })
      .eq("id", input.id)
      .eq("updated_at", existing?.updated_at ?? "")
      .select("updated_at")
      .maybeSingle();
    if (error || !data) {
      return { ok: false, stale: true, message: "Save failed. A newer copy exists. Reload this investigation." };
    }
    savedAt = data.updated_at;
  }

  const materialError = await upsertMemory(supabase, user.id, input.id, MATERIAL, input.material);
  if (materialError) return { ok: false, message: "Save failed. The article text was not stored." };
  const sourceError = await upsertMemory(supabase, user.id, input.id, SOURCE, source);
  if (sourceError) return { ok: false, message: "Save failed. The source text was not stored." };
  const instructionError = await upsertMemory(supabase, user.id, input.id, INSTRUCTIONS, parts.instructions);
  if (instructionError) return { ok: false, message: "Save failed. The instructions were not stored." };
  const turnError = await upsertMemory(supabase, user.id, input.id, TURNS, JSON.stringify(turns));
  if (turnError) return { ok: false, message: "Save failed. The instruction history was not stored." };
  revalidatePath("/research");
  return { ok: true, id: input.id, savedAt };
}


export async function clearResearchResults(sessionId: string) {
  if (!isResearchSessionId(sessionId)) return { ok: false as const };
  const { supabase } = await requireResearchUser();
  await Promise.all([
    supabase.from("research_sources").delete().eq("session_id", sessionId),
    supabase.from("research_passages").delete().eq("session_id", sessionId),
    supabase.from("research_reports").delete().eq("session_id", sessionId),
    supabase.from("editorial_memory").delete().eq("session_id", sessionId).eq("topic", "desk:activity"),
  ]);
  await supabase.from("research_sessions").update({ status: "open" }).eq("id", sessionId);
  revalidatePath("/research");
  return { ok: true as const };
}

export async function renameInvestigation(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 140);
  if (!isResearchSessionId(id) || !title) return;
  const { supabase } = await requireResearchUser();
  await supabase.from("research_sessions").update({ title }).eq("id", id);
  revalidatePath("/research");
}

export async function saveReportText(input: { sessionId: string; summary: string }) {
  if (!isResearchSessionId(input.sessionId)) return { ok: false as const, message: "The report could not be saved." };
  const { supabase } = await requireResearchUser();
  const { data } = await supabase
    .from("research_reports")
    .select("id")
    .eq("session_id", input.sessionId)
    .order("created_at", { ascending: false })
    .limit(1);
  const id = data?.[0]?.id;
  if (!id) return { ok: false as const, message: "There is no report to save yet." };
  const { error } = await supabase.from("research_reports").update({ summary: input.summary }).eq("id", id);
  return error ? { ok: false as const, message: "The report could not be saved." } : { ok: true as const };
}

export async function startBlankInvestigation() {
  const { supabase, user } = await requireResearchUser();
  const id = newResearchSessionId();
  const { error } = await supabase.from("research_sessions").insert({
    id,
    owner_id: user.id,
    owner_email: user.email ?? "",
    title: "Untitled investigation",
    status: "open",
  });
  if (error) throw new Error("A new investigation could not be created.");
  redirect(`/research?session=${id}`);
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
  const sourceId = String(formData.get("id") ?? "");
  const { supabase, user } = await requireResearchUser();
  const current = await loadWorkspace(sourceId);
  if (!current.id) throw new Error("The investigation could not be duplicated.");
  const copyId = newResearchSessionId();
  const { error } = await supabase.from("research_sessions").insert({
    id: copyId,
    owner_id: user.id,
    owner_email: user.email ?? "",
    title: `Copy of ${current.title}`.slice(0, 180),
    status: "open",
  });
  if (error) throw new Error("The investigation could not be duplicated.");
  await upsertMemory(supabase, user.id, copyId, MATERIAL, current.material);
  await upsertMemory(supabase, user.id, copyId, INSTRUCTIONS, current.instructions);
  redirect(`/research?session=${copyId}`);
}

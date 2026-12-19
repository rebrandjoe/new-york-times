"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { createSession, deleteSession, getSession, listSessions, saveSession } from "./store";
import { runInvestigation } from "./investigate";
import { generatePrivateDraft } from "./draft";
import { extractTextFromPdfBuffer } from "./pdf";
import { classifySourceKind } from "./extract";
import { randomUUID } from "node:crypto";
import type { ResearchSource } from "./types";

export type ResearchActionState = {
  status: "idle" | "error" | "success";
  message?: string;
};

export async function createResearchSessionAction(
  _prev: ResearchActionState,
  formData: FormData
): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const topic = String(formData.get("topic") ?? "").trim();
  const seedUrl = String(formData.get("seedUrl") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();

  if (!topic && !seedUrl) {
    return { status: "error", message: "Enter a topic or a URL to investigate." };
  }

  const session = await createSession({
    ownerEmail: user.email!,
    topic: topic || undefined,
    seedUrl: seedUrl || undefined,
    title: title || undefined,
  });

  revalidatePath("/research");
  redirect(`/research/${session.id}`);
}

export async function runInvestigationAction(sessionId: string): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const session = await getSession(sessionId, user.email!);
  if (!session) return { status: "error", message: "Session not found." };

  try {
    await runInvestigation(session);
  } catch (err) {
    console.error("[research] investigation failed", err);
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Investigation failed.",
    };
  }

  revalidatePath(`/research/${sessionId}`);
  return { status: "success", message: "Investigation complete." };
}

export async function generateDraftAction(sessionId: string): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const session = await getSession(sessionId, user.email!);
  if (!session) return { status: "error", message: "Session not found." };

  await generatePrivateDraft(session);
  revalidatePath(`/research/${sessionId}`);
  return { status: "success", message: "Private draft generated." };
}

export async function saveDraftNotesAction(
  sessionId: string,
  bodyMarkdown: string
): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const session = await getSession(sessionId, user.email!);
  if (!session) return { status: "error", message: "Session not found." };
  if (!session.draft) {
    session.draft = {
      updatedAt: new Date().toISOString(),
      headlines: [],
      bodyMarkdown: "",
      notes: null,
    };
  }
  session.draft.bodyMarkdown = bodyMarkdown;
  session.draft.updatedAt = new Date().toISOString();
  await saveSession(session);
  revalidatePath(`/research/${sessionId}`);
  return { status: "success", message: "Draft saved privately." };
}

export async function uploadPdfAction(
  sessionId: string,
  formData: FormData
): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const session = await getSession(sessionId, user.email!);
  if (!session) return { status: "error", message: "Session not found." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Choose a PDF file." };
  }
  if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { status: "error", message: "Only PDF uploads are supported in Phase 1." };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { status: "error", message: "PDF must be 8MB or smaller." };
  }

  const buffer = await file.arrayBuffer();
  const extracted = await extractTextFromPdfBuffer(buffer);

  const source: ResearchSource = {
    id: randomUUID(),
    kind: "document",
    title: file.name,
    url: null,
    institution: null,
    author: null,
    publishedAt: null,
    retrievedAt: new Date().toISOString(),
    excerpt: extracted.text.slice(0, 500) || extracted.note,
  };
  session.sources.push(source);
  session.evidence.push({
    id: randomUUID(),
    sourceId: source.id,
    claim: `Uploaded document: ${file.name}`,
    passage: extracted.text.slice(0, 800) || extracted.note || "No text extracted.",
    verification: extracted.text.length > 80 ? "claim_needs_confirmation" : "insufficient",
  });
  session.steps.push({
    at: new Date().toISOString(),
    message: `PDF processed: ${file.name}${extracted.note ? ` (${extracted.note})` : ""}`,
  });
  await saveSession(session);
  revalidatePath(`/research/${sessionId}`);
  return { status: "success", message: "PDF processed and attached as a private source." };
}

export async function addUrlSourceAction(
  sessionId: string,
  formData: FormData
): Promise<ResearchActionState> {
  const { user } = await requireAdmin();
  const session = await getSession(sessionId, user.email!);
  if (!session) return { status: "error", message: "Session not found." };

  const url = String(formData.get("url") ?? "").trim();
  if (!url) return { status: "error", message: "Enter a URL." };

  const { extractPublicPage } = await import("./extract");
  try {
    const page = await extractPublicPage(url);
    const source: ResearchSource = {
      id: randomUUID(),
      kind: classifySourceKind(page.url, page.title),
      title: page.title || page.url,
      url: page.url,
      institution: null,
      author: null,
      publishedAt: null,
      retrievedAt: new Date().toISOString(),
      excerpt: page.text.slice(0, 500),
    };
    session.sources.push(source);
    session.evidence.push({
      id: randomUUID(),
      sourceId: source.id,
      claim: `Content retrieved from ${source.title}`,
      passage: page.text.slice(0, 800) || "No text extracted.",
      verification:
        source.kind === "official"
          ? page.text.length > 80
            ? "official_statement"
            : "insufficient"
          : page.text.length > 80
            ? "claim_needs_confirmation"
            : "insufficient",
    });
    session.steps.push({
      at: new Date().toISOString(),
      message: `Added URL source: ${source.title}`,
    });
    await saveSession(session);
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Could not fetch URL.",
    };
  }

  revalidatePath(`/research/${sessionId}`);
  return { status: "success", message: "URL source added." };
}

export async function deleteResearchSessionAction(sessionId: string): Promise<void> {
  const { user } = await requireAdmin();
  await deleteSession(sessionId, user.email!);
  revalidatePath("/research");
  redirect("/research");
}

export async function listMyResearchSessions() {
  const { user } = await requireAdmin();
  return listSessions(user.email!);
}

export async function getMyResearchSession(id: string) {
  const { user } = await requireAdmin();
  return getSession(id, user.email!);
}

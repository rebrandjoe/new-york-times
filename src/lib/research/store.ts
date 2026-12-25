/**
 * Isolated Phase 1 store for Research Desk sessions.
 *
 * Default: JSON files under data/research/ (local / long-lived Node).
 * Does NOT touch production CMS tables or publishing.
 *
 * Optional: set RESEARCH_DATA_DIR to override the directory.
 * Durable storage: apply supabase/migrations/20261226_research_desk_schema.sql
 * on the development Supabase project only, then swap this store.
 */

import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { CreateSessionInput, ResearchSession } from "./types";

function dataDir(): string {
  return process.env.RESEARCH_DATA_DIR?.trim() || path.join(process.cwd(), "data", "research");
}

function sessionPath(id: string): string {
  return path.join(dataDir(), `${id}.json`);
}

async function ensureDir(): Promise<void> {
  await fs.mkdir(dataDir(), { recursive: true });
}

export async function listSessions(ownerEmail: string): Promise<ResearchSession[]> {
  await ensureDir();
  const names = await fs.readdir(dataDir()).catch(() => [] as string[]);
  const sessions: ResearchSession[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    try {
      const raw = await fs.readFile(path.join(dataDir(), name), "utf8");
      const s = JSON.parse(raw) as ResearchSession;
      if (s.ownerEmail === ownerEmail) sessions.push(s);
    } catch {
      // skip corrupt files
    }
  }
  return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getSession(
  id: string,
  ownerEmail: string
): Promise<ResearchSession | null> {
  try {
    const raw = await fs.readFile(sessionPath(id), "utf8");
    const s = JSON.parse(raw) as ResearchSession;
    if (s.ownerEmail !== ownerEmail) return null;
    return s;
  } catch {
    return null;
  }
}

export async function saveSession(session: ResearchSession): Promise<void> {
  await ensureDir();
  session.updatedAt = new Date().toISOString();
  await fs.writeFile(sessionPath(session.id), JSON.stringify(session, null, 2), "utf8");
}

export async function createSession(input: CreateSessionInput): Promise<ResearchSession> {
  const now = new Date().toISOString();
  const topic = input.topic?.trim() || null;
  const seedUrl = input.seedUrl?.trim() || null;
  const title =
    input.title?.trim() ||
    topic ||
    (seedUrl ? `URL investigation` : "Untitled research") ||
    "Untitled research";

  const session: ResearchSession = {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    ownerEmail: input.ownerEmail,
    title,
    topic,
    seedUrl,
    status: "open",
    sources: [],
    evidence: [],
    report: null,
    draft: null,
    steps: [{ at: now, message: "Session created." }],
  };
  await saveSession(session);
  return session;
}

export async function deleteSession(id: string, ownerEmail: string): Promise<boolean> {
  const existing = await getSession(id, ownerEmail);
  if (!existing) return false;
  await fs.unlink(sessionPath(id)).catch(() => undefined);
  return true;
}

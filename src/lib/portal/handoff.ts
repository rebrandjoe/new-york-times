import { ADMIN_EMAIL } from "@/lib/constants";

export const HANDOFF_TTL_MS = 60_000;

export type HandoffDecision = "ok" | "missing" | "expired" | "reused" | "mismatch";

export type HandoffRecord = {
  tokenHash: string;
  email: string;
  websiteUserId: string;
  expiresAt: string;
  usedAt: string | null;
};

/** Server-controlled authorization. Email is compared to the code constant, never to user_metadata. */
export function portalAuthorized(email: string | null | undefined): boolean {
  return (email ?? "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

/** Research-side proof. app_metadata is server-controlled; user_metadata is ignored. */
export function researchPortalAuthorized(user: {
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
}): boolean {
  if (!portalAuthorized(user.email)) return false;
  return user.app_metadata?.portal_admin === true;
}

export function handoffDecision(
  record: HandoffRecord | null,
  input: { tokenHash: string; email: string; websiteUserId: string; now: string }
): HandoffDecision {
  if (!record || record.tokenHash !== input.tokenHash) return "missing";
  if (record.usedAt) return "reused";
  if (Date.parse(record.expiresAt) <= Date.parse(input.now)) return "expired";
  if (!portalAuthorized(record.email) || !portalAuthorized(input.email)) return "mismatch";
  if (record.websiteUserId !== input.websiteUserId) return "mismatch";
  return "ok";
}

export function handoffExpiry(now: Date): string {
  return new Date(now.getTime() + HANDOFF_TTL_MS).toISOString();
}

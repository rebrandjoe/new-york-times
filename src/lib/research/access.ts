/** Ownership rules for the Research Desk database.
 * These mirror the proposed RLS policies. They are not a substitute for RLS.
 * The migration that creates those policies has not been applied. */

export type DbRole = "anon" | "authenticated" | "service_role";

export type ResearchActor = {
  role: DbRole;
  userId: string | null;
};

export type ClaimAssessmentStatus =
  | "supported"
  | "partially_supported"
  | "contradicted"
  | "unverified"
  | "outdated"
  | "requires_human_confirmation";

const EVIDENCE_REQUIRED: ReadonlySet<ClaimAssessmentStatus> = new Set([
  "supported",
  "partially_supported",
  "contradicted",
  "outdated",
]);

/** Postgres RLS result. service_role bypasses RLS. Anon is denied. */
export function rlsAllows(actor: ResearchActor, ownerId: string): boolean {
  if (actor.role === "service_role") return true;
  if (actor.role !== "authenticated" || actor.userId == null) return false;
  return actor.userId === ownerId;
}

/** Application rule: do not use the service role for Research Desk reads or writes. */
export function appAllows(actor: ResearchActor, ownerId: string): boolean {
  return actor.role === "authenticated" && actor.userId === ownerId;
}

export function assessmentHasRequiredEvidence(
  status: ClaimAssessmentStatus,
  passageCount: number
): boolean {
  if (!EVIDENCE_REQUIRED.has(status)) return true;
  return passageCount > 0;
}

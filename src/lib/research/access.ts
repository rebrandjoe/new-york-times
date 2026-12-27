/** Rules mirrored by the unapplied Research Desk migration.
 * These tests do not connect to Supabase and are not a substitute for RLS. */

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

/** Policies granted to authenticated. Service role is not a permitted writer. */
export function rlsAllows(actor: ResearchActor, ownerId: string): boolean {
  if (actor.role !== "authenticated" || actor.userId == null) return false;
  return actor.userId === ownerId;
}

/** Trigger rule. The service role is rejected even though it bypasses RLS. */
export function triggerAllows(actor: ResearchActor, ownerId: string): boolean {
  if (actor.role === "service_role") return false;
  return rlsAllows(actor, ownerId);
}

export function appAllows(actor: ResearchActor, ownerId: string): boolean {
  return triggerAllows(actor, ownerId);
}

export function ownershipCanChange(previousOwnerId: string, nextOwnerId: string): boolean {
  return previousOwnerId === nextOwnerId;
}

export function sessionCanChange(
  previousSessionId: string | null,
  nextSessionId: string | null
): boolean {
  if (previousSessionId === nextSessionId) return true;
  return previousSessionId != null && nextSessionId == null;
}

export function sameSessionReference(parentSessionId: string, childSessionId: string): boolean {
  return parentSessionId === childSessionId;
}

export function passageLinkIsValid(
  assessmentSessionId: string,
  passageSessionId: string,
  linkSessionId: string
): boolean {
  return (
    assessmentSessionId === linkSessionId &&
    passageSessionId === linkSessionId
  );
}

export function childBelongsToParent(parentSessionId: string, childSessionId: string): boolean {
  return parentSessionId === childSessionId;
}

export function assessmentHasRequiredEvidence(
  status: ClaimAssessmentStatus,
  sameSessionPassageCount: number
): boolean {
  if (!EVIDENCE_REQUIRED.has(status)) return true;
  return sameSessionPassageCount > 0;
}

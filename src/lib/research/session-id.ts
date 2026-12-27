const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** research_sessions.id has no database default. Callers must supply this. */
export function newResearchSessionId(): string {
  return crypto.randomUUID();
}

export function isResearchSessionId(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_V4.test(value);
}

/**
 * A missing row is inserted once. A retry of that insert updates the same id.
 * A save that does not carry the updated_at last read from the database is stale.
 */
export function sessionSaveAction(input: {
  rowExists: boolean;
  expectedUpdatedAt: string;
  actualUpdatedAt: string;
}): "insert" | "update" | "stale" {
  if (!input.rowExists) return "insert";
  if (!input.expectedUpdatedAt || input.expectedUpdatedAt === input.actualUpdatedAt) return "update";
  return "stale";
}

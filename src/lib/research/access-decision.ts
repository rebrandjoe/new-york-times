import { ADMIN_EMAIL } from "../constants";

type ResearchUser = {
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
};

export type ResearchAccess = "anonymous" | "forbidden" | "allowed";

/**
 * The only Research Desk authorization decision.
 * Email is normalized. Privilege comes only from server-controlled app_metadata.
 */
export function researchAccess(user: ResearchUser | null | undefined): ResearchAccess {
  if (!user) return "anonymous";
  const email = (user.email ?? "").trim().toLowerCase();
  if (email !== ADMIN_EMAIL.trim().toLowerCase()) return "forbidden";
  if (user.app_metadata?.portal_admin !== true) return "forbidden";
  return "allowed";
}

/** Maps an access decision to the API status used by every research route. */
export function researchApiStatus(access: ResearchAccess): 200 | 401 | 403 {
  if (access === "anonymous") return 401;
  if (access === "forbidden") return 403;
  return 200;
}
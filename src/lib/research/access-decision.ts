import { researchPortalAuthorized } from "../portal/handoff";

type ResearchUser = {
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
};

export type ResearchAccess = "anonymous" | "forbidden" | "allowed";

/** Server-side decision. Email is normalized; app_metadata is the only privilege proof. */
export function researchAccess(user: ResearchUser | null | undefined): ResearchAccess {
  if (!user) return "anonymous";
  return researchPortalAuthorized(user) ? "allowed" : "forbidden";
}
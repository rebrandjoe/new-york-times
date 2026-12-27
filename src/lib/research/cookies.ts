/** Live website project. Research Desk auth must never read or write its cookie. */
export const LIVE_SUPABASE_PROJECT_REF = "uhkmgirkogzmnkkidcgm";

/** First hostname label of a Supabase URL, or null when it is missing or the live project. */
export function researchProjectRef(url: string | undefined | null): string | null {
  if (!url) return null;
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    return null;
  }
  const ref = hostname.split(".")[0];
  if (!ref || ref === LIVE_SUPABASE_PROJECT_REF) return null;
  return ref;
}

export function researchAuthStorageKey(projectRef: string): string {
  return `sb-${projectRef}-auth-token`;
}

/** Auth cookie and its chunked siblings (`sb-<ref>-auth-token.0`). Not the live-project cookie. */
export function isResearchAuthCookie(name: string, projectRef: string): boolean {
  if (projectRef === LIVE_SUPABASE_PROJECT_REF) return false;
  const key = researchAuthStorageKey(projectRef);
  if (name === key) return true;
  const chunk = name.match(/^(.*)\.(0|[1-9][0-9]*)$/);
  return chunk?.[1] === key;
}

const DEFAULT_DESTINATION = "/research";

/** Same rules as `src/lib/auth/safe-internal-path.ts`. Kept local so this module has no path alias. */
function safeInternalPath(raw: string | null | undefined): string {
  if (raw == null) return "/";
  const original = String(raw);
  if (/[\r\n\t\0]/.test(original)) return "/";
  const path = original.trim();
  if (!path) return "/";
  if (!path.startsWith("/") || path.startsWith("//")) return "/";
  if (path.includes("://") || path.includes("\\")) return "/";
  return path;
}

function pathnameOnly(path: string): string {
  const query = path.indexOf("?");
  const hash = path.indexOf("#");
  let end = path.length;
  if (query >= 0) end = Math.min(end, query);
  if (hash >= 0) end = Math.min(end, hash);
  return path.slice(0, end);
}

function isResearchDeskPath(path: string): boolean {
  if (path === "/research/sign-in" || path.startsWith("/research/sign-in/")) return false;
  if (path === "/research/sign-up" || path.startsWith("/research/sign-up/")) return false;
  return path === "/research" || path.startsWith("/research/");
}

/** Post-auth destination. Unsafe, external, or non-desk paths fall back to `/research`. */
export function researchDestination(raw: string | null | undefined): string {
  const path = pathnameOnly(safeInternalPath(raw));
  return isResearchDeskPath(path) ? path : DEFAULT_DESTINATION;
}

export function isResearchPath(pathname: string): boolean {
  return pathname === "/research" || pathname.startsWith("/research/");
}

export function researchSignInPath(redirectTo?: string | null): string {
  const destination = researchDestination(redirectTo);
  return `/research/sign-in?redirectTo=${encodeURIComponent(destination)}`;
}

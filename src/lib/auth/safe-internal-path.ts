/**
 * Only allow same-origin relative paths for post-auth redirects.
 * Rejects protocol-relative URLs (//evil.com), backslash tricks, absolute
 * URLs, and control characters. Used by password sign-in and OAuth callback.
 */
export function safeInternalPath(raw: string | null | undefined): string {
  if (raw == null) return "/";
  const path = String(raw).trim();
  if (!path) return "/";

  // Must be a path-absolute relative URL on this origin.
  if (!path.startsWith("/") || path.startsWith("//")) return "/";

  // Absolute URLs, scheme-relative residue, Windows-style paths, null bytes.
  if (path.includes("://") || path.includes("\\") || path.includes("\0")) return "/";

  // Header / log injection via control characters in Location.
  if (/[\r\n\t]/.test(path)) return "/";

  return path;
}

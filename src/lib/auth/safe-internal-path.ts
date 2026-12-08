/**
 * Only allow same-origin relative paths for post-auth redirects.
 * Rejects protocol-relative URLs (//evil.com), backslash tricks, absolute
 * URLs, and control characters. Used by password sign-in and OAuth callback.
 */
export function safeInternalPath(raw: string | null | undefined): string {
  if (raw == null) return "/";
  const original = String(raw);

  // Reject before trim so trailing CR/LF cannot be stripped away.
  if (/[\r\n\t\0]/.test(original)) return "/";

  const path = original.trim();
  if (!path) return "/";

  // Must be a path-absolute relative URL on this origin.
  if (!path.startsWith("/") || path.startsWith("//")) return "/";

  // Absolute URLs, scheme-relative residue, Windows-style paths.
  if (path.includes("://") || path.includes("\\")) return "/";

  return path;
}

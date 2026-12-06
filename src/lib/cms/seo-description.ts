import type { CmsArticle } from "./types";

/**
 * Resolve the HTML meta description and NewsArticle JSON-LD description
 * for an article from the **dedicated SEO meta description field only**.
 *
 * Critical separation rules:
 * - Excerpt is an editorial summary for cards and listings.
 * - seoDescription is the sole source of truth for SEO / Open Graph / schema description.
 * - Never fall back to excerpt, body, or a generated string.
 * - When the dedicated field is empty, return undefined so callers can omit the tag.
 */
export function resolveArticleMetaDescription(article: {
  seoDescription?: string | null;
}): string | undefined {
  const custom = article.seoDescription?.trim();
  return custom || undefined;
}

export function resolveCmsArticleMetaDescription(
  article: Pick<CmsArticle, "seoDescription">
): string | undefined {
  return resolveArticleMetaDescription(article);
}

/**
 * Diagnostic helper: true when an article is published but has no SEO description.
 * Useful for admin warnings or monitoring — does not invent a fallback value.
 */
export function isMissingSeoDescription(article: {
  seoDescription?: string | null;
  status?: string;
}): boolean {
  if (article.status && article.status !== "published" && article.status !== "scheduled") {
    return false;
  }
  return !article.seoDescription?.trim();
}

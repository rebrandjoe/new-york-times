/**
 * Read-only access to published MMWA articles for Research Desk.
 * Reuses public CMS queries — never writes to articles.
 */

import { searchPublishedArticles, getArticleBySlug } from "@/lib/cms/queries";
import type { CmsArticle } from "@/lib/cms/types";
import type { ResearchSource } from "./types";
import { randomUUID } from "node:crypto";

function plainTextFromArticle(article: CmsArticle): string {
  const parts: string[] = [];
  if (article.excerpt) parts.push(article.excerpt);
  for (const block of article.body ?? []) {
    if (block.type === "paragraph" || block.type === "blockquote" || block.type === "pullquote") {
      parts.push(block.text);
    } else if (block.type === "heading") {
      parts.push(block.text);
    } else if (block.type === "list") {
      parts.push(block.items.join(" "));
    }
  }
  return parts.join("\n\n").slice(0, 12000);
}

export async function searchArchiveArticles(query: string, limit = 8): Promise<CmsArticle[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const rows = await searchPublishedArticles(q);
  return rows.slice(0, limit);
}

export function articleToResearchSource(article: CmsArticle): ResearchSource {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://josephmmwa.com";
  return {
    id: randomUUID(),
    kind: "mmwa_article",
    title: article.title,
    url: `${site.replace(/\/$/, "")}/article/${article.slug}`,
    institution: "The Mmwa Health Network",
    author: article.author?.name ?? "Joseph Mmwa",
    publishedAt: article.publicationDate,
    retrievedAt: new Date().toISOString(),
    excerpt: article.excerpt || plainTextFromArticle(article).slice(0, 400),
  };
}

export async function loadArticleTextBySlug(slug: string): Promise<{
  article: CmsArticle;
  text: string;
} | null> {
  const article = await getArticleBySlug(slug);
  if (!article) return null;
  return { article, text: plainTextFromArticle(article) };
}

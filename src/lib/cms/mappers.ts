import type { Article as HomepageArticle } from "@/lib/types";
import type { ContentBlock } from "./blocks";
import type { ArticleSource, ArticleStatus, CmsArticle, CmsMedia, MedicalDisclaimerMode } from "./types";

export const ARTICLE_SELECT = `
  id, slug, title, excerpt, body, region, country,
  publication_date, updated_at, read_time_minutes, status, scheduled_at, premium,
  seo_title, seo_description, canonical_url, correction_note,
  medical_disclaimer_mode,
  source_name, source_author, source_institution, source_url, source_published_at, source_additional,
  category:categories!articles_category_id_fkey(id, name, slug),
  author:authors!articles_author_id_fkey(id, name, slug, title),
  featured_image:media!articles_featured_image_id_fkey(id, type, url, alt_text, caption, credit, source, link_url),
  social_image:media!articles_social_image_id_fkey(id, type, url, alt_text, caption, credit, source, link_url),
  article_topics(topic:topics(id, name, slug))
`;

/**
 * Lightweight select for cards, lists, related articles and homepage.
 * Omits the full article body — the largest field — which is only needed
 * on the single-article page. Scoring and card rendering never use body.
 */
export const ARTICLE_CARD_SELECT = `
  id, slug, title, excerpt, region, country,
  publication_date, updated_at, read_time_minutes, status, scheduled_at, premium,
  seo_title, seo_description, canonical_url, correction_note,
  medical_disclaimer_mode,
  source_name, source_author, source_institution, source_url, source_published_at, source_additional,
  category:categories!articles_category_id_fkey(id, name, slug),
  author:authors!articles_author_id_fkey(id, name, slug, title),
  featured_image:media!articles_featured_image_id_fkey(id, type, url, alt_text, caption, credit, source, link_url),
  social_image:media!articles_social_image_id_fkey(id, type, url, alt_text, caption, credit, source, link_url),
  article_topics(topic:topics(id, name, slug))
`;

export interface RawArticleRow {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  /** Present only when ARTICLE_SELECT is used (full article page). */
  body?: unknown;
  region: string | null;
  country: string | null;
  publication_date: string;
  updated_at: string;
  read_time_minutes: number | null;
  status: string;
  scheduled_at: string | null;
  premium: boolean;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  correction_note: string | null;
  medical_disclaimer_mode?: string | null;
  source_name: string | null;
  source_author: string | null;
  source_institution: string | null;
  source_url: string | null;
  source_published_at: string | null;
  source_additional: string | null;
  category: { id: string; name: string; slug: string } | null;
  author: { id: string; name: string; slug: string; title: string } | null;
  featured_image: RawMediaRow | null;
  social_image: RawMediaRow | null;
  article_topics: { topic: { id: string; name: string; slug: string } | null }[] | null;
}

/**
 * Centralized Schema.org JSON-LD builders for The Mmwa Health Network.
 *
 * Design principles:
 * - Dynamic: every published article receives NewsArticle structured data from
 *   its database record. No per-article code or hardcoded slug lists.
 * - Excerpt vs SEO description stay separate. Description always comes from
 *   the dedicated seoDescription field (or is omitted if missing).
 * - Stable entity IDs so Organization / WebSite / Person are consistent site-wide.
 * - Server-rendered only. No client fetching for schema.
 */

import type { CmsArticle } from "@/lib/cms/types";
import {
  BRAND_LOGO_URL,
  DEFAULT_LANGUAGE,
  DEFAULT_SHARE_IMAGE,
  ORG_ID,
  ORGANIZATION_SAME_AS,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  WEBSITE_ID,
} from "./constants";

// ---------------------------------------------------------------------------
// Types (loose JSON-LD objects — schema.org is intentionally flexible)
// ---------------------------------------------------------------------------

export type JsonLd = Record<string, unknown>;

// ---------------------------------------------------------------------------
// Site-level entities (reusable references)
// ---------------------------------------------------------------------------

export function buildOrganizationSchema(): JsonLd {
  return {
    "@type": "NewsMediaOrganization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: BRAND_LOGO_URL,
    },
    description: SITE_DESCRIPTION,
    sameAs: [...ORGANIZATION_SAME_AS],
    founder: { "@id": PERSON_ID },
  };
}

export function buildPersonSchema(): JsonLd {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: "Joseph Mmwa",
    jobTitle: "Health journalist",
    url: SITE_URL,
  };
}

export function buildWebSiteSchema(): JsonLd {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    inLanguage: DEFAULT_LANGUAGE,
    publisher: { "@id": ORG_ID },
    author: { "@id": PERSON_ID },
  };
}

/** Full @graph for the root layout (Organization + Person + WebSite). */
export function buildSiteGraph(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": [buildPersonSchema(), buildOrganizationSchema(), buildWebSiteSchema()],
  };
}

// ---------------------------------------------------------------------------
// Article-level
// ---------------------------------------------------------------------------

export function articleCanonicalUrl(article: Pick<CmsArticle, "slug" | "canonicalUrl">): string {
  if (article.canonicalUrl?.startsWith("http")) return article.canonicalUrl;
  return `${SITE_URL}/article/${article.slug}`;
}

function resolveArticleImageUrl(
  article: Pick<CmsArticle, "featuredImage" | "socialImage" | "title">,
  options?: { forShare?: boolean; toShareImageUrl?: (url: string | null | undefined) => string }
): string {
  const source =
    article.socialImage?.url || article.featuredImage?.url || null;
  if (options?.forShare && options.toShareImageUrl) {
    return options.toShareImageUrl(source);
  }
  if (source) {
    if (source.startsWith("http://") || source.startsWith("https://")) return source;
    if (source.startsWith("/")) return `${SITE_URL}${source}`;
  }
  return DEFAULT_SHARE_IMAGE;
}

function articleSectionName(article: CmsArticle): string {
  return (
    article.category?.name ||
    article.topics[0]?.name ||
    (article.region ? article.region : null) ||
    "Health"
  );
}

/**
 * NewsArticle JSON-LD for a published article.
 *
 * description MUST come from the dedicated SEO meta description field only.
 * When seoDescription is missing, description is omitted (never filled from excerpt).
 */
export function buildNewsArticleSchema(
  article: CmsArticle,
  options?: {
    /** Absolute image URL already prepared for social/share use. */
    imageUrl?: string;
    /** SEO description already resolved (dedicated field only). */
    seoDescription?: string | null;
  }
): JsonLd {
  const canonical = articleCanonicalUrl(article);
  const imageUrl = options?.imageUrl ?? resolveArticleImageUrl(article);
  const description = options?.seoDescription?.trim() || article.seoDescription?.trim() || undefined;
  const sectionName = articleSectionName(article);
  const keywords = [
    ...article.topics.map((t) => t.name),
    article.category?.name,
    article.region,
    article.country,
  ].filter((v): v is string => Boolean(v && v.trim()));

  const schema: JsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${canonical}#article`,
    headline: article.title,
    image: [imageUrl],
    datePublished: article.publicationDate,
    dateModified: article.updatedAt || article.publicationDate,
    inLanguage: DEFAULT_LANGUAGE,
    isAccessibleForFree: !article.premium,
    articleSection: sectionName,
    author: {
      "@type": "Person",
      name: article.author?.name || "Joseph Mmwa",
      url: SITE_URL,
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": ORG_ID,
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: BRAND_LOGO_URL,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
    },
  };

  if (description) {
    schema.description = description;
  }

  if (keywords.length) {
    schema.keywords = keywords.join(", ");
  }

  return schema;
}

export type BreadcrumbItem = {
  name: string;
  url: string;
};

export function buildBreadcrumbListSchema(items: BreadcrumbItem[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** Default article breadcrumbs: Home → Section → Article. */
export function buildArticleBreadcrumbs(article: CmsArticle): BreadcrumbItem[] {
  const sectionName = articleSectionName(article);
  let sectionUrl = `${SITE_URL}/latest`;

  if (article.category?.slug) {
    const slug = article.category.slug;
    if (slug === "kenya" || slug === "global") {
      sectionUrl = `${SITE_URL}/${slug}`;
    } else {
      sectionUrl = `${SITE_URL}/topics/${slug}`;
    }
  }

  return [
    { name: "Home", url: SITE_URL },
    { name: sectionName, url: sectionUrl },
    { name: article.title, url: articleCanonicalUrl(article) },
  ];
}

// ---------------------------------------------------------------------------
// WebPage (institutional / policy pages)
// ---------------------------------------------------------------------------

export function buildWebPageSchema(params: {
  name: string;
  description?: string;
  url: string;
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": params.url,
    name: params.name,
    description: params.description,
    url: params.url,
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": ORG_ID },
    inLanguage: DEFAULT_LANGUAGE,
  };
}

// ---------------------------------------------------------------------------
// CollectionPage (category / topic listings)
// ---------------------------------------------------------------------------

export function buildCollectionPageSchema(params: {
  name: string;
  description?: string;
  url: string;
}): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": params.url,
    name: params.name,
    description: params.description,
    url: params.url,
    isPartOf: { "@id": WEBSITE_ID },
    publisher: { "@id": ORG_ID },
    inLanguage: DEFAULT_LANGUAGE,
  };
}

// ---------------------------------------------------------------------------
// FAQPage (only when a visible FAQ exists)
// ---------------------------------------------------------------------------

export type FaqItem = { question: string; answer: string };

/**
 * Build FAQPage schema only when there is at least one real Q&A pair.
 * Returns null when there is nothing to mark up — callers must not emit empty FAQ schema.
 */
export function buildFaqPageSchema(faqs: FaqItem[]): JsonLd | null {
  const valid = faqs.filter(
    (f) => f.question?.trim() && f.answer?.trim()
  );
  if (valid.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: valid.map((f) => ({
      "@type": "Question",
      name: f.question.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer.trim(),
      },
    })),
  };
}

// ---------------------------------------------------------------------------
// Safe serialization helper
// ---------------------------------------------------------------------------

/** Serialize a schema object for embedding in a <script type="application/ld+json"> tag. */
export function serializeJsonLd(schema: JsonLd): string {
  return JSON.stringify(schema);
}

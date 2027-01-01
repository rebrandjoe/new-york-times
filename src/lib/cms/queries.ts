import { createPublicClient as createClient } from "@/lib/supabase/public";
import { ARTICLE_SELECT, mapRowToCmsArticle, type RawArticleRow } from "./mappers";
import type { CmsArticle, CmsAuthor, CmsCategory, CmsTopic } from "./types";

export type RegionSlugLike = "kenya" | "global";

const SEARCH_STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have", "in", "is", "it",
  "of", "on", "or", "that", "the", "their", "they", "this", "to", "was", "were", "what", "why", "with",
]);

/** Published-now, or scheduled-and-due — matches the public RLS SELECT policy. */
function publicVisibilityFilter(): string {
  const now = new Date().toISOString();
  return `and(status.eq.published,publication_date.lte.${now}),and(status.eq.scheduled,scheduled_at.lte.${now})`;
}

function searchTerms(rawQuery: string): string[] {
  return [...new Set(
    rawQuery
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .map((term) => term.trim())
      .filter((term) => term.length >= 2 && !SEARCH_STOPWORDS.has(term))
  )];
}

function searchableText(article: CmsArticle): string {
  return [
    article.title,
    article.excerpt,
    article.category?.name,
    article.author?.name,
    ...article.topics.map((topic) => topic.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function scoreArticle(article: CmsArticle, terms: string[]): number {
  const title = article.title.toLowerCase();
  const excerpt = (article.excerpt ?? "").toLowerCase();
  const rest = searchableText(article);
  let score = 0;
  let titleHits = 0;

  for (const term of terms) {
    if (title.includes(term)) {
      score += 8;
      titleHits += 1;
    } else if (excerpt.includes(term)) {
      score += 4;
    } else if (rest.includes(term)) {
      score += 2;
    }
  }

  if (titleHits === terms.length) score += 20;
  return score;
}

export async function getPublishedArticles(options?: {
  categorySlug?: RegionSlugLike;
  topicSlug?: string;
  limit?: number;
  offset?: number;
}): Promise<CmsArticle[]> {
  const supabase = await createClient();
  let query = supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .or(publicVisibilityFilter())
    .order("publication_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (options?.categorySlug) {
    const { data: category } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", options.categorySlug)
      .single();
    if (category) query = query.eq("category_id", category.id);
  }

  if (options?.topicSlug) {
    query = query.limit(200);
  } else {
    if (options?.limit) query = query.limit(options.limit);
    if (options?.offset) query = query.range(options.offset, options.offset + (options.limit ?? 20) - 1);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  let articles = (data as unknown as RawArticleRow[]).map(mapRowToCmsArticle);

  if (options?.topicSlug) {
    articles = articles.filter((a) => a.topics.some((t) => t.slug === options.topicSlug));
    if (options?.offset) articles = articles.slice(options.offset);
    if (options?.limit) articles = articles.slice(0, options.limit);
  }

  return articles;
}

/** Searches published-only content by headline, excerpt, topic, category,
 * and author name — never drafts or unpublished articles. */
export async function searchPublishedArticles(rawQuery: string): Promise<CmsArticle[]> {
  const query = rawQuery.trim();
  const terms = searchTerms(query);
  if (!query || terms.length === 0) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .or(publicVisibilityFilter())
    .order("publication_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(300);

  if (error || !data) return [];

  return (data as unknown as RawArticleRow[])
    .map(mapRowToCmsArticle)
    .map((article) => ({ article, score: scoreArticle(article, terms) }))
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.article.publicationDate).getTime() - new Date(a.article.publicationDate).getTime()
    )
    .slice(0, 50)
    .map((item) => item.article);
}

export async function getArticleBySlug(slug: string): Promise<CmsArticle | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .eq("slug", slug)
    .or(publicVisibilityFilter())
    .maybeSingle();

  if (error || !data) return null;
  return mapRowToCmsArticle(data as unknown as RawArticleRow);
}

const SUBREGIONS: Record<string, readonly string[]> = {
  "east-africa": ["Kenya", "Uganda", "Tanzania", "Rwanda", "Burundi", "South Sudan", "Ethiopia", "Somalia", "Djibouti", "Eritrea"],
  "west-africa": ["Nigeria", "Ghana", "Senegal", "Ivory Coast", "Mali", "Niger", "Guinea", "Sierra Leone", "Liberia", "Benin", "Togo", "Burkina Faso", "Gambia", "Guinea-Bissau", "Cabo Verde"],
  "southern-africa": ["South Africa", "Zimbabwe", "Zambia", "Botswana", "Namibia", "Malawi", "Mozambique", "Lesotho", "Eswatini", "Angola"],
  "central-africa": ["DR Congo", "Congo", "Cameroon", "Chad", "Central African Republic", "Gabon", "Equatorial Guinea", "Sao Tome and Principe"],
  "north-africa": ["Egypt", "Morocco", "Tunisia", "Algeria", "Libya", "Sudan"],
};

const TOPIC_FAMILIES: readonly (readonly string[])[] = [
  ["disease-outbreaks-epidemics", "diseases-conditions", "infectious-diseases", "vaccines-immunization", "public-health", "hiv-aids"],
  ["cancer", "treatments-medicines", "medical-research", "diseases-conditions"],
  ["maternal-child-health", "nutrition", "public-health", "health-policy-systems"],
  ["mental-health", "public-health", "health-policy-systems"],
  ["medical-innovation-technology", "ai-in-healthcare-and-telemedicine", "medical-research", "treatments-medicines"],
  ["health-policy-systems", "public-health", "health-environment"],
  ["health-environment", "public-health", "nutrition"],
];

const SIGNIFICANCE_PATTERNS: readonly RegExp[] = [
  /\boutbreak\b/i, /\bepidemic\b/i, /\bpandemic\b/i, /\bdeaths?\b/i, /\bfatalit/i, /\bemergency\b/i,
  /\bWHO\b/, /\bAfrica CDC\b/i, /\bvaccine\b/i, /\bsurveillance\b/i, /\bconfirm(s|ed)?\b/i,
  /\bfirst case\b/i, /\bpublic.?health\b/i,
];

const TOPIC_KEYWORD_PATTERNS: readonly RegExp[] = [
  /\bebola\b/i, /\bmarburg\b/i, /\bcholera\b/i, /\bdengue\b/i, /\bmalaria\b/i,
  /\btuberculosis\b|\bTB\b/, /\bHIV\b|\bAIDS\b/i, /\bmpox\b|\bmonkeypox\b/i, /\bmeasles\b/i,
  /\bpolio\b/i, /\bcovid\b|\bcoronavirus\b/i, /\binfluenza\b|\bflu\b/i, /\bhepatitis\b/i,
  /\bcancer\b/i, /\bdiabetes\b/i, /\bvaccine\b|\bimmuni[sz]/i, /\boutbreak\b/i, /\bepidemic\b/i, /\bpandemic\b/i,
];

function normalizeGeo(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function subregionOf(country: string | null | undefined): string | null {
  if (!country) return null;
  const c = country.trim();
  for (const [key, members] of Object.entries(SUBREGIONS)) {
    if (members.some((m) => m.toLowerCase() === c.toLowerCase())) return key;
  }
  return null;
}

function topicFamilyIds(slugs: Set<string>): Set<number> {
  const ids = new Set<number>();
  TOPIC_FAMILIES.forEach((family, index) => {
    if (family.some((s) => slugs.has(s))) ids.add(index);
  });
  return ids;
}

function significanceBoost(text: string): number {
  let boost = 0;
  for (const pattern of SIGNIFICANCE_PATTERNS) {
    if (pattern.test(text)) boost += 5;
  }
  return Math.min(boost, 20);
}

function topicKeywordOverlap(sourceText: string, candidateText: string): number {
  let hits = 0;
  for (const pattern of TOPIC_KEYWORD_PATTERNS) {
    if (pattern.test(sourceText) && pattern.test(candidateText)) hits += 1;
  }
  return Math.min(hits * 35, 70);
}

function daysSince(iso: string): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return 365;
  return Math.max(0, (Date.now() - t) / (1000 * 60 * 60 * 24));
}

function scoreRelatedCandidate(source: CmsArticle, candidate: CmsArticle): number {
  let score = 0;
  const sourceTopics = new Set(source.topics.map((t) => t.slug));
  const candidateTopics = candidate.topics.map((t) => t.slug);
  const sourceText = `${source.title} ${source.excerpt ?? ""}`;
  const candidateText = `${candidate.title} ${candidate.excerpt ?? ""}`;

  const sharedExact = candidateTopics.filter((s) => sourceTopics.has(s)).length;
  score += sharedExact * 80;

  const sourceFamilies = topicFamilyIds(sourceTopics);
  const candidateFamilies = topicFamilyIds(new Set(candidateTopics));
  let familyHits = 0;
  for (const id of sourceFamilies) {
    if (candidateFamilies.has(id)) familyHits += 1;
  }
  score += familyHits * 50;
  score += topicKeywordOverlap(sourceText, candidateText);

  if (source.country && candidate.country && source.country === candidate.country) score += 28;
  const srcSub = subregionOf(source.country);
  const candSub = subregionOf(candidate.country);
  if (srcSub && candSub && srcSub === candSub && source.country !== candidate.country) score += 16;

  const srcRegion = normalizeGeo(source.region);
  const candRegion = normalizeGeo(candidate.region);
  if (srcRegion && candRegion && srcRegion === candRegion) score += 12;
  else if (srcRegion && candRegion && srcRegion.includes("africa") && candRegion.includes("africa")) score += 8;
  if (source.category && candidate.category && source.category.slug === candidate.category.slug) score += 5;

  if (significanceBoost(sourceText) > 0) score += significanceBoost(candidateText);
  else score += Math.floor(significanceBoost(candidateText) / 2);

  const age = daysSince(candidate.publicationDate);
  if (age <= 2) score += 16;
  else if (age <= 7) score += 11;
  else if (age <= 30) score += 6;
  else if (age <= 90) score += 2;

  return score;
}

function diversifyRelated(ranked: { candidate: CmsArticle; score: number }[], limit: number): CmsArticle[] {
  const picked: CmsArticle[] = [];
  const usedIds = new Set<string>();
  const topicCounts = new Map<string, number>();
  const primaryTopic = (a: CmsArticle) => a.topics[0]?.slug ?? "_none";

  for (const { candidate, score } of ranked) {
    if (picked.length >= limit) break;
    if (score < 8 || usedIds.has(candidate.id)) continue;
    const key = primaryTopic(candidate);
    const count = topicCounts.get(key) ?? 0;
    if (count >= 3 && picked.length + 1 < limit) continue;
    picked.push(candidate);
    usedIds.add(candidate.id);
    topicCounts.set(key, count + 1);
  }

  if (picked.length < limit) {
    for (const { candidate, score } of ranked) {
      if (picked.length >= limit) break;
      if (score < 5 || usedIds.has(candidate.id)) continue;
      picked.push(candidate);
      usedIds.add(candidate.id);
    }
  }

  return picked;
}

export async function getRelatedArticles(article: CmsArticle, limit = 4): Promise<CmsArticle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .or(publicVisibilityFilter())
    .neq("id", article.id)
    .order("publication_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  if (error || !data) return [];
  const candidates = (data as unknown as RawArticleRow[]).map(mapRowToCmsArticle);
  const scored = candidates.map((candidate) => ({ candidate, score: scoreRelatedCandidate(article, candidate) }));
  scored.sort((a, b) => b.score - a.score || daysSince(a.candidate.publicationDate) - daysSince(b.candidate.publicationDate));
  return diversifyRelated(scored, limit);
}

export async function getArticlesByRegion(regionName: string, limit = 100): Promise<CmsArticle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .select(ARTICLE_SELECT)
    .or(publicVisibilityFilter())
    .ilike("region", regionName)
    .order("publication_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return (data as unknown as RawArticleRow[]).map(mapRowToCmsArticle);
}

export async function getCategories(): Promise<CmsCategory[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, name, slug").order("name");
  return data ?? [];
}

export async function getTopics(): Promise<CmsTopic[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("topics").select("id, name, slug").order("name");
  return data ?? [];
}

export async function getAuthors(): Promise<CmsAuthor[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("authors").select("id, name, slug, title").order("name");
  return data ?? [];
}

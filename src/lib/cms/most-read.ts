import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { createPublicClient } from "@/lib/supabase/public";
import { ARTICLE_SELECT, mapRowToCmsArticle, type RawArticleRow } from "./mappers";
import { toHomepageArticle } from "./mappers";
import type { Article } from "@/lib/types";

const WINDOW_DAYS = 7;

/**
 * Most-read published articles over a rolling 7-day window.
 * Ranked by count of view events (already daily-deduped per visitor).
 * Tie-break: more recent publication_date, then created_at.
 */
export async function getMostReadArticles(limit = 8): Promise<Article[]> {
  if (!isServiceRoleConfigured()) {
    return [];
  }

  const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

  try {
    const service = createServiceClient();

    // Aggregate in the database via a filtered select; group in app if RPC unavailable.
    const { data: events, error } = await service
      .from("article_views")
      .select("article_id")
      .gte("created_at", since);

    if (error || !events?.length) {
      return [];
    }

    const counts = new Map<string, number>();
    for (const row of events) {
      const id = row.article_id as string;
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }

    const rankedIds = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id)
      .slice(0, Math.max(limit * 3, limit)); // over-fetch; filter unpublished below

    if (rankedIds.length === 0) return [];

    const publicClient = createPublicClient();
    const now = new Date().toISOString();
    const { data: rows } = await publicClient
      .from("articles")
      .select(ARTICLE_SELECT)
      .in("id", rankedIds)
      .or(
        `and(status.eq.published,publication_date.lte.${now}),and(status.eq.scheduled,scheduled_at.lte.${now})`
      );

    if (!rows?.length) return [];

    const byId = new Map(
      (rows as unknown as RawArticleRow[]).map((row) => [row.id, mapRowToCmsArticle(row)])
    );

    // Preserve rank order; tie-break already approximated by sort stability + publication_date
    const ordered = rankedIds
      .map((id) => byId.get(id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .sort((a, b) => {
        const ca = counts.get(a.id) ?? 0;
        const cb = counts.get(b.id) ?? 0;
        if (cb !== ca) return cb - ca;
        const da = new Date(a.publicationDate).getTime();
        const db = new Date(b.publicationDate).getTime();
        if (db !== da) return db - da;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, limit);

    return ordered.map(toHomepageArticle);
  } catch (err) {
    console.error("[most-read]", err);
    return [];
  }
}

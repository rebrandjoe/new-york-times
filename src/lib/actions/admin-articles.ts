"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, logAdminAction } from "@/lib/cms/admin-guard";
import { getArticleForEdit, getAdminArticles } from "@/lib/cms/admin-queries";
import { estimateReadTimeMinutes, type ContentBlock } from "@/lib/cms/blocks";
import {
  rewriteArticleLinks,
  validateArticleLinks,
  formatLinkValidationError,
} from "@/lib/cms/link-management";
import {
  ARTICLE_SELECT,
  mapRowToCmsArticle,
  parseMedicalDisclaimerMode,
  serializeArticleSources,
  type RawArticleRow,
} from "@/lib/cms/mappers";
import type { ArticleSource, MedicalDisclaimerMode } from "@/lib/cms/types";
import { sendNewArticlePush } from "@/lib/push/send";
import { shareArticleToBufferX } from "@/lib/social/buffer";
import type { Json } from "@/lib/supabase/database.types";

function toJson(blocks: ContentBlock[]): Json {
  return blocks as unknown as Json;
}

async function resolveCategoryId(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  country: string | null,
  isGlobalStory: boolean
): Promise<string | null> {
  const isKenya = country?.trim().toLowerCase() === "kenya";
  if (!isKenya && !isGlobalStory) return null;

  const slug = isKenya ? "kenya" : "global";
  const { data } = await supabase.from("categories").select("id").eq("slug", slug).single();
  return data?.id ?? null;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  base: string,
  excludeId?: string
): Promise<string> {
  let slug = slugify(base) || "article";
  let suffix = 1;
  for (;;) {
    let query = supabase.from("articles").select("id").eq("slug", slug);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return slug;
    suffix += 1;
    slug = `${slugify(base)}-${suffix}`;
  }
}

interface ArticleInput {
  title: string;
  slug?: string;
  excerpt: string;
  seoDescription?: string | null;
  body: ContentBlock[];
  featuredImageId: string | null;
  topicIds: string[];
  region: string | null;
  country: string | null;
  isGlobalStory: boolean;
  authorId: string;
  publicationDate: string;
  readTimeMinutes: number | null;
  premium: boolean;
  correctionNote: string | null;
  medicalDisclaimerMode?: MedicalDisclaimerMode;
  sources: ArticleSource[];
}

async function saveTopics(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  articleId: string,
  topicIds: string[]
) {
  await supabase.from("article_topics").delete().eq("article_id", articleId);
  if (topicIds.length === 0) return;
  await supabase.from("article_topics").insert(
    topicIds.map((topic_id) => ({ article_id: articleId, topic_id }))
  );
}

export async function createArticle(
  input: ArticleInput
): Promise<{ id: string } | { error: string }> {
  const { supabase, user } = await requireAdmin();
  const slug = await uniqueSlug(supabase, input.slug || input.title);
  const readTime =
    input.readTimeMinutes ?? estimateReadTimeMinutes(input.body);
  const medicalMode = parseMedicalDisclaimerMode(input.medicalDisclaimerMode ?? "show");

  const { data, error } = await supabase
    .from("articles")
    .insert({
      title: input.title,
      slug,
      excerpt: input.excerpt || null,
      seo_description: input.seoDescription?.trim() || null,
      body: toJson(input.body),
      featured_image_id: input.featuredImageId,
      category_id: await resolveCategoryId(supabase, input.country, input.isGlobalStory),
      region: input.region,
      country: input.country,
      author_id: input.authorId,
      publication_date: input.publicationDate || new Date().toISOString(),
      read_time_minutes: readTime,
      status: "draft",
      premium: input.premium,
      correction_note: input.correctionNote,
      medical_disclaimer_mode: medicalMode,
      ...serializeArticleSources(input.sources ?? []),
      source_published_at: null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { error: error?.message ?? "Could not create article." };

  await saveTopics(supabase, data.id, input.topicIds);
  revalidatePath("/admin/articles");
  return { id: data.id };
}

async function snapshotRevision(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  articleId: string,
  userId: string
) {
  const { data } = await supabase.from("articles").select(ARTICLE_SELECT).eq("id", articleId).maybeSingle();
  if (data) {
    await supabase.from("article_revisions").insert({
      article_id: articleId,
      snapshot: mapRowToCmsArticle(data as unknown as RawArticleRow),
      edited_by: userId,
    });
  }
}

export async function updateArticle(
  articleId: string,
  input: ArticleInput,
  options: { snapshotRevisionFirst?: boolean } = {}
): Promise<{ ok: true } | { error: string }> {
  const { supabase, user } = await requireAdmin();

  if (options.snapshotRevisionFirst) {
    await snapshotRevision(supabase, articleId, user.id);
  }

  const slug = await uniqueSlug(supabase, input.slug || input.title, articleId);
  const readTime = input.readTimeMinutes ?? estimateReadTimeMinutes(input.body);
  const medicalMode = parseMedicalDisclaimerMode(input.medicalDisclaimerMode ?? "show");

  const { error } = await supabase
    .from("articles")
    .update({
      title: input.title,
      slug,
      excerpt: input.excerpt || null,
      seo_description: input.seoDescription?.trim() || null,
      body: toJson(input.body),
      featured_image_id: input.featuredImageId,
      category_id: await resolveCategoryId(supabase, input.country, input.isGlobalStory),
      region: input.region,
      country: input.country,
      author_id: input.authorId,
      publication_date: input.publicationDate,
      read_time_minutes: readTime,
      premium: input.premium,
      correction_note: input.correctionNote,
      medical_disclaimer_mode: medicalMode,
      ...serializeArticleSources(input.sources ?? []),
      source_published_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", articleId);

  if (error) return { error: error.message };

  await saveTopics(supabase, articleId, input.topicIds);
  revalidatePath("/admin/articles");
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath(`/article/${slug}`);
  return { ok: true };
}

export async function setArticleStatus(
  articleId: string,
  status: "draft" | "scheduled" | "unpublished" | "published",
  scheduledAt?: string | null
): Promise<{ ok: true; slug?: string } | { error: string }> {
  const { supabase, user } = await requireAdmin();

  const { data: existing, error: loadError } = await supabase
    .from("articles")
    .select("body, slug, publication_date")
    .eq("id", articleId)
    .maybeSingle();

  if (loadError) {
    return { error: loadError.message };
  }
  if (!existing) {
    return { error: "Article not found." };
  }

  const slug = existing.slug as string;

  // On publish: best-effort convert bare/weak links into contextual Markdown.
  // Never block publication — remaining bare URLs are still hidden at render time.
  if (status === "published") {
    try {
      const body = Array.isArray(existing.body)
        ? (existing.body as ContentBlock[])
        : [];
      const rewritten = rewriteArticleLinks(body);

      if (!rewritten.unchanged) {
        const { error: bodyError } = await supabase
          .from("articles")
          .update({
            body: toJson(rewritten.blocks),
            updated_at: new Date().toISOString(),
          })
          .eq("id", articleId);
        if (bodyError) {
          console.error("[publish] link rewrite body save failed:", bodyError.message);
          // Continue to status update — do not fail the whole publish.
        }
      }

      const audit = validateArticleLinks(rewritten.blocks);
      if (!audit.ok) {
        console.warn("[publish] link audit after rewrite:", formatLinkValidationError(audit));
      }
    } catch (linkErr) {
      console.error("[publish] link rewrite failed:", linkErr);
    }
  }

  const now = new Date().toISOString();
  const updates: Record<string, unknown> = {
    status,
    scheduled_at: status === "scheduled" ? scheduledAt : null,
    updated_at: now,
  };

  // Public queries only show status=published when publication_date <= now.
  // If the editor left a future date (or empty), bump it so the story goes live.
  if (status === "published") {
    const pub = existing.publication_date ? new Date(existing.publication_date as string) : null;
    if (!pub || Number.isNaN(pub.getTime()) || pub.getTime() > Date.now()) {
      updates.publication_date = now;
    }
  }

  const { error } = await supabase
    .from("articles")
    .update(updates)
    .eq("id", articleId);

  if (error) return { error: error.message };

  await logAdminAction(supabase, user.email!, "set_article_status", "articles", articleId, { status });

  if (status === "published") {
    try {
      const { data: article } = await supabase
        .from("articles")
        .select(
          "title, slug, excerpt, featured_image:media!articles_featured_image_id_fkey(url)"
        )
        .eq("id", articleId)
        .single();
      if (article) {
        const featured = article.featured_image as { url?: string } | { url?: string }[] | null;
        const imageUrl = Array.isArray(featured)
          ? featured[0]?.url ?? null
          : featured?.url ?? null;
        await sendNewArticlePush({
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          imageUrl,
        });
        try {
          const bufferResult = await shareArticleToBufferX({
            title: article.title,
            slug: article.slug,
            excerpt: article.excerpt,
          });
          if (!bufferResult.ok) {
            console.error("[buffer] share not completed:", bufferResult.reason, {
              slug: article.slug,
            });
          }
        } catch (bufferErr) {
          console.error("[buffer] failed to share article:", bufferErr);
        }
      }
    } catch (err) {
      console.error("[push] failed to send new-article notification:", err);
    }
  }

  revalidatePath("/admin/articles");
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/");
  if (slug) {
    revalidatePath(`/article/${slug}`);
  }
  revalidatePath("/kenya");
  revalidatePath("/global");
  revalidatePath("/africa");

  return { ok: true, slug };
}

export async function deleteArticle(articleId: string): Promise<{ ok: true } | { error: string }> {
  const { supabase, user } = await requireAdmin();
  const { error } = await supabase.from("articles").delete().eq("id", articleId);
  if (error) return { error: error.message };
  await logAdminAction(supabase, user.email!, "delete_article", "articles", articleId);
  revalidatePath("/admin/articles");
  return { ok: true };
}

export async function duplicateArticle(articleId: string): Promise<{ id: string } | { error: string }> {
  const { supabase, user } = await requireAdmin();
  const original = await getArticleForEdit(supabase, articleId);
  if (!original) return { error: "Article not found." };

  const slug = await uniqueSlug(supabase, `${original.title}-copy`);

  const { data, error } = await supabase
    .from("articles")
    .insert({
      title: `${original.title} (Copy)`,
      slug,
      excerpt: original.excerpt,
      seo_description: original.seoDescription,
      body: toJson(original.body as ContentBlock[]),
      featured_image_id: original.featuredImage?.id ?? null,
      category_id: await resolveCategoryId(supabase, original.country, original.category?.slug === "global"),
      region: original.region,
      country: original.country,
      author_id: original.author.id,
      publication_date: new Date().toISOString(),
      read_time_minutes: original.readTimeMinutes,
      status: "draft",
      premium: original.premium,
      medical_disclaimer_mode: original.medicalDisclaimerMode ?? "show",
      ...serializeArticleSources(original.sources ?? []),
      source_published_at: null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !data) return { error: error?.message ?? "Could not duplicate article." };

  await saveTopics(
    supabase,
    data.id,
    original.topics.map((t) => t.id)
  );
  revalidatePath("/admin/articles");
  return { id: data.id };
}

export async function deleteArticleAndRedirect(articleId: string) {
  await deleteArticle(articleId);
  redirect("/admin/articles");
}

export async function searchArticlesForLinking(
  query: string,
  excludeId?: string
): Promise<{ id: string; title: string; slug: string }[]> {
  const { supabase } = await requireAdmin();
  if (!query.trim()) return [];

  const rows = await getAdminArticles(supabase, {
    status: "published",
    search: query.trim(),
    sort: "publication_date",
    sortDirection: "desc",
  });

  return rows
    .filter((r) => r.id !== excludeId)
    .slice(0, 8)
    .map((r) => ({ id: r.id, title: r.title, slug: r.slug }));
}

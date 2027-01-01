import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/article/ArticleView";
import { TrackArticleView } from "@/components/article/TrackArticleView";
import { getArticleBySlug, getRelatedArticles } from "@/lib/cms/queries";
import { resolveCmsArticleMetaDescription } from "@/lib/cms/seo-description";
import { getPublicComments } from "@/lib/actions/comments";
import { createClient } from "@/lib/supabase/server";
import { hasActivePremiumAccess } from "@/lib/premium/access";
import {
  articleCanonicalUrl,
  buildArticleBreadcrumbs,
  buildBreadcrumbListSchema,
  buildNewsArticleSchema,
  serializeJsonLd,
} from "@/lib/seo/schema";
import { DEFAULT_SHARE_IMAGE, SITE_URL } from "@/lib/seo/constants";

const SUPABASE_STORAGE_ORIGIN = "https://uhkmgirkogzmnkkidcgm.supabase.co";
const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/";

export const revalidate = 21600;

function toShareImageUrl(sourceUrl: string | undefined | null): string {
  if (!sourceUrl) return DEFAULT_SHARE_IMAGE;
  try {
    const u = new URL(sourceUrl);
    const isSupabaseStorageUrl =
      u.origin === SUPABASE_STORAGE_ORIGIN && u.pathname.startsWith(PUBLIC_STORAGE_PATH);
    const isProxiedStorageUrl =
      u.origin === SITE_URL && u.pathname.startsWith(PUBLIC_STORAGE_PATH);

    if (isSupabaseStorageUrl || isProxiedStorageUrl) {
      const storageUrl = isSupabaseStorageUrl
        ? u
        : new URL(`${u.pathname}${u.search}`, SUPABASE_STORAGE_ORIGIN);
      const publicPath = storageUrl.pathname.slice(PUBLIC_STORAGE_PATH.length);
      return `${SITE_URL}/share-image/${publicPath}`;
    }
  } catch {
    // fall through
  }
  if (sourceUrl.startsWith("http://") || sourceUrl.startsWith("https://")) {
    return sourceUrl;
  }
  return sourceUrl.startsWith("/") ? `${SITE_URL}${sourceUrl}` : DEFAULT_SHARE_IMAGE;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Article" };

  const title = article.seoTitle?.trim() || article.title;
  const description = resolveCmsArticleMetaDescription(article);
  const canonical = articleCanonicalUrl(article);
  const image = toShareImageUrl(article.socialImage?.url || article.featuredImage?.url);
  const alt = article.socialImage?.altText || article.featuredImage?.altText || title;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      siteName: "The Mmwa Health Network",
      images: [{ url: image, alt, width: 1200, height: 630, type: "image/jpeg" }],
      publishedTime: article.publicationDate,
      modifiedTime: article.updatedAt,
      authors: [article.author.name],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const articlePath = `/article/${article.slug}`;

  const [related, comments, premiumAccess] = await Promise.all([
    getRelatedArticles(article, 8),
    getPublicComments(article.id),
    article.premium
      ? (async () => {
          const supabase = await createClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          return hasActivePremiumAccess(user?.id ?? null);
        })()
      : Promise.resolve(true),
  ]);

  const canonicalUrl = articleCanonicalUrl(article);
  const imageUrl = toShareImageUrl(article.socialImage?.url || article.featuredImage?.url);
  const seoDescription = resolveCmsArticleMetaDescription(article);

  const newsArticleLd = buildNewsArticleSchema(article, {
    imageUrl,
    seoDescription,
  });
  const breadcrumbLd = buildBreadcrumbListSchema(buildArticleBreadcrumbs(article));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(newsArticleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbLd) }}
      />

      <TrackArticleView articleId={article.id} />

      <ArticleView
        article={article}
        related={related}
        comments={comments}
        articlePath={articlePath}
        canonicalUrl={canonicalUrl}
        premiumLocked={article.premium && !premiumAccess}
      />
    </>
  );
}

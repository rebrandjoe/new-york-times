import type { Metadata } from "next";
import { getPublishedArticles } from "@/lib/cms/queries";
import { toHomepageArticle } from "@/lib/cms/mappers";
import { ArticleList } from "@/components/article/ArticleList";

export const metadata: Metadata = {
  title: "Latest",
  description: "The latest health and medical news from The Mmwa Health Network.",
  alternates: { canonical: "/latest" },
};

export default async function LatestPage() {
  const rows = await getPublishedArticles({ limit: 40 });
  const articles = rows.map(toHomepageArticle);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The Mmwa Health Network</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold text-white sm:text-5xl">Latest</h1>
      <div className="mt-10">
        <ArticleList articles={articles} />
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import { ListItemCard } from "@/components/ArticleCard";
import { getPublishedArticles } from "@/lib/cms/queries";
import { toHomepageArticle } from "@/lib/cms/mappers";

export const metadata: Metadata = {
  title: "Videos",
  description: "Video reports and visual health stories from The Mmwa Health Network.",
  alternates: { canonical: "/videos" },
  openGraph: { url: "/videos" },
};

export default async function VideosPage() {
  const rows = await getPublishedArticles({ limit: 24 });
  const articles = rows.map(toHomepageArticle);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The Mmwa Health Network</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold text-white sm:text-5xl">Videos</h1>
      <p className="mt-4 max-w-xl text-sm text-gray-secondary-light">
        Visual reports are published with the latest health stories.
      </p>
      {articles.length === 0 ? (
        <p className="mt-10 text-base text-gray-secondary-light">No stories have been published yet.</p>
      ) : (
        <div className="mt-10">
          {articles.map((article) => (
            <ListItemCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}

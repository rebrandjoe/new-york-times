import type { Metadata } from "next";
import { ListItemCard } from "@/components/ArticleCard";
import { SearchBox } from "@/components/search/SearchBox";
import { searchPublishedArticles } from "@/lib/cms/queries";
import { toHomepageArticle } from "@/lib/cms/mappers";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

const MIN_QUERY_LENGTH = 2;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const canSearch = query.length >= MIN_QUERY_LENGTH;
  const rows = canSearch ? await searchPublishedArticles(query) : [];
  const articles = rows.map(toHomepageArticle);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The Mmwa Health Network</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold text-white sm:text-5xl">Search</h1>
      {!query && (
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-secondary-light">
          Enter a search term to find articles, topics, and authors. Suggestions and your recent searches appear as you type.
        </p>
      )}

      <div className="mt-6">
        <SearchBox initialQuery={query} />
      </div>

      <div className="mt-10">
        {!query ? null : !canSearch ? (
          <p className="text-base text-gray-secondary-light">
            Type at least {MIN_QUERY_LENGTH} characters to search.
          </p>
        ) : articles.length === 0 ? (
          <p className="text-base text-gray-secondary-light">
            No results for &ldquo;{query}&rdquo;. Try a different search term.
          </p>
        ) : (
          <>
            <p className="mb-4 text-sm text-gray-muted">
              {articles.length} result{articles.length === 1 ? "" : "s"} for &ldquo;{query}&rdquo;
            </p>
            {articles.map((article) => (
              <ListItemCard key={article.id} article={article} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

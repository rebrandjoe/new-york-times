import Link from "next/link";
import type { Article } from "@/lib/types";
import { ArticleImage } from "@/components/ArticleImage";

function categoryName(article: Article) {
  return article.category?.name || article.region || "Health";
}

function TopStory({ article, priority = false }: { article: Article; priority?: boolean }) {
  return (
    <Link href={`/article/${article.slug}`} prefetch className="focus-ring group block">
      <ArticleImage
        image={article.image}
        sizes="(min-width: 1024px) 22vw, 100vw"
        className="aspect-[16/10] w-full"
        priority={priority}
      />
      <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
        {categoryName(article)}
      </p>
      <h3 className="mt-1.5 font-sans text-lg font-bold leading-snug text-white transition-colors group-hover:text-accent">
        {article.headline}
      </h3>
      {article.description ? (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-secondary-light">
          {article.description}
        </p>
      ) : null}
      <p className="mt-3 text-xs text-gray-muted">{article.publication.readTime}</p>
    </Link>
  );
}

function LatestItem({ article }: { article: Article }) {
  return (
    <Link href={`/article/${article.slug}`} prefetch className="focus-ring group block border-b border-white/10 py-3.5">
      <h3 className="font-sans text-sm font-semibold leading-snug text-white transition-colors group-hover:text-accent">
        {article.headline}
      </h3>
      <p className="mt-1.5 text-[11px] uppercase tracking-wide text-gray-muted">
        <span className="text-accent">{categoryName(article)}</span>
        <span aria-hidden="true"> · </span>
        {article.publication.date}
      </p>
    </Link>
  );
}

/** Real published stories only. The hero photograph stays free of article copy. */
export function HomeBoard({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  const top = articles.slice(0, 3);
  const latest = articles.slice(3, 8);

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10">
        <div>
          <div className="mb-5 flex items-center gap-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Top stories</h2>
            <span className="h-px flex-1 bg-accent/70" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {top.map((article, index) => (
              <TopStory key={article.id} article={article} priority={index === 0} />
            ))}
          </div>
        </div>

        <aside>
          <div className="mb-2 flex items-center gap-4">
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Latest</h2>
            <span className="h-px flex-1 bg-accent/70" />
          </div>
          <div>
            {latest.map((article) => (
              <LatestItem key={article.id} article={article} />
            ))}
          </div>
          <Link
            href="/latest"
            className="focus-ring mt-4 inline-flex text-xs font-bold uppercase tracking-wide text-accent hover:text-white"
          >
            View all latest <span aria-hidden="true" className="ml-1">{">"}</span>
          </Link>
        </aside>
      </div>
    </section>
  );
}

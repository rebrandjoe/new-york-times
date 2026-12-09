import { ListItemCard } from "@/components/ArticleCard";
import { SectionHeading } from "@/components/SectionHeading";
import type { Article } from "@/lib/types";

/**
 * Two-column homepage rails under Top Stories.
 * - Editors' Choice: recent published stories outside Top Stories.
 * - Most Read: rolling 7-day ranking from article_views.
 */
export function EditorsAndMostRead({
  editorsChoice,
  mostRead,
}: {
  editorsChoice: Article[];
  mostRead: Article[];
}) {
  return (
    <section
      aria-labelledby="editors-choice-heading most-read-heading"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-x-12 lg:gap-y-0">
        <div className="min-w-0">
          <h2 id="editors-choice-heading" className="sr-only">
            Editors&apos; Choice
          </h2>
          <SectionHeading title="Editors' Choice" href="/latest" linkLabel="More stories" />
          {editorsChoice.length > 0 ? (
            <div className="mt-2 flex flex-col">
              {editorsChoice.map((article) => (
                <ListItemCard key={article.id} article={article} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-gray-muted">No stories available yet.</p>
          )}
        </div>

        <div className="min-w-0 border-t border-charcoal pt-12 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          <h2 id="most-read-heading" className="sr-only">
            Most Read
          </h2>
          <SectionHeading title="Most Read" href="/latest" linkLabel="More stories" />
          {mostRead.length > 0 ? (
            <div className="mt-2 flex flex-col">
              {mostRead.map((article) => (
                <ListItemCard key={article.id} article={article} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-gray-secondary-light">
              Rankings will appear as readers open stories. Check back soon.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

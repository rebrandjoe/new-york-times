import { ListItemCard } from "@/components/ArticleCard";
import { SectionHeading } from "@/components/SectionHeading";
import type { Article } from "@/lib/types";

/**
 * Two-column homepage rails under Top Stories.
 * Mobile: Most Read first, then Editors' Choice.
 * Desktop: Editors' Choice | Most Read.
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
        {/* Editors' Choice — second on mobile, left on desktop */}
        <div className="min-w-0 order-2 lg:order-1">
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

        {/* Most Read — first on mobile, right on desktop */}
        <div className="min-w-0 order-1 border-b border-charcoal pb-12 lg:order-2 lg:border-b-0 lg:border-l lg:pb-0 lg:pl-12">
          <h2 id="most-read-heading" className="sr-only">
            Most Read
          </h2>
          <SectionHeading title="Most Read" href="/latest" linkLabel="More stories" />
          <div className="mt-2 flex flex-col">
            {mostRead.map((article) => (
              <ListItemCard key={article.id} article={article} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

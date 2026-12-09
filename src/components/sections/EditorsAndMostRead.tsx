import { ListItemCard } from "@/components/ArticleCard";
import { SectionHeading } from "@/components/SectionHeading";
import type { Article } from "@/lib/types";

/**
 * Two-column homepage rails under Top Stories.
 * - Editors' Choice: recent published stories outside the Top Stories set
 *   (no dedicated pin field in the CMS yet — selection follows publish order).
 * - Most Read: structure reserved; ranking requires view data that is not
 *   stored in the CMS, so we do not invent rankings.
 */
export function EditorsAndMostRead({
  editorsChoice,
}: {
  editorsChoice: Article[];
}) {
  return (
    <section
      aria-labelledby="editors-choice-heading most-read-heading"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
    >
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-x-12 lg:gap-y-0">
        {/* Editors' Choice */}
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

        {/* Most Read */}
        <div className="min-w-0 border-t border-charcoal pt-12 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          <h2 id="most-read-heading" className="sr-only">
            Most Read
          </h2>
          <SectionHeading title="Most Read" />
          <p className="mt-4 text-sm leading-relaxed text-gray-secondary-light">
            Most Read rankings are not available yet. The site does not currently store
            article view counts, so this column is reserved until reliable readership data
            can be connected.
          </p>
        </div>
      </div>
    </section>
  );
}

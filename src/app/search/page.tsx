import type { Metadata } from "next";
import Link from "next/link";
import { SearchForm } from "@/components/search/SearchForm";

export const metadata: Metadata = {
  title: "Search",
  description: "Search health and medical news on The Mmwa Health Network.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">The Mmwa Health Network</p>
      <h1 className="mt-2 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Search
      </h1>
      <p className="mt-4 text-base text-gray-secondary-light">
        Find reporting on health, medicine and science.
      </p>
      <div className="mt-8">
        <SearchForm initialQuery={query} />
      </div>
      {query && (
        <p className="mt-8 text-sm text-gray-muted">
          Showing results for <span className="text-offwhite">&ldquo;{query}&rdquo;</span>.{" "}
          <Link href="/latest" className="text-accent hover:underline">
            Browse latest
          </Link>
        </p>
      )}
    </div>
  );
}

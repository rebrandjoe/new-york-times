import Link from "next/link";

export function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
        The Mmwa Health Network
      </p>
      <h1 className="mt-4 font-serif text-4xl font-extrabold text-white sm:text-5xl">{title}</h1>
      {description && (
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-gray-secondary-light sm:text-lg">
          {description}
        </p>
      )}
      <Link
        href="/"
        className="focus-ring mt-10 inline-flex border border-accent px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-accent transition-colors hover:bg-accent hover:text-black"
      >
        Back to home
      </Link>
    </div>
  );
}

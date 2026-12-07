import Link from "next/link";

export function PaywallNotice() {
  return (
    <div className="my-10 rounded-sm border border-charcoal bg-charcoal-deep px-6 py-8 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Premium</p>
      <h2 className="mt-3 font-serif text-2xl font-extrabold text-white sm:text-3xl">
        Continue reading with The Mmwa Health Network Premium
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-secondary-light">
        Unlock the full article and support independent health journalism.
      </p>
      <Link
        href="/premium"
        className="focus-ring mt-6 inline-flex items-center justify-center border border-accent bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
      >
        View plans
      </Link>
    </div>
  );
}

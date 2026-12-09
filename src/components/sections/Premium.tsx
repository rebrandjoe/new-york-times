import Link from "next/link";

export function Premium() {
  return (
    <>
      {/* Solid black band separates Premium from the Newsletter block above */}
      <div className="h-3 bg-black border-y border-charcoal" aria-hidden="true" />
      <section
        aria-labelledby="premium-heading"
        className="bg-charcoal-deep border-b border-charcoal"
      >
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Premium</p>
            <h2
              id="premium-heading"
              className="mt-3 font-serif text-3xl font-extrabold text-white sm:text-4xl"
            >
              Go deeper with The Mmwa Health Network subscription
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-secondary-light sm:text-base">
              Go beyond the headlines. Access in-depth health reporting, expert insights and an
              ad-light reading experience while supporting independent journalism that keeps you
              informed.
            </p>
            <Link
              href="/premium"
              className="focus-ring mt-8 inline-flex items-center justify-center border border-accent bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
            >
              View plans
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

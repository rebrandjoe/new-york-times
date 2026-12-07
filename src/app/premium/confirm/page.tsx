import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Welcome to Premium",
  robots: { index: false, follow: false },
};

export default function PremiumConfirmPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center sm:px-6 lg:py-24">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Premium</p>
      <h1 className="mt-3 font-serif text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        Welcome to The Mmwa Health Network Premium
      </h1>
      <p className="mt-4 text-base leading-relaxed text-gray-secondary-light">
        Your subscription is active. You now have access to premium content across The Mmwa Health Network.
      </p>
      <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="focus-ring inline-flex items-center justify-center border border-accent bg-accent px-6 py-3 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
        >
          Start reading
        </Link>
        <Link
          href="/premium"
          className="focus-ring inline-flex items-center justify-center border border-charcoal px-6 py-3 text-sm font-bold uppercase tracking-wider text-offwhite transition-colors hover:border-accent hover:text-accent"
        >
          Manage membership
        </Link>
      </div>
    </div>
  );
}

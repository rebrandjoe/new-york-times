import type { Metadata } from "next";
import Link from "next/link";
import { lookupUnsubscribeToken } from "@/lib/actions/newsletter";
import { UnsubscribeForm } from "./UnsubscribeForm";

export const metadata: Metadata = {
  title: "Unsubscribe from The MMWA Briefing",
  robots: { index: false, follow: false },
};

export default async function NewsletterUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const lookup = await lookupUnsubscribeToken(token);

  return (
    <div className="min-h-[70vh] bg-black px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto flex max-w-lg flex-col items-center">
        {lookup.status === "invalid" && (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              The MMWA Briefing
            </p>
            <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
              This link isn&apos;t valid
            </h1>
            <p className="mx-auto mt-5 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
              The unsubscribe link may be incomplete or no longer active. If you still receive The
              MMWA Briefing, write to{" "}
              <a href="mailto:contact@josephmmwa.com" className="text-accent hover:underline">
                contact@josephmmwa.com
              </a>{" "}
              and we will remove you.
            </p>
            <Link
              href="/"
              className="focus-ring mt-8 inline-block border border-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent"
            >
              Visit The Mmwa Health Network
            </Link>
          </div>
        )}

        {lookup.status === "already" && (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              The MMWA Briefing
            </p>
            <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
              You&apos;ve been unsubscribed.
            </h1>
            <p className="mx-auto mt-5 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
              You have successfully unsubscribed from The MMWA Briefing. You will no longer receive
              our weekly newsletter.
            </p>
            <p className="mx-auto mt-4 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
              Thank you for being part of our readership. We appreciate your time with us.
            </p>
            <p className="mt-8 font-sans text-[15px] text-offwhite">The Mmwa Health Network</p>
            <Link
              href="/"
              className="focus-ring mt-8 inline-block border border-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent"
            >
              Visit The Mmwa Health Network
            </Link>
          </div>
        )}

        {lookup.status === "active" && token && <UnsubscribeForm token={token} />}
      </div>
    </div>
  );
}

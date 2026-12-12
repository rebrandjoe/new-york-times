import type { Metadata } from "next";
import Link from "next/link";
import { unsubscribeNewsletterByToken } from "@/lib/actions/newsletter";

export const metadata: Metadata = {
  title: "Unsubscribe",
  robots: { index: false, follow: false },
};

export default async function NewsletterUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const resolvedSearchParams = await searchParams;
  const token = resolvedSearchParams?.token;
  const result = await unsubscribeNewsletterByToken(token);
  const unsubscribed = result.ok;

  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
        {unsubscribed ? "Unsubscribed" : "Link issue"}
      </p>
      <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
        {unsubscribed ? "You've been unsubscribed" : "This unsubscribe link isn't valid"}
      </h1>
      <p className="mt-4 text-base text-gray-secondary-light">
        {unsubscribed
          ? result.already
            ? "You were already unsubscribed from The MMWA Briefing. You can resubscribe anytime from the homepage."
            : "You won't receive The MMWA Briefing anymore. You can resubscribe anytime from the homepage."
          : "The link may be incomplete, expired, or from a test email. If you still receive messages, write to contact@josephmmwa.com and we will remove you."}
      </p>
      <Link
        href="/"
        className="focus-ring mt-8 inline-block border border-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent"
      >
        Back to homepage
      </Link>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { lookupCancelToken } from "@/lib/cancel/service";
import { CancelAlreadyView, CancelForm } from "@/components/cancel/CancelForm";

export const metadata: Metadata = {
  title: "Manage subscription",
  robots: { index: false, follow: false },
};

export default async function SharedCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; token?: string }>;
}) {
  const { kind, token } = await searchParams;
  const lookup = await lookupCancelToken(kind, token);

  return (
    <div className="min-h-[70vh] bg-black px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="mx-auto flex max-w-lg flex-col items-center">
        {lookup.status === "invalid" && (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              The Mmwa Health Network
            </p>
            <h1 className="mt-4 font-serif text-3xl font-extrabold text-white sm:text-4xl">
              This link isn&apos;t valid
            </h1>
            <p className="mx-auto mt-5 max-w-md font-sans text-[15px] leading-relaxed text-gray-secondary-light">
              The link may be incomplete or no longer active. If you need help, write to{" "}
              <a href="mailto:contact@josephmmwa.com" className="text-accent hover:underline">
                contact@josephmmwa.com
              </a>
              .
            </p>
            <Link
              href="/"
              className="focus-ring mt-8 inline-block border border-charcoal px-6 py-3 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent"
            >
              Visit The Mmwa Health Network
            </Link>
          </div>
        )}

        {lookup.status === "already" && <CancelAlreadyView copy={lookup.copy} />}

        {lookup.status === "active" && (
          <CancelForm copy={lookup.copy} token={lookup.token} />
        )}
      </div>
    </div>
  );
}

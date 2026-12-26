import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";

export const metadata: Metadata = {
  title: "MMWA Research Desk",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function ResearchPage() {
  await requireAdmin();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="border border-charcoal bg-charcoal-deep p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          The Mmwa Health Network
        </p>
        <h1 className="mt-3 font-serif text-3xl font-extrabold text-white sm:text-4xl">
          MMWA Research Desk
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-muted sm:text-base">
          This private workspace is being prepared. The research engine is not
          connected yet, and no research sessions or source data are being
          processed here.
        </p>
        <div className="mt-8 border-t border-charcoal pt-5">
          <Link
            href="/admin"
            className="focus-ring inline-flex items-center border border-accent px-4 py-2.5 text-sm font-bold text-accent transition-colors hover:bg-accent hover:text-black"
          >
            Return to Admin
          </Link>
        </div>
      </div>
    </main>
  );
}

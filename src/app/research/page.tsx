import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/cms/admin-guard";
import { listSessions } from "@/lib/research/store";
import { CreateSessionForm } from "@/components/research/CreateSessionForm";

export const metadata: Metadata = {
  title: "MMWA Research Desk",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ResearchDeskIndexPage() {
  const { user } = await requireAdmin();
  const sessions = await listSessions(user.email!);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Private</p>
      <h1 className="mt-2 font-serif text-3xl font-extrabold text-white sm:text-4xl">
        MMWA Research Desk
      </h1>
      <p className="mt-3 text-base text-gray-secondary-light">
        Admin-only workspace for source-first investigation. Nothing here is published automatically.
        Move finished writing into the CMS only after your explicit approval.
      </p>

      <div className="mt-10 border border-white/10 bg-charcoal-deep/40 p-6">
        <h2 className="font-serif text-xl font-bold text-white">New session</h2>
        <p className="mt-1 text-sm text-gray-muted">
          Start with a topic, a URL, or both. Archive search runs against published articles only.
        </p>
        <div className="mt-4">
          <CreateSessionForm />
        </div>
      </div>

      <div className="mt-12">
        <h2 className="font-serif text-xl font-bold text-white">Your sessions</h2>
        {sessions.length === 0 ? (
          <p className="mt-3 text-sm text-gray-muted">No research sessions yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/10 border border-white/10">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <Link
                    href={`/research/${s.id}`}
                    className="focus-ring block truncate font-medium text-offwhite hover:text-accent"
                  >
                    {s.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-gray-muted">
                    {s.status.replace(/_/g, " ")} · {new Date(s.updatedAt).toLocaleString()} ·{" "}
                    {s.sources.length} sources
                  </p>
                </div>
                <Link
                  href={`/research/${s.id}`}
                  className="focus-ring shrink-0 text-sm font-semibold text-accent"
                >
                  Open
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-10 text-xs text-gray-muted">
        <Link href="/admin" className="hover:text-accent">
          ← Back to Admin
        </Link>
      </p>
    </div>
  );
}

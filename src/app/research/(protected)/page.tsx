import Link from "next/link";
import { researchSignOutAction } from "@/lib/research/auth";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = {
  robots: { index: false, follow: false },
  title: "Research Desk | The Mmwa Health Network",
};

export default async function ResearchDeskPage() {
  const { supabase, user } = await requireResearchUser();

  const { data: sessions, error } = await supabase
    .from("research_sessions")
    .select("id, title, topic, status, created_at, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-white">Research Desk</h1>
          <p className="mt-2 text-gray-secondary-light">
            Private editorial workspace. Signed in as {user.email}.
          </p>
        </div>
        <form action={researchSignOutAction}>
          <button
            type="submit"
            className="border border-white/20 px-3 py-1.5 text-sm text-offwhite hover:border-accent hover:text-accent"
          >
            Sign out
          </button>
        </form>
      </div>

      <div className="mt-8">
        <Link
          href="/research/new"
          className="inline-block bg-accent px-4 py-2 text-sm font-medium text-black hover:opacity-90"
        >
          New research session
        </Link>
      </div>

      {error && <p className="mt-6 text-red-400">Error loading sessions: {error.message}</p>}

      <ul className="mt-6 space-y-3">
        {sessions?.length === 0 && <li className="text-gray-muted">No sessions yet.</li>}
        {sessions?.map((s) => (
          <li key={s.id} className="border border-white/10 p-4">
            <Link href={`/research/${s.id}`} className="font-medium text-accent hover:underline">
              {s.title}
            </Link>
            <p className="text-sm text-gray-muted">
              {s.topic} · {s.status} · updated {new Date(s.updated_at).toLocaleDateString()}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

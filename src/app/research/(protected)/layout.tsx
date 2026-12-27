export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { ResearchShell } from "@/components/research/ResearchShell";
import { requireResearchUser } from "@/lib/research/guard";

export default async function ProtectedResearchLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireResearchUser();
  const { data } = await supabase
    .from("research_sessions")
    .select("id, title, status, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .limit(80);
  const investigations = (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  return (
    <Suspense>
      <ResearchShell email={user.email ?? "Signed in"} investigations={investigations}>
        {children}
      </ResearchShell>
    </Suspense>
  );
}

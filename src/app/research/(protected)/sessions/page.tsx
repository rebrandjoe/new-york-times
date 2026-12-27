import { SessionList, type DeskSession } from "@/components/research/SessionList";
import { requireResearchUser } from "@/lib/research/guard";

export const metadata = { title: "Sessions | Research Desk" };

export default async function SessionsPage() {
  const { supabase } = await requireResearchUser();
  const { data, error } = await supabase
    .from("research_sessions")
    .select("id, title, topic, status, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <>
      <p className="rd-kicker">Sessions</p>
      <h1 className="rd-title">Session history</h1>
      <p className="rd-lead">Every research session saved for this account.</p>
      {error && (
        <div className="rd-alert" role="alert">
          <strong>Error</strong>
          The session history could not be loaded.
        </div>
      )}
      <SessionList sessions={(data ?? []) as DeskSession[]} />
    </>
  );
}

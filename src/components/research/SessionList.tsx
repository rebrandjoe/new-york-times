import Link from "next/link";
import { StatusBadge } from "./StatusBadge";

export type DeskSession = {
  id: string;
  title: string;
  topic: string | null;
  status: string;
  updated_at: string;
};

export function sessionStatus(status: string): { tone: "ok" | "warn" | "bad" | "idle"; label: string } {
  if (status === "report_ready") return { tone: "ok", label: "Report ready" };
  if (status === "investigating") return { tone: "warn", label: "In progress" };
  if (status === "archived") return { tone: "idle", label: "Archived" };
  return { tone: "idle", label: "Open" };
}

export function SessionList({ sessions }: { sessions: DeskSession[] }) {
  if (sessions.length === 0) {
    return <p className="rd-muted">No sessions yet. Start one from Research input.</p>;
  }

  return (
    <ul className="rd-list">
      {sessions.map((session) => {
        const status = sessionStatus(session.status);
        return (
          <li key={session.id}>
            <Link className="rd-row" href={`/research/sessions/${session.id}`}>
              <strong>{session.title}</strong>
              <span>
                {session.topic || "No topic"} · updated {new Date(session.updated_at).toLocaleString()}
              </span>
              <span style={{ marginTop: 8 }}>
                <StatusBadge tone={status.tone} label={status.label} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

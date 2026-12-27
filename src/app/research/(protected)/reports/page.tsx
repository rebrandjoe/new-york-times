import { StatusBadge } from "@/components/research/StatusBadge";

export const metadata = { title: "Reports | Research Desk" };

export default function ReportsPage() {
  return (
    <>
      <p className="rd-kicker">Reports</p>
      <h1 className="rd-title">Editorial reports</h1>
      <p className="rd-lead">A report appears only after a session is ready. None are ready.</p>
      <section className="rd-panel" style={{ marginTop: 18 }}>
        <h2>Report list</h2>
        <p className="rd-muted" style={{ marginTop: 10 }}>
          <StatusBadge tone="idle" label="No reports" />
        </p>
        <p className="rd-muted" style={{ marginTop: 12 }}>
          This desk does not publish to the public website from this screen.
        </p>
      </section>
    </>
  );
}

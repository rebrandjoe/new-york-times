import { StatusBadge } from "@/components/research/StatusBadge";

export const metadata = { title: "Evidence | Research Desk" };

export default function EvidencePage() {
  return (
    <>
      <p className="rd-kicker">Evidence</p>
      <h1 className="rd-title">Claims and support</h1>
      <p className="rd-lead">
        Findings are labelled in words as well as colour. Nothing has been assessed.
      </p>
      <div className="rd-grid">
        <section className="rd-panel">
          <h2>Supported</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            <StatusBadge tone="ok" label="No supported findings" />
          </p>
        </section>
        <section className="rd-panel">
          <h2>Pending</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            <StatusBadge tone="warn" label="No claims waiting" />
          </p>
        </section>
        <section className="rd-panel">
          <h2>Contradicted</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            <StatusBadge tone="bad" label="No contradicted findings" />
          </p>
        </section>
      </div>
    </>
  );
}

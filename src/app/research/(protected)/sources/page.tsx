import { StatusBadge } from "@/components/research/StatusBadge";

export const metadata = { title: "Sources | Research Desk" };

export default function SourcesPage() {
  return (
    <>
      <p className="rd-kicker">Sources</p>
      <h1 className="rd-title">Source explorer</h1>
      <p className="rd-lead">
        Saved sources for a session will appear here. None have been collected.
      </p>
      <div className="rd-split">
        <section className="rd-panel">
          <h2>Library</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            <StatusBadge tone="idle" label="No sources saved" />
          </p>
          <p className="rd-muted" style={{ marginTop: 12 }}>
            Opening a session does not import links, documents, or quotations.
          </p>
        </section>
        <section className="rd-panel">
          <h2>Selection</h2>
          <p className="rd-muted" style={{ marginTop: 10 }}>
            Select a source to read its extract. The reading pane stays empty until a source exists.
          </p>
        </section>
      </div>
    </>
  );
}

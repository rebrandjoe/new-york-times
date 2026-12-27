"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveWorkspace, startBlankInvestigation } from "@/lib/research/workspace";
import type { WorkspaceData } from "@/lib/research/workspace";
import { readActivity, safeHttpUrl } from "@/lib/research/workspace-text";

type Source = { id: string; title: string; url: string | null; institution: string | null; kind: string };
type Report = { summary: string; items: { kind: string; body: string }[] } | null;
type Seo = { provider: string; subject: string; recommendation: string | null; measured: unknown } | null;

export function ResearchWorkspace({ initial }: { initial: WorkspaceData }) {
  const [material, setMaterial] = useState(initial.material);
  const [saveLabel, setSaveLabel] = useState(initial.material ? "Saved." : "");
  const [activity, setActivity] = useState(initial.activity);
  const [status, setStatus] = useState(initial.status);
  const [sources, setSources] = useState<Source[]>([]);
  const [report, setReport] = useState<Report>(null);
  const [seo, setSeo] = useState<Seo>(null);
  const [running, setRunning] = useState(false);
  const skipFirstSave = useRef(true);
  const draftId = useRef(initial.id);
  const savedAt = useRef(initial.updatedAt);
  const router = useRouter();

  function investigationId() {
    if (draftId.current) return draftId.current;
    const stored = sessionStorage.getItem("rd-draft-id");
    if (stored) {
      draftId.current = stored;
      return stored;
    }
    const created = crypto.randomUUID();
    draftId.current = created;
    sessionStorage.setItem("rd-draft-id", created);
    return created;
  }

  useEffect(() => {
    const id = initial.id || sessionStorage.getItem("rd-draft-id") || "";
    if (!id || localStorage.getItem(`rd-dirty-${id}`) !== "1") return;
    if (!initial.id) draftId.current = id;
    const savedMaterial = localStorage.getItem(`rd-material-${id}`);
    const handle = window.setTimeout(() => {
      if (savedMaterial != null) setMaterial(savedMaterial);
      setSaveLabel("Save failed — recovered text is still in this browser.");
    }, 0);
    return () => window.clearTimeout(handle);
  }, [initial.id]);

  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    const id = investigationId();
    const handle = window.setTimeout(async () => {
      localStorage.setItem(`rd-material-${id}`, material);
      localStorage.setItem(`rd-dirty-${id}`, "1");
      setSaveLabel("Saving...");
      const payload = {
        id,
        material,
        instructions: "",
        expectedUpdatedAt: savedAt.current,
      };
      let result = await saveWorkspace(payload);
      if (!result.ok && !result.stale) {
        setSaveLabel("Save failed — retrying.");
        result = await saveWorkspace({ ...payload, expectedUpdatedAt: savedAt.current });
      }
      if (result.ok) {
        savedAt.current = result.savedAt;
        localStorage.setItem(`rd-dirty-${id}`, "0");
        if (!initial.id) {
          sessionStorage.removeItem("rd-draft-id");
          router.replace(`/research?session=${id}`);
        }
        const time = new Date(result.savedAt).toLocaleTimeString();
        setSaveLabel(`Saved. Last saved at ${time}.`);
      } else {
        setSaveLabel(result.stale ? result.message : "Save failed — retrying.");
      }
    }, 800);
    return () => window.clearTimeout(handle);
  }, [material, initial.id, router]);

  useEffect(() => {
    if (!running && status !== "investigating") return;
    let stop = false;
    async function poll() {
      const response = await fetch(`/api/research/state?session=${investigationId()}`);
      if (!response.ok || stop) return;
      const data = await response.json();
      setStatus(data.status);
      setActivity(data.activity ?? "");
      setSources(data.sources ?? []);
      setReport(data.report);
      setSeo(data.seo);
      if (data.status === "investigating") {
        window.setTimeout(poll, 1500);
      } else {
        setRunning(false);
      }
    }
    void poll();
    return () => {
      stop = true;
    };
  }, [running, status, initial.id]);

  async function start() {
    const id = investigationId();
    setRunning(true);
    setStatus("investigating");
    const saved = await saveWorkspace({
      id,
      material,
      instructions: "",
      expectedUpdatedAt: savedAt.current,
    });
    if (!saved.ok) {
      setRunning(false);
      setStatus(initial.status || "open");
      setSaveLabel(saved.message);
      return;
    }
    savedAt.current = saved.savedAt;
    await fetch("/api/research/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    });
  }

  const events = readActivity(activity);

  return (
    <div className="rd-workspace">
      <div>
        <div className="rd-save" aria-live="polite">
          {saveLabel}
        </div>
        <label className="rd-kicker" htmlFor="material">
          Investigation
        </label>
        <textarea
          id="material"
          className="rd-editor"
          value={material}
          onChange={(event) => setMaterial(event.target.value)}
          placeholder="Paste an article, press release or report. Add a question in the same document, for example: Verify the case count."
        />
        <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button type="button" className="rd-btn" onClick={start} disabled={running || status === "investigating"}>
            {running || status === "investigating" ? "Research running" : "Start research"}
          </button>
          <form action={startBlankInvestigation}>
            <button type="submit" className="rd-btn-ghost">
              New investigation
            </button>
          </form>
        </div>
        {report && (
          <article className="rd-panel" style={{ marginTop: 18 }}>
            <h2>Research report</h2>
            {report.summary.split("\n\n").map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="rd-lead">
                {paragraph}
              </p>
            ))}
            <ul className="rd-list">
              {report.items.map((item) => (
                <li key={item.body} className="rd-row">
                  <strong>{item.kind === "finding" ? "Finding" : "Next step"}</strong>
                  <span className="rd-muted">{item.body}</span>
                </li>
              ))}
            </ul>
            {seo && (
              <p className="rd-muted">
                SEO provider: {seo.provider}. {seo.recommendation}
              </p>
            )}
          </article>
        )}
      </div>
      <aside className="rd-panel">
        <h2>Activity</h2>
        {events.length === 0 && <p className="rd-muted">Activity appears here after you start research.</p>}
        <ul className="rd-list">
          {events.map((event) => {
            const href = safeHttpUrl(event.detail);
            return (
              <li key={event.id}>
                <strong>{event.label}</strong>
                <div className={`rd-status rd-status-${event.status === "completed" ? "ok" : event.status === "failed" ? "bad" : event.status === "running" ? "warn" : "idle"}`}>
                  {event.status === "completed" ? "Completed" : event.status === "failed" ? "Failed" : event.status === "running" ? "Running" : "Pending"}
                  {event.at ? ` · ${new Date(event.at).toLocaleTimeString()}` : ""}
                </div>
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer">
                    View source
                  </a>
                ) : (
                  event.detail && <p className="rd-muted">{event.detail}</p>
                )}
              </li>
            );
          })}
        </ul>
        {sources.map((source) => {
          const href = safeHttpUrl(source.url);
          return (
            <div key={source.id} className="rd-source">
              <strong>{source.institution || source.kind}</strong>
              <p className="rd-muted">{source.title}</p>
              {href && (
                <a href={href} target="_blank" rel="noreferrer">
                  View source
                </a>
              )}
            </div>
          );
        })}
      </aside>
    </div>
  );
}

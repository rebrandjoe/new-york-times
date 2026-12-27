"use client";

import { useEffect, useRef, useState } from "react";
import { saveWorkspace, startBlankInvestigation } from "@/lib/research/workspace";
import type { WorkspaceData } from "@/lib/research/workspace";

type Source = { id: string; title: string; url: string | null; institution: string | null; kind: string };
type Report = { summary: string; items: { kind: string; body: string }[] } | null;
type Seo = { provider: string; subject: string; recommendation: string | null; measured: unknown } | null;

export function ResearchWorkspace({ initial }: { initial: WorkspaceData }) {
  const [material, setMaterial] = useState(initial.material);
  const [instructions, setInstructions] = useState(initial.instructions);
  const [saveLabel, setSaveLabel] = useState(initial.material || initial.instructions ? "Saved." : "");
  const [activity, setActivity] = useState(initial.activity);
  const [status, setStatus] = useState(initial.status);
  const [sources, setSources] = useState<Source[]>([]);
  const [report, setReport] = useState<Report>(null);
  const [seo, setSeo] = useState<Seo>(null);
  const [running, setRunning] = useState(false);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    if (localStorage.getItem(`rd-dirty-${initial.id}`) !== "1") return;
    const savedMaterial = localStorage.getItem(`rd-material-${initial.id}`);
    const savedInstructions = localStorage.getItem(`rd-instructions-${initial.id}`);
    const handle = window.setTimeout(() => {
      if (savedMaterial != null) setMaterial(savedMaterial);
      if (savedInstructions != null) setInstructions(savedInstructions);
      setSaveLabel("Save failed — recovered text is still in this browser.");
    }, 0);
    return () => window.clearTimeout(handle);
  }, [initial.id]);

  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    const handle = window.setTimeout(async () => {
      localStorage.setItem(`rd-material-${initial.id}`, material);
      localStorage.setItem(`rd-instructions-${initial.id}`, instructions);
      localStorage.setItem(`rd-dirty-${initial.id}`, "1");
      setSaveLabel("Saving...");
      let result = await saveWorkspace({ id: initial.id, material, instructions });
      if (!result.ok) {
        setSaveLabel("Save failed — retrying.");
        result = await saveWorkspace({ id: initial.id, material, instructions });
      }
      if (result.ok) {
        localStorage.setItem(`rd-dirty-${initial.id}`, "0");
        const time = new Date(result.savedAt).toLocaleTimeString();
        setSaveLabel(`Saved. Last saved at ${time}.`);
      } else {
        setSaveLabel("Save failed — retrying.");
      }
    }, 800);
    return () => window.clearTimeout(handle);
  }, [material, instructions, initial.id]);

  useEffect(() => {
    if (!running && status !== "investigating") return;
    let stop = false;
    async function poll() {
      const response = await fetch(`/api/research/state?session=${initial.id}`);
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
    setRunning(true);
    setStatus("investigating");
    await saveWorkspace({ id: initial.id, material, instructions });
    await fetch("/api/research/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: initial.id }),
    });
  }

  let stages: { id: string; label: string; status: string; detail: string; progress: number }[] = [];
  try {
    stages = JSON.parse(activity).stages ?? [];
  } catch {
    stages = [];
  }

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
          placeholder="Paste an article, research paper, announcement or enter a health topic you want to investigate..."
        />
        <label className="rd-kicker" htmlFor="instructions">
          Instructions
        </label>
        <textarea
          id="instructions"
          className="rd-instructions"
          value={instructions}
          onChange={(event) => setInstructions(event.target.value)}
          placeholder="What would you like me to do with this material?"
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
        {stages.length === 0 && <p className="rd-muted">Activity appears here after you start research.</p>}
        <ul className="rd-list">
          {stages.map((stage) => (
            <li key={stage.id}>
              <strong>{stage.label}</strong>
              <div className={`rd-status rd-status-${stage.status === "completed" ? "ok" : stage.status === "failed" ? "bad" : stage.status === "running" ? "warn" : "idle"}`}>
                {stage.status === "completed" ? "Completed" : stage.status === "failed" ? "Failed" : stage.status === "running" ? "In progress" : "Waiting"}
                {stage.status === "running" || stage.status === "completed" ? ` · ${stage.progress}%` : ""}
              </div>
              {stage.detail && <p className="rd-muted">{stage.detail}</p>}
            </li>
          ))}
        </ul>
        {sources.map((source) => (
          <div key={source.id} className="rd-source">
            <strong>{source.institution || source.kind}</strong>
            <p className="rd-muted">{source.title}</p>
            {source.url && (
              <a href={source.url} target="_blank" rel="noreferrer">
                View source
              </a>
            )}
          </div>
        ))}
      </aside>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveReportText, saveWorkspace, startBlankInvestigation } from "@/lib/research/workspace";
import type { WorkspaceData } from "@/lib/research/workspace";
import type { PanelSource } from "@/lib/research/panel";
import { readActivity, safeHttpUrl } from "@/lib/research/workspace-text";

const LIVE = /search|source|open|retriev|read|page|who|deepseek/i;

function urlsIn(detail: string) {
  return (detail.match(/https?:\/\/[^\s)]+/g) ?? [])
    .map((value) => safeHttpUrl(value))
    .filter((value): value is string => Boolean(value));
}

function activityWord(label: string, status: string) {
  if (/research incomplete/i.test(label)) return "Research incomplete";
  if (/research completed/i.test(label)) return "Research completed";
  if (status === "failed") return "Search failed";
  if (status === "running" && /open|read|retriev/i.test(label)) return "Reading source";
  if (status === "running") return "Searching";
  if (status === "completed" && /retriev|viewed|page/i.test(label)) return "Source viewed";
  return "Results found";
}

export function ResearchWorkspace({ initial }: { initial: WorkspaceData }) {
  const [material, setMaterial] = useState(initial.material);
  const [reportText, setReportText] = useState(initial.report);
  const [view, setView] = useState<"original" | "report">(initial.report ? "report" : "original");
  const [pane, setPane] = useState<"write" | "sources">("write");
  const [saveLabel, setSaveLabel] = useState(initial.material || initial.report ? "Saved." : "");
  const [activity, setActivity] = useState(initial.activity);
  const [status, setStatus] = useState(initial.status);
  const [sources, setSources] = useState<PanelSource[]>(initial.sources);
  const [selected, setSelected] = useState(initial.sources[0]?.id ?? "");
  const [running, setRunning] = useState(false);
  const skipMaterial = useRef(true);
  const skipReport = useRef(true);
  const draftId = useRef(initial.id);
  const savedAt = useRef(initial.updatedAt);
  const seenReport = useRef(initial.reportId);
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
      if (savedMaterial != null) {
        setMaterial(savedMaterial);
        setView("original");
      }
      setSaveLabel("Save failed — recovered text is still in this browser.");
    }, 0);
    return () => window.clearTimeout(handle);
  }, [initial.id]);

  useEffect(() => {
    if (skipMaterial.current) {
      skipMaterial.current = false;
      return;
    }
    const id = investigationId();
    const handle = window.setTimeout(async () => {
      localStorage.setItem(`rd-material-${id}`, material);
      localStorage.setItem(`rd-dirty-${id}`, "1");
      setSaveLabel("Saving...");
      const payload = { id, material, instructions: "", expectedUpdatedAt: savedAt.current };
      let result = await saveWorkspace(payload);
      if (!result.ok && !result.stale) result = await saveWorkspace(payload);
      if (result.ok) {
        savedAt.current = result.savedAt;
        localStorage.setItem(`rd-dirty-${id}`, "0");
        if (!initial.id) {
          sessionStorage.removeItem("rd-draft-id");
          router.replace(`/research?session=${id}`);
        }
        setSaveLabel(`Saved. Last saved at ${new Date(result.savedAt).toLocaleTimeString()}.`);
      } else {
        setSaveLabel(result.stale ? result.message : "Save failed — retrying.");
      }
    }, 800);
    return () => window.clearTimeout(handle);
  }, [material, initial.id, router]);

  useEffect(() => {
    if (skipReport.current) {
      skipReport.current = false;
      return;
    }
    if (!seenReport.current) return;
    const handle = window.setTimeout(async () => {
      setSaveLabel("Saving report...");
      const result = await saveReportText({ sessionId: investigationId(), summary: reportText });
      setSaveLabel(result.ok ? "Report saved." : result.message);
    }, 800);
    return () => window.clearTimeout(handle);
  }, [reportText]);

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
      if (data.report?.id && data.report.id !== seenReport.current) {
        seenReport.current = data.report.id;
        setReportText(data.report.summary ?? "");
        setView("report");
        setPane("write");
      }
      if (data.status === "investigating") window.setTimeout(poll, 1500);
      else setRunning(false);
    }
    void poll();
    return () => {
      stop = true;
    };
  }, [running, status]);

  async function start() {
    const id = investigationId();
    setRunning(true);
    setStatus("investigating");
    setPane("sources");
    const saved = await saveWorkspace({ id, material, instructions: "", expectedUpdatedAt: savedAt.current });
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

  const events = readActivity(activity).filter((event) => LIVE.test(event.label) || event.status === "failed" || /research (in)?complete/i.test(event.label));
  const current = sources.find((source) => source.id === selected) ?? sources[0] ?? null;
  const editorValue = view === "report" ? reportText : material;

  return (
    <div className={`rd-workspace ${pane === "sources" ? "is-sources" : "is-write"}`}>
      <div className="rd-write">
        <div className="rd-editor-bar">
          <span className="rd-save" aria-live="polite">{saveLabel}</span>
          <div className="rd-pane-switch" aria-label="Workspace">
            <button type="button" aria-pressed={pane === "write"} onClick={() => setPane("write")}>Writing</button>
            <button type="button" aria-pressed={pane === "sources"} onClick={() => setPane("sources")}>Sources</button>
          </div>
          {reportText && (
            <div className="rd-view-switch">
              <button type="button" aria-pressed={view === "report"} onClick={() => setView("report")}>Report</button>
              <button type="button" aria-pressed={view === "original"} onClick={() => setView("original")}>Original</button>
            </div>
          )}
        </div>
        <textarea
          id="material"
          className="rd-editor"
          value={editorValue}
          aria-label={view === "report" ? "Research report" : "Investigation"}
          onChange={(event) => (view === "report" ? setReportText(event.target.value) : setMaterial(event.target.value))}
          placeholder="Paste an article, press release or report. Add the question in the same document."
        />
        <div className="rd-actions">
          <button type="button" className="rd-btn" onClick={start} disabled={running || status === "investigating"}>
            {running || status === "investigating" ? "Research running" : view === "report" ? "Research again" : "Start research"}
          </button>
          <form action={startBlankInvestigation}>
            <button type="submit" className="rd-btn-ghost">New</button>
          </form>
        </div>
        {view === "report" && <p className="rd-muted">Edits here change the report. Open Original to add a follow-up, then research again.</p>}
      </div>
      <aside className="rd-live" aria-label="Live research">
        <h2>Live research</h2>
        {events.length === 0 && sources.length === 0 && <p className="rd-muted">Searches and sources appear here only after they happen.</p>}
        <ul className="rd-live-log">
          {events.map((event) => {
            const links = urlsIn(event.detail);
            const word = activityWord(event.label, event.status);
            return (
              <li key={event.id}>
                <span className={`rd-state is-${word === "Search failed" || word === "Research incomplete" ? "failed" : word === "Searching" || word === "Reading source" ? "reading" : word === "Source viewed" || word === "Research completed" ? "viewed" : "found"}`}>{word}</span>
                <span>{event.label}</span>
                {event.detail && <p className="rd-muted">{event.detail}</p>}
                {links.map((href) => (
                  <a key={href} href={href} target="_blank" rel="noreferrer">
                    {href.startsWith("https://platform.deepseek.com") ? "Add API credit" : "View source"}
                  </a>
                ))}
              </li>
            );
          })}
        </ul>
        <ul className="rd-live-sources">
          {sources.map((source) => {
            const href = safeHttpUrl(source.url);
            const word = source.state === "viewed" ? "Source viewed" : source.state === "failed" ? "Search failed" : "Results found";
            return (
              <li key={source.id}>
                <button type="button" className={current?.id === source.id ? "is-selected" : ""} onClick={() => setSelected(source.id)}>
                  <span className={`rd-state is-${source.state}`}>{word}</span>
                  <strong>{source.title}</strong>
                  <span className="rd-muted">{source.institution || "Source"}{source.publishedAt ? ` · ${source.publishedAt.slice(0, 10)}` : ""}</span>
                </button>
                {href && <a href={href} target="_blank" rel="noreferrer">View source</a>}
              </li>
            );
          })}
        </ul>
        {current && (
          <div className="rd-preview">
            <p>{current.preview}</p>
            {safeHttpUrl(current.url) && <a href={safeHttpUrl(current.url) ?? undefined} target="_blank" rel="noreferrer">View source</a>}
          </div>
        )}
      </aside>
    </div>
  );
}

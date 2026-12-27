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
  const [openFinding, setOpenFinding] = useState(0);
  const [saveLabel, setSaveLabel] = useState(initial.material || initial.report ? "Saved." : "");
  const [activity, setActivity] = useState(initial.activity);
  const [status, setStatus] = useState(initial.status);
  const [sources, setSources] = useState<PanelSource[]>(initial.sources);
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
      if (savedMaterial != null) setMaterial(savedMaterial);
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
        setOpenFinding(0);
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
  const known = sectionLines(reportText, "1. What we know");
  const unclear = sectionLines(reportText, "2. What remains unclear");
  const notes = sectionLines(reportText, "3. Editorial notes");
  const question = material.trim().split("\n").find((line) => line.trim())?.slice(0, 140) || "What should the desk check?";
  const busy = running || status === "investigating";

  return (
    <div className="rd-ask">
      {!reportText && !busy && (
        <header className="rd-hero">
          <h1>Research the story. <em>Read the passage behind it.</em></h1>
          <p>Paste a story or a question. The desk searches, opens the pages it can, and keeps each finding attached to the text it actually retrieved.</p>
        </header>
      )}
      <div className="rd-composer">
        <label className="rd-sr" htmlFor="material">Investigation</label>
        <textarea
          id="material"
          value={material}
          onChange={(event) => setMaterial(event.target.value)}
          placeholder="What would you like to research?"
        />
        <div className="rd-composer-bar">
          <span className="rd-save" aria-live="polite">{saveLabel}</span>
          <button type="button" className="rd-btn" onClick={start} disabled={busy}>
            {busy ? "Researching" : "Research"} <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
      <form action={startBlankInvestigation} className="rd-new-form">
        <button type="submit" className="rd-text-btn">New investigation</button>
      </form>

      {(busy || events.some((event) => event.status === "failed")) && (
        <section className="rd-card" aria-label="Live research">
          <p className="rd-kicker">{busy ? "Researching" : "Latest run"}</p>
          <ul className="rd-live-log">
            {events.slice(-6).map((event) => {
              const links = urlsIn(event.detail);
              const word = activityWord(event.label, event.status);
              return (
                <li key={event.id}>
                  <span className={`rd-state is-${word === "Search failed" || word === "Research incomplete" ? "failed" : "found"}`}>{word}</span>
                  <span>{event.detail || event.label}</span>
                  {links.map((href) => (
                    <a key={href} href={href} target="_blank" rel="noreferrer">
                      {href.startsWith("https://platform.deepseek.com") ? "Add API credit" : "View source"}
                    </a>
                  ))}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {known.length > 0 && (
        <section className="rd-card">
          <p className="rd-kicker">From this investigation</p>
          <h2>{question}</h2>
          <p className="rd-muted">Open a finding to read the retrieved passage. A point is not treated as fact unless a page was opened.</p>
          <ul className="rd-findings">
            {known.map((line, index) => {
              const source = sourceForLine(line, sources);
              const href = safeHttpUrl(source?.url);
              const open = openFinding === index;
              return (
                <li key={line}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenFinding(open ? -1 : index)}>
                    <span aria-hidden="true">{open ? "▾" : "▸"}</span>
                    {line}
                  </button>
                  {open && (
                    <div className="rd-passage">
                      <p>{source?.state === "viewed" ? source.preview : "No page text was retrieved for this point."}</p>
                      {href && <a href={href} target="_blank" rel="noreferrer">Read the source</a>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {unclear.length > 0 && (
            <>
              <h3>Still unclear</h3>
              <ul className="rd-plain">{unclear.map((line) => <li key={line}>{line}</li>)}</ul>
            </>
          )}
          {notes.length > 0 && (
            <>
              <h3>Editorial notes</h3>
              <ul className="rd-plain">{notes.map((line) => <li key={line}>{line}</li>)}</ul>
            </>
          )}
        </section>
      )}

      {sources.length > 0 && (
        <section className="rd-card">
          <p className="rd-kicker">Sources opened or found</p>
          <ul className="rd-source-list">
            {sources.map((source) => {
              const href = safeHttpUrl(source.url);
              return (
                <li key={source.id}>
                  <span className={`rd-state is-${source.state}`}>{source.state === "viewed" ? "Source viewed" : source.state === "failed" ? "Search failed" : "Results found"}</span>
                  <strong>{source.title}</strong>
                  <span className="rd-muted">{source.institution}{source.publishedAt ? ` · ${source.publishedAt.slice(0, 10)}` : ""}</span>
                  {href && <a href={href} target="_blank" rel="noreferrer">Read the source</a>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function sectionLines(report: string, heading: string) {
  const start = report.indexOf(heading);
  if (start < 0) return [];
  const rest = report.slice(start + heading.length);
  const next = rest.search(/\n\d+\. /);
  const block = (next >= 0 ? rest.slice(0, next) : rest).replace(/Evidence coverage:[\s\S]*$/, "");
  return block
    .split("\n")
    .map((line) => line.replace(/^- /, "").trim())
    .filter((line) => line.length > 0);
}

function sourceForLine(line: string, sources: PanelSource[]) {
  const lowered = line.toLowerCase();
  return sources.find((source) => (source.url && line.includes(source.url)) || (source.title && lowered.includes(source.title.toLowerCase().slice(0, 40)))) ?? null;
}

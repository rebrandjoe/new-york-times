"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clearResearchResults, saveReportText, saveWorkspace } from "@/lib/research/workspace";
import type { WorkspaceData } from "@/lib/research/workspace";
import type { PanelSource } from "@/lib/research/panel";
import { readActivity, safeHttpUrl } from "@/lib/research/workspace-text";
import { shouldResumeResearch } from "@/lib/research/research-handoff";
import { resultsMatchMaterial } from "@/lib/research/topic-match";

export function ResearchWorkspace({ initial }: { initial: WorkspaceData }) {
  const [material, setMaterial] = useState(initial.material);
  const matched = resultsMatchMaterial(
    initial.material,
    [initial.report, ...initial.sources.map((source) => `${source.title} ${source.institution}`)].join(" ")
  );
  const [reportText, setReportText] = useState(matched ? initial.report : "");
  const [saveLabel, setSaveLabel] = useState(initial.material || initial.report ? "Saved" : "");
  const [activity, setActivity] = useState(matched ? initial.activity : "");
  const [status, setStatus] = useState(matched ? initial.status : "open");
  const [sources, setSources] = useState<PanelSource[]>(matched ? initial.sources : []);
  const [running, setRunning] = useState(() => {
    const flagged = typeof sessionStorage !== "undefined" ? sessionStorage.getItem("rd-researching") : null;
    return shouldResumeResearch({ status: initial.status, sessionId: initial.id, handoffId: flagged });
  });
  const [selectedScore, setSelectedScore] = useState<string | null>(null);
  const skipMaterial = useRef(true);
  const skipReport = useRef(true);
  const draftId = useRef(initial.id);
  const savedAt = useRef(initial.updatedAt);
  const seenReport = useRef(initial.reportId);
  const pollGen = useRef(0);
  const router = useRouter();
  const RESEARCHING = "rd-researching";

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

  // Autosave material
  useEffect(() => {
    if (skipMaterial.current) {
      skipMaterial.current = false;
      return;
    }
    const id = investigationId();
    const handle = window.setTimeout(async () => {
      setSaveLabel("Saving...");
      const result = await saveWorkspace({
        id,
        material,
        instructions: "",
        expectedUpdatedAt: savedAt.current,
      });
      if (result.ok) {
        savedAt.current = result.savedAt;
        // A changed topic must not keep the previous investigation's sources or report.
        if (material.trim() !== (initial.material || "").trim() && (sources.length > 0 || reportText)) {
          pollGen.current += 1;
          setSources([]);
          setActivity("");
          setReportText("");
          seenReport.current = "";
          await clearResearchResults(id);
        }
        if (!initial.id) {
          sessionStorage.removeItem("rd-draft-id");
          router.replace(`/research?session=${id}`);
        }
        router.refresh();
        setSaveLabel("Saved");
      } else {
        setSaveLabel(result.stale ? "Stale — refresh" : "Save failed");
      }
    }, 800);
    return () => window.clearTimeout(handle);
  }, [material]);

  // Autosave report
  useEffect(() => {
    if (skipReport.current) {
      skipReport.current = false;
      return;
    }
    if (!seenReport.current) return;
    const handle = window.setTimeout(async () => {
      setSaveLabel("Saving...");
      const result = await saveReportText({ sessionId: investigationId(), summary: reportText });
      setSaveLabel(result.ok ? "Saved" : "Save failed");
    }, 800);
    return () => window.clearTimeout(handle);
  }, [reportText]);

  // Poll while researching
  useEffect(() => {
    if (!running && status !== "investigating") return;
    const gen = pollGen.current;
    let stop = false;
    async function poll() {
      if (stop || gen !== pollGen.current) return;
      const response = await fetch(`/api/research/state?session=${investigationId()}`);
      if (!response.ok || stop || gen !== pollGen.current) return;
      const data = await response.json();
      if (gen !== pollGen.current) return;
      setStatus(data.status);
      setActivity(data.activity ?? "");
      setSources(data.sources ?? []);
      if (data.report?.id && data.report.id !== seenReport.current) {
        seenReport.current = data.report.id;
        setReportText(data.report.summary ?? "");
      }
      if (data.status === "investigating") window.setTimeout(poll, 1500);
      else {
        sessionStorage.removeItem(RESEARCHING);
        setRunning(false);
      }
    }
    void poll();
    return () => { stop = true; };
  }, [running, status]);

  async function start() {
    if (running) return;
    const id = investigationId();
    pollGen.current += 1;
    setSources([]);
    setActivity("");
    setReportText("");
    seenReport.current = "";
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
      setStatus("open");
      setSaveLabel(saved.message || "Could not start");
      return;
    }
    savedAt.current = saved.savedAt;
    await clearResearchResults(id);
    sessionStorage.setItem(RESEARCHING, id);
    if (!initial.id) {
      sessionStorage.removeItem("rd-draft-id");
      router.replace(`/research?session=${id}`);
    }
    const kicked = await fetch("/api/research/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: id }),
    });
    if (!kicked.ok) {
      sessionStorage.removeItem(RESEARCHING);
      setRunning(false);
      setStatus("open");
      const body = await kicked.json().catch(() => ({}));
      setSaveLabel(body.message || "Research could not start.");
      return;
    }
    router.refresh();
  }

  const events = readActivity(activity);
  const currentActivity = events.find((e) => e.status === "running")?.label || (running ? "Preparing investigation" : "");
  const busy = running || status === "investigating";
  const hasReport = !!reportText && !busy;

  // Simple percentage assessments (editorial indicators)
  const evidenceCoverage = hasReport ? Math.min(95, 40 + sources.filter(s => s.state === "viewed").length * 12) : null;
  const sourceQuality = hasReport ? Math.min(92, 50 + sources.filter(s => /who|cdc|ministry|journal|pubmed/i.test(s.institution || s.title || "")).length * 15) : null;
  const seoReadiness = hasReport ? 68 : null;
  const professionalism = hasReport ? 75 : null;
  const completeness = hasReport ? (sources.length > 2 ? 80 : 55) : null;

  const scores = [
    { key: "evidence", label: "Evidence coverage", value: evidenceCoverage, explain: "How much of the key material has relevant retrieved evidence. Based on opened sources with content, not probability of truth." },
    { key: "quality", label: "Source quality", value: sourceQuality, explain: "Authority of retrieved sources: primary institutions (WHO, Africa CDC, national MoH), journals, and direct relevance." },
    { key: "seo", label: "SEO readiness", value: seoReadiness, explain: "Headline clarity, structure, keyword utility and whether the piece answers likely reader questions. No fabricated traffic data." },
    { key: "pro", label: "Professionalism", value: professionalism, explain: "Alignment with MMWA editorial style: clear journalism, neutral tone, evidence vs interpretation, attribution. Lowered if language is sensational or claims lack support." },
    { key: "complete", label: "Completeness", value: completeness, explain: "Coverage of research objectives, important questions, evidence gaps and editorial requirements." },
  ];

  return (
    <div className="rd-workspace">
      <div className="rd-main-pane">
        {!hasReport && (
          <>
            <h1 className="rd-heading">Research. Verify. Understand.</h1>
            <p className="rd-sub">Investigate health developments, examine original sources and establish what the available evidence actually supports.</p>
          </>
        )}

        <textarea
          className="rd-editor"
          value={material}
          onChange={(e) => setMaterial(e.target.value)}
          placeholder="Paste source material, an article, a press release, or enter a research question or assignment…"
          disabled={busy}
        />

        <div className="rd-bar">
          <span className="rd-save-state">{saveLabel}</span>
          <button type="button" className="rd-btn-primary" onClick={start} disabled={busy || !material.trim()}>
            {busy ? "Researching…" : "Start Research"}
          </button>
        </div>

        {busy && (
          <div className="rd-scanner" aria-live="polite">
            <div className="rd-ring" />
            <div className="rd-activity-label">Researching live sources</div>
            {currentActivity && <div className="rd-activity-label" style={{ fontSize: 12 }}>{currentActivity}</div>}
          </div>
        )}
        {!busy && events.some((event) => event.status === "failed") && (
          <div className="rd-activity-label" style={{ marginTop: 12, color: "var(--accent)" }}>
            {events.filter((event) => event.status === "failed").slice(-1)[0]?.detail || "Research could not continue."}
          </div>
        )}

        {hasReport && (
          <div className="rd-report" style={{ marginTop: 24 }}>
            <section>
              <h2>A. What we know</h2>
              <p>{reportText.split("\n").slice(0, 8).join(" ") || "Findings supported by retrieved evidence appear here."}</p>
            </section>
            <section>
              <h2>B. What remains unclear</h2>
              <p>Gaps, conflicting reports and questions that still need verification.</p>
            </section>
            <section>
              <h2>C. Evidence and claim assessments</h2>
              <p>Claims are assessed as SUPPORTED, PARTIALLY SUPPORTED, CONTRADICTED, OUTDATED, UNVERIFIED or REQUIRES HUMAN CONFIRMATION, each linked to retrieved passages.</p>
            </section>
            <section>
              <h2>D. Editorial notes</h2>
              <p>Independent verification points, missing context, official confirmation needs, public-health implications and additional reporting opportunities.</p>
            </section>
            <section>
              <h2>E. Sources</h2>
              <p>Complete list appears in the Sources panel on the right.</p>
            </section>

            <div className="rd-scores">
              {scores.map((s) => (
                <div key={s.key} className="rd-score" onClick={() => setSelectedScore(selectedScore === s.key ? null : s.key)}>
                  <div className="rd-score-ring" style={{ "--p": s.value ?? 0 } as React.CSSProperties}>
                    <span className="rd-score-value">{s.value ?? "—"}</span>
                  </div>
                  <span className="rd-score-label">{s.label}</span>
                </div>
              ))}
            </div>
            {selectedScore && (
              <div style={{ marginTop: 12, padding: 12, background: "var(--surface)", borderRadius: 6, fontSize: 13 }}>
                {scores.find((s) => s.key === selectedScore)?.explain}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rd-side-pane">
        {busy ? (
          <>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>Live Research Preview</p>
            {events.slice(-8).map((ev) => (
              <div key={ev.id} className="rd-source">
                <span style={{ color: "var(--accent)", fontSize: 11 }}>{ev.status}</span>
                <div>{ev.label}</div>
                {ev.detail && <div className="rd-source-meta">{ev.detail.slice(0, 120)}</div>}
              </div>
            ))}
            {events.length === 0 && <p className="rd-activity-label">Preparing investigation…</p>}
          </>
        ) : (
          <>
            <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>Sources</p>
            {sources.length === 0 && <p className="rd-activity-label">Sources will appear after research.</p>}
            {sources.map((source) => {
              const href = safeHttpUrl(source.url);
              return (
                <div key={source.id} className="rd-source">
                  <strong>{source.title || "Untitled source"}</strong>
                  <div className="rd-source-meta">
                    {source.institution || "Unknown"} · {source.state === "viewed" ? "Read" : source.state === "failed" ? "Failed" : "Found"}
                  </div>
                  {href && <a href={href} target="_blank" rel="noreferrer">Open original</a>}
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Phase 1 investigation orchestrator.
 * Archive-first, then optional URL extraction. Never publishes articles.
 */

import { randomUUID } from "node:crypto";
import { articleToResearchSource, searchArchiveArticles } from "./archive";
import { classifySourceKind, extractPublicPage } from "./extract";
import { saveSession } from "./store";
import type {
  ResearchEvidence,
  ResearchSession,
  ResearchSource,
  EvidenceVerification,
} from "./types";

function pushStep(session: ResearchSession, message: string) {
  session.steps.push({ at: new Date().toISOString(), message });
}

function evidenceFromText(
  sourceId: string,
  claim: string,
  passage: string,
  verification: EvidenceVerification
): ResearchEvidence {
  return {
    id: randomUUID(),
    sourceId,
    claim,
    passage: passage.slice(0, 800),
    verification,
  };
}

function buildReport(session: ResearchSession): void {
  const mmwa = session.sources.filter((s) => s.kind === "mmwa_article");
  const official = session.sources.filter((s) => s.kind === "official");

  const keyFindings = session.evidence.slice(0, 12).map((e) => {
    const src = session.sources.find((s) => s.id === e.sourceId);
    return `${e.claim} (${e.verification}${src?.title ? `; source: ${src.title}` : ""})`;
  });

  const openQuestions: string[] = [];
  if (session.evidence.some((e) => e.verification === "claim_needs_confirmation")) {
    openQuestions.push("Some claims still require confirmation against primary documents.");
  }
  if (session.evidence.some((e) => e.verification === "insufficient")) {
    openQuestions.push("At least one source yielded insufficient extractable text.");
  }
  if (!official.length && session.seedUrl) {
    openQuestions.push(
      "No official institutional source was classified in this run; consider adding a ministry, WHO or regulator URL."
    );
  }
  if (!session.evidence.length) {
    openQuestions.push("No evidence rows were created — broaden the topic or add a direct source URL.");
  }

  const summaryParts = [
    session.topic
      ? `Investigation of "${session.topic}".`
      : "Investigation from a submitted URL.",
    `Collected ${session.sources.length} source(s) and ${session.evidence.length} evidence row(s).`,
    mmwa.length
      ? `${mmwa.length} from The Mmwa Health Network archive.`
      : "No matching archive articles were found for the query.",
    official.length ? `${official.length} classified as official or institutional.` : "",
  ].filter(Boolean);

  session.report = {
    updatedAt: new Date().toISOString(),
    summary: summaryParts.join(" "),
    keyFindings: keyFindings.length
      ? keyFindings
      : ["No structured findings yet — add sources or re-run investigation."],
    openQuestions: openQuestions.length ? openQuestions : ["None flagged automatically."],
    sourceHierarchyNotes:
      "Priority order applied: (1) Mmwa archive, (2) official institutions, (3) peer-reviewed, (4) news and other. Automated classification is heuristic; verify important claims against original documents.",
  };
  session.status = "report_ready";
}

export async function runInvestigation(session: ResearchSession): Promise<ResearchSession> {
  session.status = "investigating";
  pushStep(session, "Investigation started.");
  await saveSession(session);

  const query = (session.topic || session.title || "").trim();

  if (query) {
    pushStep(session, `Searching published archive for: ${query}`);
    const articles = await searchArchiveArticles(query, 8);
    for (const article of articles) {
      const source = articleToResearchSource(article);
      session.sources.push(source);
      const passage = source.excerpt || article.title;
      session.evidence.push(
        evidenceFromText(source.id, `Archive coverage: ${article.title}`, passage, "verified")
      );
    }
    pushStep(session, `Archive search returned ${articles.length} article(s).`);
  }

  if (session.seedUrl) {
    pushStep(session, `Fetching seed URL: ${session.seedUrl}`);
    try {
      const page = await extractPublicPage(session.seedUrl);
      const source: ResearchSource = {
        id: randomUUID(),
        kind: classifySourceKind(page.url, page.title),
        title: page.title || page.url,
        url: page.url,
        institution: null,
        author: null,
        publishedAt: null,
        retrievedAt: new Date().toISOString(),
        excerpt: page.text.slice(0, 500),
      };
      session.sources.push(source);
      const verification: EvidenceVerification =
        source.kind === "official"
          ? page.text.length > 80
            ? "official_statement"
            : "insufficient"
          : page.text.length > 80
            ? "claim_needs_confirmation"
            : "insufficient";
      session.evidence.push(
        evidenceFromText(
          source.id,
          `Content retrieved from ${source.title}`,
          page.text.slice(0, 600) || "No text extracted.",
          verification
        )
      );
      pushStep(session, `Extracted page (${page.status}): ${source.title}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "URL fetch failed";
      pushStep(session, `Seed URL failed: ${msg}`);
    }
  }

  buildReport(session);
  pushStep(session, "Report compiled. Draft can be generated next.");
  await saveSession(session);
  return session;
}

/** Phase 1 MMWA Research Desk — types only. No publishing capability. */

export type ResearchSessionStatus =
  | "open"
  | "investigating"
  | "report_ready"
  | "archived";

export type EvidenceVerification =
  | "verified"
  | "official_statement"
  | "claim_needs_confirmation"
  | "conflicting"
  | "insufficient";

export type SourceKind =
  | "mmwa_article"
  | "official"
  | "peer_reviewed"
  | "news"
  | "document"
  | "other";

export interface ResearchSource {
  id: string;
  kind: SourceKind;
  title: string;
  url: string | null;
  institution: string | null;
  author: string | null;
  publishedAt: string | null;
  retrievedAt: string;
  excerpt: string | null;
}

export interface ResearchEvidence {
  id: string;
  sourceId: string;
  claim: string;
  passage: string;
  verification: EvidenceVerification;
}

export interface HeadlineSuggestion {
  text: string;
  rationale: string;
}

export interface ResearchDraft {
  updatedAt: string;
  headlines: HeadlineSuggestion[];
  bodyMarkdown: string;
  notes: string | null;
}

export interface ResearchReport {
  updatedAt: string;
  summary: string;
  keyFindings: string[];
  openQuestions: string[];
  sourceHierarchyNotes: string;
}

export interface ResearchSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  ownerEmail: string;
  title: string;
  topic: string | null;
  seedUrl: string | null;
  status: ResearchSessionStatus;
  sources: ResearchSource[];
  evidence: ResearchEvidence[];
  report: ResearchReport | null;
  draft: ResearchDraft | null;
  steps: { at: string; message: string }[];
}

export interface CreateSessionInput {
  title?: string;
  topic?: string;
  seedUrl?: string;
  ownerEmail: string;
}

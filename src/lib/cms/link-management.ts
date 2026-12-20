/**
 * Intelligent Editorial Link Management — core library
 *
 * Goals for this module (first chunk):
 * - Detect bare HTTP(S) URLs in ContentBlock text while preserving existing [label](url) links
 * - Skip URLs that appear inside backtick code spans (technical examples)
 * - Rewrite bare URLs into proper markdown links with neutral, non-fabricated anchors
 * - Validate that published content contains zero visible raw URLs
 *
 * Metadata fetching / rich source classification is intentionally deferred;
 * anchors stay conservative and never invent titles, journals, or findings.
 */

import type { ContentBlock } from "./blocks";

/** Optional metadata supplied by a future resolver. Never invent values. */
export interface LinkMetadata {
  title?: string | null;
  publisher?: string | null;
  /** Only set when confidently known; never guessed. */
  sourceKind?:
    | "scientific_study"
    | "research_paper"
    | "government_statement"
    | "institutional_announcement"
    | "press_release"
    | "official_report"
    | "news_report"
    | "interview"
    | "guidelines"
    | "official_statistics"
    | "other"
    | null;
}

export interface DetectedBareUrl {
  start: number;
  end: number;
  url: string;
  trailing: string;
  inCode: boolean;
}

export interface LinkAuditIssue {
  blockIndex: number;
  blockType: ContentBlock["type"];
  snippet: string;
  url: string;
  reason: "bare_url" | "empty_anchor" | "unsafe_protocol";
}

export interface LinkAuditResult {
  ok: boolean;
  totalExternalLinks: number;
  descriptiveLinks: number;
  bareUrls: number;
  issues: LinkAuditIssue[];
}

export interface RewriteResult {
  blocks: ContentBlock[];
  converted: number;
  skippedInCode: number;
  unchanged: boolean;
}

const BARE_URL_RE = /https?:\/\/[^\s<>\[\]"'`]+/gi;
const MD_LINK_RE = /\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g;
const CODE_SPAN_RE = /`[^`]+`/g;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

/** How many words immediately before a bare URL become the visible gold link. */
const PRECEDING_WORDS_FOR_BARE_URL = 3;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Take up to `count` words immediately before `index`.
 * Those words become the markdown anchor; the bare URL is not shown.
 */
function wordsBefore(
  text: string,
  index: number,
  count: number
): { start: number; label: string } | null {
  const before = text.slice(0, index);
  const trimmed = before.replace(/\s+$/, "");
  if (!trimmed) return null;
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  const take = parts.slice(-Math.min(count, parts.length));
  const label = take.join(" ");
  if (!label.trim() || /^https?:\/\//i.test(label) || label.includes("://")) return null;
  const re = new RegExp(`${take.map(escapeRegExp).join("\\s+")}\\s*$`);
  const located = before.match(re);
  if (!located || located.index === undefined) return null;
  return { start: located.index, label };
}

function splitTrailingPunctuation(raw: string): { url: string; trailing: string } {
  let url = raw;
  let trailing = "";
  while (url.length > 0 && /[.,;:!?)]/.test(url[url.length - 1]!)) {
    if (
      url.endsWith(")") &&
      (url.split("(").length - 1) >= (url.split(")").length - 1)
    ) {
      break;
    }
    trailing = url[url.length - 1]! + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (!ALLOWED_PROTOCOLS.has(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    if (/^10\./.test(host)) return false;
    if (/^192\.168\./.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    if (/^169\.254\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function protectedRanges(text: string): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
  MD_LINK_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MD_LINK_RE.exec(text)) !== null) {
    ranges.push({ start: m.index, end: m.index + m[0].length });
  }
  CODE_SPAN_RE.lastIndex = 0;
  while ((m = CODE_SPAN_RE.exec(text)) !== null) {
    ranges.push({ start: m.index, end: m.index + m[0].length });
  }
  return ranges;
}

function isInsideRange(
  index: number,
  ranges: Array<{ start: number; end: number }>
): boolean {
  return ranges.some((r) => index >= r.start && index < r.end);
}

export function detectBareUrls(text: string): DetectedBareUrl[] {
  if (!text) return [];
  const ranges = protectedRanges(text);
  const found: DetectedBareUrl[] = [];
  BARE_URL_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BARE_URL_RE.exec(text)) !== null) {
    const rawStart = match.index;
    if (isInsideRange(rawStart, ranges)) continue;
    const { url, trailing } = splitTrailingPunctuation(match[0]);
    if (!url || !/^https?:\/\//i.test(url)) continue;
    found.push({
      start: rawStart,
      end: rawStart + url.length,
      url,
      trailing,
      inCode: false,
    });
  }
  return found;
}

export function generateEditorialAnchor(
  url: string,
  surroundingText: string,
  metadata?: LinkMetadata | null
): string {
  const meta = metadata ?? null;
  if (meta?.publisher?.trim()) {
    const pub = meta.publisher.trim();
    if (meta.sourceKind === "scientific_study" || meta.sourceKind === "research_paper") {
      return `a study from ${pub}`;
    }
    if (meta.sourceKind === "official_report" || meta.sourceKind === "guidelines") {
      return `a report from ${pub}`;
    }
    if (meta.sourceKind === "government_statement" || meta.sourceKind === "institutional_announcement") {
      return `a statement from ${pub}`;
    }
    if (meta.sourceKind === "press_release") {
      return `a release from ${pub}`;
    }
    if (meta.sourceKind === "news_report") {
      return `reporting from ${pub}`;
    }
    if (meta.sourceKind === "interview") {
      return `an interview with ${pub}`;
    }
    if (meta.sourceKind === "official_statistics") {
      return `official data from ${pub}`;
    }
    return pub;
  }
  if (meta?.title?.trim() && meta.title.trim().length <= 80) {
    return meta.title.trim();
  }
  let hostname = "";
  try {
    hostname = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    /* ignore */
  }
  const lower = surroundingText.toLowerCase();
  if (hostname === "who.int" || hostname.endsWith(".who.int")) {
    return "the World Health Organization";
  }
  if (hostname === "cdc.gov" || hostname.endsWith(".cdc.gov")) {
    return "the CDC";
  }
  if (hostname === "nih.gov" || hostname.endsWith(".nih.gov")) {
    return "the NIH";
  }
  if (hostname.endsWith(".gov") || hostname.endsWith(".gov.uk")) {
    if (/\b(statement|announced|said|said that)\b/i.test(surroundingText)) {
      return "the official statement";
    }
    return "official government source";
  }
  if (
    hostname.includes("pubmed") ||
    hostname.includes("nature.com") ||
    hostname.includes("science.org") ||
    hostname.includes("lancet.com") ||
    hostname.includes("nejm.org") ||
    hostname.includes("bmj.com") ||
    hostname.includes("plos.org") ||
    hostname.includes("arxiv.org")
  ) {
    if (/\b(study|research|paper|findings|published)\b/i.test(lower)) {
      return "the research paper";
    }
    return "the original research";
  }
  if (/\b(according to|as reported by|citing)\b/i.test(surroundingText)) {
    return "the original source";
  }
  if (/\b(study|research|findings|paper)\b/i.test(lower)) {
    return "the study";
  }
  if (/\b(report|findings published)\b/i.test(lower)) {
    return "the report";
  }
  if (/\b(statement|announcement|press release)\b/i.test(lower)) {
    return "the statement";
  }
  if (/\b(interview)\b/i.test(lower)) {
    return "the interview";
  }
  if (/\b(guidelines?|guidance)\b/i.test(lower)) {
    return "the guidelines";
  }
  if (/\b(data|statistics|figures)\b/i.test(lower)) {
    return "the official data";
  }
  return "the original source";
}

/**
 * TipTap auto-link often stores pasted URLs as [https://…](https://…).
 * Those fail validation (label is a raw URL). Convert them using the last
 * 3 preceding words, same as bare-URL handling.
 */
export function rewriteUrlLabeledMarkdownLinks(text: string): {
  text: string;
  converted: number;
} {
  if (!text) return { text, converted: 0 };
  const matches: Array<{ start: number; end: number; href: string }> = [];
  MD_LINK_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MD_LINK_RE.exec(text)) !== null) {
    const label = (m[1] ?? "").trim();
    const href = (m[2] ?? "").trim();
    if (!href || !/^https?:\/\//i.test(href)) continue;
    if (!label || !/^https?:\/\//i.test(label)) continue;
    matches.push({ start: m.index, end: m.index + m[0].length, href });
  }
  if (matches.length === 0) return { text, converted: 0 };

  let result = text;
  let converted = 0;
  for (const hit of [...matches].sort((a, b) => b.start - a.start)) {
    if (!isSafeExternalUrl(hit.href)) continue;
    const preceding = wordsBefore(result, hit.start, PRECEDING_WORDS_FOR_BARE_URL);
    let anchor: string;
    let replaceStart = hit.start;
    if (preceding) {
      anchor = preceding.label;
      replaceStart = preceding.start;
    } else {
      const surrounding = result.slice(Math.max(0, hit.start - 160), Math.min(result.length, hit.end + 40));
      anchor = generateEditorialAnchor(hit.href, surrounding, null);
    }
    const replacement = `[${anchor}](${hit.href})`;
    result = result.slice(0, replaceStart) + replacement + result.slice(hit.end);
    converted += 1;
  }
  return { text: result, converted };
}

export function rewriteTextLinks(
  text: string,
  metadataByUrl?: Map<string, LinkMetadata>
): { text: string; converted: number; skippedInCode: number } {
  const labeled = rewriteUrlLabeledMarkdownLinks(text);
  let result = labeled.text;
  let converted = labeled.converted;
  let skippedInCode = 0;

  const bare = detectBareUrls(result);
  if (bare.length === 0) {
    return { text: result, converted, skippedInCode };
  }
  const sorted = [...bare].sort((a, b) => b.start - a.start);
  for (const hit of sorted) {
    if (hit.inCode) {
      skippedInCode += 1;
      continue;
    }
    if (!isSafeExternalUrl(hit.url)) {
      continue;
    }
    // Prefer the last 3 words before the bare URL as the gold clickable anchor.
    // Fall back to editorial heuristics only when no preceding words exist.
    const preceding = wordsBefore(result, hit.start, PRECEDING_WORDS_FOR_BARE_URL);
    let anchor: string;
    let replaceStart = hit.start;
    if (preceding) {
      anchor = preceding.label;
      replaceStart = preceding.start;
    } else {
      const meta = metadataByUrl?.get(hit.url) ?? null;
      const ctxStart = Math.max(0, hit.start - 160);
      const ctxEnd = Math.min(text.length, hit.end + 40);
      const surrounding = text.slice(ctxStart, ctxEnd);
      anchor = generateEditorialAnchor(hit.url, surrounding, meta);
    }
    const replacement = `[${anchor}](${hit.url})`;
    result = result.slice(0, replaceStart) + replacement + result.slice(hit.end);
    converted += 1;
  }
  return { text: result, converted, skippedInCode };
}

function mapTextBlocks(
  blocks: ContentBlock[],
  fn: (text: string) => { text: string; converted: number; skippedInCode: number }
): RewriteResult {
  let converted = 0;
  let skippedInCode = 0;
  let changed = false;
  const next = blocks.map((block) => {
    switch (block.type) {
      case "paragraph":
      case "heading":
      case "blockquote":
      case "pullquote": {
        const r = fn(block.text);
        converted += r.converted;
        skippedInCode += r.skippedInCode;
        if (r.text !== block.text) {
          changed = true;
          return { ...block, text: r.text };
        }
        return block;
      }
      case "list": {
        let listChanged = false;
        const items = block.items.map((item) => {
          const r = fn(item);
          converted += r.converted;
          skippedInCode += r.skippedInCode;
          if (r.text !== item) listChanged = true;
          return r.text;
        });
        if (listChanged) {
          changed = true;
          return { ...block, items };
        }
        return block;
      }
      default:
        return block;
    }
  });
  return {
    blocks: next,
    converted,
    skippedInCode,
    unchanged: !changed,
  };
}

export function rewriteArticleLinks(
  blocks: ContentBlock[],
  metadataByUrl?: Map<string, LinkMetadata>
): RewriteResult {
  return mapTextBlocks(blocks, (text) => rewriteTextLinks(text, metadataByUrl));
}

export function validateArticleLinks(blocks: ContentBlock[]): LinkAuditResult {
  const issues: LinkAuditIssue[] = [];
  let totalExternalLinks = 0;
  let descriptiveLinks = 0;
  let bareUrls = 0;
  function scanText(text: string, blockIndex: number, blockType: ContentBlock["type"]) {
    MD_LINK_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = MD_LINK_RE.exec(text)) !== null) {
      const label = (m[1] ?? "").trim();
      const href = m[2] ?? "";
      if (/^https?:\/\//i.test(href)) {
        totalExternalLinks += 1;
        if (!label || /^https?:\/\//i.test(label)) {
          issues.push({
            blockIndex,
            blockType,
            snippet: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).trim(),
            url: href,
            reason: "empty_anchor",
          });
        } else {
          descriptiveLinks += 1;
        }
        if (!isSafeExternalUrl(href)) {
          issues.push({
            blockIndex,
            blockType,
            snippet: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).trim(),
            url: href,
            reason: "unsafe_protocol",
          });
        }
      }
    }
    const bare = detectBareUrls(text);
    for (const hit of bare) {
      if (hit.inCode) continue;
      bareUrls += 1;
      totalExternalLinks += 1;
      issues.push({
        blockIndex,
        blockType,
        snippet: text.slice(Math.max(0, hit.start - 40), hit.end + 20).trim(),
        url: hit.url,
        reason: "bare_url",
      });
      if (!isSafeExternalUrl(hit.url)) {
        issues.push({
          blockIndex,
          blockType,
          snippet: text.slice(Math.max(0, hit.start - 40), hit.end + 20).trim(),
          url: hit.url,
          reason: "unsafe_protocol",
        });
      }
    }
  }
  blocks.forEach((block, index) => {
    switch (block.type) {
      case "paragraph":
      case "heading":
      case "blockquote":
      case "pullquote":
        scanText(block.text, index, block.type);
        break;
      case "list":
        block.items.forEach((item) => scanText(item, index, block.type));
        break;
      default:
        break;
    }
  });
  return {
    ok: issues.length === 0,
    totalExternalLinks,
    descriptiveLinks,
    bareUrls,
    issues,
  };
}

export function formatLinkValidationError(result: LinkAuditResult): string {
  if (result.ok) return "";
  const lines = result.issues.slice(0, 8).map((issue, i) => {
    const where =
      issue.blockType === "list"
        ? `list block #${issue.blockIndex + 1}`
        : `${issue.blockType} #${issue.blockIndex + 1}`;
    const snip =
      issue.snippet.length > 100 ? `${issue.snippet.slice(0, 100)}…` : issue.snippet;
    return `${i + 1}. ${where}: ${issue.reason.replace(/_/g, " ")} — “${snip}”`;
  });
  return (
    "Publication blocked: visible raw or unsafe external URLs remain in the article body.\n" +
    "Convert every external URL into a descriptive hyperlink before publishing.\n" +
    lines.join("\n") +
    (result.issues.length > 8 ? `\n…and ${result.issues.length - 8} more.` : "")
  );
}

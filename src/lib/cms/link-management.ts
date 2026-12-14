/**
 * Editorial link management — core library
 *
 * - Detect bare HTTP(S) URLs in ContentBlock text; preserve existing [label](url)
 * - Skip URLs inside backtick code spans
 * - Rewrite bare URLs using the last 4 preceding words as the Markdown anchor
 * - Validate published content has no remaining bare/unsafe URLs
 */

import type { ContentBlock } from "./blocks";

export interface LinkMetadata {
  title?: string | null;
  publisher?: string | null;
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
const PRECEDING_WORDS = 4;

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

/** Last N words before index — used as the Markdown link label. */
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
  if (!label.trim() || /^https?:\/\//i.test(label)) return null;
  // Locate span at end of `before`
  let searchFrom = trimmed.length;
  for (let i = take.length - 1; i >= 0; i--) {
    const w = take[i]!;
    const pos = trimmed.lastIndexOf(w, searchFrom - 1);
    if (pos < 0) return null;
    searchFrom = pos;
  }
  return { start: searchFrom, label };
}

export function generateEditorialAnchor(
  url: string,
  surroundingText: string,
  _metadata?: LinkMetadata | null
): string {
  // Prefer last 4 words of surrounding context when rewriting.
  const words = surroundingText.trim().split(/\s+/).filter(Boolean);
  if (words.length > 0) {
    return words.slice(-Math.min(PRECEDING_WORDS, words.length)).join(" ");
  }
  return "the original source";
}

export function rewriteTextLinks(
  text: string,
  _metadataByUrl?: Map<string, LinkMetadata>
): { text: string; converted: number; skippedInCode: number } {
  const bare = detectBareUrls(text);
  if (bare.length === 0) {
    return { text, converted: 0, skippedInCode: 0 };
  }
  let result = text;
  let converted = 0;
  let skippedInCode = 0;
  const sorted = [...bare].sort((a, b) => b.start - a.start);
  for (const hit of sorted) {
    if (hit.inCode) {
      skippedInCode += 1;
      continue;
    }
    if (!isSafeExternalUrl(hit.url)) {
      continue;
    }
    const preceding = wordsBefore(result, hit.start, PRECEDING_WORDS);
    if (preceding) {
      const replacement = `[${preceding.label}](${hit.url})`;
      result = result.slice(0, preceding.start) + replacement + result.slice(hit.end);
    } else {
      const replacement = `[the original source](${hit.url})`;
      result = result.slice(0, hit.start) + replacement + result.slice(hit.end);
    }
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
    "Publication blocked: unsafe or empty-anchor links remain after auto-conversion.\n" +
    lines.join("\n") +
    (result.issues.length > 8 ? `\n…and ${result.issues.length - 8} more.` : "")
  );
}

/**
 * Editorial link management — contextual anchor system.
 * Converts bare URLs / weak Markdown links into natural inline hyperlinks.
 * Used at publish time and at render time for existing content.
 * (rebuild trigger)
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
  reason: "bare_url" | "empty_anchor" | "unsafe_protocol" | "generic_anchor";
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
  improvedMarkdown: number;
  unchanged: boolean;
}

export interface AnchorChoice {
  start: number;
  end: number;
  label: string;
  url: string;
  trailing: string;
  strategy: "descriptive_phrase" | "preceding_words" | "existing_markdown" | "fallback_label";
}

const BARE_URL_RE = /https?:\/\/[^\s<>\[\]"'`]+/gi;
const MD_LINK_RE = /\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g;
const CODE_SPAN_RE = /`[^`]+`/g;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);
const ANCHOR_MAX_WORDS = 8;
const FALLBACK_WORDS = 3;

const GENERIC_ANCHORS = new Set(
  [
    "click here", "click", "here", "read more", "read here", "this link", "link",
    "website", "source", "sources", "more", "full story", "full article", "see more",
    "learn more", "details", "this", "that", "url", "the link", "the original source",
    "original source",
  ].map((s) => s.toLowerCase())
);

const STOP_WORDS = new Set(
  "a an the and or but if of at by for with about as into like through after over between out on off to from up down in is are was were be been being has have had do does did will would could should may might must shall can this that these those it its their his her our your".split(" ")
);

const DESCRIPTIVE_HINTS =
  /\b(report|reports|study|studies|research|paper|papers|announcement|announcements|statement|statements|guidelines|guideline|policy|policies|findings|survey|surveys|analysis|analyses|briefing|briefings|release|releases|publication|publications|bulletin|update|updates|decision|resolution|directive|data|statistics|figures|results|review|white\s+paper|press\s+release|official\s+statement|official\s+report|page|pages|session|records|remarks|agenda|documents)\b/i;

const ORG_HINTS =
  /\b(WHO|CDC|Africa\s+CDC|UN|UNESCO|UNICEF|FAO|IMF|World\s+Bank|Ministry|Department|Agency|Commission|Authority|Institute|University|Hospital|Council|Bureau|Organisation|Organization|Government)\b/;

const WEAK_STARTERS =
  /^(said|says|according|after|before|when|while|during|following|increased|decreased|reported|announced|issued|published|released|confirmed|see|read|check|visit|open|view|click|watch|listen|download)$/i;

export function splitTrailingPunctuation(raw: string): { url: string; trailing: string } {
  let url = raw;
  let trailing = "";
  while (url.length > 0 && /[.,;:!?)]/.test(url[url.length - 1]!)) {
    if (url.endsWith(")") && url.split("(").length - 1 >= url.split(")").length - 1) break;
    trailing = url[url.length - 1]! + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

export function isSafeExternalUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (!ALLOWED_PROTOCOLS.has(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1" ||
      host.endsWith(".local") || host.endsWith(".internal")
    ) return false;
    if (/^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isGenericAnchor(label: string): boolean {
  const t = label.trim().toLowerCase().replace(/\s+/g, " ");
  if (!t || GENERIC_ANCHORS.has(t) || STOP_WORDS.has(t)) return true;
  if (/^https?:\/\//i.test(t)) return true;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/.*)?$/i.test(t)) return true;
  return false;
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

function isInsideRange(index: number, ranges: Array<{ start: number; end: number }>): boolean {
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
    found.push({ start: rawStart, end: rawStart + url.length, url, trailing, inCode: false });
  }
  return found;
}

function tokenizeWithOffsets(text: string): Array<{ word: string; start: number; end: number }> {
  const tokens: Array<{ word: string; start: number; end: number }> = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    tokens.push({ word: m[0], start: m.index, end: m.index + m[0].length });
  }
  return tokens;
}

function stripEdgePunctuation(word: string): string {
  return word.replace(/^["'(\[]+|["').,;:!?\]\]]+$/g, "");
}

function isMeaningfulWord(word: string): boolean {
  const core = stripEdgePunctuation(word).toLowerCase();
  if (!core || STOP_WORDS.has(core) || /^https?:\/\//i.test(core)) return false;
  return true;
}

function scorePhrase(words: string[]): number {
  if (words.length === 0) return -100;
  const joined = words.join(" ");
  if (isGenericAnchor(joined)) return -50;
  const meaningful = words.filter(isMeaningfulWord);
  if (meaningful.length === 0) return -40;
  let score = 0;
  if (words.length >= 3 && words.length <= 8) score += 12;
  else if (words.length === 2) score += 6;
  else if (words.length === 1) score += 2;
  else if (words.length > 8) score -= (words.length - 8) * 2;
  if (DESCRIPTIVE_HINTS.test(joined)) score += 18;
  if (ORG_HINTS.test(joined)) score += 10;
  const caps = meaningful.filter((w) => /^[A-Z]/.test(stripEdgePunctuation(w))).length;
  if (caps >= 2) score += 8;
  else if (caps === 1) score += 3;
  if (STOP_WORDS.has(stripEdgePunctuation(words[0]!).toLowerCase())) score -= 4;
  score += Math.min(meaningful.length * 2, 10);
  return score;
}

export function selectContextualAnchor(
  text: string,
  urlStart: number,
  urlEnd: number,
  url: string,
  trailing: string,
  blocked?: Array<{ start: number; end: number }>
): AnchorChoice {
  const before = text.slice(0, urlStart);
  const trimmedBefore = before.replace(/\s+$/, "");
  let tokens = tokenizeWithOffsets(trimmedBefore);

  let lastUrlTok = -1;
  for (let i = 0; i < tokens.length; i++) {
    if (/^https?:\/\//i.test(stripEdgePunctuation(tokens[i]!.word))) lastUrlTok = i;
  }
  if (lastUrlTok >= 0) tokens = tokens.slice(lastUrlTok + 1);

  const fallback = (): AnchorChoice => ({
    start: urlStart,
    end: urlEnd,
    label: "the original source",
    url,
    trailing,
    strategy: "fallback_label",
  });

  if (tokens.length === 0) return fallback();

  const blockedRanges = blocked ?? protectedRanges(text);
  const overlapsBlocked = (start: number, end: number) =>
    blockedRanges.some(
      (r) => start < r.end && end > r.start && !(r.start >= urlStart && r.end <= urlEnd)
    );

  let best: { start: number; label: string; score: number } | null = null;
  const maxLook = Math.min(ANCHOR_MAX_WORDS, tokens.length);

  for (let n = 1; n <= maxLook; n++) {
    const slice = tokens.slice(-n);
    const spanStart = slice[0]!.start;
    if (overlapsBlocked(spanStart, urlStart)) continue;
    const words = slice.map((t) => t.word);
    let score = scorePhrase(words) + Math.max(0, 6 - n);
    const lastCore = stripEdgePunctuation(words[words.length - 1]!);
    if (DESCRIPTIVE_HINTS.test(lastCore)) score += 8;
    const firstCore = stripEdgePunctuation(words[0]!).toLowerCase();
    if (WEAK_STARTERS.test(firstCore)) score -= 8;
    if (best === null || score > best.score) {
      best = { start: spanStart, label: words.join(" ").replace(/\s+/g, " ").trim(), score };
    }
  }

  if (!best || best.score < 4) {
    const meaningfulTokens = tokens.filter((t) => isMeaningfulWord(t.word));
    const take = meaningfulTokens.slice(-FALLBACK_WORDS);
    if (take.length > 0) {
      const firstIdx = tokens.findIndex((t) => t.start === take[0]!.start);
      const span = firstIdx >= 0 ? tokens.slice(firstIdx) : take;
      if (!overlapsBlocked(span[0]!.start, urlStart)) {
        const label = span.map((t) => t.word).join(" ").replace(/\s+/g, " ").trim();
        if (label && !isGenericAnchor(label)) {
          return { start: span[0]!.start, end: urlEnd, label, url, trailing, strategy: "preceding_words" };
        }
      }
    }
    return fallback();
  }

  let label = best.label;
  let start = best.start;
  const labelTokens = tokenizeWithOffsets(text.slice(start, urlStart).replace(/\s+$/, ""));
  while (labelTokens.length > 2) {
    const core = stripEdgePunctuation(labelTokens[0]!.word).toLowerCase();
    if (!STOP_WORDS.has(core)) break;
    const nextStart = labelTokens[1]!.start;
    if (overlapsBlocked(nextStart, urlStart)) break;
    start = nextStart;
    labelTokens.shift();
    label = labelTokens.map((t) => t.word).join(" ");
  }

  label = label.replace(/\s+/g, " ").trim();
  if (!label || isGenericAnchor(label) || overlapsBlocked(start, urlStart)) return fallback();

  return {
    start,
    end: urlEnd,
    label,
    url,
    trailing,
    strategy: best.score >= 12 ? "descriptive_phrase" : "preceding_words",
  };
}

export function generateEditorialAnchor(
  url: string,
  surroundingText: string,
  _metadata?: LinkMetadata | null
): string {
  const synthetic = `${surroundingText.replace(/\s+$/, "")} ${url}`;
  const urlStart = synthetic.lastIndexOf(url);
  if (urlStart < 0) {
    const words = surroundingText.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "the original source";
    return words.slice(-Math.min(FALLBACK_WORDS, words.length)).join(" ");
  }
  return selectContextualAnchor(synthetic, urlStart, urlStart + url.length, url, "").label;
}

function improveMarkdownLinks(text: string): { text: string; improved: number } {
  const links: Array<{ start: number; end: number; label: string; href: string }> = [];
  MD_LINK_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MD_LINK_RE.exec(text)) !== null) {
    links.push({
      start: m.index,
      end: m.index + m[0].length,
      label: (m[1] ?? "").trim(),
      href: (m[2] ?? "").trim(),
    });
  }
  if (links.length === 0) return { text, improved: 0 };

  let result = text;
  let improved = 0;
  for (const link of [...links].sort((a, b) => b.start - a.start)) {
    if (!/^https?:\/\//i.test(link.href) && !link.href.startsWith("/")) continue;
    const labelIsUrl =
      !link.label ||
      isGenericAnchor(link.label) ||
      /^https?:\/\//i.test(link.label) ||
      link.label === link.href;
    if (!labelIsUrl) continue;
    if (/^https?:\/\//i.test(link.href) && !isSafeExternalUrl(link.href)) continue;

    const before = result.slice(Math.max(0, link.start - 200), link.start);
    if (!before.trim()) {
      if (/^https?:\/\//i.test(link.label) || link.label === link.href || !link.label) {
        result =
          result.slice(0, link.start) +
          `[the original source](${link.href})` +
          result.slice(link.end);
        improved += 1;
      }
      continue;
    }

    const synthetic = `${before.replace(/\s+$/, "")} ${link.href}`;
    const urlStart = synthetic.lastIndexOf(link.href);
    const choice = selectContextualAnchor(
      synthetic,
      urlStart,
      urlStart + link.href.length,
      link.href,
      ""
    );

    let newLabel = choice.label;
    if (choice.strategy === "fallback_label" || isGenericAnchor(newLabel)) {
      newLabel = "the original source";
    }

    const trimmed = before.replace(/\s+$/, "");
    let absStart = link.start;
    if (
      choice.strategy !== "fallback_label" &&
      choice.start < trimmed.length &&
      !isGenericAnchor(choice.label)
    ) {
      absStart = link.start - before.length + choice.start;
      if (absStart < 0 || absStart > link.start) absStart = link.start;
      newLabel = choice.label;
    }

    const ranges = protectedRanges(result);
    if (
      ranges.some(
        (r) => r.start !== link.start && absStart < r.end && link.end > r.start
      )
    ) {
      absStart = link.start;
      newLabel =
        choice.strategy !== "fallback_label" && !isGenericAnchor(choice.label)
          ? choice.label
          : "the original source";
    }

    result =
      result.slice(0, absStart) +
      `[${newLabel}](${link.href})` +
      result.slice(link.end);
    improved += 1;
  }
  return { text: result, improved };
}

export function rewriteTextLinks(
  text: string,
  _metadataByUrl?: Map<string, LinkMetadata>
): { text: string; converted: number; skippedInCode: number; improvedMarkdown: number } {
  // Pass 1: fix TipTap-style [https://…](https://…) and other weak Markdown anchors
  let md = improveMarkdownLinks(text);
  let result = md.text;
  let converted = 0;
  let skippedInCode = 0;
  let improvedMarkdown = md.improved;

  // Pass 2: convert remaining bare URLs
  const bare = detectBareUrls(result);
  const sorted = [...bare].sort((a, b) => b.start - a.start);
  for (const hit of sorted) {
    if (hit.inCode) {
      skippedInCode += 1;
      continue;
    }
    if (!isSafeExternalUrl(hit.url)) continue;

    const blocked = protectedRanges(result);
    const choice = selectContextualAnchor(
      result,
      hit.start,
      hit.end,
      hit.url,
      hit.trailing,
      blocked
    );
    result =
      result.slice(0, choice.start) +
      `[${choice.label}](${hit.url})` +
      result.slice(hit.end);
    converted += 1;
  }

  // Pass 3: one more improve pass in case bare-URL conversion left weak labels
  md = improveMarkdownLinks(result);
  result = md.text;
  improvedMarkdown += md.improved;

  return { text: result, converted, skippedInCode, improvedMarkdown };
}

function mapTextBlocks(
  blocks: ContentBlock[],
  fn: (text: string) => {
    text: string;
    converted: number;
    skippedInCode: number;
    improvedMarkdown: number;
  }
): RewriteResult {
  let converted = 0;
  let skippedInCode = 0;
  let improvedMarkdown = 0;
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
        improvedMarkdown += r.improvedMarkdown;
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
  return { blocks: next, converted, skippedInCode, improvedMarkdown, unchanged: !changed };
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
      if (/^https?:\/\//i.test(href) || href.startsWith("/")) {
        if (/^https?:\/\//i.test(href)) totalExternalLinks += 1;
        if (!label || /^https?:\/\//i.test(label)) {
          issues.push({
            blockIndex,
            blockType,
            snippet: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).trim(),
            url: href,
            reason: "empty_anchor",
          });
        } else if (!isGenericAnchor(label)) {
          descriptiveLinks += 1;
        }
        if (/^https?:\/\//i.test(href) && !isSafeExternalUrl(href)) {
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
    for (const hit of detectBareUrls(text)) {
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

  return { ok: issues.length === 0, totalExternalLinks, descriptiveLinks, bareUrls, issues };
}

export function formatLinkValidationError(result: LinkAuditResult): string {
  if (result.ok) return "";
  const lines = result.issues.slice(0, 8).map((issue, i) => {
    const where =
      issue.blockType === "list"
        ? `list block #${issue.blockIndex + 1}`
        : `${issue.blockType} #${issue.blockIndex + 1}`;
    const snip = issue.snippet.length > 100 ? `${issue.snippet.slice(0, 100)}…` : issue.snippet;
    return `${i + 1}. ${where}: ${issue.reason.replace(/_/g, " ")} — “${snip}”`;
  });
  return (
    "Publication blocked: unsafe or empty-anchor links remain after auto-conversion.\n" +
    lines.join("\n") +
    (result.issues.length > 8 ? `\n…and ${result.issues.length - 8} more.` : "")
  );
}

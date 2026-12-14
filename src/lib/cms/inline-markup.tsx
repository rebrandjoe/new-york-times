import type { ReactNode } from "react";
import Link from "next/link";
import type { ArticleSource } from "./types";

const SOURCE_LINK_CLASS =
  "text-accent/65 no-underline decoration-accent/40 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

const MARKUP_LINK_CLASS =
  "text-accent/75 no-underline decoration-accent/45 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

const BARE_URL_PATTERN = /https?:\/\/[^\s<>\[\]"'`]+/gi;

/** How many words immediately before a bare URL become the visible gold link. */
const PRECEDING_WORDS_FOR_BARE_URL = 4;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function looksLikeHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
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

/**
 * Scan for Markdown links [label](href).
 * Explicit author anchors always win over bare-URL word-stealing.
 */
function findMarkdownLinks(
  text: string
): Array<{ start: number; end: number; label: string; href: string }> {
  const found: Array<{ start: number; end: number; label: string; href: string }> = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] !== "[") {
      i += 1;
      continue;
    }
    const labelStart = i + 1;
    const labelEnd = text.indexOf("]", labelStart);
    if (labelEnd < 0) break;
    if (text[labelEnd + 1] !== "(") {
      i = labelStart;
      continue;
    }
    const hrefStart = labelEnd + 2;
    let hrefEnd = -1;
    for (let j = hrefStart; j < text.length; j++) {
      const ch = text[j]!;
      if (ch === ")") {
        hrefEnd = j;
        break;
      }
      if (/\s/.test(ch)) break;
    }
    if (hrefEnd < 0) {
      i = labelStart;
      continue;
    }
    const label = text.slice(labelStart, labelEnd);
    const href = text.slice(hrefStart, hrefEnd).trim();
    if (
      label.length > 0 &&
      href.length > 0 &&
      (looksLikeHttpUrl(href) || href.startsWith("/"))
    ) {
      found.push({ start: i, end: hrefEnd + 1, label, href });
      i = hrefEnd + 1;
      continue;
    }
    i = labelStart;
  }
  return found;
}

/**
 * Take up to `count` words immediately before `index` and return their span
 * so those words can become the visible gold link (URL itself is hidden).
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
  if (!label.trim() || looksLikeHttpUrl(label) || label.includes("://")) return null;

  // Locate the exact span of those words at the end of `before`.
  const re = new RegExp(`${take.map(escapeRegExp).join("\\s+")}\\s*$`);
  const located = before.match(re);
  if (!located || located.index === undefined) return null;

  return { start: located.index, label };
}

function buildSourceMatchers(
  sources: ArticleSource[] | undefined
): { pattern: RegExp; url: string; label: string }[] {
  if (!sources?.length) return [];

  const seen = new Set<string>();
  const entries: { label: string; url: string }[] = [];

  for (const source of sources) {
    const url = source.url?.trim();
    if (!url || (!looksLikeHttpUrl(url) && !url.startsWith("/"))) continue;

    for (const raw of [source.publication, source.author]) {
      const label = raw?.trim();
      if (!label || label.length < 3) continue;
      const key = label.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({ label, url });
    }
  }

  entries.sort((a, b) => b.label.length - a.label.length);

  return entries.map(({ label, url }) => ({
    label,
    url,
    pattern: new RegExp(`\\b${escapeRegExp(label)}\\b`, "gi"),
  }));
}

function buildUrlLabelMap(sources: ArticleSource[] | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!sources?.length) return map;

  for (const source of sources) {
    const url = source.url?.trim();
    if (!url || !looksLikeHttpUrl(url)) continue;
    const label = source.publication?.trim() || source.author?.trim();
    if (!label) continue;
    const existing = map.get(url);
    if (!existing || label.length > existing.length) map.set(url, label);
  }
  return map;
}

function resolveExplicitLabel(
  href: string,
  explicitText: string | undefined,
  urlLabels: Map<string, string>
): { label: string; className: string } {
  const text = explicitText?.trim() ?? "";
  const fromSources = urlLabels.get(href);

  // Author Markdown [label](url) — keep their words.
  if (
    text &&
    !looksLikeHttpUrl(text) &&
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(text)
  ) {
    return { label: text, className: MARKUP_LINK_CLASS };
  }
  if (fromSources) {
    return { label: fromSources, className: SOURCE_LINK_CLASS };
  }
  // No preceding words available — minimal neutral fallback (never a hostname).
  return { label: "the original source", className: MARKUP_LINK_CLASS };
}

function renderLinkNode(
  key: number,
  href: string,
  label: string,
  className: string
): ReactNode {
  if (href.startsWith("/")) {
    return (
      <Link key={key} href={href} className={className}>
        {label}
      </Link>
    );
  }
  return (
    <a
      key={key}
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  );
}

function renderEmphasis(text: string, keyStart: number): { nodes: ReactNode[]; nextKey: number } {
  if (!text) return { nodes: [], nextKey: keyStart };
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = keyStart;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      nodes.push(<strong key={key++}>{m[1]}</strong>);
    } else if (m[2] !== undefined) {
      nodes.push(<em key={key++}>{m[2]}</em>);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return { nodes, nextKey: key };
}

/**
 * Plain segment after Markdown links have been removed:
 * source-name matches, bare URLs (last 4 words → gold link), emphasis.
 */
function linkPlainText(
  text: string,
  matchers: { pattern: RegExp; url: string; label: string }[],
  urlLabels: Map<string, string>,
  keyStart: number
): { nodes: ReactNode[]; nextKey: number } {
  if (!text) return { nodes: [], nextKey: keyStart };

  type Hit = {
    start: number;
    end: number;
    url: string;
    display: string;
    className: string;
  };
  const hits: Hit[] = [];

  for (const { pattern, url } of matchers) {
    pattern.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pattern.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (hits.some((h) => start < h.end && end > h.start)) continue;
      hits.push({
        start,
        end,
        url,
        display: m[0],
        className: SOURCE_LINK_CLASS,
      });
    }
  }

  BARE_URL_PATTERN.lastIndex = 0;
  let urlMatch: RegExpExecArray | null;
  while ((urlMatch = BARE_URL_PATTERN.exec(text)) !== null) {
    const rawStart = urlMatch.index;
    const { url } = splitTrailingPunctuation(urlMatch[0]);
    if (!url || !looksLikeHttpUrl(url)) continue;

    const urlEnd = rawStart + url.length;

    // Prefer the last 4 words before the URL as the gold clickable text.
    // Those words are absorbed into the link (not left as plain text).
    const preceding = wordsBefore(text, rawStart, PRECEDING_WORDS_FOR_BARE_URL);
    let start = rawStart;
    let display: string;
    let className = MARKUP_LINK_CLASS;

    if (preceding) {
      const overlaps = hits.some((h) => preceding.start < h.end && urlEnd > h.start);
      if (!overlaps) {
        start = preceding.start;
        display = preceding.label;
      } else {
        const resolved = resolveExplicitLabel(url, undefined, urlLabels);
        display = resolved.label;
        className = resolved.className;
      }
    } else {
      const resolved = resolveExplicitLabel(url, undefined, urlLabels);
      display = resolved.label;
      className = resolved.className;
    }

    if (hits.some((h) => start < h.end && urlEnd > h.start)) continue;

    hits.push({ start, end: urlEnd, url, display, className });
  }

  if (hits.length === 0) {
    return renderEmphasis(text, keyStart);
  }

  hits.sort((a, b) => a.start - b.start);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = keyStart;

  for (const hit of hits) {
    if (hit.start > cursor) {
      const em = renderEmphasis(text.slice(cursor, hit.start), key);
      nodes.push(...em.nodes);
      key = em.nextKey;
    }
    nodes.push(renderLinkNode(key++, hit.url, hit.display, hit.className));
    cursor = hit.end;
  }

  if (cursor < text.length) {
    const em = renderEmphasis(text.slice(cursor), key);
    nodes.push(...em.nodes);
    key = em.nextKey;
  }

  return { nodes, nextKey: key };
}

/**
 * Render inline article markup.
 *
 * 1. Explicit [label](href) Markdown → inline gold link with that label.
 * 2. Bare URLs → last 4 words before the URL become the gold clickable text;
 *    the raw URL is not shown.
 * 3. Source names, bold, italic on remaining text.
 */
export function renderInlineMarkup(
  text: string,
  sources?: ArticleSource[]
): ReactNode[] {
  if (!text) return [];

  const matchers = buildSourceMatchers(sources);
  const urlLabels = buildUrlLabelMap(sources);
  const mdLinks = findMarkdownLinks(text);
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = 0;

  const pushPlain = (slice: string) => {
    if (!slice) return;
    const linked = linkPlainText(slice, matchers, urlLabels, key);
    nodes.push(...linked.nodes);
    key = linked.nextKey;
  };

  for (const link of mdLinks) {
    if (link.start > cursor) {
      pushPlain(text.slice(cursor, link.start));
    }
    const resolved = resolveExplicitLabel(link.href, link.label, urlLabels);
    nodes.push(renderLinkNode(key++, link.href, resolved.label, resolved.className));
    cursor = link.end;
  }

  if (cursor < text.length) {
    pushPlain(text.slice(cursor));
  }

  return nodes;
}

import type { ReactNode } from "react";
import Link from "next/link";
import type { ArticleSource } from "./types";
import {
  isGenericAnchor,
  isSafeExternalUrl,
  selectContextualAnchor,
  splitTrailingPunctuation,
} from "./link-management";

const SOURCE_LINK_CLASS =
  "text-accent/65 no-underline decoration-accent/40 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

const MARKUP_LINK_CLASS =
  "text-accent/75 no-underline decoration-accent/45 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

const BARE_URL_PATTERN = /https?:\/\/[^\s<>\[\]"'`]+/gi;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function looksLikeHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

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
  urlLabels: Map<string, string>,
  precedingContext?: string
): { label: string; className: string } {
  const text = explicitText?.trim() ?? "";
  const fromSources = urlLabels.get(href);

  if (text && !isGenericAnchor(text) && !looksLikeHttpUrl(text)) {
    return { label: text, className: MARKUP_LINK_CLASS };
  }

  if (precedingContext && precedingContext.trim()) {
    const synthetic = `${precedingContext.replace(/\s+$/, "")} ${href}`;
    const urlStart = synthetic.lastIndexOf(href);
    if (urlStart > 0) {
      const choice = selectContextualAnchor(
        synthetic,
        urlStart,
        urlStart + href.length,
        href,
        ""
      );
      if (choice.strategy !== "fallback_label" && !isGenericAnchor(choice.label)) {
        return { label: choice.label, className: MARKUP_LINK_CLASS };
      }
    }
  }

  if (fromSources) {
    return { label: fromSources, className: SOURCE_LINK_CLASS };
  }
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
    const { url, trailing } = splitTrailingPunctuation(urlMatch[0]);
    if (!url || !looksLikeHttpUrl(url)) continue;
    if (!isSafeExternalUrl(url)) continue;

    const urlEnd = rawStart + url.length;
    const choice = selectContextualAnchor(text, rawStart, urlEnd, url, trailing);

    let start = choice.start;
    let display = choice.label;
    let className = MARKUP_LINK_CLASS;

    const overlaps = hits.some((h) => start < h.end && urlEnd > h.start);
    if (overlaps) {
      start = rawStart;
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
 * 1. Explicit [label](href) Markdown → contextual gold link (rewrites generic anchors).
 * 2. Bare URLs → descriptive preceding phrase becomes the gold clickable text;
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
    const preceding = text.slice(cursor, link.start);
    const contextForLabel = isGenericAnchor(link.label)
      ? text.slice(Math.max(0, link.start - 160), link.start)
      : preceding;
    const resolved = resolveExplicitLabel(link.href, link.label, urlLabels, contextForLabel);
    nodes.push(renderLinkNode(key++, link.href, resolved.label, resolved.className));
    cursor = link.end;
  }

  if (cursor < text.length) {
    pushPlain(text.slice(cursor));
  }

  return nodes;
}

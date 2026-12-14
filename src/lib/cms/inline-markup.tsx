import type { ReactNode } from "react";
import Link from "next/link";
import type { ArticleSource } from "./types";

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
 * Scan for Markdown links [label](href) without relying on a combined
 * bold/italic/link alternation (which previously failed on real copy).
 * Preserves original label and href; does not invent text.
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
    // Find matching closing paren for the URL (URLs rarely contain ')', but
    // tolerate simple cases; stop at whitespace).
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
 * Visible label for a bare URL when no better source name is available.
 * Never returns a raw hostname like "who.int".
 */
function editorialUrlLabel(url: string): string {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./i, "").toLowerCase();

    if (hostname === "who.int" || hostname.endsWith(".who.int")) {
      if (hostname.startsWith("afro.")) return "the WHO African Region";
      if (hostname.startsWith("euro.")) return "the WHO European Region";
      if (hostname.startsWith("paho.") || hostname.startsWith("amro."))
        return "the Pan American Health Organization";
      if (hostname.startsWith("emro.")) return "the WHO Eastern Mediterranean Region";
      if (hostname.startsWith("searo.")) return "the WHO South-East Asia Region";
      if (hostname.startsWith("wpro.")) return "the WHO Western Pacific Region";
      return "the World Health Organization";
    }
    if (hostname === "cdc.gov" || hostname.endsWith(".cdc.gov")) return "the CDC";
    if (hostname === "nih.gov" || hostname.endsWith(".nih.gov")) return "the NIH";
    if (hostname === "fda.gov" || hostname.endsWith(".fda.gov")) return "the FDA";
    if (hostname === "un.org" || hostname.endsWith(".un.org")) return "the United Nations";
    if (hostname === "unicef.org" || hostname.endsWith(".unicef.org")) return "UNICEF";
    if (hostname.endsWith(".gov") || hostname.endsWith(".gov.uk"))
      return "official government source";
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
      return "the research paper";
    }

    return "the original source";
  } catch {
    return "the original source";
  }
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

function resolveLinkLabel(
  href: string,
  explicitText: string | undefined,
  urlLabels: Map<string, string>
): { label: string; className: string } {
  const text = explicitText?.trim() ?? "";
  const fromSources = urlLabels.get(href);

  // Author-chosen non-URL, non-hostname text wins (preserves Markdown anchor).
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
  return {
    label: editorialUrlLabel(href),
    className: MARKUP_LINK_CLASS,
  };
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

/** Bold / italic only — no link parsing (links already extracted). */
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
 * source-name matches, bare URLs (editorial labels), then emphasis.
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
    if (hits.some((h) => rawStart < h.end && urlEnd > h.start)) continue;

    const resolved = resolveLinkLabel(url, undefined, urlLabels);
    hits.push({
      start: rawStart,
      end: urlEnd,
      url,
      display: resolved.label,
      className: resolved.className,
    });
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
 * Order of operations (critical for correct inline links):
 * 1. Extract every [label](href) Markdown link and replace with a single
 *    inline <a> using the original label + href.
 * 2. On remaining plain text: source-name auto-links, bare-URL editorial
 *    links, bold, italic.
 *
 * Never leaves the Markdown label as a trailing orphan after the sentence.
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
    // Author anchor text is authoritative — always inline at this position.
    const resolved = resolveLinkLabel(link.href, link.label, urlLabels);
    nodes.push(renderLinkNode(key++, link.href, resolved.label, resolved.className));
    cursor = link.end;
  }

  if (cursor < text.length) {
    pushPlain(text.slice(cursor));
  }

  return nodes;
}

import type { ReactNode } from "react";
import Link from "next/link";
import type { ArticleSource } from "./types";

/** Quiet in-body source link — readable, not loud. */
const SOURCE_LINK_CLASS =
  "text-accent/65 no-underline decoration-accent/40 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

/** Manual markdown links stay slightly clearer than auto source links. */
const MARKUP_LINK_CLASS =
  "text-accent/75 no-underline decoration-accent/45 underline-offset-[3px] transition-colors hover:text-accent hover:underline";

/** Bare http(s) URLs pasted into body text (trailing punctuation stripped). */
const BARE_URL_PATTERN = /https?:\/\/[^\s<>\[\]"']+/gi;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function looksLikeHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

/** Trim trailing punctuation commonly stuck to pasted URLs. */
function splitTrailingPunctuation(raw: string): { url: string; trailing: string } {
  let url = raw;
  let trailing = "";
  while (url.length > 0 && /[.,;:!?)]/.test(url[url.length - 1]!)) {
    if (url.endsWith(")") && (url.split("(").length - 1) >= (url.split(")").length - 1)) {
      break;
    }
    trailing = url[url.length - 1]! + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

/** Prefer a short host label over a full raw URL when no source name exists. */
function friendlyUrlLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, "");
    return host || url;
  } catch {
    return url;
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
    if (!url || (!looksLikeHttpUrl(url) && !url.startsWith("/"))) {
      continue;
    }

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
    if (!existing || label.length > existing.length) {
      map.set(url, label);
    }
  }
  return map;
}

/** Resolve visible label for a link: never prefer a raw URL when a better label exists. */
function resolveLinkLabel(
  href: string,
  explicitText: string | undefined,
  urlLabels: Map<string, string>
): { label: string; className: string } {
  const text = explicitText?.trim() ?? "";
  const fromSources = urlLabels.get(href);

  // Explicit readable text (not a URL) — use as-is (desired: “a forecast published in The Lancet…”).
  if (text && !looksLikeHttpUrl(text)) {
    return { label: text, className: MARKUP_LINK_CLASS };
  }

  // Text was empty or itself a URL — prefer Sources publication/author.
  if (fromSources) {
    return { label: fromSources, className: SOURCE_LINK_CLASS };
  }

  // Last resort: short hostname, not the full URL with path/query.
  return {
    label: text && looksLikeHttpUrl(text) ? friendlyUrlLabel(text) : friendlyUrlLabel(href),
    className: MARKUP_LINK_CLASS,
  };
}

function renderLinkNode(
  key: number,
  href: string,
  label: string,
  className: string
): ReactNode {
  const isInternal = href.startsWith("/");
  if (isInternal) {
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

function linkPlainText(
  text: string,
  matchers: { pattern: RegExp; url: string; label: string }[],
  urlLabels: Map<string, string>,
  keyStart: number
): { nodes: ReactNode[]; nextKey: number } {
  if (!text) {
    return { nodes: [], nextKey: keyStart };
  }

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
    const rawFull = urlMatch[0];
    const { url, trailing } = splitTrailingPunctuation(rawFull);
    if (!url || !looksLikeHttpUrl(url)) continue;

    const start = rawStart;
    const end = rawStart + url.length;
    if (hits.some((h) => start < h.end && end > h.start)) continue;

    const resolved = resolveLinkLabel(url, url, urlLabels);
    hits.push({
      start,
      end,
      url,
      display: resolved.label,
      className: resolved.className,
    });

    if (trailing) {
      BARE_URL_PATTERN.lastIndex = end;
    }
  }

  if (hits.length === 0) {
    return { nodes: [text], nextKey: keyStart };
  }

  hits.sort((a, b) => a.start - b.start);

  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = keyStart;

  for (const hit of hits) {
    if (hit.start > cursor) {
      nodes.push(text.slice(cursor, hit.start));
    }
    nodes.push(renderLinkNode(key++, hit.url, hit.display, hit.className));
    cursor = hit.end;
  }

  if (cursor < text.length) {
    nodes.push(text.slice(cursor));
  }

  return { nodes, nextKey: key };
}

/**
 * Parses **bold**, *italic*, [text](url) into React nodes.
 * Auto-links source names and bare URLs; never shows a full raw URL when a
 * Sources label or hostname can be used instead.
 */
export function renderInlineMarkup(
  text: string,
  sources?: ArticleSource[]
): ReactNode[] {
  const matchers = buildSourceMatchers(sources);
  const urlLabels = buildUrlLabelMap(sources);
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*|\[(.+?)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g;
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  const pushPlain = (slice: string) => {
    const linked = linkPlainText(slice, matchers, urlLabels, key);
    nodes.push(...linked.nodes);
    key = linked.nextKey;
  };

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      pushPlain(text.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      const inner = linkPlainText(match[1], matchers, urlLabels, key);
      nodes.push(<strong key={key++}>{inner.nodes}</strong>);
      key = inner.nextKey;
    } else if (match[2] !== undefined) {
      const inner = linkPlainText(match[2], matchers, urlLabels, key);
      nodes.push(<em key={key++}>{inner.nodes}</em>);
      key = inner.nextKey;
    } else if (match[3] !== undefined && match[4] !== undefined) {
      const href = match[4];
      const resolved = resolveLinkLabel(href, match[3], urlLabels);
      nodes.push(renderLinkNode(key++, href, resolved.label, resolved.className));
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    pushPlain(text.slice(lastIndex));
  }

  return nodes;
}

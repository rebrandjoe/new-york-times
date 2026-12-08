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

/** Trim trailing punctuation commonly stuck to pasted URLs. */
function splitTrailingPunctuation(raw: string): { url: string; trailing: string } {
  let url = raw;
  let trailing = "";
  while (url.length > 0 && /[.,;:!?)]/.test(url[url.length - 1]!)) {
    // Keep balanced closing ) if an opening ( exists in the URL path/query.
    if (url.endsWith(")") && (url.split("(").length - 1) >= (url.split(")").length - 1)) {
      break;
    }
    trailing = url[url.length - 1]! + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

function looksLikeHttpUrl(value: string): boolean {
  return value.startsWith("http://") || value.startsWith("https://");
}

/** Build case-insensitive matchers for source publication / author names that have URLs. */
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

  // Longer names first so "World Health Organization" wins over shorter fragments.
  entries.sort((a, b) => b.label.length - a.label.length);

  return entries.map(({ label, url }) => ({
    label,
    url,
    pattern: new RegExp(`\\b${escapeRegExp(label)}\\b`, "gi"),
  }));
}

/** Map source URLs → preferred display label (publication, then author). */
function buildUrlLabelMap(sources: ArticleSource[] | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!sources?.length) return map;

  for (const source of sources) {
    const url = source.url?.trim();
    if (!url || !looksLikeHttpUrl(url)) continue;
    const label = source.publication?.trim() || source.author?.trim();
    if (!label) continue;
    // Prefer longer / first publication label if the same URL appears twice.
    const existing = map.get(url);
    if (!existing || label.length > existing.length) {
      map.set(url, label);
    }
  }
  return map;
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

/**
 * Auto-link source names and bare http(s) URLs inside a plain-text slice.
 * Bare URLs that match a Sources entry use the publication/author label
 * so the body never shows a long raw URL when a proper source name exists.
 */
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
    matched: string;
    display: string;
    className: string;
  };
  const hits: Hit[] = [];

  // 1) Source publication / author name mentions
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
        matched: m[0],
        display: m[0],
        className: SOURCE_LINK_CLASS,
      });
    }
  }

  // 2) Bare URLs pasted into the body
  BARE_URL_PATTERN.lastIndex = 0;
  let urlMatch: RegExpExecArray | null;
  while ((urlMatch = BARE_URL_PATTERN.exec(text)) !== null) {
    const rawStart = urlMatch.index;
    const rawFull = urlMatch[0];
    const { url, trailing } = splitTrailingPunctuation(rawFull);
    if (!url || !looksLikeHttpUrl(url)) continue;

    const start = rawStart;
    const end = rawStart + url.length; // leave trailing punctuation outside the link

    if (hits.some((h) => start < h.end && end > h.start)) continue;

    const preferred = urlLabels.get(url);
    hits.push({
      start,
      end,
      url,
      matched: url,
      display: preferred ?? url,
      className: preferred ? SOURCE_LINK_CLASS : MARKUP_LINK_CLASS,
    });

    // If we stripped trailing punctuation, keep scanning after the URL only.
    // (RegExp lastIndex already advanced past rawFull; adjust if trailing was inside match.)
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
 * Parses a tiny, safe inline markup subset — **bold**, *italic*, [text](url) —
 * into React nodes. Also auto-links:
 * - source publication/author names from the article Sources list (faded gold)
 * - bare https?:// URLs pasted into the body (never left as dead plain text)
 * Never touches innerHTML.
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
      nodes.push(renderLinkNode(key++, href, match[3], MARKUP_LINK_CLASS));
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    pushPlain(text.slice(lastIndex));
  }

  return nodes;
}

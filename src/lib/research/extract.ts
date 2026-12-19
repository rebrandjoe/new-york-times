/**
 * Fetch and lightly extract text from public web pages for Research Desk.
 */

import { assertSafePublicHttpUrl } from "./ssrf";

export interface ExtractedPage {
  url: string;
  title: string | null;
  text: string;
  status: number;
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function extractTitle(html: string): string | null {
  const og = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i);
  if (og?.[1]) return og[1].trim();
  const t = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return t?.[1]?.trim() || null;
}

export async function extractPublicPage(rawUrl: string): Promise<ExtractedPage> {
  const url = assertSafePublicHttpUrl(rawUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": "MmwaResearchDesk/1.0 (+https://josephmmwa.com; editorial research)",
        Accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
      },
    });
    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
      return {
        url: url.toString(),
        title: null,
        text: `Fetch failed with HTTP ${res.status}.`,
        status: res.status,
      };
    }
    if (contentType.includes("application/pdf")) {
      return {
        url: url.toString(),
        title: url.pathname.split("/").pop() || "PDF document",
        text: "Remote PDF detected. Upload the PDF in the Research Desk for text extraction, or paste key passages manually.",
        status: res.status,
      };
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_500_000) {
      return {
        url: url.toString(),
        title: null,
        text: "Page exceeded size limit for automated extraction.",
        status: res.status,
      };
    }
    const html = new TextDecoder("utf-8", { fatal: false }).decode(buf);
    const title = extractTitle(html);
    const text = stripHtml(html).slice(0, 20000);
    return { url: url.toString(), title, text, status: res.status };
  } finally {
    clearTimeout(timer);
  }
}

export function classifySourceKind(url: string | null, title: string | null): import("./types").SourceKind {
  const u = (url || "").toLowerCase();
  const t = (title || "").toLowerCase();
  if (u.includes("josephmmwa.com")) return "mmwa_article";
  if (
    u.includes("who.int") ||
    u.includes("africacdc.org") ||
    u.includes(".gov") ||
    u.includes("cdc.gov") ||
    u.includes("ema.europa.eu") ||
    u.includes("nih.gov")
  ) {
    return "official";
  }
  if (
    u.includes("doi.org") ||
    u.includes("pubmed") ||
    u.includes("nih.gov/pmc") ||
    t.includes("journal") ||
    t.includes("lancet") ||
    t.includes("nejm")
  ) {
    return "peer_reviewed";
  }
  if (u.includes("reuters.com") || u.includes("bbc.") || u.includes("apnews.com") || u.includes("news")) {
    return "news";
  }
  return "other";
}

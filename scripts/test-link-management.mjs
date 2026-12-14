/**
 * Standalone tests for editorial link management core.
 * Mirrors the pure logic in src/lib/cms/link-management.ts for zero-dep verification.
 * Run: node scripts/test-link-management.mjs
 */

const BARE_URL_RE = /https?:\/\/[^\s<>\[\]"'`]+/gi;
const MD_LINK_RE = /\[([^\]]*)\]\(((?:https?:\/\/|\/)[^)\s]+)\)/g;
const CODE_SPAN_RE = /`[^`]+`/g;
const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

function splitTrailingPunctuation(raw) {
  let url = raw;
  let trailing = "";
  while (url.length > 0 && /[.,;:!?)]/.test(url[url.length - 1])) {
    if (url.endsWith(")") && (url.split("(").length - 1) >= (url.split(")").length - 1)) break;
    trailing = url[url.length - 1] + trailing;
    url = url.slice(0, -1);
  }
  return { url, trailing };
}

function isSafeExternalUrl(url) {
  try {
    const u = new URL(url);
    if (!ALLOWED_PROTOCOLS.has(u.protocol)) return false;
    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1") return false;
    if (host.endsWith(".local") || host.endsWith(".internal")) return false;
    if (/^10\./.test(host)) return false;
    if (/^192\.168\./.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    if (/^169\.254\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

function protectedRanges(text) {
  const ranges = [];
  MD_LINK_RE.lastIndex = 0;
  let m;
  while ((m = MD_LINK_RE.exec(text)) !== null) ranges.push({ start: m.index, end: m.index + m[0].length });
  CODE_SPAN_RE.lastIndex = 0;
  while ((m = CODE_SPAN_RE.exec(text)) !== null) ranges.push({ start: m.index, end: m.index + m[0].length });
  return ranges;
}

function isInsideRange(index, ranges) {
  return ranges.some((r) => index >= r.start && index < r.end);
}

function detectBareUrls(text) {
  if (!text) return [];
  const ranges = protectedRanges(text);
  const found = [];
  BARE_URL_RE.lastIndex = 0;
  let match;
  while ((match = BARE_URL_RE.exec(text)) !== null) {
    const rawStart = match.index;
    if (isInsideRange(rawStart, ranges)) continue;
    const { url, trailing } = splitTrailingPunctuation(match[0]);
    if (!url || !/^https?:\/\//i.test(url)) continue;
    found.push({ start: rawStart, end: rawStart + url.length, url, trailing, inCode: false });
  }
  return found;
}

function generateEditorialAnchor(url, surroundingText, metadata) {
  const meta = metadata ?? null;
  if (meta?.publisher?.trim()) {
    const pub = meta.publisher.trim();
    if (meta.sourceKind === "scientific_study" || meta.sourceKind === "research_paper") return `a study from ${pub}`;
    if (meta.sourceKind === "official_report" || meta.sourceKind === "guidelines") return `a report from ${pub}`;
    if (meta.sourceKind === "government_statement" || meta.sourceKind === "institutional_announcement") return `a statement from ${pub}`;
    if (meta.sourceKind === "press_release") return `a release from ${pub}`;
    if (meta.sourceKind === "news_report") return `reporting from ${pub}`;
    if (meta.sourceKind === "interview") return `an interview with ${pub}`;
    if (meta.sourceKind === "official_statistics") return `official data from ${pub}`;
    return pub;
  }
  if (meta?.title?.trim() && meta.title.trim().length <= 80) return meta.title.trim();
  let hostname = "";
  try { hostname = new URL(url).hostname.replace(/^www\./i, "").toLowerCase(); } catch {}
  const lower = surroundingText.toLowerCase();
  if (hostname === "who.int" || hostname.endsWith(".who.int")) return "the World Health Organization";
  if (hostname === "cdc.gov" || hostname.endsWith(".cdc.gov")) return "the CDC";
  if (hostname === "nih.gov" || hostname.endsWith(".nih.gov")) return "the NIH";
  if (hostname.endsWith(".gov") || hostname.endsWith(".gov.uk")) {
    if (/\b(statement|announced|said|said that)\b/i.test(surroundingText)) return "the official statement";
    return "official government source";
  }
  if (
    hostname.includes("pubmed") || hostname.includes("nature.com") || hostname.includes("science.org") ||
    hostname.includes("lancet.com") || hostname.includes("nejm.org") || hostname.includes("bmj.com") ||
    hostname.includes("plos.org") || hostname.includes("arxiv.org")
  ) {
    if (/\b(study|research|paper|findings|published)\b/i.test(lower)) return "the research paper";
    return "the original research";
  }
  if (/\b(according to|as reported by|citing)\b/i.test(surroundingText)) return "the original source";
  if (/\b(study|research|findings|paper)\b/i.test(lower)) return "the study";
  if (/\b(report|findings published)\b/i.test(lower)) return "the report";
  if (/\b(statement|announcement|press release)\b/i.test(lower)) return "the statement";
  if (/\b(interview)\b/i.test(lower)) return "the interview";
  if (/\b(guidelines?|guidance)\b/i.test(lower)) return "the guidelines";
  if (/\b(data|statistics|figures)\b/i.test(lower)) return "the official data";
  return "the original source";
}

function rewriteTextLinks(text, metadataByUrl) {
  const bare = detectBareUrls(text);
  if (bare.length === 0) return { text, converted: 0, skippedInCode: 0 };
  let result = text;
  let converted = 0;
  let skippedInCode = 0;
  const sorted = [...bare].sort((a, b) => b.start - a.start);
  for (const hit of sorted) {
    if (hit.inCode) { skippedInCode++; continue; }
    if (!isSafeExternalUrl(hit.url)) continue;
    const meta = metadataByUrl?.get(hit.url) ?? null;
    const surrounding = text.slice(Math.max(0, hit.start - 160), Math.min(text.length, hit.end + 40));
    const anchor = generateEditorialAnchor(hit.url, surrounding, meta);
    const replacement = `[${anchor}](${hit.url})`;
    result = result.slice(0, hit.start) + replacement + result.slice(hit.end);
    converted++;
  }
  return { text: result, converted, skippedInCode };
}

function rewriteArticleLinks(blocks, metadataByUrl) {
  let converted = 0, skippedInCode = 0, changed = false;
  const next = blocks.map((block) => {
    if (block.type === "paragraph" || block.type === "heading" || block.type === "blockquote" || block.type === "pullquote") {
      const r = rewriteTextLinks(block.text, metadataByUrl);
      converted += r.converted; skippedInCode += r.skippedInCode;
      if (r.text !== block.text) { changed = true; return { ...block, text: r.text }; }
      return block;
    }
    if (block.type === "list") {
      let listChanged = false;
      const items = block.items.map((item) => {
        const r = rewriteTextLinks(item, metadataByUrl);
        converted += r.converted; skippedInCode += r.skippedInCode;
        if (r.text !== item) listChanged = true;
        return r.text;
      });
      if (listChanged) { changed = true; return { ...block, items }; }
      return block;
    }
    return block;
  });
  return { blocks: next, converted, skippedInCode, unchanged: !changed };
}

function validateArticleLinks(blocks) {
  const issues = [];
  let totalExternalLinks = 0, descriptiveLinks = 0, bareUrls = 0;
  function scanText(text, blockIndex, blockType) {
    MD_LINK_RE.lastIndex = 0;
    let m;
    while ((m = MD_LINK_RE.exec(text)) !== null) {
      const label = (m[1] ?? "").trim();
      const href = m[2] ?? "";
      if (/^https?:\/\//i.test(href)) {
        totalExternalLinks++;
        if (!label || /^https?:\/\//i.test(label)) {
          issues.push({ blockIndex, blockType, snippet: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).trim(), url: href, reason: "empty_anchor" });
        } else descriptiveLinks++;
        if (!isSafeExternalUrl(href)) {
          issues.push({ blockIndex, blockType, snippet: text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 20).trim(), url: href, reason: "unsafe_protocol" });
        }
      }
    }
    for (const hit of detectBareUrls(text)) {
      if (hit.inCode) continue;
      bareUrls++; totalExternalLinks++;
      issues.push({ blockIndex, blockType, snippet: text.slice(Math.max(0, hit.start - 40), hit.end + 20).trim(), url: hit.url, reason: "bare_url" });
    }
  }
  blocks.forEach((block, index) => {
    if (["paragraph", "heading", "blockquote", "pullquote"].includes(block.type)) scanText(block.text, index, block.type);
    else if (block.type === "list") block.items.forEach((item) => scanText(item, index, block.type));
  });
  return { ok: issues.length === 0, totalExternalLinks, descriptiveLinks, bareUrls, issues };
}

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; console.log("  ✓", msg); }
  else { failed++; console.error("  ✗", msg); }
}

console.log("1. Standalone URL after a paragraph");
{
  const blocks = [
    { type: "paragraph", text: "The findings were published by researchers." },
    { type: "paragraph", text: "https://example.org/research" },
  ];
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 1, "converted one bare URL");
  assert(r.blocks[1].text.includes("](https://example.org/research)"), "original destination preserved");
  assert(validateArticleLinks(r.blocks).ok, "validation passes after rewrite");
}

console.log("2. URL appended to an existing sentence");
{
  const blocks = [{ type: "paragraph", text: "See the details at https://example.org/details for more." }];
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 1, "converted appended URL");
  assert(r.blocks[0].text.includes("](https://example.org/details)"), "href preserved");
  assert(r.blocks[0].text.includes(" for more."), "trailing sentence text preserved");
}

console.log("3. Multiple URLs in one article");
{
  const blocks = [
    { type: "paragraph", text: "First source https://a.example.com/one" },
    { type: "heading", level: 2, text: "Background" },
    { type: "paragraph", text: "Second https://b.example.com/two and third https://c.example.com/three" },
  ];
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 3, "converted three URLs");
  assert(validateArticleLinks(r.blocks).ok, "all converted, validation ok");
}

console.log("4. WHO report domain heuristic");
{
  const blocks = [{ type: "paragraph", text: "Guidance is available at https://www.who.int/publications/i/item/9789240000000" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].text.includes("[the World Health Organization](https://www.who.int/"), "WHO anchor used");
}

console.log("5. Scientific research paper domain");
{
  const blocks = [{ type: "paragraph", text: "The findings were published in a study at https://www.nature.com/articles/s41586-020-0000" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].text.includes("research") || r.blocks[0].text.includes("study"), "research/study wording");
  assert(r.blocks[0].text.includes("](https://www.nature.com/"), "nature URL preserved");
}

console.log("6. Government statement");
{
  const blocks = [{ type: "paragraph", text: "In a statement the agency said https://www.cdc.gov/media/releases/2024/p0101.html" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].text.includes("[the CDC](") || r.blocks[0].text.includes("statement"), "gov/CDC wording");
}

console.log("7. URL with tracking parameters");
{
  const url = "https://example.org/path?utm_source=x&utm_medium=y&id=1";
  const blocks = [{ type: "paragraph", text: `Read more ${url}` }];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].text.includes(`](${url})`), "query string preserved exactly");
}

console.log("8. Existing manually formatted hyperlink is preserved");
{
  const blocks = [{ type: "paragraph", text: "According to [a forecast published in The Lancet in 2024](https://www.thelancet.com/journals/example)" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 0, "no conversion of existing link");
  assert(r.blocks[0].text === blocks[0].text, "text unchanged");
  assert(validateArticleLinks(r.blocks).ok, "validation ok for descriptive link");
}

console.log("9. Failed metadata lookup → neutral fallback");
{
  const blocks = [{ type: "paragraph", text: "Details: https://obscure-publisher.example/xyz" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].text.includes("[the original source](https://obscure-publisher.example/xyz)"), "neutral fallback");
}

console.log("10. Invalid / unsafe URL left for validator");
{
  const blocks = [{ type: "paragraph", text: "Internal https://127.0.0.1/admin" }];
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 0, "unsafe URL not rewritten into a link");
  const v = validateArticleLinks(blocks);
  assert(!v.ok, "validator rejects bare unsafe URL");
  assert(v.issues.some((i) => i.reason === "bare_url"), "reports bare_url");
}

console.log("11. Multiple paragraphs and headings — formatting preserved");
{
  const blocks = [
    { type: "heading", level: 2, text: "Introduction" },
    { type: "paragraph", text: "Opening paragraph with **bold** and *italic*." },
    { type: "paragraph", text: "See https://example.org/x" },
    { type: "list", style: "bulleted", items: ["Item one", "Item with https://example.org/y"] },
  ];
  const r = rewriteArticleLinks(blocks);
  assert(r.blocks[0].type === "heading" && r.blocks[0].text === "Introduction", "heading preserved");
  assert(r.blocks[1].text.includes("**bold**"), "inline markup preserved");
  assert(r.converted === 2, "two bare URLs converted");
}

console.log("12. Article with no external links");
{
  const blocks = [
    { type: "paragraph", text: "A story with no links at all." },
    { type: "heading", level: 2, text: "Section" },
  ];
  const r = rewriteArticleLinks(blocks);
  assert(r.unchanged && r.converted === 0, "no changes");
  assert(validateArticleLinks(blocks).ok, "validation passes");
}

console.log("13. Code span / technical example is not converted");
{
  const blocks = [{ type: "paragraph", text: "Use the endpoint `https://api.example.com/v1/data` in your client." }];
  const bare = detectBareUrls(blocks[0].text);
  assert(bare.length === 0, "URL inside backticks not detected as bare");
  const r = rewriteArticleLinks(blocks);
  assert(r.converted === 0, "no conversion inside code span");
  assert(r.blocks[0].text === blocks[0].text, "code example unchanged");
}

console.log("14. Publication blocking — bare URL fails validation");
{
  const blocks = [{ type: "paragraph", text: "See https://example.org/raw" }];
  const v = validateArticleLinks(blocks);
  assert(!v.ok, "blocks publication");
  assert(v.bareUrls === 1, "counts bare URL");
}

console.log("15. Empty / URL-as-anchor markdown link fails validation");
{
  const blocks = [{ type: "paragraph", text: "See [](https://example.org/empty) and [https://example.org/rawlabel](https://example.org/rawlabel)" }];
  const v = validateArticleLinks(blocks);
  assert(!v.ok, "empty or URL anchors rejected");
  assert(v.issues.some((i) => i.reason === "empty_anchor"), "empty_anchor reported");
}

console.log("\nResults:", passed, "passed,", failed, "failed");
process.exit(failed > 0 ? 1 : 0);

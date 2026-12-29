export type LiveSource = {
  title: string;
  url: string;
  publisher: string;
  publishedAt: string | null;
  kind: "official" | "peer_reviewed" | "news" | "document" | "other";
  query: string;
  passage: string;
  opened: boolean;
};

export type SearchQuery = {
  label: string;
  query: string;
  status: "completed" | "failed";
  detail: string;
};

export type LiveResearch = {
  ok: boolean;
  configured: boolean;
  provider: "gemini" | "grok" | null;
  incomplete: boolean;
  blocked: "auth" | null;
  message: string;
  queries: SearchQuery[];
  sources: LiveSource[];
  analysis: string;
};

type Citation = { title: string; url: string };

const LIMITS = { sources: 6, timeoutMs: 25000, pageTimeoutMs: 8000 };
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const GROK_URL = "https://api.grok.com/v1/responses";

export function buildQueries(material: string, instructions: string): { label: string; query: string }[] {
  const topic = `${instructions} ${material}`.replace(/\s+/g, " ").trim().slice(0, 180);
  if (!topic) return [];
  return [
    { label: "Searching WHO, Kenya Ministry of Health and Africa CDC", query: `${topic} site:who.int OR site:health.go.ke OR site:africacdc.org` },
    { label: "Searching official announcements", query: `"Ministry of Health" Kenya ${topic}`.slice(0, 300) },
    { label: "Searching independent reporting and research", query: `${topic} site:pubmed.ncbi.nlm.nih.gov OR site:reuters.com OR site:bbc.com` },
  ];
}

export function sourceKind(url: string): LiveSource["kind"] {
  const host = safeHost(url);
  if (!host) return "other";
  if (/pubmed|ncbi\.nlm\.nih\.gov|thelancet|nejm\.org|nature\.com|doi\.org|sciencedirect/.test(host)) return "peer_reviewed";
  if (/(^|\.)who\.int$|(^|\.)health\.go\.ke$|(^|\.)africacdc\.org$|(^|\.)go\.ke$|\.gov$/.test(host)) return "official";
  if (/reuters|apnews|bbc\.|nation\.africa|standardmedia|theguardian|aljazeera/.test(host)) return "news";
  if (/\.pdf$|document|gazette/.test(url.toLowerCase())) return "document";
  return "other";
}

export function keepKnownCitations(text: string, urls: string[]) {
  return text.replace(/https?:\/\/[^\s)\]]+/g, (found) => (
    urls.some((url) => found.replace(/[.,;]+$/, "") === url || found.startsWith(url)) ? found : "[link removed: not in retrieved sources]"
  ));
}

export function parseGeminiResponse(payload: unknown): { text: string; citations: Citation[]; queries: string[] } {
  const root = asRecord(payload);
  const candidate = asRecord(asArray(root.candidates)[0]);
  const content = asRecord(candidate.content);
  const text = asArray(content.parts)
    .map((part) => asRecord(part).text)
    .filter((part): part is string => typeof part === "string")
    .join("\n")
    .trim();
  const grounding = asRecord(candidate.groundingMetadata);
  const citations = asArray(grounding.groundingChunks).flatMap((chunk) => {
    const web = asRecord(asRecord(chunk).web);
    const url = httpUrl(stringValue(web.uri));
    if (!url) return [];
    return [{ url, title: stringValue(web.title) || safeHost(url) }];
  });
  const queries = asArray(grounding.webSearchQueries).filter((value): value is string => typeof value === "string");
  return { text, citations: uniqueCitations(citations), queries };
}

export function parseGrokResponse(payload: unknown): { text: string; citations: Citation[] } {
  const root = asRecord(payload);
  const output = asArray(root.output);
  const text = typeof root.output_text === "string"
    ? root.output_text.trim()
    : output.flatMap((item) => asArray(asRecord(item).content))
      .filter((part) => asRecord(part).type === "output_text")
      .map((part) => stringValue(asRecord(part).text))
      .join("\n")
      .trim();
  const citations: Citation[] = [];
  const visit = (value: unknown, depth = 0) => {
    if (depth > 8 || value == null) return;
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    if (typeof value !== "object") return;
    const item = value as Record<string, unknown>;
    const annotationType = stringValue(item.type);
    const candidateUrl = httpUrl(stringValue(item.url) || stringValue(item.uri));
    if (candidateUrl && (annotationType.includes("citation") || item.title || item.url_citation)) {
      const citation = asRecord(item.url_citation);
      citations.push({
        url: candidateUrl,
        title: stringValue(item.title) || stringValue(citation.title) || safeHost(candidateUrl),
      });
    }
    for (const [key, child] of Object.entries(item)) {
      if (key === "url" || key === "uri") continue;
      visit(child, depth + 1);
    }
  };
  visit(output);
  return { text, citations: uniqueCitations(citations) };
}

export async function liveResearch(input: {
  material: string;
  instructions: string;
  training: string[];
  onEvent?: (label: string, status: "running" | "completed" | "failed", detail: string) => Promise<void>;
  fetchImpl?: typeof fetch;
  geminiApiKey?: string;
  grokApiKey?: string;
  geminiModel?: string;
  grokModel?: string;
}): Promise<LiveResearch> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const geminiKey = (input.geminiApiKey ?? process.env.GEMINI_API_KEY ?? "").trim();
  const grokKey = (input.grokApiKey ?? process.env.GROK_API_KEY ?? process.env.XAI_API_KEY ?? "").trim();
  const queries = buildQueries(input.material, input.instructions);
  if (!geminiKey && !grokKey) {
    return emptyResult(
      "Live research is not configured. Add GEMINI_API_KEY for the primary Gemini provider and GROK_API_KEY for the Grok fallback in the Research Desk Preview environment."
    );
  }

  const prompt = researchPrompt(input.material, input.instructions, input.training, queries);
  let provider: LiveResearch["provider"] = null;
  let analysis = "";
  let citations: Citation[] = [];
  const failures: string[] = [];

  if (geminiKey) {
    await input.onEvent?.("Gemini live research", "running", "Gemini is the primary research provider and is searching the web.");
    const result = await callGemini(fetchImpl, geminiKey, input.geminiModel || process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", prompt);
    if (result.ok) {
      const parsed = parseGeminiResponse(result.payload);
      if (parsed.text && parsed.citations.length) {
        provider = "gemini";
        analysis = parsed.text;
        citations = parsed.citations;
        await input.onEvent?.("Gemini live research", "completed", `Gemini returned ${citations.length} grounded web sources.`);
      } else {
        failures.push("Gemini responded without usable grounded sources.");
        await input.onEvent?.("Gemini live research", "failed", "Gemini did not return verifiable web citations. Trying Grok fallback.");
      }
    } else {
      failures.push(result.message);
      await input.onEvent?.("Gemini live research", "failed", `${result.message} Trying Grok fallback.`);
    }
  }

  if (!provider && grokKey) {
    await input.onEvent?.("Grok fallback research", "running", "Gemini was unavailable; Grok is now being used as the fallback provider.");
    const result = await callGrok(fetchImpl, grokKey, input.grokModel || process.env.GROK_MODEL || "grok-4.7", prompt);
    if (result.ok) {
      const parsed = parseGrokResponse(result.payload);
      if (parsed.text && parsed.citations.length) {
        provider = "grok";
        analysis = parsed.text;
        citations = parsed.citations;
        await input.onEvent?.("Grok fallback research", "completed", `Grok returned ${citations.length} cited web sources.`);
      } else {
        failures.push("Grok responded without usable web citations.");
        await input.onEvent?.("Grok fallback research", "failed", "Grok did not return verifiable web citations.");
      }
    } else {
      failures.push(result.message);
      await input.onEvent?.("Grok fallback research", "failed", result.message);
    }
  }

  if (!provider) {
    const missing = !geminiKey ? " GEMINI_API_KEY is missing." : "";
    const fallbackMissing = !grokKey ? " GROK_API_KEY is missing, so no fallback is available." : "";
    return emptyResult(`Live web research failed.${missing}${fallbackMissing} ${failures.join(" ")}`.trim());
  }

  const query = queries[0]?.query ?? input.material.slice(0, 180);
  const sources = await retrievePassages(fetchImpl, citations.slice(0, LIMITS.sources), query);
  const knownUrls = sources.map((source) => source.url);
  analysis = keepKnownCitations(analysis, knownUrls).slice(0, 6000);
  const opened = sources.filter((source) => source.opened);
  const ok = opened.length > 0;
  const queryLog: SearchQuery[] = queries.map((item, index) => ({
    ...item,
    status: sources.length ? "completed" : "failed",
    detail: index === 0
      ? `${sources.length} cited sources returned by ${provider}; ${opened.length} source pages retrieved in full.`
      : "Included in the provider's research instructions.",
  }));
  return {
    ok,
    configured: true,
    provider,
    incomplete: !ok,
    blocked: null,
    message: ok
      ? `Live research completed with ${provider === "gemini" ? "Gemini" : "Grok fallback"}. Retrieved ${sources.length} cited sources; ${opened.length} source pages were opened and saved.`
      : `${provider === "gemini" ? "Gemini" : "Grok"} returned citations, but none of the linked pages could be retrieved in full. No claims were marked verified.`,
    queries: queryLog,
    sources,
    analysis,
  };
}

async function callGemini(fetchImpl: typeof fetch, key: string, model: string, prompt: string) {
  const url = `${GEMINI_URL}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  return postJson(fetchImpl, url, {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    tools: [{ google_search: {} }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2200 },
  }, LIMITS.timeoutMs);
}

async function callGrok(fetchImpl: typeof fetch, key: string, model: string, prompt: string) {
  return postJson(fetchImpl, GROK_URL, {
    model,
    input: prompt,
    tools: [{ type: "web_search" }],
    max_output_tokens: 2200,
    store: false,
  }, LIMITS.timeoutMs, { authorization: `Bearer ${key}` });
}

async function postJson(
  fetchImpl: typeof fetch,
  url: string,
  body: unknown,
  timeoutMs: number,
  extraHeaders: Record<string, string> = {},
): Promise<{ ok: true; payload: unknown } | { ok: false; message: string }> {
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...extraHeaders },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await response.text();
    let payload: unknown = {};
    try { payload = JSON.parse(text); } catch { /* handled as a provider error below */ }
    if (!response.ok) {
      const root = asRecord(payload);
      const errorValue = root.error;
      const errorObject = asRecord(errorValue);
      const detail = stringValue(errorObject.message)
        || stringValue(errorObject.detail)
        || stringValue(root.message)
        || (typeof errorValue === "string" ? errorValue : "");
      const diagnostic = detail || (Object.keys(root).length ? JSON.stringify(root) : text);
      return { ok: false, message: `Provider returned HTTP ${response.status}.${diagnostic ? ` ${diagnostic.slice(0, 900)}` : ""}` };
    }
    return { ok: true, payload };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error && error.name === "TimeoutError"
        ? "The provider request timed out."
        : "The provider request failed before a response was received.",
    };
  }
}

async function retrievePassages(fetchImpl: typeof fetch, citations: Citation[], query: string): Promise<LiveSource[]> {
  const unique = uniqueCitations(citations).slice(0, LIMITS.sources);
  return Promise.all(unique.map(async (citation) => {
    let passage = "";
    let opened = false;
    try {
      const response = await fetchImpl(citation.url, {
        headers: { "user-agent": "MMWA-Research-Desk/1.0" },
        signal: AbortSignal.timeout(LIMITS.pageTimeoutMs),
        redirect: "follow",
      });
      if (response.ok) {
        passage = stripPage(await response.text()).slice(0, 1800);
        opened = passage.length >= 80;
      }
    } catch { /* retain the citation but never claim the page was opened */ }
    return {
      title: citation.title,
      url: citation.url,
      publisher: safeHost(citation.url) || "Unknown publisher",
      publishedAt: null,
      kind: sourceKind(citation.url),
      query,
      passage,
      opened,
    };
  }));
}

function researchPrompt(
  material: string,
  instructions: string,
  training: string[],
  queries: { label: string; query: string }[],
) {
  return [
    "You are the research assistant for The Mmwa Health Network, an independent health newsroom.",
    "Use live web search. Prioritise primary and authoritative evidence: WHO, Africa CDC, Kenya Ministry of Health, Pharmacy and Poisons Board, official government sources, peer-reviewed journals, then reputable news organisations.",
    "Search for the original documents, announcements, data releases and publication dates. Distinguish confirmed facts from claims, allegations, estimates and unknowns.",
    "Never invent facts, quotations, source titles, publication dates or URLs. Include citations to the web sources actually used. If a point cannot be verified, label it UNVERIFIED.",
    `Assignment: ${instructions || "Investigate the supplied material and identify the latest developments."}`,
    `Material: ${material.slice(0, 5000)}`,
    training.length ? `Editorial guidance (not evidence): ${training.join("\n").slice(0, 1200)}` : "No editorial training was supplied.",
    `Suggested search angles: ${queries.map((item) => item.query).join("\n")}`,
    "Return a concise research note with: key findings, dates and figures, primary-source evidence, contradictions or updates, missing context, and questions for the relevant institution. Cite every material factual claim.",
  ].join("\n\n");
}

function stripPage(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function uniqueCitations(items: Citation[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const url = httpUrl(item.url);
    if (!url || seen.has(url)) return false;
    seen.add(url);
    item.url = url;
    item.title = item.title.trim().slice(0, 240) || safeHost(url);
    return true;
  });
}

function httpUrl(value: string) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function safeHost(value: string) {
  try { return new URL(value).hostname.replace(/^www\./, ""); } catch { return ""; }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function emptyResult(message: string): LiveResearch {
  return {
    ok: false,
    configured: false,
    provider: null,
    incomplete: true,
    blocked: null,
    message,
    queries: [],
    sources: [],
    analysis: "",
  };
}

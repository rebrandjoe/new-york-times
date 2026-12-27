const SEARCH_URL = "https://api.deepseek.com/v1/tools/search";
const MESSAGES_URL = "https://api.deepseek.com/anthropic/v1/messages";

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

export const BALANCE_MESSAGE =
  "DeepSeek API balance is insufficient. Add API credit to continue live research. https://platform.deepseek.com/";

export type LiveResearch = {
  ok: boolean;
  configured: boolean;
  incomplete: boolean;
  blocked: "balance" | "auth" | null;
  message: string;
  queries: SearchQuery[];
  sources: LiveSource[];
  analysis: string;
};

type SearchRow = {
  title?: string;
  url?: string;
  snippet?: string;
  summary?: string;
  content?: string;
  site_name?: string | null;
  date?: string | null;
  authority?: number;
};

const LIMITS = { queries: 3, results: 5, sources: 6, searchMs: 12000, analysisMs: 20000 };

export function buildQueries(material: string, instructions: string): { label: string; query: string }[] {
  const topic = `${instructions} ${material}`
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  if (!topic) return [];
  return [
    { label: "Searching WHO, Kenya Ministry of Health and Africa CDC", query: `${topic} site:who.int OR site:health.go.ke OR site:africacdc.org` },
    { label: "Searching official announcements", query: `"Ministry of Health" Kenya ${topic}`.slice(0, 300) },
    { label: "Searching independent reporting and research", query: `${topic} site:pubmed.ncbi.nlm.nih.gov OR site:reuters.com OR site:bbc.com` },
  ].slice(0, LIMITS.queries);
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

export function parseSearchResults(payload: string, query: string): LiveSource[] {
  let rows: SearchRow[] = [];
  try {
    const parsed = JSON.parse(payload) as { results?: SearchRow[] };
    rows = Array.isArray(parsed.results) ? parsed.results : [];
  } catch {
    return [];
  }
  const sources: LiveSource[] = [];
  for (const row of rows) {
    const url = httpUrl(row.url);
    if (!url || !row.title?.trim()) continue;
    const content = typeof row.content === "string" ? row.content.trim() : "";
    const summary = row.summary?.trim() ?? "";
    const opened = content.length > 80 || summary.length > 80;
    const passage = (content || summary).slice(0, 1500);
    sources.push({
      title: row.title.trim().slice(0, 240),
      url,
      publisher: row.site_name?.trim() || safeHost(url) || "Unknown publisher",
      publishedAt: validDate(row.date),
      kind: sourceKind(url),
      query,
      passage,
      opened,
    });
  }
  return sources;
}

export function keepKnownCitations(text: string, urls: string[]) {
  return text.replace(/https?:\/\/[^\s)]+/g, (found) => (urls.some((url) => found.startsWith(url)) ? found : "[link removed: not in retrieved sources]"));
}

export async function liveResearch(input: {
  material: string;
  instructions: string;
  training: string[];
  onEvent?: (label: string, status: "running" | "completed" | "failed", detail: string) => Promise<void>;
  fetchImpl?: typeof fetch;
  apiKey?: string;
}): Promise<LiveResearch> {
  const key = (input.apiKey ?? process.env.DEEPSEEK_API_KEY ?? "").trim();
  const queries = buildQueries(input.material, input.instructions);
  if (!key) {
    return {
      ok: false,
      configured: false,
      message: "DeepSeek is not configured. Add DEEPSEEK_API_KEY to the Vercel Preview environment and redeploy. No live web search was performed and no sources were invented.",
      queries: [],
      sources: [],
      analysis: "",
      incomplete: true,
      blocked: null,
    };
  }

  const fetchImpl = input.fetchImpl ?? fetch;
  const found: LiveSource[] = [];
  const seen = new Set<string>();
  const log: SearchQuery[] = [];
  let blocked: LiveResearch["blocked"] = null;
  for (const item of queries) {
    if (found.length >= LIMITS.sources) break;
    await input.onEvent?.(item.label, "running", item.query);
    const question = input.instructions.trim().slice(0, 1000);
    const response = await deepseekFetch(fetchImpl, SEARCH_URL, key, {
      type: "text",
      query: item.query,
      count: LIMITS.results,
      need_content: true,
      ...(question ? { ori_question: question } : {}),
    }, LIMITS.searchMs);
    if (!response.ok) {
      log.push({ ...item, status: "failed", detail: response.message });
      await input.onEvent?.(item.label, "failed", response.message);
      if (response.status === 402) blocked = "balance";
      if (response.status === 401 || response.status === 403) blocked = "auth";
      if (blocked) break;
      continue;
    }
    const rows = parseSearchResults(response.body, item.query).filter((source) => {
      if (seen.has(source.url) || found.length >= LIMITS.sources) return false;
      seen.add(source.url);
      return true;
    });
    found.push(...rows);
    const detail = rows.length ? `${rows.length} sources. ${rows.map((source) => source.url).join(" ")}` : "The search returned no usable sources.";
    log.push({ ...item, status: "completed", detail });
    await input.onEvent?.(item.label, "completed", detail);
  }

  let analysis = "";
  const opened = found.filter((source) => source.opened);
  if (!blocked && opened.length > 0) {
    await input.onEvent?.("Assessing retrieved sources", "running", "The model may only use pages retrieved above.");
    const response = await deepseekFetch(fetchImpl, MESSAGES_URL, key, {
      model: "deepseek-flash",
      max_tokens: 1200,
      thinking: { type: "enabled" },
      tools: [
        { type: "deepseek_web_search", name: "deepseek_web_search" },
        { type: "deepseek_read_url", name: "deepseek_read_url" },
      ],
      messages: [{
        role: "user",
        content: analysisPrompt(input.material, input.instructions, input.training, opened),
      }],
    }, LIMITS.analysisMs);
    if (response.ok) {
      analysis = keepKnownCitations(extractText(response.body), opened.map((source) => source.url)).slice(0, 4000);
      await input.onEvent?.("Assessing retrieved sources", analysis ? "completed" : "failed", analysis ? "Notes saved. They are interpretation, not evidence." : "The model returned no usable notes.");
    } else {
      await input.onEvent?.("Assessing retrieved sources", "failed", response.message);
    }
  }

  const failed = log.filter((item) => item.status === "failed").length;
  const ok = !blocked && opened.length > 0 && log.some((item) => item.status === "completed");
  return {
    ok,
    configured: true,
    incomplete: !ok,
    blocked,
    message: blocked === "balance"
      ? BALANCE_MESSAGE
      : ok
        ? `Live search finished. ${found.length} sources saved, ${opened.length} with retrieved text.${failed ? ` ${failed} search call${failed === 1 ? "" : "s"} failed.` : ""}`
        : log[0]?.detail || "Live web search failed. No sources were invented.",
    queries: log,
    sources: found,
    analysis,
  };
}

function analysisPrompt(material: string, instructions: string, training: string[], sources: LiveSource[]) {
  const evidence = sources.map((source, index) => (
    `[${index + 1}] ${source.title} (${source.publisher}, ${source.url})\n${source.passage.slice(0, 700)}`
  )).join("\n\n");
  return [
    "You are the research assistant for The Mmwa Health Network.",
    "Use only the retrieved sources below. Do not invent sources, quotations, dates, statistics or URLs.",
    "If a fact is not in those sources, write UNVERIFIED.",
    "Editorial training is guidance, never evidence.",
    `Assignment: ${instructions || "Investigate the supplied material."}`,
    `Material: ${material.slice(0, 2500)}`,
    training.length ? `Editorial guidance, not evidence: ${training.join("\n").slice(0, 800)}` : "No editorial training was supplied.",
    "Retrieved sources:",
    evidence,
    "Write a short research note with: confirmed facts, contradictions, missing information, and questions for the institution. Cite only the URLs above.",
  ].join("\n\n");
}

function extractText(payload: string) {
  try {
    const parsed = JSON.parse(payload) as { content?: { type?: string; text?: string }[] };
    return (parsed.content ?? []).map((block) => block.text ?? "").join("\n").trim();
  } catch {
    return "";
  }
}

async function deepseekFetch(
  fetchImpl: typeof fetch,
  url: string,
  key: string,
  body: unknown,
  timeoutMs: number,
): Promise<{ ok: true; status: number; body: string } | { ok: false; status: number; message: string }> {
  let message = "The DeepSeek request failed.";
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "x-api-key": key,
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
      const text = redact(await response.text(), key);
      if (response.status === 401 || response.status === 403) {
        return { ok: false, status: response.status, message: "DeepSeek rejected the API key. Check DEEPSEEK_API_KEY on the Vercel Preview environment." };
      }
      if (response.status === 402) {
        return { ok: false, status: 402, message: BALANCE_MESSAGE };
      }
      if (response.ok) return { ok: true, status: response.status, body: text };
      const detail = extractError(text);
      message = response.status === 429
        ? "DeepSeek rate limit reached. The search was not retried indefinitely."
        : detail
          ? `DeepSeek returned HTTP ${response.status}: ${detail}`
          : `DeepSeek returned HTTP ${response.status}.`;
      if (response.status !== 429 && response.status < 500) return { ok: false, status: response.status, message };
    } catch (error) {
      message = error instanceof Error && error.name === "TimeoutError" ? "The DeepSeek request timed out." : "The DeepSeek request failed.";
    }
  }
  return { ok: false, status: 0, message };
}

function redact(text: string, key: string) {
  return key ? text.split(key).join("[redacted]") : text;
}

function extractError(text: string) {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } };
    const message = parsed.error?.message?.trim();
    return message ? message.slice(0, 240) : "";
  } catch {
    return text.trim().slice(0, 240);
  }
}

function httpUrl(value: string | undefined) {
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
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function validDate(value: string | null | undefined) {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

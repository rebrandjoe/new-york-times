import assert from "node:assert/strict";
import { test } from "node:test";
import { buildQueries, keepKnownCitations, liveResearch, parseSearchResults, sourceKind } from "./deepseek.ts";

test("official and journal hosts are classified without inventing a publisher", () => {
  assert.equal(sourceKind("https://www.who.int/news/item/kenya"), "official");
  assert.equal(sourceKind("https://health.go.ke/press"), "official");
  assert.equal(sourceKind("https://pubmed.ncbi.nlm.nih.gov/123"), "peer_reviewed");
  assert.equal(sourceKind("https://www.reuters.com/world/africa/story"), "news");
});

test("search results keep the original URL and do not treat a short snippet as a retrieved page", () => {
  const sources = parseSearchResults(JSON.stringify({
    results: [
      { title: "Ministry brief", url: "https://health.go.ke/brief", site_name: "Ministry of Health", date: "2026-12-01T00:00:00+08:00", summary: "x".repeat(120), content: "" },
      { title: "Snippet only", url: "https://example.com/story", snippet: "short", summary: "tiny", content: "" },
      { title: "Bad", url: "javascript:alert(1)" },
    ],
  }), "Kenya health site:health.go.ke");
  assert.equal(sources.length, 2);
  assert.equal(sources[0]?.opened, true);
  assert.equal(sources[0]?.url, "https://health.go.ke/brief");
  assert.equal(sources[1]?.opened, false);
});

test("citations that were not retrieved are removed", () => {
  const text = keepKnownCitations("See https://health.go.ke/brief and https://evil.example/fake.", ["https://health.go.ke/brief"]);
  assert.match(text, /health\.go\.ke\/brief/);
  assert.match(text, /link removed/);
  assert.doesNotMatch(text, /evil\.example/);
});

test("a missing API key does not call DeepSeek or invent sources", async () => {
  let called = 0;
  const result = await liveResearch({
    material: "Kenya's Ministry of Health announced a programme.",
    instructions: "Find the original announcement.",
    training: [],
    apiKey: "",
    fetchImpl: (async () => {
      called += 1;
      throw new Error("should not be called");
    }) as typeof fetch,
  });
  assert.equal(called, 0);
  assert.equal(result.configured, false);
  assert.equal(result.sources.length, 0);
  assert.match(result.message, /DEEPSEEK_API_KEY/);
});

test("a successful search records the query and only the returned URL", async () => {
  const result = await liveResearch({
    material: "Kenya essential health services announcement.",
    instructions: "Find the original Ministry announcement.",
    training: ["Prefer official sources."],
    apiKey: "test-key-not-real",
    fetchImpl: (async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes("/tools/search")) {
        return new Response(JSON.stringify({
          results: [{
            title: "Essential services brief",
            url: "https://health.go.ke/essential-services",
            site_name: "Ministry of Health",
            summary: "The Ministry published a brief on essential health services. ".repeat(4),
            content: "",
            date: "2026-11-02T00:00:00+08:00",
          }],
        }), { status: 200 });
      }
      return new Response(JSON.stringify({
        content: [{ type: "text", text: "Confirmed by https://health.go.ke/essential-services. Not https://invented.example/a." }],
      }), { status: 200 });
    }) as typeof fetch,
  });
  assert.equal(result.ok, true);
  assert.equal(result.sources[0]?.url, "https://health.go.ke/essential-services");
  assert.match(result.queries[0]?.query ?? "", /site:who\.int/);
  assert.match(result.analysis, /health\.go\.ke\/essential-services/);
  assert.match(result.analysis, /link removed/);
  assert.doesNotMatch(result.analysis, /invented\.example/);
});

test("HTTP 402 stops further searches, is not retried, and invents nothing", async () => {
  let calls = 0;
  const result = await liveResearch({
    material: "Lenacapavir access in Kenya needs a live source check.",
    instructions: "Find the original announcement and the published price.",
    training: [],
    apiKey: "test-key-not-real",
    fetchImpl: (async () => {
      calls += 1;
      return new Response(JSON.stringify({ error: { message: "Insufficient Balance" } }), { status: 402 });
    }) as typeof fetch,
  });
  assert.equal(calls, 1);
  assert.equal(result.blocked, "balance");
  assert.equal(result.ok, false);
  assert.equal(result.incomplete, true);
  assert.equal(result.sources.length, 0);
  assert.equal(result.queries.length, 1);
  assert.equal(result.analysis, "");
  assert.match(result.message, /DeepSeek API balance is insufficient\. Add API credit to continue live research\./);
  assert.match(result.message, /https:\/\/platform\.deepseek\.com\//);
});

test("queries name the institutions being searched and stay within the cap", () => {
  const queries = buildQueries("essential health services in Kenya", "Find the budget and timeline.");
  assert.equal(queries.length, 3);
  assert.match(queries[0]?.query ?? "", /site:who\.int/);
  assert.match(queries[0]?.query ?? "", /site:health\.go\.ke/);
  assert.match(queries[0]?.query ?? "", /site:africacdc\.org/);
});

test("a search with no instructions sends type text and omits an empty ori_question", async () => {
  let body = "";
  await liveResearch({
    material: "malaria cases in ghana",
    instructions: "",
    training: [],
    apiKey: "test-key-not-real",
    fetchImpl: (async (_url, init) => {
      body = String(init?.body ?? "");
      return new Response(JSON.stringify({ results: [] }), { status: 200 });
    }) as typeof fetch,
  });
  const parsed = JSON.parse(body) as { type?: string; ori_question?: string };
  assert.equal(parsed.type, "text");
  assert.equal("ori_question" in parsed, false);
});

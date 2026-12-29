import assert from "node:assert/strict";
import { test } from "node:test";
import { liveResearch, parseGeminiResponse, parseGrokResponse, sourceKind } from "./live-research.ts";

test("Gemini grounding metadata is converted into source citations", () => {
  const parsed = parseGeminiResponse({
    candidates: [{
      content: { parts: [{ text: "The Ministry published an update. https://health.go.ke/update" }] },
      groundingMetadata: {
        webSearchQueries: ["Kenya Ministry health update"],
        groundingChunks: [{ web: { uri: "https://health.go.ke/update", title: "Ministry update" } }],
      },
    }],
  });
  assert.match(parsed.text, /Ministry published/);
  assert.equal(parsed.citations[0]?.url, "https://health.go.ke/update");
  assert.equal(parsed.queries[0], "Kenya Ministry health update");
});

test("Grok Responses API citations are extracted from output annotations", () => {
  const parsed = parseGrokResponse({
    output: [{
      type: "message",
      content: [{
        type: "output_text",
        text: "A new notice was published.",
        annotations: [{ type: "url_citation", url: "https://health.go.ke/notice", title: "Health notice" }],
      }],
    }],
  });
  assert.match(parsed.text, /new notice/);
  assert.equal(parsed.citations[0]?.url, "https://health.go.ke/notice");
});

test("Gemini is tried first and Grok is used when Gemini is unavailable", async () => {
  const calls: string[] = [];
  const result = await liveResearch({
    material: "Kenya health programme announcement and eligibility.",
    instructions: "Find the original official announcement.",
    training: [],
    geminiApiKey: "gemini-test",
    grokApiKey: "grok-test",
    fetchImpl: (async (url: RequestInfo | URL) => {
      const target = String(url);
      calls.push(target);
      if (target.includes("generativelanguage.googleapis.com")) {
        return new Response(JSON.stringify({ error: { message: "temporarily unavailable" } }), { status: 503 });
      }
      if (target.includes("api.grok.com")) {
        return new Response(JSON.stringify({
          output: [{
            type: "message",
            content: [{
              type: "output_text",
              text: "The Ministry issued a notice. https://health.go.ke/notice",
              annotations: [{ type: "url_citation", url: "https://health.go.ke/notice", title: "Official notice" }],
            }],
          }],
        }), { status: 200 });
      }
      return new Response("<html><body><main>The Ministry of Health published an official notice about the programme and its eligibility requirements for patients.</main></body></html>", { status: 200 });
    }) as typeof fetch,
  });
  assert.equal(calls[0]?.includes("generativelanguage.googleapis.com"), true);
  assert.equal(calls[1]?.includes("api.grok.com"), true);
  assert.equal(result.provider, "grok");
  assert.equal(result.ok, true);
  assert.equal(result.sources[0]?.opened, true);
  assert.match(result.message, /Grok fallback/);
});

test("Gemini is used without calling Grok when its grounded response succeeds", async () => {
  let grokCalled = false;
  let geminiRequestUrl = "";
  const result = await liveResearch({
    material: "Kenya health programme announcement.",
    instructions: "Find the official source.",
    training: [],
    geminiApiKey: "gemini-test",
    grokApiKey: "grok-test",
    fetchImpl: (async (url: RequestInfo | URL) => {
      const target = String(url);
      if (target.includes("generativelanguage.googleapis.com")) {
        geminiRequestUrl = target;
        return new Response(JSON.stringify({
          candidates: [{
            content: { parts: [{ text: "The official notice is available at https://health.go.ke/notice." }] },
            groundingMetadata: { groundingChunks: [{ web: { uri: "https://health.go.ke/notice", title: "Official notice" } }] },
          }],
        }), { status: 200 });
      }
      if (target.includes("api.grok.com")) grokCalled = true;
      return new Response("<html><body><main>The Ministry of Health published an official notice about the programme and its eligibility requirements for patients.</main></body></html>", { status: 200 });
    }) as typeof fetch,
  });
  assert.equal(result.provider, "gemini");
  assert.equal(result.ok, true);
  assert.match(geminiRequestUrl, /models\/gemini-3\.5-flash-lite:generateContent/);
  assert.equal(grokCalled, false);
});

test("missing provider keys produce a clear Gemini and Grok configuration message", async () => {
  let called = false;
  const result = await liveResearch({
    material: "Health programme announcement.",
    instructions: "Find the official source.",
    training: [],
    geminiApiKey: "",
    grokApiKey: "",
    fetchImpl: (async () => {
      called = true;
      throw new Error("should not be called");
    }) as typeof fetch,
  });
  assert.equal(called, false);
  assert.equal(result.configured, false);
  assert.match(result.message, /GEMINI_API_KEY/);
  assert.match(result.message, /GROK_API_KEY/);
});

test("official and peer-reviewed hosts retain their source classifications", () => {
  assert.equal(sourceKind("https://www.who.int/news/item/kenya"), "official");
  assert.equal(sourceKind("https://health.go.ke/press"), "official");
  assert.equal(sourceKind("https://pubmed.ncbi.nlm.nih.gov/123"), "peer_reviewed");
  assert.equal(sourceKind("https://www.reuters.com/world/africa/story"), "news");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { newsroomReport } from "./newsroom-report.ts";

test("the newsroom report keeps confirmed points, uncertainty and only pages that were read", () => {
  const text = newsroomReport({
    labels: ["PASS: Nine cases were confirmed.", "HOLD: No budget was published."],
    read: [{ title: "Ministry brief", url: "https://health.go.ke/brief", publishedAt: "2026-11-02T00:00:00.000Z" }],
    unread: [{ title: "Search snippet", url: "https://example.com/snippet" }],
    notes: "The budget was not in the retrieved page.",
    coverage: 50,
  });
  assert.match(text, /1\. What we know/);
  assert.match(text, /Nine cases were confirmed/);
  assert.match(text, /Not fully supported: No budget was published/);
  assert.match(text, /Found but not read: Search snippet — https:\/\/example\.com\/snippet/);
  assert.match(text, /3\. Editorial notes/);
  assert.match(text, /https:\/\/health\.go\.ke\/brief/);
  assert.match(text, /Evidence coverage: 50%/);
  assert.doesNotMatch(text, /Search Console/);
});

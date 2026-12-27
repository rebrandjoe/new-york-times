import assert from "node:assert/strict";
import { test } from "node:test";
import { editorText, investigationGroup, readActivity, safeHttpUrl, splitWorkspace } from "./workspace-text.ts";

test("a pasted article stays source material and a question becomes an instruction", () => {
  const parts = splitWorkspace("The ministry confirmed 12 cases in Nairobi.\n\nVerify the case count against the WHO update.");
  assert.match(parts.source, /12 cases/);
  assert.match(parts.instructions, /^Verify/);
});

test("old separate instructions are shown once in the editor", () => {
  assert.equal(editorText("Article text", "Find the original bulletin."), "Article text\n\nFind the original bulletin.");
  assert.equal(editorText("Article text\n\nFind the original bulletin.", "Find the original bulletin."), "Article text\n\nFind the original bulletin.");
});

test("activity history prefers recorded events and keeps older stage notes", () => {
  const events = readActivity(JSON.stringify({
    events: [{ id: "1", label: "Opening article", status: "completed", detail: "https://josephmmwa.com/article/a", at: "2026-12-27T00:00:00.000Z" }],
  }));
  assert.equal(events[0]?.label, "Opening article");
  const stages = readActivity(JSON.stringify({
    stages: [{ id: "archive", label: "Searching", status: "queued", detail: "" }],
  }));
  assert.equal(stages[0]?.status, "pending");
});

test("investigations group by recency without changing their stored order", () => {
  const now = new Date("2026-12-27T12:00:00.000Z");
  assert.equal(investigationGroup("2026-12-27T01:00:00.000Z", now), "Today");
  assert.equal(investigationGroup("2026-12-26T20:00:00.000Z", now), "Yesterday");
  assert.equal(investigationGroup("2026-12-22T20:00:00.000Z", now), "This week");
  assert.equal(investigationGroup("2026-11-01T20:00:00.000Z", now), "Older");
});

test("only http links can be opened", () => {
  assert.equal(safeHttpUrl("https://josephmmwa.com/article/a"), "https://josephmmwa.com/article/a");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("not a url"), null);
});

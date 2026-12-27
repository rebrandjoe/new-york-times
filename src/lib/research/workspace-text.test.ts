import assert from "node:assert/strict";
import { test } from "node:test";
import { composeEditor, editorText, investigationGroup, keepReplacedInstructions, nextInstructionTurn, readActivity, retainedSource, safeHttpUrl, splitWorkspace } from "./workspace-text.ts";

test("a pasted article stays source material and a question becomes an instruction", () => {
  const parts = splitWorkspace("The ministry confirmed 12 cases in Nairobi.\n\nVerify the case count against the WHO update.");
  assert.match(parts.source, /12 cases/);
  assert.match(parts.instructions, /^Verify/);
});

test("an instruction in the same paragraph is separated, however long it is", () => {
  const paragraph = "Kenya's Ministry of Health has announced a new initiative to strengthen essential health services across the country. The announcement does not specify the programme's budget, implementation date or number of participating facilities. Investigate this announcement. Compare it with previous Ministry announcements and identify what remains unverified. Prepare a detailed report with sources, evidence, contradictions and questions for the Ministry.";
  const parts = splitWorkspace(paragraph);
  assert.match(parts.source, /Ministry of Health/);
  assert.doesNotMatch(parts.source, /Investigate this announcement/);
  assert.match(parts.instructions, /^Investigate this announcement/);
  assert.match(parts.instructions, /Prepare a detailed report/);

  const longInstruction = "Investigate this announcement in full, compare it with every previous Ministry of Health commitment published this year, identify the missing budget, implementation date and facility count, and prepare a detailed report with sources, evidence, contradictions and the questions that should be put to the Ministry before anything is published.";
  assert.ok(longInstruction.length > 280);
  const after = splitWorkspace(`Kenya's Ministry of Health has announced a new initiative.\n${longInstruction}`);
  assert.equal(after.source, "Kenya's Ministry of Health has announced a new initiative.");
  assert.equal(after.instructions, longInstruction);

  const before = splitWorkspace(`${longInstruction}\nKenya's Ministry of Health has announced a new initiative.`);
  assert.equal(before.source, "Kenya's Ministry of Health has announced a new initiative.");
  assert.equal(before.instructions, longInstruction);
});

test("a follow-up does not discard the article or an earlier instruction", () => {
  assert.equal(retainedSource("The ministry confirmed 12 cases.", ""), "The ministry confirmed 12 cases.");
  assert.equal(retainedSource("The ministry confirmed 12 cases.", "The ministry confirmed 12 cases in Nairobi."), "The ministry confirmed 12 cases in Nairobi.");
  const turns = keepReplacedInstructions([], "Verify the Ministry's announcement.", "Identify the missing budget information.", "2026-12-27T00:00:00.000Z");
  assert.equal(turns[0]?.instructions, "Verify the Ministry's announcement.");
  const again = nextInstructionTurn(turns, "Identify the missing budget information.\nList questions that should be put to the Ministry.", "2026-12-27T00:05:00.000Z");
  assert.deepEqual(again.map((turn) => turn.instructions), [
    "Verify the Ministry's announcement.",
    "Identify the missing budget information.\nList questions that should be put to the Ministry.",
  ]);
  const restored = composeEditor({
    material: "List questions that should be put to the Ministry.",
    source: "The ministry confirmed 12 cases.",
    instructions: "List questions that should be put to the Ministry.",
    turns,
  });
  assert.match(restored, /^The ministry confirmed 12 cases/);
  assert.match(restored, /Verify the Ministry's announcement/);
  assert.match(restored, /List questions that should be put to the Ministry\.$/);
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

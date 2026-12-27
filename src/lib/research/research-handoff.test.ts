import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldResumeResearch } from "./research-handoff.ts";

test("an investigating session resumes polling after remount", () => {
  assert.equal(
    shouldResumeResearch({ status: "investigating", sessionId: "abc", handoffId: null }),
    true
  );
});

test("a handoff flag for the current session resumes polling", () => {
  assert.equal(
    shouldResumeResearch({ status: "open", sessionId: "abc", handoffId: "abc" }),
    true
  );
});

test("a handoff flag for a different session does not resume", () => {
  assert.equal(
    shouldResumeResearch({ status: "open", sessionId: "abc", handoffId: "xyz" }),
    false
  );
});

test("an open session with no handoff stays on the start screen", () => {
  assert.equal(
    shouldResumeResearch({ status: "open", sessionId: "abc", handoffId: null }),
    false
  );
});

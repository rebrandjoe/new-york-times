import assert from "node:assert/strict";
import { test } from "node:test";
import { isResearchSessionId, newResearchSessionId, sessionSaveAction } from "./session-id.ts";

test("a new session id is a version-4 uuid", () => {
  const id = newResearchSessionId();
  assert.equal(isResearchSessionId(id), true);
  assert.notEqual(newResearchSessionId(), id);
});

test("null and random strings are rejected", () => {
  assert.equal(isResearchSessionId(null), false);
  assert.equal(isResearchSessionId(""), false);
  assert.equal(isResearchSessionId("not-a-uuid"), false);
});

test("the first save inserts and a retry updates the same row", () => {
  assert.equal(sessionSaveAction({ rowExists: false, expectedUpdatedAt: "", actualUpdatedAt: "" }), "insert");
  assert.equal(
    sessionSaveAction({ rowExists: true, expectedUpdatedAt: "", actualUpdatedAt: "2026-12-27T00:00:00.000Z" }),
    "update"
  );
});

test("a save from an older copy does not overwrite a newer row", () => {
  assert.equal(
    sessionSaveAction({
      rowExists: true,
      expectedUpdatedAt: "2026-12-27T00:00:00.000Z",
      actualUpdatedAt: "2026-12-27T00:01:00.000Z",
    }),
    "stale"
  );
});

test("a save that still matches the stored timestamp updates", () => {
  assert.equal(
    sessionSaveAction({
      rowExists: true,
      expectedUpdatedAt: "2026-12-27T00:00:00.000Z",
      actualUpdatedAt: "2026-12-27T00:00:00.000Z",
    }),
    "update"
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  appAllows,
  assessmentHasRequiredEvidence,
  rlsAllows,
  type ResearchActor,
} from "./access.ts";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";

function actor(role: ResearchActor["role"], userId: string | null): ResearchActor {
  return { role, userId };
}

test("anon cannot read or write a research row", () => {
  assert.equal(rlsAllows(actor("anon", null), owner), false);
  assert.equal(appAllows(actor("anon", null), owner), false);
});

test("a different signed-in user cannot access the row", () => {
  assert.equal(rlsAllows(actor("authenticated", other), owner), false);
  assert.equal(appAllows(actor("authenticated", other), owner), false);
});

test("the owner can access the row", () => {
  assert.equal(rlsAllows(actor("authenticated", owner), owner), true);
  assert.equal(appAllows(actor("authenticated", owner), owner), true);
});

test("an authenticated actor without a user id is denied", () => {
  assert.equal(rlsAllows(actor("authenticated", null), owner), false);
  assert.equal(appAllows(actor("authenticated", null), owner), false);
});

test("service role bypasses RLS but the application guard rejects it", () => {
  assert.equal(rlsAllows(actor("service_role", null), owner), true);
  assert.equal(appAllows(actor("service_role", null), owner), false);
});

test("supported, contradicted and outdated assessments need a passage", () => {
  for (const status of ["supported", "partially_supported", "contradicted", "outdated"] as const) {
    assert.equal(assessmentHasRequiredEvidence(status, 0), false);
    assert.equal(assessmentHasRequiredEvidence(status, 1), true);
  }
});

test("unverified is allowed with no passage and is not treated as contradicted", () => {
  assert.equal(assessmentHasRequiredEvidence("unverified", 0), true);
  assert.equal(assessmentHasRequiredEvidence("requires_human_confirmation", 0), true);
});

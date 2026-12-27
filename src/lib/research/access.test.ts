import assert from "node:assert/strict";
import { test } from "node:test";
import {
  appAllows,
  assessmentHasRequiredEvidence,
  childBelongsToParent,
  ownershipCanChange,
  passageLinkIsValid,
  rlsAllows,
  sameSessionReference,
  sessionCanChange,
  triggerAllows,
  type ResearchActor,
} from "./access.ts";

const owner = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const sessionA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const sessionB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function actor(role: ResearchActor["role"], userId: string | null): ResearchActor {
  return { role, userId };
}

test("anon cannot select, insert, update or delete a research row", () => {
  assert.equal(rlsAllows(actor("anon", null), owner), false);
  assert.equal(triggerAllows(actor("anon", null), owner), false);
  assert.equal(appAllows(actor("anon", null), owner), false);
});

test("a different signed-in user cannot access the row", () => {
  assert.equal(rlsAllows(actor("authenticated", other), owner), false);
  assert.equal(triggerAllows(actor("authenticated", other), owner), false);
});

test("the owner can access the row", () => {
  assert.equal(rlsAllows(actor("authenticated", owner), owner), true);
  assert.equal(triggerAllows(actor("authenticated", owner), owner), true);
});

test("service role is rejected by the trigger and the application guard", () => {
  assert.equal(rlsAllows(actor("service_role", owner), owner), false);
  assert.equal(triggerAllows(actor("service_role", null), owner), false);
  assert.equal(appAllows(actor("service_role", owner), owner), false);
});

test("ownership and session links cannot be retargeted", () => {
  assert.equal(ownershipCanChange(owner, owner), true);
  assert.equal(ownershipCanChange(owner, other), false);
  assert.equal(sessionCanChange(sessionA, sessionA), true);
  assert.equal(sessionCanChange(sessionA, sessionB), false);
  assert.equal(sessionCanChange(null, sessionA), false);
  assert.equal(sessionCanChange(sessionA, null), true);
});

test("a passage must belong to the same session as its source", () => {
  assert.equal(sameSessionReference(sessionA, sessionA), true);
  assert.equal(sameSessionReference(sessionA, sessionB), false);
});

test("an assessment can cite only a passage from its own session", () => {
  assert.equal(passageLinkIsValid(sessionA, sessionA, sessionA), true);
  assert.equal(passageLinkIsValid(sessionA, sessionB, sessionA), false);
  assert.equal(passageLinkIsValid(sessionA, sessionA, sessionB), false);
});

test("report items and draft headlines must use the parent session", () => {
  assert.equal(childBelongsToParent(sessionA, sessionA), true);
  assert.equal(childBelongsToParent(sessionA, sessionB), false);
});

test("evidence statuses cannot commit or remain after their last passage is removed", () => {
  for (const status of ["supported", "partially_supported", "contradicted", "outdated"] as const) {
    assert.equal(assessmentHasRequiredEvidence(status, 0), false);
    assert.equal(assessmentHasRequiredEvidence(status, 1), true);
  }
});

test("unverified assessments can exist with no passage", () => {
  assert.equal(assessmentHasRequiredEvidence("unverified", 0), true);
  assert.equal(assessmentHasRequiredEvidence("requires_human_confirmation", 0), true);
});

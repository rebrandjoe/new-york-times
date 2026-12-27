import assert from "node:assert/strict";
import { test } from "node:test";
import { handoffDecision, handoffExpiry, portalAuthorized, researchPortalAuthorized } from "./handoff.ts";

const now = "2026-12-27T12:00:00.000Z";
const record = {
  tokenHash: "abc",
  email: "mmwajoseph@gmail.com",
  websiteUserId: "website-1",
  expiresAt: "2026-12-27T12:01:00.000Z",
  usedAt: null,
};

test("only the configured administrator email is authorized", () => {
  assert.equal(portalAuthorized("mmwajoseph@gmail.com"), true);
  assert.equal(portalAuthorized(" MMWAJOSEPH@gmail.com "), true);
  assert.equal(portalAuthorized("someone@example.com"), false);
  assert.equal(portalAuthorized(null), false);
});

test("user_metadata is not accepted as administrator proof", () => {
  assert.equal(
    researchPortalAuthorized({
      email: "mmwajoseph@gmail.com",
      user_metadata: { portal_admin: true },
    }),
    false
  );
  assert.equal(
    researchPortalAuthorized({
      email: "mmwajoseph@gmail.com",
      app_metadata: { portal_admin: true },
    }),
    true
  );
});

test("a matching unused handoff is accepted once", () => {
  assert.equal(
    handoffDecision(record, { tokenHash: "abc", email: "mmwajoseph@gmail.com", websiteUserId: "website-1", now }),
    "ok"
  );
});

test("a reused handoff is rejected", () => {
  assert.equal(
    handoffDecision({ ...record, usedAt: now }, { tokenHash: "abc", email: record.email, websiteUserId: record.websiteUserId, now }),
    "reused"
  );
});

test("an expired handoff is rejected", () => {
  assert.equal(
    handoffDecision(record, { tokenHash: "abc", email: record.email, websiteUserId: record.websiteUserId, now: record.expiresAt }),
    "expired"
  );
});

test("a different website user cannot consume the handoff", () => {
  assert.equal(
    handoffDecision(record, { tokenHash: "abc", email: record.email, websiteUserId: "other", now }),
    "mismatch"
  );
});

test("handoff lifetime is one minute", () => {
  assert.equal(handoffExpiry(new Date(now)), "2026-12-27T12:01:00.000Z");
});

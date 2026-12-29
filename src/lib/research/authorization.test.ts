import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { researchAccess, researchApiStatus } from "./access-decision.ts";

const admin = {
  email: "mmwajoseph@gmail.com",
  app_metadata: { portal_admin: true },
};

test("no session is anonymous and returns 401", () => {
  assert.equal(researchAccess(null), "anonymous");
  assert.equal(researchAccess(undefined), "anonymous");
  assert.equal(researchApiStatus("anonymous"), 401);
});

test("invalid or incomplete user is forbidden", () => {
  assert.equal(researchAccess({}), "forbidden");
  assert.equal(researchAccess({ email: null, app_metadata: { portal_admin: true } }), "forbidden");
  assert.equal(researchAccess({ email: "", app_metadata: { portal_admin: true } }), "forbidden");
  assert.equal(researchApiStatus("forbidden"), 403);
});

test("incorrect email is forbidden even with portal_admin", () => {
  assert.equal(
    researchAccess({ email: "reader@example.com", app_metadata: { portal_admin: true } }),
    "forbidden"
  );
});

test("administrator email is normalized", () => {
  assert.equal(
    researchAccess({ email: "  MMWAJOSEPH@gmail.com  ", app_metadata: { portal_admin: true } }),
    "allowed"
  );
});

test("correct email without server-controlled portal_admin is forbidden", () => {
  assert.equal(researchAccess({ email: admin.email, app_metadata: {} }), "forbidden");
  assert.equal(researchAccess({ email: admin.email }), "forbidden");
  assert.equal(
    researchAccess({ email: admin.email, app_metadata: { portal_admin: false } }),
    "forbidden"
  );
  assert.equal(
    researchAccess({ email: admin.email, user_metadata: { portal_admin: true } }),
    "forbidden"
  );
});

test("correct email with app_metadata portal_admin is allowed and returns 200", () => {
  assert.equal(researchAccess(admin), "allowed");
  assert.equal(researchApiStatus("allowed"), 200);
});

test("registration is closed and every research API authorizes first", () => {
  const page = readFileSync(new URL("../../app/research/sign-up/page.tsx", import.meta.url), "utf8");
  const action = readFileSync(new URL("./auth.ts", import.meta.url), "utf8");
  const screen = readFileSync(new URL("../../components/research/ResearchAuthScreen.tsx", import.meta.url), "utf8");
  const run = readFileSync(new URL("../../app/api/research/run/route.ts", import.meta.url), "utf8");
  const state = readFileSync(new URL("../../app/api/research/state/route.ts", import.meta.url), "utf8");
  const envCheck = readFileSync(new URL("../../app/api/research/env-check/route.ts", import.meta.url), "utf8");
  assert.match(page, /redirect\("\/research\/sign-in"\)/);
  assert.equal(action.includes(".auth.signUp"), false);
  assert.equal(screen.includes("Create an account"), false);
  for (const source of [run, state, envCheck]) {
    assert.match(source, /authorizeResearchApi\(\)/);
    assert.ok(source.indexOf("if (!auth.ok) return auth.response") < source.indexOf("Response.json"));
  }
  assert.equal(envCheck.includes("projectRef"), false);
  assert.equal(envCheck.includes("serviceRole"), false);
});
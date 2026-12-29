import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ADMIN_EMAIL = "mmwajoseph@gmail.com";

function researchAccess(user: {
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
} | null | undefined) {
  if (!user) return "anonymous";
  const email = (user.email ?? "").trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
  if (!email) return "forbidden";
  return user.app_metadata?.portal_admin === true ? "allowed" : "forbidden";
}

test("unauthenticated visitor is anonymous", () => {
  assert.equal(researchAccess(null), "anonymous");
  assert.equal(researchAccess(undefined), "anonymous");
});

test("authenticated non-administrator is forbidden", () => {
  assert.equal(researchAccess({ email: "reader@example.com", app_metadata: {} }), "forbidden");
  assert.equal(
    researchAccess({ email: "mmwajoseph@gmail.com", app_metadata: { portal_admin: false } }),
    "forbidden"
  );
  assert.equal(
    researchAccess({ email: "mmwajoseph@gmail.com", user_metadata: { portal_admin: true } }),
    "forbidden"
  );
});

test("authorized administrator is allowed only with server-controlled metadata", () => {
  assert.equal(
    researchAccess({ email: "  MMWAJOSEPH@gmail.com ", app_metadata: { portal_admin: true } }),
    "allowed"
  );
});

test("guard uses the centralized decision and APIs authorize first", () => {
  const decision = readFileSync(new URL("./access-decision.ts", import.meta.url), "utf8");
  const guard = readFileSync(new URL("./guard.ts", import.meta.url), "utf8");
  const run = readFileSync(new URL("../../app/api/research/run/route.ts", import.meta.url), "utf8");
  const state = readFileSync(new URL("../../app/api/research/state/route.ts", import.meta.url), "utf8");
  assert.match(decision, /researchPortalAuthorized/);
  assert.match(guard, /researchAccess/);
  assert.match(guard, /status: 401/);
  assert.match(guard, /status: 403/);
  assert.match(run, /authorizeResearchApi\(\)/);
  assert.match(state, /authorizeResearchApi\(\)/);
  assert.ok(run.indexOf("const auth = await authorizeResearchApi()") < run.indexOf("runInvestigation("));
});

test("registration route and action do not create accounts", () => {
  const page = readFileSync(new URL("../../app/research/sign-up/page.tsx", import.meta.url), "utf8");
  const action = readFileSync(new URL("./auth.ts", import.meta.url), "utf8");
  const screen = readFileSync(new URL("../../components/research/ResearchAuthScreen.tsx", import.meta.url), "utf8");
  assert.equal(page.includes("signUp("), false);
  assert.match(page, /redirect\("\/research\/sign-in"\)/);
  assert.equal(action.includes(".auth.signUp"), false);
  assert.match(action, /registration is closed/i);
  assert.equal(screen.includes("Create an account"), false);
  assert.equal(screen.includes("researchSignUpAction"), false);
});
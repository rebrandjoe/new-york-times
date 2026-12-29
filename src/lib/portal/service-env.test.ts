import assert from "node:assert/strict";
import test from "node:test";
import { inspectResearchServiceEnv, researchServiceMessage, serviceAuthFailureMessage } from "./service-env.ts";

const URL = "https://gvnzclkohtdsmvnxlndk.supabase.co";

function jwt(ref = "gvnzclkohtdsmvnxlndk", role = "service_role") {
  const payload = Buffer.from(JSON.stringify({ role, ref })).toString("base64url");
  return `eyJhbGciOiJIUzI1NiJ9.${payload}.signature`;
}

const ready = {
  NEXT_PUBLIC_RESEARCH_SUPABASE_URL: URL,
  NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY: "publishable-key",
  RESEARCH_SUPABASE_SERVICE_ROLE_KEY: jwt(),
};

test("the three research variables are accepted without revealing the key", () => {
  const status = inspectResearchServiceEnv(ready);
  assert.deepEqual(status, { ok: true });
  assert.equal(JSON.stringify(status).includes("signature"), false);
});

test("a missing research service key is absent even if the website key exists", () => {
  const status = inspectResearchServiceEnv({
    ...ready,
    RESEARCH_SUPABASE_SERVICE_ROLE_KEY: "  ",
    SUPABASE_SERVICE_ROLE_KEY: jwt(),
  });
  assert.deepEqual(status, { ok: false, code: "absent" });
});

test("the live website project is rejected for both the URL and the key", () => {
  const url = inspectResearchServiceEnv({
    ...ready,
    NEXT_PUBLIC_RESEARCH_SUPABASE_URL: "https://uhkmgirkogzmnkkidcgm.supabase.co",
  });
  assert.deepEqual(url, { ok: false, code: "url-mismatch" });
  const key = inspectResearchServiceEnv({ ...ready, RESEARCH_SUPABASE_SERVICE_ROLE_KEY: jwt("uhkmgirkogzmnkkidcgm") });
  assert.deepEqual(key, { ok: false, code: "wrong-project" });
});

test("an anon credential is not treated as a service role", () => {
  const status = inspectResearchServiceEnv({
    ...ready,
    RESEARCH_SUPABASE_SERVICE_ROLE_KEY: jwt("gvnzclkohtdsmvnxlndk", "anon"),
  });
  assert.deepEqual(status, { ok: false, code: "wrong-role" });
});

test("a rejected credential is not described as a missing variable", () => {
  const message = serviceAuthFailureMessage({ status: 401, message: "Invalid API key" });
  assert.match(message, /rejected/);
  assert.equal(message.includes(jwt()), false);
  assert.equal(researchServiceMessage("absent").includes("eyJ"), false);
});

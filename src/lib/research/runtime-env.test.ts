import assert from "node:assert/strict";
import test from "node:test";
import { publicConfigMessage, readResearchPublicConfig } from "./runtime-env.ts";

const ready = {
  NEXT_PUBLIC_RESEARCH_SUPABASE_URL: "https://gvnzclkohtdsmvnxlndk.supabase.co",
  NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

test("the configured research URL and publishable key are accepted", () => {
  const config = readResearchPublicConfig(ready);
  assert.equal(config.ok, true);
  if (config.ok) assert.equal(config.projectRef, "gvnzclkohtdsmvnxlndk");
});

test("a missing publishable key is not reported as a missing service role", () => {
  const config = readResearchPublicConfig({ NEXT_PUBLIC_RESEARCH_SUPABASE_URL: ready.NEXT_PUBLIC_RESEARCH_SUPABASE_URL });
  assert.deepEqual(config, { ok: false, code: "publishable-absent" });
  assert.match(publicConfigMessage("publishable-absent"), /PUBLISHABLE_KEY/);
});

test("the live website project is rejected", () => {
  const config = readResearchPublicConfig({
    NEXT_PUBLIC_RESEARCH_SUPABASE_URL: "https://uhkmgirkogzmnkkidcgm.supabase.co",
    NEXT_PUBLIC_RESEARCH_SUPABASE_PUBLISHABLE_KEY: "key",
  });
  assert.equal(config.ok, false);
  if (!config.ok) assert.equal(config.code, "url-live-project");
});

test("a production deployment is named in the message", () => {
  assert.match(publicConfigMessage("url-absent", "production"), /production deployment/);
});

test("a non-public server alias is accepted", () => {
  const config = readResearchPublicConfig({
    RESEARCH_SUPABASE_URL: ready.NEXT_PUBLIC_RESEARCH_SUPABASE_URL,
    RESEARCH_SUPABASE_PUBLISHABLE_KEY: "server-key",
  });
  assert.equal(config.ok, true);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  isResearchAuthCookie,
  LIVE_SUPABASE_PROJECT_REF,
  researchAuthStorageKey,
  researchProjectRef,
} from "./cookies.ts";
import { isResearchPath, researchDestination, researchSignInPath } from "./destination.ts";

const researchRef = "gvnzclkohtdsmvnxlndk";

test("research project ref rejects the live website project", () => {
  assert.equal(researchProjectRef("https://gvnzclkohtdsmvnxlndk.supabase.co"), researchRef);
  assert.equal(researchProjectRef("https://uhkmgirkogzmnkkidcgm.supabase.co"), null);
  assert.equal(researchProjectRef(""), null);
  assert.equal(researchProjectRef("not a url"), null);
});

test("research cookies do not match the live website auth cookie", () => {
  const live = `sb-${LIVE_SUPABASE_PROJECT_REF}-auth-token`;
  const research = researchAuthStorageKey(researchRef);
  assert.equal(isResearchAuthCookie(research, researchRef), true);
  assert.equal(isResearchAuthCookie(`${research}.0`, researchRef), true);
  assert.equal(isResearchAuthCookie(`${research}.1`, researchRef), true);
  assert.equal(isResearchAuthCookie(live, researchRef), false);
  assert.equal(isResearchAuthCookie(`${live}.0`, researchRef), false);
  assert.equal(isResearchAuthCookie(live, LIVE_SUPABASE_PROJECT_REF), false);
});

test("post-auth destinations stay inside the Research Desk", () => {
  assert.equal(researchDestination(null), "/research");
  assert.equal(researchDestination(""), "/research");
  assert.equal(researchDestination("/research"), "/research");
  assert.equal(researchDestination("/research/sessions/1"), "/research/sessions/1");
  assert.equal(researchDestination("/admin"), "/research");
  assert.equal(researchDestination("/"), "/research");
  assert.equal(researchDestination("//evil.example"), "/research");
  assert.equal(researchDestination("https://evil.example"), "/research");
  assert.equal(researchDestination("/research/sign-in"), "/research");
  assert.equal(researchDestination("/research/sign-up?redirectTo=/admin"), "/research");
});

test("unauthenticated research visitors are sent to the research sign-in page", () => {
  assert.equal(researchSignInPath("/research"), "/research/sign-in?redirectTo=%2Fresearch");
  assert.equal(researchSignInPath("/admin"), "/research/sign-in?redirectTo=%2Fresearch");
  assert.equal(isResearchPath("/research"), true);
  assert.equal(isResearchPath("/research/sign-in"), true);
  assert.equal(isResearchPath("/sign-in"), false);
});

test("research auth source never uses the website supabase client", () => {
  const root = new URL("../../", import.meta.url);
  const read = (path: string) => readFileSync(new URL(path, root), "utf8");
  const auth = read("lib/research/auth.ts");
  const session = read("lib/research/session.ts");
  const server = read("lib/research/supabase-server.ts");
  const proxy = read("proxy.ts");
  const signIn = read("app/research/sign-in/page.tsx");
  const desk = read("app/research/(protected)/page.tsx");

  for (const source of [auth, session, server, signIn, desk]) {
    assert.equal(source.includes("@/lib/supabase/server"), false);
    assert.equal(source.includes("@/lib/supabase/client"), false);
    assert.equal(source.includes("@/lib/actions/auth"), false);
    assert.equal(source.includes("@/lib/supabase/middleware"), false);
  }

  assert.match(auth, /createResearchClient/);
  assert.match(session, /NEXT_PUBLIC_RESEARCH_SUPABASE_URL/);
  assert.doesNotMatch(session, /@\/lib\/supabase\/middleware/);
  assert.match(proxy, /isResearchPath/);
  assert.match(proxy, /updateResearchSession/);
  assert.match(proxy, /return updateSession\(request\)/);
  assert.match(signIn, /createResearchClient/);
  assert.match(read("lib/research/guard.ts"), /researchSignInPath/);
  assert.doesNotMatch(read("lib/research/guard.ts"), /"\/sign-in/);
  assert.doesNotMatch(desk, /redirect\("\/sign-in/);
  assert.match(read("components/research/ResearchAuthScreen.tsx"), /redirectTo=/);
  assert.doesNotMatch(read("lib/actions/auth.ts"), /createResearchClient/);
  assert.match(read("lib/supabase/server.ts"), /NEXT_PUBLIC_SUPABASE_URL/);
  assert.doesNotMatch(read("lib/supabase/middleware.ts"), /NEXT_PUBLIC_RESEARCH_SUPABASE_URL/);
  assert.doesNotMatch(read("app/auth/callback/route.ts"), /createResearchClient/);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { adminSignInPath } from "../cms/admin-guard.ts";

test("the portal sign-in path returns to the portal, not website admin", () => {
  assert.equal(adminSignInPath("/admin-portal"), "/sign-in?redirectTo=%2Fadmin-portal");
  assert.notEqual(adminSignInPath("/admin-portal"), "/sign-in?redirectTo=/admin");
});

test("website admin keeps its own return path", () => {
  assert.equal(adminSignInPath("/admin"), "/sign-in?redirectTo=%2Fadmin");
});

test("portal redirects stay relative and never target josephmmwa.com", () => {
  const path = adminSignInPath("/admin-portal");
  assert.equal(path.startsWith("/"), true);
  assert.equal(path.includes("josephmmwa.com"), false);
  assert.equal(path.includes("://"), false);
});

test("an absolute return target is rejected", () => {
  assert.equal(adminSignInPath("https://josephmmwa.com/admin"), "/sign-in?redirectTo=%2Fadmin");
  assert.equal(adminSignInPath("//evil.example"), "/sign-in?redirectTo=%2Fadmin");
});

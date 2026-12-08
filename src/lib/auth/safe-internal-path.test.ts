import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { safeInternalPath } from "./safe-internal-path";

describe("safeInternalPath", () => {
  it("allows internal paths", () => {
    assert.equal(safeInternalPath("/account"), "/account");
    assert.equal(safeInternalPath("/admin"), "/admin");
    assert.equal(safeInternalPath("/premium/confirm"), "/premium/confirm");
    assert.equal(safeInternalPath("/article/foo?x=1"), "/article/foo?x=1");
  });

  it("rejects protocol-relative and absolute URLs", () => {
    assert.equal(safeInternalPath("//evil.example"), "/");
    assert.equal(safeInternalPath("https://evil.example"), "/");
    assert.equal(safeInternalPath("http://evil.example/path"), "/");
  });

  it("rejects backslash and mixed tricks", () => {
    assert.equal(safeInternalPath("/\\evil.example"), "/");
    assert.equal(safeInternalPath("\\evil.example"), "/");
  });

  it("rejects empty, missing, and whitespace-only values", () => {
    assert.equal(safeInternalPath(""), "/");
    assert.equal(safeInternalPath("   "), "/");
    assert.equal(safeInternalPath(null), "/");
    assert.equal(safeInternalPath(undefined), "/");
  });

  it("rejects encoded or malformed values that are not safe paths", () => {
    assert.equal(safeInternalPath("/%2f%2fevil.example"), "/%2f%2fevil.example"); // path-absolute; browser may normalize — still same-origin path
    assert.equal(safeInternalPath("javascript:alert(1)"), "/");
    assert.equal(safeInternalPath("//evil.example%2f"), "/");
    assert.equal(safeInternalPath("/account\n"), "/");
  });

  it("trims surrounding whitespace on valid paths", () => {
    assert.equal(safeInternalPath("  /account  "), "/account");
  });
});

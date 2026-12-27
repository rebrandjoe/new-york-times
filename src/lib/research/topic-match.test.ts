import assert from "node:assert/strict";
import { test } from "node:test";
import { resultsMatchMaterial } from "./topic-match.ts";

test("polio sources do not match an HIV topic", () => {
  assert.equal(
    resultsMatchMaterial(
      "hiv cases in kenya",
      "Global polio eradication initiative applauds WHO African region for wild polio-free certification"
    ),
    false
  );
});

test("polio sources match a polio topic", () => {
  assert.equal(
    resultsMatchMaterial(
      "global polio eradication in africa",
      "Global polio eradication initiative applauds WHO African region"
    ),
    true
  );
});

test("empty results are not treated as a match", () => {
  assert.equal(resultsMatchMaterial("antimicrobial resistance in kenya", ""), false);
});

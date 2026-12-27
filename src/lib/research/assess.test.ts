import assert from "node:assert/strict";
import { test } from "node:test";
import { assessClaim, claimSentences, coveragePercent, searchTerms } from "./assess.ts";

test("search terms skip common words", () => {
  const terms = searchTerms("Kenya malaria cases rose in Kenya after the rains");
  assert.equal(terms[0], "kenya");
  assert.equal(terms.includes("after"), false);
});

test("a claim without a matching passage is unverified", () => {
  const result = assessClaim("Malaria cases rose to 1200 in Kilifi.", ["A hospital opened in Nairobi."]);
  assert.equal(result.label, "UNVERIFIED");
  assert.equal(result.status, "unverified");
});

test("overlap without the figure is hold, not pass", () => {
  const result = assessClaim("Malaria cases rose to 1200 in Kilifi.", [
    "Kilifi reported a rise in malaria cases this month.",
  ]);
  assert.equal(result.label, "HOLD");
  assert.notEqual(result.status, "supported");
});

test("a repeated figure can pass", () => {
  const result = assessClaim("Malaria cases rose to 1200 in Kilifi.", [
    "The ministry said Kilifi recorded 1200 malaria cases.",
  ]);
  assert.equal(result.label, "PASS");
  assert.equal(result.status, "supported");
});

test("coverage is a share of assessed claims, not a truth probability", () => {
  assert.equal(coveragePercent(0, 0), 0);
  assert.equal(coveragePercent(4, 1), 25);
});

test("claim sentences prefer figures", () => {
  const text = "Officials met in Nairobi. Cases reached 40 in Mombasa according to the bulletin. Another meeting followed today.";
  const claims = claimSentences(text, 2);
  assert.match(claims[0], /40/);
});

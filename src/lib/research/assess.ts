export type ClaimLabel = "PASS" | "HOLD" | "UNVERIFIED";

const STOP = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "has", "were", "was",
  "are", "been", "into", "about", "their", "they", "will", "would", "which", "while",
  "after", "before", "than", "then", "also", "more", "most", "such", "only", "over",
  "under", "between", "among", "health", "people", "said", "says",
]);

export function searchTerms(text: string, limit = 8): string[] {
  const counts = new Map<string, number>();
  for (const word of text.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []) {
    if (STOP.has(word)) continue;
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word);
}

export function claimSentences(text: string, limit = 6): string[] {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 40 && sentence.length <= 400);
  const ranked = sentences.filter((sentence) => /\d/.test(sentence) || /announc|confirm|report|according/i.test(sentence));
  const chosen = (ranked.length > 0 ? ranked : sentences).slice(0, limit);
  return chosen;
}

/** PASS only when a retrieved passage repeats a figure from the claim. Overlap alone is HOLD. */
export function assessClaim(
  statement: string,
  passages: string[]
): { label: ClaimLabel; status: "supported" | "requires_human_confirmation" | "unverified"; rationale: string; passageIndex: number | null } {
  const figures = statement.match(/\d[\d,.]*/g) ?? [];
  let best = -1;
  let bestIndex: number | null = null;
  const claimTerms = new Set(searchTerms(statement, 12));
  passages.forEach((passage, index) => {
    const hay = passage.toLowerCase();
    let hits = 0;
    for (const term of claimTerms) {
      if (hay.includes(term)) hits += 1;
    }
    if (hits > best) {
      best = hits;
      bestIndex = index;
    }
  });

  if (bestIndex == null || best < 2) {
    return {
      label: "UNVERIFIED",
      status: "unverified",
      rationale: "No retrieved passage shares enough of this claim to assess it.",
      passageIndex: null,
    };
  }

  const passage = passages[bestIndex] ?? "";
  const figureFound = figures.some((figure) => passage.includes(figure));
  if (figureFound) {
    return {
      label: "PASS",
      status: "supported",
      rationale: "A retrieved passage contains a figure used in this claim. This is not a probability that the claim is true.",
      passageIndex: bestIndex,
    };
  }

  return {
    label: "HOLD",
    status: "requires_human_confirmation",
    rationale: "A retrieved passage overlaps this claim, but the figure was not found in that passage. A person still needs to check it.",
    passageIndex: bestIndex,
  };
}

export function coveragePercent(assessed: number, withPassage: number): number {
  if (assessed <= 0) return 0;
  return Math.round((withPassage / assessed) * 100);
}

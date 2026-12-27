const STOP = new Set([
  "the", "and", "for", "with", "from", "that", "this", "what", "when", "where",
  "about", "into", "over", "under", "after", "before", "report", "research",
]);

function terms(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP.has(word));
}

/** True when retrieved results still belong to the current material. */
export function resultsMatchMaterial(material: string, haystack: string) {
  const wanted = terms(material);
  if (wanted.length === 0) return haystack.trim().length === 0;
  const found = haystack.toLowerCase();
  return wanted.some((term) => found.includes(term));
}

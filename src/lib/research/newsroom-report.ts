export type ReportSource = { title: string; url: string | null; publishedAt?: string | null };

const LABEL = /^(PASS|HOLD|CONTRADICTION|UNVERIFIED|OUTDATED):\s*/i;

export function newsroomReport(input: {
  labels: string[];
  read: ReportSource[];
  unread: ReportSource[];
  notes: string;
  coverage: number;
}) {
  const known = input.labels.filter((line) => /^PASS:/i.test(line)).map((line) => `- ${line.replace(LABEL, "")}`);
  const unclear = input.labels
    .filter((line) => /^(HOLD|CONTRADICTION|UNVERIFIED|OUTDATED):/i.test(line))
    .map((line) => {
      const kind = line.slice(0, line.indexOf(":")).toUpperCase();
      const text = line.replace(LABEL, "");
      const lead = kind === "HOLD" ? "Not fully supported" : kind === "CONTRADICTION" ? "Conflicts with a retrieved source" : kind === "OUTDATED" ? "May have been superseded" : "Unverified";
      return `- ${lead}: ${text}`;
    });
  for (const source of input.unread) {
    unclear.push(`- Found but not read: ${source.title}${source.url ? ` — ${source.url}` : ""}`);
  }

  const note = input.notes.trim();
  const editorial = [
    "- Confirm anything still unclear with the institution that issued it before publication.",
    input.unread.length ? "- Ask for the original document where a page could not be opened." : "",
    note ? `- Assistant note to check against the sources, not to publish as fact:\n${note.slice(0, 700)}` : "",
  ].filter(Boolean);

  const sources = input.read.length
    ? input.read.map((source) => `- ${source.title}${source.publishedAt ? ` (${source.publishedAt.slice(0, 10)})` : ""}${source.url ? ` — ${source.url}` : ""}`)
    : ["- No original page was retrieved and read."];

  return [
    "Research report",
    "",
    "1. What we know",
    "",
    known.length ? known.join("\n") : "- Nothing in the supplied material was confirmed by a page that was opened.",
    "",
    "2. What remains unclear",
    "",
    unclear.length ? unclear.join("\n") : "- No conflicting or unsupported point was recorded from the pages that were opened.",
    "",
    "3. Editorial notes",
    "",
    editorial.join("\n"),
    "",
    "4. Sources",
    "",
    sources.join("\n"),
    "",
    `Evidence coverage: ${input.coverage}% of assessed sentences were linked to a retrieved passage.`,
  ].join("\n");
}

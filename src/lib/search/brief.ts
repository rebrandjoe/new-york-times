import { liveResearch, type LiveSource } from "@/lib/research/deepseek";

export type SearchBriefSource = {
  title: string;
  url: string;
  publisher: string;
  kind: LiveSource["kind"];
};

export type SearchBrief = {
  ok: boolean;
  incomplete: boolean;
  message: string;
  answer: string;
  sources: SearchBriefSource[];
};

const RULES = [
  "This is a public search brief for The Mmwa Health Network, not a published article and not medical advice.",
  "Use only the retrieved sources. Do not invent sources, quotations, dates, statistics or URLs.",
  "If a fact is not in the retrieved sources, mark it UNVERIFIED.",
  "Prefer official and peer-reviewed sources over commentary.",
  "Distinguish confirmed facts from preliminary findings and allegations.",
  "Do not give personal medical advice. Direct individual medical decisions to a qualified clinician.",
];

function publicMessage(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("api") || lower.includes("key") || lower.includes("configured") || lower.includes("vercel")) {
    return "Research Desk is not available for this search yet. No answer was generated.";
  }
  return message || "No verified sources were retrieved. No answer was generated.";
}

export async function searchBrief(query: string): Promise<SearchBrief> {
  const topic = query.replace(/\s+/g, " ").trim().slice(0, 180);
  const research = await liveResearch({
    material: topic,
    instructions: [
      `A reader searched The Mmwa Health Network for "${topic}" and no published article was found.`,
      "Prepare a short, source-based brief that answers the topic from retrieved pages only.",
      "Lead with what is confirmed. Then list what remains unverified.",
      "Cite only retrieved URLs.",
    ].join(" "),
    training: RULES,
  });

  const sources = research.sources
    .filter((source) => source.opened && source.url)
    .slice(0, 6)
    .map((source) => ({
      title: source.title,
      url: source.url,
      publisher: source.publisher,
      kind: source.kind,
    }));

  return {
    ok: research.ok && Boolean(research.analysis.trim()),
    incomplete: research.incomplete || !research.analysis.trim(),
    message: publicMessage(research.message),
    answer: research.analysis.trim(),
    sources,
  };
}

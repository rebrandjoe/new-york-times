const INSTRUCTION = /^(?:please\s+)?(?:verify|find|search|compare|identify|check|assess|investigate|explain|list|prepare|look|what|why|how|when|where|who)\b/i;

export type WorkspaceParts = {
  source: string;
  instructions: string;
};

function isInstruction(value: string) {
  const text = value.trim();
  return text.length > 0 && (text.endsWith("?") || INSTRUCTION.test(text));
}

/** Instructions can sit before, inside, or after the source, including long sentences. */
export function splitWorkspace(text: string): WorkspaceParts {
  const instructions: string[] = [];
  const source = text
    .split(/(\n+)/)
    .map((block) => {
      if (/^\n+$/.test(block)) return block;
      const kept: string[] = [];
      for (const sentence of block.split(/(?<=[.!?])\s+/)) {
        if (isInstruction(sentence)) instructions.push(sentence.trim());
        else if (sentence.trim()) kept.push(sentence.trim());
      }
      return kept.join(" ");
    })
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return { source, instructions: instructions.join("\n") };
}

export function editorText(material: string, instructions: string): string {
  const extra = instructions.trim();
  if (!extra || material.includes(extra)) return material;
  if (!material.trim()) return extra;
  return `${material.trim()}\n\n${extra}`;
}

export function retainedSource(previous: string, next: string) {
  return next.trim() ? next.trim() : previous.trim();
}

export type ResearchTurn = {
  id: string;
  at: string;
  instructions: string;
};

export function readTurns(note: string): ResearchTurn[] {
  if (!note) return [];
  try {
    const parsed = JSON.parse(note) as ResearchTurn[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((turn) => turn && typeof turn.instructions === "string" && turn.instructions.trim());
  } catch {
    return [];
  }
}

export function keepReplacedInstructions(turns: ResearchTurn[], previous: string, material: string, at = new Date().toISOString()): ResearchTurn[] {
  const prior = previous.trim();
  if (!prior || material.includes(prior) || turns.some((turn) => turn.instructions === prior)) return turns;
  return [...turns, { id: crypto.randomUUID(), at, instructions: prior }];
}

export function nextInstructionTurn(turns: ResearchTurn[], instructions: string, at = new Date().toISOString()): ResearchTurn[] {
  const seen = new Set(turns.flatMap((turn) => turn.instructions.split("\n").map((line) => line.trim()).filter(Boolean)));
  const fresh: string[] = [];
  for (const line of instructions.split("\n")) {
    const text = line.trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    fresh.push(text);
  }
  if (fresh.length === 0) return turns;
  return [...turns, { id: crypto.randomUUID(), at, instructions: fresh.join("\n") }];
}

export function composeEditor(input: { material: string; source: string; instructions: string; turns: ResearchTurn[] }) {
  const material = input.material.trim();
  const missing: string[] = [];
  const add = (value: string) => {
    const text = value.trim();
    if (!text || material.includes(text) || missing.includes(text)) return;
    missing.push(text);
  };
  add(input.source);
  for (const turn of input.turns) add(turn.instructions);
  add(input.instructions);
  if (missing.length === 0) return input.material;
  const source = input.source.trim();
  const head = missing[0] === source ? [source] : [];
  const rest = missing.filter((item) => item !== source);
  return [...head, ...rest, material].filter(Boolean).join("\n\n");
}

export type ActivityEvent = {
  id: string;
  label: string;
  status: "pending" | "running" | "completed" | "failed";
  detail: string;
  at: string;
};

export function readActivity(note: string): ActivityEvent[] {
  if (!note) return [];
  try {
    const parsed = JSON.parse(note) as {
      events?: ActivityEvent[];
      stages?: { id: string; label: string; status: string; detail: string; progress?: number }[];
    };
    if (Array.isArray(parsed.events) && parsed.events.length > 0) return parsed.events;
    return (parsed.stages ?? []).map((stage) => ({
      id: stage.id,
      label: stage.label,
      status: stage.status === "queued" ? "pending" : (stage.status as ActivityEvent["status"]),
      detail: stage.detail,
      at: "",
    }));
  } catch {
    return [];
  }
}

function utcDay(date: Date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function investigationGroup(updatedAt: string, now = new Date()): "Today" | "Yesterday" | "This week" | "Older" {
  const age = utcDay(now) - utcDay(new Date(updatedAt));
  const day = 24 * 60 * 60 * 1000;
  if (age <= 0) return "Today";
  if (age <= day) return "Yesterday";
  if (age <= 6 * day) return "This week";
  return "Older";
}

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

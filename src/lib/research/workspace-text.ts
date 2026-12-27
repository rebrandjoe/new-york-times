const INSTRUCTION = /^(verify|find|search|compare|identify|check|assess|investigate|explain|list|prepare|look|what|why|how|when|where|who)\b/i;

export type WorkspaceParts = {
  source: string;
  instructions: string;
};

/** Short questions and research requests are instructions. The rest stays source material. */
export function splitWorkspace(text: string): WorkspaceParts {
  const source: string[] = [];
  const instructions: string[] = [];
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    const instruction = trimmed.length > 0 && trimmed.length <= 280 && (trimmed.endsWith("?") || INSTRUCTION.test(trimmed));
    if (instruction) instructions.push(trimmed);
    else source.push(line);
  }
  return {
    source: source.join("\n").trim(),
    instructions: instructions.join("\n"),
  };
}

export function editorText(material: string, instructions: string): string {
  const extra = instructions.trim();
  if (!extra || material.includes(extra)) return material;
  if (!material.trim()) return extra;
  return `${material.trim()}\n\n${extra}`;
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

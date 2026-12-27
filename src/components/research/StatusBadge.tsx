type Tone = "ok" | "warn" | "bad" | "idle";

const LABEL = {
  ok: "Completed",
  warn: "Needs attention",
  bad: "Failed",
  idle: "Inactive",
} as const;

export function StatusBadge({
  tone,
  label,
}: {
  tone: Tone;
  label: string;
}) {
  return (
    <span className={`rd-status rd-status-${tone}`}>
      <span aria-hidden="true">{tone === "ok" ? "●" : tone === "warn" ? "▲" : tone === "bad" ? "■" : "○"}</span>
      <span>
        {LABEL[tone]}: {label}
      </span>
    </span>
  );
}

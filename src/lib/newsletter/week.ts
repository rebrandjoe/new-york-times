/** Africa/Nairobi is UTC+3 year-round (no DST). */
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000;

export type WeekWindow = {
  /** Monday 00:00:00 Nairobi as UTC ISO */
  start: Date;
  /** Exclusive end: next Monday 00:00:00 Nairobi */
  end: Date;
  /** Stable key e.g. 2026-W50 (ISO week of the Monday) */
  weekKey: string;
};

function nairobiParts(d: Date): { y: number; m: number; day: number; wd: number } {
  const shifted = new Date(d.getTime() + NAIROBI_OFFSET_MS);
  return {
    y: shifted.getUTCFullYear(),
    m: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    wd: shifted.getUTCDay(), // 0 Sun .. 6 Sat
  };
}

/** Monday 00:00 Nairobi containing or before `ref`. */
export function startOfNewsletterWeek(ref = new Date()): Date {
  const { y, m, day, wd } = nairobiParts(ref);
  // Days since Monday (Mon=0 … Sun=6)
  const daysFromMonday = (wd + 6) % 7;
  const mondayUtcMs =
    Date.UTC(y, m, day - daysFromMonday, 0, 0, 0, 0) - NAIROBI_OFFSET_MS;
  return new Date(mondayUtcMs);
}

/** The edition that closes on this Sunday 18:00 EAT covers Mon–Sun of that week. */
export function weekWindowForSend(ref = new Date()): WeekWindow {
  const start = startOfNewsletterWeek(ref);
  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
  const weekKey = formatWeekKey(start);
  return { start, end, weekKey };
}

function formatWeekKey(mondayUtc: Date): string {
  const shifted = new Date(mondayUtc.getTime() + NAIROBI_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  // ISO-like week number from Monday date
  const oneJan = new Date(Date.UTC(y, 0, 1));
  const dayOfYear =
    Math.floor((shifted.getTime() - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const week = Math.max(1, Math.ceil((dayOfYear + ((oneJan.getUTCDay() + 6) % 7)) / 7));
  return `${y}-W${String(week).padStart(2, "0")}`;
}

export function formatNairobiRange(start: Date, end: Date): string {
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  };
  const a = start.toLocaleDateString("en-GB", opts);
  const endInclusive = new Date(end.getTime() - 1);
  const b = endInclusive.toLocaleDateString("en-GB", opts);
  return `${a} – ${b}`;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { COUNTRIES } from "@/lib/countries";
import { primaryTopics } from "@/lib/nav";

const HISTORY_KEY = "mmwa-search-history";
const MAX_HISTORY = 20;

const SUGGESTIONS = [
  "HIV",
  "HIV & AIDS",
  "high blood pressure",
  "hypertension",
  "hepatitis",
  "heart disease",
  "human papillomavirus",
  "healthcare policy",
  "health financing",
  "Ebola",
  "malaria",
  "measles",
  "mpox",
  "cholera",
  "cancer",
  "COVID-19",
  "vaccines",
  "vaccination",
  "maternal health",
  "mental health",
  "diabetes",
  "tuberculosis",
  "TB",
  "polio",
  "dengue",
  "malnutrition",
  "nutrition",
  "public health",
  "Africa CDC",
  "WHO",
  "Kenya Ministry of Health",
  "universal health coverage",
  "medicine access",
  "antimicrobial resistance",
  "AMR",
  "maternal and child health",
  "telemedicine",
  "AI in healthcare",
  "measles cases in the USA",
  "flu season in the United States",
  "dengue outbreaks in Asia",
  "air pollution and health in India",
  "vaccine policy in Europe",
  "mpox cases in Europe",
  "cholera in Latin America",
  "mental health services in the UK",
  "cancer screening in Japan",
  "malaria in Southeast Asia",
  "HIV treatment in Brazil",
  "healthcare access in Canada",
  "maternal health in Pakistan",
  "polio vaccination in Afghanistan",
  "diabetes in the Middle East",
];

const PLACEHOLDER_HINTS = [
  { text: "measles cases in the USA", region: "americas" },
  { text: "flu season in the United States", region: "americas" },
  { text: "HIV treatment in Brazil", region: "americas" },
  { text: "cholera in Latin America", region: "americas" },
  { text: "mental health services in Canada", region: "americas" },
  { text: "dengue outbreaks in Asia", region: "asia" },
  { text: "air pollution and health in India", region: "asia" },
  { text: "cancer screening in Japan", region: "asia" },
  { text: "malaria in Southeast Asia", region: "asia" },
  { text: "maternal health in Pakistan", region: "asia" },
  { text: "polio vaccination in Afghanistan", region: "asia" },
  { text: "vaccine policy in Europe", region: "europe" },
  { text: "mpox cases in the United Kingdom", region: "europe" },
  { text: "diabetes care in the Middle East", region: "middle-east" },
  { text: "HIV treatment and prevention in Kenya", region: "africa" },
  { text: "malaria outbreaks across East Africa", region: "africa" },
  { text: "vaccine programmes in Nigeria", region: "africa" },
  { text: "maternal health services in Uganda", region: "africa" },
];

function nextHintIndex(current: number) {
  const currentRegion = PLACEHOLDER_HINTS[current]?.region;
  const pool = PLACEHOLDER_HINTS.map((_, index) => index).filter(
    (index) => index !== current && PLACEHOLDER_HINTS[index].region !== currentRegion
  );
  const choices = pool.length ? pool : PLACEHOLDER_HINTS.map((_, index) => index).filter((index) => index !== current);
  return choices[Math.floor(Math.random() * choices.length)] ?? 0;
}

const TOPIC_NAMES = primaryTopics.map((t) => t.name);

type Suggestion = { label: string; kind: "recent" | "topic" | "article" | "country" };

function loadHistory(): string[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function saveHistory(term: string) {
  const cleaned = term.trim();
  if (cleaned.length < 2) return;
  const next = [cleaned, ...loadHistory().filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(
    0,
    MAX_HISTORY
  );
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
}

function matches(label: string, query: string) {
  return label.toLowerCase().includes(query.toLowerCase());
}

export function SearchBox({
  initialQuery = "",
  compact = false,
  onSubmitted,
}: {
  initialQuery?: string;
  compact?: boolean;
  onSubmitted?: () => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [articles, setArticles] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [hintIndex, setHintIndex] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHistory(loadHistory());
    setHintIndex(Math.floor(Math.random() * PLACEHOLDER_HINTS.length));
  }, []);

  useEffect(() => {
    if (value.trim()) return;
    const id = window.setInterval(() => {
      setHintIndex((current) => nextHintIndex(current));
    }, 5500);
    return () => window.clearInterval(id);
  }, [value]);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 1) {
      setArticles([]);
      return;
    }
    const id = window.setTimeout(() => {
      fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`)
        .then((res) => res.json())
        .then((data: { titles?: string[] }) => setArticles(data.titles ?? []))
        .catch(() => setArticles([]));
    }, 180);
    return () => window.clearTimeout(id);
  }, [value]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const suggestions = useMemo(() => {
    const q = value.trim();
    if (!q) {
      return history.slice(0, 6).map((label) => ({ label, kind: "recent" as const }));
    }
    const recent = history.filter((item) => matches(item, q)).slice(0, 4).map((label) => ({
      label,
      kind: "recent" as const,
    }));
    const topics = [...SUGGESTIONS, ...TOPIC_NAMES]
      .filter((item) => matches(item, q))
      .filter((item, i, arr) => arr.findIndex((x) => x.toLowerCase() === item.toLowerCase()) === i)
      .slice(0, 6)
      .map((label) => ({ label, kind: "topic" as const }));
    const titles = articles
      .filter((title) => !topics.some((t) => t.label.toLowerCase() === title.toLowerCase()))
      .slice(0, 4)
      .map((label) => ({ label, kind: "article" as const }));
    const preferred = [...recent, ...topics, ...titles];
    const used = new Set(preferred.map((item) => item.label.toLowerCase()));
    const room = Math.max(0, 10 - preferred.length);
    const countries = COUNTRIES.filter((name) => matches(name, q) && !used.has(name.toLowerCase()))
      .slice(0, Math.min(2, room))
      .map((label) => ({ label, kind: "country" as const }));
    return [...preferred, ...countries].slice(0, 10);
  }, [value, history, articles]);

  useEffect(() => {
    setActive(0);
  }, [value]);

  function go(term: string) {
    const q = term.trim();
    if (q.length < 2) return;
    saveHistory(q);
    setHistory(loadHistory());
    setOpen(false);
    onSubmitted?.();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    go(value);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" && suggestions[active]) {
      e.preventDefault();
      go(suggestions[active].label);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const placeholder = value.trim() ? "" : `Try ${PLACEHOLDER_HINTS[hintIndex]?.text ?? PLACEHOLDER_HINTS[0].text}`;

  return (
    <div ref={boxRef} className="relative w-full">
      <form onSubmit={onSubmit} className={compact ? "flex gap-2" : "flex gap-3"}>
        <label htmlFor="search-q" className="sr-only">
          Search articles
        </label>
        <input
          id="search-q"
          type="search"
          name="q"
          value={value}
          autoComplete="off"
          minLength={2}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className={`focus-ring w-full border border-white/10 bg-charcoal-deep text-sm text-offwhite placeholder:text-gray-muted focus:border-accent ${
            compact ? "px-3 py-2" : "px-4 py-3"
          }`}
        />
        <button
          type="submit"
          className={`focus-ring shrink-0 bg-accent font-bold text-black transition-opacity hover:opacity-90 ${
            compact ? "px-4 py-2 text-xs" : "px-6 py-3 text-sm"
          }`}
        >
          Search
        </button>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full border border-white/10 bg-charcoal-deep shadow-xl">
          {suggestions.map((item, i) => (
            <li key={`${item.kind}-${item.label}`}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(item.label);
                }}
                className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm text-offwhite hover:bg-white/5 ${
                  i === active ? "bg-white/5" : ""
                }`}
              >
                <span className="min-w-0 truncate">{item.label}</span>
                <span className="shrink-0 text-[10px] uppercase tracking-wider text-gray-muted">
                  {item.kind === "recent"
                    ? "Recent"
                    : item.kind === "article"
                      ? "Article"
                      : item.kind === "country"
                        ? "Country"
                        : "Topic"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

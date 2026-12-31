"use client";

import { useEffect, useState } from "react";

type Source = {
  title: string;
  url: string;
  publisher: string;
  kind: string;
};

type Brief = {
  ok: boolean;
  incomplete: boolean;
  message: string;
  answer: string;
  sources: Source[];
};

export function SearchBrief({ query }: { query: string }) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setBrief(null);
    fetch(`/api/search/brief?q=${encodeURIComponent(query)}`)
      .then((res) => res.json())
      .then((data: Brief) => {
        if (!cancelled) setBrief(data);
      })
      .catch(() => {
        if (!cancelled) {
          setBrief({
            ok: false,
            incomplete: true,
            message: "Research Desk could not complete this search. No answer was invented.",
            answer: "",
            sources: [],
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  return (
    <section className="border border-white/10 bg-charcoal-deep p-5">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Research Desk</p>
      <h2 className="mt-2 font-serif text-2xl font-bold text-white">No article yet on this topic</h2>
      <p className="mt-2 text-sm text-gray-secondary-light">
        The Mmwa Health Network has not published a story matching &ldquo;{query}&rdquo;. Research Desk is checking official and independent sources.
      </p>

      {loading ? (
        <p className="mt-5 text-sm text-gray-muted">Searching WHO, Africa CDC, ministries and published research…</p>
      ) : brief?.ok && brief.answer ? (
        <>
          <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-offwhite">{brief.answer}</div>
          {brief.sources.length > 0 && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-muted">Sources retrieved</p>
              <ul className="mt-2 space-y-2">
                {brief.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-accent hover:underline"
                    >
                      {source.title}
                    </a>
                    <p className="text-xs text-gray-muted">
                      {source.publisher} · {source.kind.replace(/_/g, " ")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-5 text-xs leading-relaxed text-gray-muted">
            This brief follows Research Desk rules: only retrieved sources are used, unverified claims are labelled, and this is not medical advice or a published article.
          </p>
        </>
      ) : (
        <p className="mt-5 text-sm leading-relaxed text-gray-secondary-light">
          {brief?.message || "No verified sources were retrieved. No answer was generated."}
        </p>
      )}
    </section>
  );
}

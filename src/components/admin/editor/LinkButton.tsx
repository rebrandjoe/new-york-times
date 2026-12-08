"use client";

import { useEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { searchArticlesForLinking } from "@/lib/actions/admin-articles";

export function LinkButton({ editor, articleId }: { editor: Editor; articleId?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<{ id: string; title: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const active = editor.isActive("link") || open;

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Prefill link text from the current selection so external links keep readable words.
    const { from, to, empty } = editor.state.selection;
    if (!empty) {
      const selected = editor.state.doc.textBetween(from, to, " ").trim();
      if (selected) setLinkText(selected);
    }
  }, [open, editor]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const handle = setTimeout(async () => {
      const rows = await searchArticlesForLinking(query, articleId);
      if (!cancelled) {
        setResults(rows);
        setLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [query, articleId]);

  function applyLink(href: string, explicitLabel?: string) {
    setError(null);
    const chain = editor.chain().focus();
    const { from, to, empty } = editor.state.selection;
    const selectedText = empty ? "" : editor.state.doc.textBetween(from, to, " ").trim();
    const label = (explicitLabel ?? linkText).trim();

    // Preferred path: words already selected in the body → keep those words, attach href.
    if (!empty && selectedText) {
      chain.extendMarkRange("link").setLink({ href }).run();
      setOpen(false);
      setExternalUrl("");
      setLinkText("");
      setQuery("");
      return;
    }

    // Insert labelled link text (internal article picks pass title as explicitLabel).
    if (label && !/^https?:\/\//i.test(label)) {
      chain
        .insertContent({
          type: "text",
          text: label,
          marks: [{ type: "link", attrs: { href } }],
        })
        .run();
      setOpen(false);
      setExternalUrl("");
      setLinkText("");
      setQuery("");
      return;
    }

    setError("Select the words in the article to turn into a link, or type the link text below.");
  }

  function removeLink() {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setError(null);
        }}
        className={`rounded px-2 py-1 text-xs font-semibold ${
          active ? "bg-accent text-black" : "text-gray-secondary-light hover:text-white"
        }`}
        aria-label="Link"
        title="Link selected words"
      >
        Link
      </button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-80 border border-charcoal bg-charcoal-deep p-3 shadow-xl">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-muted">
            Link to one of your articles
          </p>
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value.trim()) setResults([]);
            }}
            placeholder="Search by title..."
            autoFocus
            className="focus-ring w-full border border-white/10 bg-black px-3 py-1.5 text-offwhite focus:border-accent"
          />
          {loading && <p className="mt-2 text-xs text-gray-muted">Searching...</p>}
          {!loading && results.length > 0 && (
            <ul className="mt-2 max-h-48 overflow-y-auto">
              {results.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => applyLink(`/article/${r.slug}`, r.title)}
                    className="block w-full px-2 py-1.5 text-left text-sm text-offwhite hover:bg-white/10"
                  >
                    {r.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!loading && query.trim() && results.length === 0 && (
            <p className="mt-2 text-xs text-gray-muted">No matching published articles.</p>
          )}

          <div className="my-3 h-px bg-charcoal" />

          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-muted">
            External link
          </p>
          <p className="mb-2 text-[11px] leading-snug text-gray-muted">
            Select the words in the article first (e.g. “a forecast published in The Lancet in
            2024”), then paste the URL. The words stay visible; the URL stays behind the link.
          </p>
          <label className="mb-1 block text-[11px] text-gray-muted">URL</label>
          <input
            type="text"
            value={externalUrl}
            onChange={(e) => setExternalUrl(e.target.value)}
            placeholder="https://..."
            className="focus-ring mb-2 w-full border border-white/10 bg-black px-3 py-1.5 text-sm text-offwhite focus:border-accent"
          />
          <label className="mb-1 block text-[11px] text-gray-muted">
            Link text (if nothing is selected)
          </label>
          <input
            type="text"
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            placeholder="e.g. a forecast published in The Lancet in 2024"
            className="focus-ring mb-2 w-full border border-white/10 bg-black px-3 py-1.5 text-sm text-offwhite focus:border-accent"
          />
          <button
            type="button"
            disabled={!externalUrl.trim()}
            onClick={() => applyLink(externalUrl.trim())}
            className="w-full border border-charcoal px-3 py-1.5 text-sm font-semibold text-offwhite hover:border-accent hover:text-accent disabled:opacity-40"
          >
            Add link
          </button>
          {error ? (
            <p className="mt-2 text-[11px] text-live-red" role="alert">
              {error}
            </p>
          ) : null}

          {editor.isActive("link") && (
            <button
              type="button"
              onClick={removeLink}
              className="mt-3 text-xs font-semibold text-gray-muted underline hover:text-accent"
            >
              Remove existing link
            </button>
          )}
        </div>
      )}
    </div>
  );
}

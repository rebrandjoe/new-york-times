"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArticleImage } from "@/components/ArticleImage";
import type { Article } from "@/lib/types";

const INTERVAL_MS = 5000;

/**
 * Top Stories — primary homepage interactivity.
 * Horizontal auto-swipe (right → left) of lead stories.
 */
export function LeadNews({ articles }: { articles: Article[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = articles.length;
  // Distinguish a tap (open article) from a horizontal swipe (scroll carousel).
  // Without this, many phones treat the first touch as "maybe scroll" and only
  // navigate on a second tap.
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const didDrag = useRef(false);

  const scrollToIndex = useCallback((i: number) => {
    const el = trackRef.current;
    if (!el) return;
    const child = el.children[i] as HTMLElement | undefined;
    if (!child) return;
    el.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
    setIndex(i);
  }, []);

  const onTrackPointerDown = useCallback((e: React.PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
    didDrag.current = false;
  }, []);

  const onTrackPointerMove = useCallback((e: React.PointerEvent) => {
    if (!pointerStart.current) return;
    const dx = Math.abs(e.clientX - pointerStart.current.x);
    const dy = Math.abs(e.clientY - pointerStart.current.y);
    if (dx > 8 || dy > 8) didDrag.current = true;
  }, []);

  const onCardClick = useCallback((e: React.MouseEvent) => {
    if (didDrag.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const id = window.setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % count;
        const el = trackRef.current;
        if (el) {
          const child = el.children[next] as HTMLElement | undefined;
          if (child) el.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
        }
        return next;
      });
    }, INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  return (
    <section
      aria-labelledby="lead-news-heading"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
      }}
    >
      <div className="mb-6 flex items-end justify-between gap-4 border-b border-charcoal pb-4">
        <h2
          id="lead-news-heading"
          className="font-serif text-3xl font-extrabold text-white sm:text-4xl"
        >
          Top Stories
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Previous story"
            onClick={() => scrollToIndex((index - 1 + count) % count)}
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-full border border-charcoal text-lg text-white transition-colors hover:border-accent hover:text-accent"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next story"
            onClick={() => scrollToIndex((index + 1) % count)}
            className="focus-ring flex h-9 w-9 items-center justify-center rounded-full border border-charcoal text-lg text-white transition-colors hover:border-accent hover:text-accent"
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="flex gap-5 overflow-x-auto scroll-smooth pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-6"
        style={{ scrollSnapType: "x mandatory", touchAction: "pan-x pan-y" }}
        onPointerDown={onTrackPointerDown}
        onPointerMove={onTrackPointerMove}
      >
        {articles.map((article, i) => (
          <Link
            key={article.id}
            href={`/article/${article.slug}`}
            prefetch
            className="focus-ring group w-[min(88vw,520px)] shrink-0 touch-manipulation sm:w-[min(70vw,480px)] lg:w-[560px]"
            style={{ scrollSnapAlign: "start" }}
            aria-current={i === index ? "true" : undefined}
            onClick={onCardClick}
            draggable={false}
          >
            <ArticleImage
              image={article.image}
              sizes="(min-width: 1024px) 560px, 88vw"
              priority={i === 0}
              className="aspect-[16/10] w-full rounded-sm"
            />
            {article.category?.name && (
              <span className="mt-3 block text-xs font-bold uppercase tracking-wider text-accent">
                {article.category.name}
              </span>
            )}
            <h3 className="mt-2 font-serif text-xl font-extrabold leading-snug text-white transition-colors group-hover:text-accent sm:text-2xl">
              {article.title}
            </h3>
            {article.dek && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-secondary-light sm:text-base">
                {article.dek}
              </p>
            )}
          </Link>
        ))}
      </div>

      {count > 1 && (
        <div className="mt-5 flex justify-center gap-2" role="tablist" aria-label="Top stories">
          {articles.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Go to story ${i + 1}`}
              onClick={() => scrollToIndex(i)}
              className={`h-2 w-2 rounded-full transition-colors ${
                i === index ? "bg-accent" : "bg-charcoal hover:bg-gray-muted"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

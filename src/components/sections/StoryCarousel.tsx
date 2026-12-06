"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArticleImage } from "@/components/ArticleImage";
import type { Article } from "@/lib/types";

const INTERVAL_MS = 4000;

/**
 * Horizontal story strip — auto-swipes left every few seconds.
 * Pauses on hover/focus; respects prefers-reduced-motion.
 */
export function StoryCarousel({
  articles,
  title = "More to read",
}: {
  articles: Article[];
  title?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = articles.length;
  // Tap vs swipe: first touch must open the article, not wait for a second tap.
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
    // Stop auto-swipe so it cannot fight the user's vertical page scroll.
    setPaused(true);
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
    // Phones: auto-swipe competes with vertical page scroll and feels laggy.
    if (typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches) {
      return;
    }

    const id = window.setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % count;
        const el = trackRef.current;
        if (el) {
          const child = el.children[next] as HTMLElement | undefined;
          if (child) {
            el.scrollTo({ left: child.offsetLeft, behavior: "smooth" });
          }
        }
        return next;
      });
    }, INTERVAL_MS);

    return () => window.clearInterval(id);
  }, [count, paused]);

  if (count === 0) return null;

  const headingId = `story-carousel-${title.replace(/\s+/g, "-").toLowerCase()}`;

  return (
    <section
      aria-labelledby={headingId}
      className="border-y border-charcoal bg-[#0a0a0a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setPaused(false);
      }}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2
            id={headingId}
            className="text-xs font-bold uppercase tracking-[0.18em] text-accent"
          >
            {title}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous stories"
              onClick={() => scrollToIndex((index - 1 + count) % count)}
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full border border-charcoal text-white transition-colors hover:border-accent hover:text-accent"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next stories"
              onClick={() => scrollToIndex((index + 1) % count)}
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full border border-charcoal text-white transition-colors hover:border-accent hover:text-accent"
            >
              ›
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto overscroll-x-contain pb-1 sm:scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ scrollSnapType: "x mandatory", overscrollBehaviorX: "contain" }}
          onPointerDown={onTrackPointerDown}
          onPointerMove={onTrackPointerMove}
        >
          {articles.map((article) => (
            <Link
              key={article.id}
              href={`/article/${article.slug}`}
              className="focus-ring group w-[min(72vw,260px)] shrink-0 touch-manipulation sm:w-[240px]"
              style={{ scrollSnapAlign: "start" }}
              onClick={onCardClick}
              draggable={false}
            >
              <ArticleImage
                image={article.image}
                sizes="240px"
                className="aspect-[16/10] w-full rounded-sm"
              />
              <div className="mt-2.5">
                {article.category?.name && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    {article.category.name}
                  </span>
                )}
                <h3 className="mt-1 font-sans text-sm font-bold leading-snug tracking-tight text-white transition-colors group-hover:text-accent sm:text-base">
                  {article.headline}
                </h3>
                <p className="mt-1 text-[11px] text-gray-muted">
                  {article.publication.date}
                  <span aria-hidden className="mx-1">
                    ·
                  </span>
                  {article.publication.readTime}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

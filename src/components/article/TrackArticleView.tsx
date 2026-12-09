"use client";

import { useEffect, useRef } from "react";

const STORAGE_KEY = "mmwa-visitor-id";

function getOrCreateVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
    const id = crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, id);
    return id;
  } catch {
    // Private mode / blocked storage — ephemeral id for this page only.
    return crypto.randomUUID();
  }
}

/**
 * Fires a single view beacon per article mount (guards React Strict Mode double-mount).
 * Does not block rendering or navigation.
 */
export function TrackArticleView({ articleId }: { articleId: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;

    const visitorId = getOrCreateVisitorId();

    // Prefer sendBeacon so navigation away still records the view.
    const payload = JSON.stringify({ articleId, visitorId });
    const url = "/api/views";

    try {
      if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const blob = new Blob([payload], { type: "application/json" });
        const ok = navigator.sendBeacon(url, blob);
        if (ok) return;
      }
    } catch {
      // fall through to fetch
    }

    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {
      /* non-blocking */
    });
  }, [articleId]);

  return null;
}

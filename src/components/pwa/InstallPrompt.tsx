"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons";

const DISMISS_KEY = "pwa-install-dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Fixed bottom install bar for The Mmwa Health Network PWA.
 * Shows site-wide (not only on article pages).
 * - Chrome/Edge: native install when beforeinstallprompt fires
 * - iOS: Add to Home Screen instructions
 * - Other: short fallback tip if the browser never exposes the install event
 */
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [ready, setReady] = useState(false);
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;

    if (isStandalone) {
      setHydrated(true);
      setDismissed(true);
      return;
    }

    setDismissed(window.localStorage.getItem(DISMISS_KEY) === "1");
    setIsIOS(/iPad|iPhone|iPod/.test(nav.userAgent) && !("MSStream" in window));
    setHydrated(true);

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setShowFallback(false);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setDismissed(true);
      window.localStorage.setItem(DISMISS_KEY, "1");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    // Delay so the bar does not cover first paint.
    const readyTimer = window.setTimeout(() => setReady(true), 1800);
    // If the browser never fires beforeinstallprompt, still offer a tip.
    const fallbackTimer = window.setTimeout(() => {
      setShowFallback((prev) => prev || true);
    }, 4500);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.clearTimeout(readyTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  function dismiss() {
    setDismissed(true);
    window.localStorage.setItem(DISMISS_KEY, "1");
  }

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    dismiss();
  }

  if (!hydrated || dismissed || !ready) return null;

  const canOffer = Boolean(deferredPrompt) || isIOS || showFallback;
  if (!canOffer) return null;

  const message = deferredPrompt
    ? "Install The Mmwa Health Network for faster access and offline reading."
    : isIOS
      ? "Add to Home Screen: tap Share, then Add to Home Screen."
      : "Install this site from your browser menu for a full-screen app experience.";

  return (
    <div
      role="status"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[45] border-t border-accent/25 bg-charcoal-deep/95 shadow-[0_-4px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
      style={{
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <p className="min-w-0 flex-1 text-[12px] leading-snug text-offwhite sm:text-sm">{message}</p>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {deferredPrompt && (
            <button
              type="button"
              onClick={install}
              className="focus-ring bg-accent px-3 py-1.5 text-xs font-bold text-black transition-opacity hover:opacity-90 sm:px-4 sm:py-2 sm:text-sm"
            >
              Install
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install prompt"
            className="focus-ring p-2 text-gray-secondary-light hover:text-white"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

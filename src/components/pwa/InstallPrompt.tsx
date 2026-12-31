"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons";

const DISMISS_KEY = "pwa-install-dismissed";
const SESSION_DISMISS_KEY = "pwa-install-dismissed-session";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isInstalled(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
}

/**
 * Bottom install bar: copy + Install (native browser prompt) + dismiss.
 * Shown when the browser offers beforeinstallprompt and the app is not installed.
 * After uninstall, the permanent dismiss flag is cleared so the bar returns automatically.
 */
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isInstalled()) {
      setHydrated(true);
      setDismissed(true);
      return;
    }

    // App is not installed. Clear any permanent flag left by a previous install
    // so the prompt can appear again after uninstall.
    window.localStorage.removeItem(DISMISS_KEY);
    setDismissed(window.sessionStorage.getItem(SESSION_DISMISS_KEY) === "1");
    setHydrated(true);

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setDismissed(true);
      window.sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    const readyTimer = window.setTimeout(() => setReady(true), 400);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.clearTimeout(readyTimer);
    };
  }, []);

  function dismiss() {
    setDismissed(true);
    // Session only — next visit after uninstall will offer install again.
    window.sessionStorage.setItem(SESSION_DISMISS_KEY, "1");
  }

  async function install() {
    if (!deferredPrompt || busy) return;
    setBusy(true);
    const event = deferredPrompt;
    setDeferredPrompt(null);
    try {
      await event.prompt();
      dismiss();
      void event.userChoice.catch(() => {});
    } catch {
      setBusy(false);
    }
  }

  if (!hydrated || dismissed || !ready || !deferredPrompt) return null;

  return (
    <div
      role="status"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[45] border-t border-accent/25 bg-charcoal-deep/95 shadow-[0_-4px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
      style={{
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3">
        <p className="min-w-0 flex-1 text-[12px] leading-snug text-offwhite sm:text-sm">
          Install The Mmwa Health Network app for full offline reading experience
        </p>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={install}
            disabled={busy}
            className="focus-ring bg-accent px-3 py-1.5 text-xs font-bold text-black transition-opacity hover:opacity-90 disabled:opacity-60 sm:px-4 sm:py-2 sm:text-sm"
          >
            Install
          </button>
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

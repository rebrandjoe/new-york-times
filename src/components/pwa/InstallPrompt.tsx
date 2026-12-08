"use client";

import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/icons";

const DISMISS_KEY = "pwa-install-dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * Fixed bottom install bar.
 * - When Chrome/Edge provides beforeinstallprompt, Install runs the native dialog.
 * - When that event is unavailable (iOS, Firefox, already-prompted Chrome), Install
 *   expands short device-specific instructions so the button never appears dead.
 */
export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [ready, setReady] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [busy, setBusy] = useState(false);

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
      // Native prompt is available — hide the fallback help panel.
      setShowHelp(false);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setDismissed(true);
      window.localStorage.setItem(DISMISS_KEY, "1");
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    const readyTimer = window.setTimeout(() => setReady(true), 1500);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.clearTimeout(readyTimer);
    };
  }, []);

  function dismiss() {
    setDismissed(true);
    window.localStorage.setItem(DISMISS_KEY, "1");
  }

  async function install() {
    if (busy) return;

    if (deferredPrompt) {
      setBusy(true);
      try {
        await deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        setDeferredPrompt(null);
        dismiss();
      } catch {
        // User closed the dialog or the browser rejected prompt() — show help.
        setShowHelp(true);
      } finally {
        setBusy(false);
      }
      return;
    }

    // No native install event: expand instructions instead of doing nothing.
    setShowHelp((prev) => !prev);
  }

  if (!hydrated || dismissed || !ready) return null;

  return (
    <div
      role="status"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-[45] border-t border-accent/25 bg-charcoal-deep/95 shadow-[0_-4px_24px_rgba(0,0,0,0.45)] backdrop-blur-md"
      style={{
        paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto max-w-3xl px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center gap-2 sm:gap-4">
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
              {busy ? "Opening…" : "Install"}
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

        {showHelp && !deferredPrompt && (
          <div className="mt-2 border-t border-charcoal pt-2 text-[11px] leading-relaxed text-gray-secondary-light sm:text-xs">
            {isIOS ? (
              <p>
                On iPhone or iPad: tap the <strong className="text-offwhite">Share</strong> button,
                then choose <strong className="text-offwhite">Add to Home Screen</strong>.
              </p>
            ) : (
              <p>
                Open your browser menu (⋮ or ⋯) and choose{" "}
                <strong className="text-offwhite">Install app</strong> or{" "}
                <strong className="text-offwhite">Add to Home screen</strong>. On Chrome desktop,
                look for the install icon in the address bar.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

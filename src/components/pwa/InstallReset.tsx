"use client";

import { useEffect } from "react";

const RESET_KEY = "pwa-sw-reset-v6";

/** One-time clear of the old worker that left Android on Installing. */
export function InstallReset() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (window.localStorage.getItem(RESET_KEY) === "1") return;

    void (async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      window.localStorage.setItem(RESET_KEY, "1");
      if (registrations.length > 0) window.location.reload();
    })();
  }, []);

  return null;
}

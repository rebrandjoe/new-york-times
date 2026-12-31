"use client";

import { useEffect } from "react";

const RESET_KEY = "pwa-sw-reset-v5";

/** Drop a stuck mobile install so Chrome can start a clean one. */
export function InstallReset() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (window.sessionStorage.getItem(RESET_KEY) === "1") return;

    void (async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        registration.waiting?.postMessage("SKIP_WAITING");
        if (registration.installing && !registration.active) {
          await registration.unregister();
        }
      }
      window.sessionStorage.setItem(RESET_KEY, "1");
    })();
  }, []);

  return null;
}

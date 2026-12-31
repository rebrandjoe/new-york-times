"use client";

import { useEffect } from "react";

const RESET_KEY = "pwa-sw-reset-v4";

/** Drop a stuck installing worker so Android Chrome can finish a new install. */
export function InstallReset() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (window.sessionStorage.getItem(RESET_KEY) === "1") return;

    void (async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      let cleared = false;
      for (const registration of registrations) {
        registration.waiting?.postMessage("SKIP_WAITING");
        if (registration.installing && !registration.active) {
          await registration.unregister();
          cleared = true;
        }
      }
      window.sessionStorage.setItem(RESET_KEY, "1");
      if (cleared) window.location.reload();
    })();
  }, []);

  return null;
}

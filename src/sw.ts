/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare const self: ServiceWorkerGlobalScope &
  SerwistGlobalConfig & {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  };

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher: ({ request }) => request.destination === "document",
      },
    ],
  },
});

serwist.addEventListeners();

type PushPayload = {
  title?: string;
  body?: string;
  url?: string;
  path?: string;
  image?: string | null;
  tag?: string;
};

/** Only allow same-origin paths so notification payloads cannot open arbitrary sites. */
function safeSameOriginPath(raw: string | undefined, fallback = "/"): string {
  if (!raw) return fallback;
  try {
    const base = self.location.origin;
    const resolved = new URL(raw, base);
    if (resolved.origin !== base) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}` || fallback;
  } catch {
    return fallback;
  }
}

// Push notifications: shows a system notification when this app's server
// sends one (a new article being published). Kept separate from Serwist's
// own event listeners above — Serwist doesn't handle push/notificationclick
// itself, so these are added directly on the service worker.
self.addEventListener("push", (event: PushEvent) => {
  if (!event.data) return;

  let payload: PushPayload = {};
  try {
    payload = event.data.json() as PushPayload;
  } catch {
    payload = { title: "The Mmwa Health Network", body: event.data.text() };
  }

  const title = (payload.title || "The Mmwa Health Network").trim() || "The Mmwa Health Network";
  const body = (payload.body || "New story published.").trim();
  const path = safeSameOriginPath(payload.path || payload.url, "/");
  const tag = payload.tag || "mmwa-news";

  const options: NotificationOptions = {
    body,
    icon: "/android-chrome-192x192.png",
    badge: "/favicon-32x32.png",
    tag,
    renotify: true,
    data: { path },
    // Action buttons are ignored on some platforms (notably many iOS versions).
    actions: [{ action: "open", title: "Read more" }],
  };

  // Rich image is best-effort; Android Chrome supports it, many desktop/iOS builds do not.
  if (payload.image && typeof payload.image === "string") {
    try {
      const img = new URL(payload.image, self.location.origin);
      if (img.protocol === "https:") {
        (options as NotificationOptions & { image?: string }).image = img.href;
      }
    } catch {
      /* skip invalid image */
    }
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event: NotificationEvent) => {
  event.notification.close();

  const data = (event.notification.data || {}) as { path?: string; url?: string };
  const path = safeSameOriginPath(data.path || data.url, "/");

  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of allClients) {
        try {
          const clientUrl = new URL(client.url);
          if (clientUrl.origin === self.location.origin && "focus" in client) {
            await client.focus();
            if ("navigate" in client) {
              await (client as WindowClient).navigate(path);
              return;
            }
          }
        } catch {
          /* try next client */
        }
      }
      await self.clients.openWindow(path);
    })()
  );
});

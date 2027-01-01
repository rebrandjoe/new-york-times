/// <reference lib="webworker" />
import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from "serwist";
import { Serwist, StaleWhileRevalidate } from "serwist";

declare const self: ServiceWorkerGlobalScope &
  SerwistGlobalConfig & {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  };

const PRIVATE_PREFIXES = [
  "/admin",
  "/account",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/api",
  "/research",
  "/preview",
  "/auth",
];

/**
 * Installed PWA opens must not wait for the network.
 * Return the last cached page immediately, then refresh it in the background.
 */
const pages: RuntimeCaching = {
  matcher: ({ request, url, sameOrigin }) =>
    sameOrigin &&
    request.mode === "navigate" &&
    !PRIVATE_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`)),
  handler: new StaleWhileRevalidate({
    cacheName: "pages",
  }),
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [pages, ...defaultCache],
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
  icon?: string | null;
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

function safeHttpsImage(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  try {
    const img = new URL(raw, self.location.origin);
    return img.protocol === "https:" ? img.href : undefined;
  } catch {
    return undefined;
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
  const preview = safeHttpsImage(payload.image);
  const icon = safeHttpsImage(payload.icon) || preview || "/android-chrome-192x192.png";

  const options: NotificationOptions & { image?: string } = {
    body,
    icon,
    badge: "/favicon-32x32.png",
    tag,
    renotify: true,
    data: { path },
    actions: [{ action: "open", title: "Read more" }],
  };

  if (preview) {
    options.image = preview;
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

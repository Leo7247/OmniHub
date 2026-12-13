/* =============================================================================
   OMNIHUB v4 — CROSS-OS BACKGROUND NOTIFICATION & PWA SERVICE WORKER
   Supports Windows, macOS, Linux, Android, and iOS 16.4+ / iPadOS 16.4+ PWAs
============================================================================= */
const CACHE_NAME = "omnihub-v4-shell";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(["./OmniHub_v4.html", "./omnihub_app.js"]).catch(() => {});
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* Network-first for same-origin app shell; pass through Firebase/CDN requests */
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

/* Receive background notification requests from foreground/background tabs */
self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (msg.type === "SHOW_NOTIFICATION" && msg.payload) {
    const p = msg.payload;
    const options = {
      body: p.body || "You have a new update on OmniHub.",
      icon: p.icon || undefined,
      badge: p.badge || p.icon || undefined,
      tag: p.tag || "omnihub-notification",
      renotify: true,
      silent: Boolean(p.silent),
      vibrate: [140, 60, 140],
      data: p.data || { url: "./OmniHub_v4.html" }
    };
    event.waitUntil(
      self.registration.showNotification(p.title || "OmniHub", options).catch(() => {})
    );
  }
});

/* Handle standard Web Push / FCM background payloads (iOS/iPadOS/macOS/Windows/Android) */
self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "You have a new message." };
  if (event.data) {
    try {
      payload = Object.assign(payload, event.data.json());
    } catch {
      payload.body = event.data.text();
    }
  }
  const title = payload.notification?.title || payload.title || "OmniHub";
  const body = payload.notification?.body || payload.body || "New activity on OmniHub";
  const icon = payload.notification?.icon || payload.icon || undefined;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: icon,
      tag: payload.tag || "omnihub-push",
      renotify: true,
      vibrate: [140, 60, 140],
      data: payload.data || { url: "./OmniHub_v4.html" }
    })
  );
});

/* Clicking any OS notification focuses OmniHub and deep-links to the exact DM/Channel/Tab */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || "./OmniHub_v4.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ("focus" in client) {
          client.focus();
          client.postMessage({ type: "NOTIFICATION_CLICK", data });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

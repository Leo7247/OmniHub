/* OmniHub Cross-OS Service Worker (iOS 16.4+ PWA, Android, macOS, Windows, Linux) */
const CACHE_NAME = "omnihub-pwa-v3";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first for HTML/API so live updates never get stale; cache fallback offline
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(event.request, clone)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

// Handle real Web Push events (when a VAPID push server is connected)
self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "You have a new notification", url: "./index.html", tag: "omnihub-push" };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = Object.assign(payload, parsed);
    }
  } catch (_) {
    if (event.data) payload.body = event.data.text();
  }
  event.waitUntil(showCrossOsNotification(payload));
});

// Handle direct notification triggers from open tabs / background listeners
self.addEventListener("message", (event) => {
  const msg = event.data || {};
  if (msg.type === "SHOW_NOTIFICATION") {
    event.waitUntil(showCrossOsNotification(msg.payload || {}));
  } else if (msg.type === "SET_BADGE") {
    if (self.navigator && typeof self.navigator.setAppBadge === "function") {
      const count = Number(msg.count || 0);
      if (count > 0) self.navigator.setAppBadge(count).catch(() => {});
      else if (typeof self.navigator.clearAppBadge === "function") self.navigator.clearAppBadge().catch(() => {});
    }
  } else if (msg.type === "PING") {
    if (event.source && event.source.postMessage) {
      event.source.postMessage({ type: "PONG", version: CACHE_NAME });
    }
  }
});

async function showCrossOsNotification(p) {
  const title = p.title || "OmniHub";
  const options = {
    body: p.body || "",
    icon: p.icon || "./icon-192.png",
    badge: "./icon-192.png",
    tag: p.tag || "omnihub-general",
    renotify: true,
    silent: !!p.silent,
    data: {
      url: p.url || "./index.html",
      route: p.route || null,
      dmId: p.dmId || null,
      serverId: p.serverId || null,
      channelId: p.channelId || null,
    },
  };
  // Note: vibrate/actions are ignored gracefully by iOS Safari; supported on Android/Desktop
  if (Array.isArray(p.vibrate)) options.vibrate = p.vibrate;
  if (p.badgeCount && self.navigator && typeof self.navigator.setAppBadge === "function") {
    self.navigator.setAppBadge(p.badgeCount).catch(() => {});
  }
  return self.registration.showNotification(title, options);
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || "./index.html";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.postMessage({ type: "NOTIFICATION_CLICKED", data });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

const CACHE_NAME = "omnihub-shell-v2";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./icon.svg",
  "./config.js",
  "./notifications.js",
  "./vip-shop.js",
  "./app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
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

// Network-first for app assets so GitHub Pages updates appear immediately
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

// Receive background notification requests from the OmniHub tab/PWA
self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SHOW_NOTIFICATION") {
    const p = msg.payload || {};
    event.waitUntil(
      self.registration.showNotification(p.title || "OmniHub", {
        body: p.body || "New activity on OmniHub",
        icon: p.icon || "./icon.svg",
        badge: "./icon.svg",
        tag: p.tag || "omnihub-alert",
        renotify: true,
        silent: Boolean(p.silent),
        vibrate: [120, 60, 120],
        data: p.data || { url: self.registration.scope }
      }).catch(() => {})
    );
  } else if (msg.type === "SET_BADGE" && "setAppBadge" in self.navigator) {
    event.waitUntil(self.navigator.setAppBadge(msg.count || 1).catch(() => {}));
  } else if (msg.type === "CLEAR_BADGE" && "clearAppBadge" in self.navigator) {
    event.waitUntil(self.navigator.clearAppBadge().catch(() => {}));
  }
});

// Ready for future Web Push / FCM server payloads when app is completely closed
self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "You have a new message." };
  if (event.data) {
    try { payload = event.data.json(); }
    catch { payload.body = event.data.text(); }
  }
  event.waitUntil(
    self.registration.showNotification(payload.title || "OmniHub", {
      body: payload.body || "New notification",
      icon: payload.icon || "./icon.svg",
      badge: "./icon.svg",
      tag: payload.tag || "omnihub-push",
      renotify: true,
      data: payload.data || { url: self.registration.scope }
    })
  );
});

// Focus existing window/PWA or open OmniHub and deep-link to the exact DM/channel
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || self.registration.scope;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.registration.scope)) {
          client.postMessage({ type: "NOTIFICATION_NAVIGATE", data });
          return client.focus();
        }
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});

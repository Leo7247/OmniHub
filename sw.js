/* ============================================================================
   OMNIHUB CROSS-OS BACKGROUND NOTIFICATION SERVICE WORKER
   Supports macOS, Windows, iOS 16.4+ (PWA), iPadOS 16.4+ (PWA), Android, Linux
============================================================================ */
const SW_VERSION = "omnihub-sw-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;

  if (msg.type === "SHOW_NOTIFICATION") {
    const p = msg.payload || {};
    const title = p.title || "OmniHub";
    const options = {
      body: p.body || "You have a new notification",
      icon: p.icon || "https://placehold.co/192x192/5865f2/ffffff.png?text=O",
      badge: "https://placehold.co/96x96/5865f2/ffffff.png?text=O",
      tag: p.tag || "omnihub-alert",
      renotify: true,
      silent: Boolean(p.silent),
      vibrate: p.silent ? [] : [120, 60, 120],
      data: p.data || {}
    };
    event.waitUntil(
      self.registration.showNotification(title, options).catch(() => {})
    );
  } else if (msg.type === "SET_BADGE") {
    const count = Number(msg.count) || 0;
    if ("setAppBadge" in self.navigator) {
      event.waitUntil(
        (count > 0 ? self.navigator.setAppBadge(count) : self.navigator.clearAppBadge()).catch(() => {})
      );
    }
  }
});

/* Standard Web Push / FCM Background Receiver (Works even when app is closed) */
self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "New activity on OmniHub" };
  try {
    if (event.data) {
      const parsed = event.data.json();
      payload = parsed.notification || parsed;
    }
  } catch {
    try { payload.body = event.data.text(); } catch {}
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "OmniHub", {
      body: payload.body || "New activity on OmniHub",
      icon: payload.icon || "https://placehold.co/192x192/5865f2/ffffff.png?text=O",
      badge: "https://placehold.co/96x96/5865f2/ffffff.png?text=O",
      tag: payload.tag || "omnihub-push",
      renotify: true,
      vibrate: [120, 60, 120],
      data: payload.data || {}
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const navData = event.notification.data || {};

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          client.postMessage({ type: "NOTIFICATION_CLICK", payload: navData });
          return;
        }
      }
      if (self.clients.openWindow) {
        const targetUrl = navData.hash ? `./OmniHub_4.html${navData.hash}` : "./OmniHub_4.html";
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

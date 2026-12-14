/* =============================================================================
   OmniHub Cross-OS Service Worker (iOS/iPadOS 16.4+ PWA, macOS, Windows, Android)
   Handles: OS Notifications, Click Routing, App Badges, Inbox Log, Offline Outbox
============================================================================= */
const SW_VERSION = "omnihub-sw-v3";
const DB_NAME = "omnihub_sw_store";
const DB_VERSION = 1;

const DEFAULT_ICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 192 192'><rect width='192' height='192' rx='44' fill='#5865f2'/><text x='96' y='132' text-anchor='middle' font-size='112' font-family='Inter,Arial,sans-serif' font-weight='700' fill='#ffffff'>O</text></svg>"
  );

/* ---------------- IndexedDB Persistence Helper ---------------- */
function openStoreDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function kvGet(key, fallback) {
  try {
    const db = await openStoreDb();
    return await new Promise((resolve) => {
      const tx = db.transaction("kv", "readonly");
      const r = tx.objectStore("kv").get(key);
      r.onsuccess = () => resolve(r.result !== undefined ? r.result : fallback);
      r.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

async function kvSet(key, val) {
  try {
    const db = await openStoreDb();
    return await new Promise((resolve) => {
      const tx = db.transaction("kv", "readwrite");
      tx.objectStore("kv").put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function broadcastToClients(msg) {
  const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of list) {
    try { client.postMessage(msg); } catch {}
  }
}

/* ---------------- Lifecycle ---------------- */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

/* ---------------- Core Notification Dispatcher ---------------- */
async function dispatchOsNotification(payload = {}) {
  const mutedUntil = Number(await kvGet("mutedUntil", 0)) || 0;
  const now = Date.now();
  const isMuted = mutedUntil > now && !payload.force;

  // Always record in persistent Inbox Log
  const inbox = (await kvGet("inbox", [])) || [];
  const logEntry = {
    id: "n_" + now + "_" + Math.random().toString(36).slice(2, 6),
    title: String(payload.title || "OmniHub"),
    body: String(payload.body || "New notification"),
    icon: payload.icon || DEFAULT_ICON,
    tag: payload.tag || "omnihub-alert",
    route: payload.route || null,
    read: false,
    createdAt: now
  };
  inbox.unshift(logEntry);
  if (inbox.length > 80) inbox.length = 80;
  await kvSet("inbox", inbox);
  await broadcastToClients({ type: "INBOX_UPDATED" });

  // Update Home Screen / Dock App Badge when supported (iOS 16.4+, macOS, Windows, Android)
  const unreadCount = Math.max(Number(payload.badgeCount) || 0, inbox.filter((x) => !x.read).length);
  if (self.navigator && typeof self.navigator.setAppBadge === "function") {
    self.navigator.setAppBadge(unreadCount).catch(() => {});
  }

  if (isMuted) return { ok: true, muted: true };

  // Build OS-safe options (iOS Safari rejects unknown/malformed properties if not guarded)
  const options = {
    body: logEntry.body,
    icon: logEntry.icon || DEFAULT_ICON,
    badge: DEFAULT_ICON,
    tag: logEntry.tag,
    renotify: true,
    silent: Boolean(payload.silent),
    data: {
      url: payload.url || "./index.html",
      route: payload.route || null,
      logId: logEntry.id
    }
  };

  // Vibration is supported on Android; harmlessly ignored on desktop/iOS
  try { options.vibrate = [120, 60, 120]; } catch {}

  try {
    await self.registration.showNotification(logEntry.title, options);
    return { ok: true, shown: true };
  } catch (err) {
    // Minimal fallback payload for strict iOS/Safari builds
    try {
      await self.registration.showNotification(logEntry.title, {
        body: logEntry.body,
        tag: logEntry.tag,
        data: options.data
      });
      return { ok: true, shown: true, minimal: true };
    } catch (err2) {
      return { ok: false, error: String(err2?.message || err?.message || err2) };
    }
  }
}

/* ---------------- Push Event (Ready for Future FCM / Web Push) ---------------- */
self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "You have a new message!" };
  if (event.data) {
    try { payload = { ...payload, ...event.data.json() }; }
    catch { payload.body = event.data.text(); }
  }
  event.waitUntil(dispatchOsNotification(payload));
});

/* ---------------- Notification Click → Focus App & Deep-Link ---------------- */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  event.waitUntil((async () => {
    if (data.logId) {
      const inbox = (await kvGet("inbox", [])) || [];
      const item = inbox.find((x) => x.id === data.logId);
      if (item) {
        item.read = true;
        await kvSet("inbox", inbox);
        await broadcastToClients({ type: "INBOX_UPDATED" });
      }
    }

    const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of clientList) {
      if ("focus" in client) {
        await client.focus();
        if (data.route) client.postMessage({ type: "NAVIGATE_TO", route: data.route });
        return;
      }
    }

    if (self.clients.openWindow) {
      const targetUrl = data.url || "./index.html";
      const opened = await self.clients.openWindow(targetUrl);
      if (opened && data.route) {
        setTimeout(() => {
          try { opened.postMessage({ type: "NAVIGATE_TO", route: data.route }); } catch {}
        }, 1200);
      }
    }
  })());
});

/* ---------------- Background Sync for Offline Outbox ---------------- */
self.addEventListener("sync", (event) => {
  if (event.tag === "omnihub-flush-outbox") {
    event.waitUntil(broadcastToClients({ type: "FLUSH_OUTBOX_NOW" }));
  }
});

/* ---------------- MessageChannel RPC with App ---------------- */
self.addEventListener("message", (event) => {
  const msg = event.data || {};
  const replyPort = event.ports && event.ports[0];
  const reply = (data) => { if (replyPort) try { replyPort.postMessage(data); } catch {} };

  event.waitUntil((async () => {
    switch (msg.type) {
      case "PING": {
        reply({ ok: true, version: SW_VERSION });
        break;
      }
      case "SHOW_NOTIFICATION": {
        const res = await dispatchOsNotification(msg.payload || {});
        reply(res);
        break;
      }
      case "GET_MANAGER_STATE": {
        const inbox = (await kvGet("inbox", [])) || [];
        const outbox = (await kvGet("outbox", [])) || [];
        const mutedUntil = Number(await kvGet("mutedUntil", 0)) || 0;
        reply({ type: "MANAGER_STATE", inbox, outbox, mutedUntil, version: SW_VERSION });
        break;
      }
      case "MARK_INBOX_READ": {
        const inbox = (await kvGet("inbox", [])) || [];
        inbox.forEach((x) => { if (!msg.id || x.id === msg.id) x.read = true; });
        await kvSet("inbox", inbox);
        await broadcastToClients({ type: "INBOX_UPDATED" });
        reply({ ok: true });
        break;
      }
      case "CLEAR_INBOX_LOG": {
        await kvSet("inbox", []);
        await broadcastToClients({ type: "INBOX_CLEARED" });
        if (self.navigator && typeof self.navigator.clearAppBadge === "function") {
          self.navigator.clearAppBadge().catch(() => {});
        }
        reply({ ok: true });
        break;
      }
      case "SET_MUTE_UNTIL": {
        const until = Number(msg.until) || 0;
        await kvSet("mutedUntil", until);
        await broadcastToClients({ type: "MUTE_STATE_CHANGED", until });
        reply({ ok: true, until });
        break;
      }
      case "QUEUE_OUTBOX_MESSAGE": {
        const outbox = (await kvGet("outbox", [])) || [];
        outbox.push({
          id: "ob_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          ...(msg.entry || {}),
          createdAt: Date.now()
        });
        await kvSet("outbox", outbox);
        if (self.registration.sync) {
          self.registration.sync.register("omnihub-flush-outbox").catch(() => {});
        }
        await broadcastToClients({ type: "OUTBOX_UPDATED" });
        reply({ ok: true });
        break;
      }
      case "REMOVE_OUTBOX_MESSAGE": {
        let outbox = (await kvGet("outbox", [])) || [];
        outbox = outbox.filter((x) => x.id !== msg.id);
        await kvSet("outbox", outbox);
        await broadcastToClients({ type: "OUTBOX_UPDATED" });
        reply({ ok: true });
        break;
      }
      case "CLEAR_BADGE": {
        if (self.navigator && typeof self.navigator.clearAppBadge === "function") {
          self.navigator.clearAppBadge().catch(() => {});
        }
        reply({ ok: true });
        break;
      }
      default:
        reply({ ok: false });
    }
  })());
});

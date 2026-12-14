/* ============================================================================
   OMNIHUB SERVICE WORKER & CROSS-OS MESSAGE MANAGEMENT ENGINE (sw.js)
   Works on GitHub Pages HTTPS for macOS, Windows, iOS/iPadOS 16.4+ PWA, Android
============================================================================ */
const SW_VERSION = "omnihub-sw-v2.0";
const DB_NAME = "omnihub_message_manager";
const DB_VERSION = 1;
const STORE_OUTBOX = "outbox";
const STORE_INBOX = "inbox_log";
const STORE_META = "meta";

const DEFAULT_ICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192"><rect width="192" height="192" rx="44" fill="#5865f2"/><text x="96" y="130" text-anchor="middle" font-size="108" font-family="Inter,Arial,sans-serif" font-weight="700" fill="#ffffff">O</text></svg>'
  );

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

/* ---------------- IndexedDB Helpers ---------------- */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_OUTBOX)) {
        db.createObjectStore(STORE_OUTBOX, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_INBOX)) {
        db.createObjectStore(STORE_INBOX, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbPut(storeName, value) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(value);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

async function dbDelete(storeName, key) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

async function dbClear(storeName) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

async function dbGetAll(storeName) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

async function dbGet(storeName, key) {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function trimInboxLog() {
  const all = await dbGetAll(STORE_INBOX);
  if (all.length <= 80) return;
  all.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const excess = all.slice(0, all.length - 80);
  for (const item of excess) {
    await dbDelete(STORE_INBOX, item.id);
  }
}

async function broadcastToClients(payload, excludeId = null) {
  const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const client of list) {
    if (excludeId && client.id === excludeId) continue;
    try {
      client.postMessage(payload);
    } catch {}
  }
}

async function setAppBadgeSafe(count) {
  try {
    if (self.navigator && typeof self.navigator.setAppBadge === "function") {
      if (count > 0) await self.navigator.setAppBadge(count);
      else if (typeof self.navigator.clearAppBadge === "function") await self.navigator.clearAppBadge();
    }
  } catch {}
}

/* ---------------- Cross-OS Notification Dispatcher ---------------- */
async function dispatchOsNotification(payload = {}) {
  const now = Date.now();
  const muteMeta = await dbGet(STORE_META, "mutedUntil");
  const mutedUntil = muteMeta && typeof muteMeta.value === "number" ? muteMeta.value : 0;

  // Always record in persistent Notification Inbox Log
  const logItem = {
    id: payload.id || "n_" + now + "_" + Math.random().toString(36).slice(2, 7),
    title: payload.title || "OmniHub",
    body: payload.body || "New message received",
    icon: payload.icon || DEFAULT_ICON,
    tag: payload.tag || "omnihub-msg",
    route: payload.route || null,
    priority: payload.priority || "normal",
    read: false,
    createdAt: now
  };
  await dbPut(STORE_INBOX, logItem);
  await trimInboxLog();
  await broadcastToClients({ type: "INBOX_UPDATED", item: logItem });

  if (!payload.force && mutedUntil > now) {
    return;
  }

  const options = {
    body: logItem.body,
    icon: logItem.icon || DEFAULT_ICON,
    badge: DEFAULT_ICON,
    tag: logItem.tag,
    renotify: true,
    silent: Boolean(payload.silent),
    vibrate: [140, 60, 140],
    timestamp: now,
    data: {
      route: logItem.route,
      logId: logItem.id,
      url: payload.url || "./"
    }
  };

  // Notification action buttons (gracefully ignored on OSes that omit actions)
  try {
    options.actions = [
      { action: "open", title: "Open" },
      { action: "mute1h", title: "Snooze 1h" }
    ];
  } catch {}

  try {
    await self.registration.showNotification(logItem.title, options);
  } catch {
    // Minimal fallback for stricter Safari/iOS/Firefox builds
    try {
      await self.registration.showNotification(logItem.title, {
        body: logItem.body,
        icon: DEFAULT_ICON,
        tag: logItem.tag,
        data: options.data
      });
    } catch {}
  }

  if (typeof payload.badgeCount === "number") {
    await setAppBadgeSafe(payload.badgeCount);
  }
}

/* ---------------- Client <-> Service Worker Message Bus ---------------- */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];

  const reply = (res) => {
    if (port) {
      try { port.postMessage(res); } catch {}
    } else if (event.source) {
      try { event.source.postMessage(res); } catch {}
    }
  };

  event.waitUntil(
    (async () => {
      switch (data.type) {
        case "PING":
          reply({ type: "PONG", version: SW_VERSION });
          break;

        case "SHOW_NOTIFICATION":
          await dispatchOsNotification(data.payload || {});
          reply({ ok: true });
          break;

        case "SET_BADGE":
          await setAppBadgeSafe(Number(data.count) || 0);
          reply({ ok: true });
          break;

        case "CLEAR_BADGE":
          await setAppBadgeSafe(0);
          reply({ ok: true });
          break;

        case "SET_MUTE_UNTIL":
          await dbPut(STORE_META, { key: "mutedUntil", value: Number(data.until) || 0 });
          await broadcastToClients({ type: "MUTE_STATE_CHANGED", until: Number(data.until) || 0 });
          reply({ ok: true });
          break;

        case "GET_MANAGER_STATE": {
          const [inbox, outbox, muteMeta] = await Promise.all([
            dbGetAll(STORE_INBOX),
            dbGetAll(STORE_OUTBOX),
            dbGet(STORE_META, "mutedUntil")
          ]);
          inbox.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          outbox.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
          reply({
            type: "MANAGER_STATE",
            inbox,
            outbox,
            mutedUntil: muteMeta ? muteMeta.value : 0
          });
          break;
        }

        case "MARK_INBOX_READ": {
          const inbox = await dbGetAll(STORE_INBOX);
          for (const item of inbox) {
            if (!data.id || item.id === data.id) {
              item.read = true;
              await dbPut(STORE_INBOX, item);
            }
          }
          await setAppBadgeSafe(0);
          await broadcastToClients({ type: "INBOX_CLEARED" });
          reply({ ok: true });
          break;
        }

        case "CLEAR_INBOX_LOG":
          await dbClear(STORE_INBOX);
          await setAppBadgeSafe(0);
          await broadcastToClients({ type: "INBOX_CLEARED" });
          reply({ ok: true });
          break;

        case "QUEUE_OUTBOX_MESSAGE": {
          const entry = {
            id: data.entry?.id || "ob_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            ...data.entry,
            createdAt: Date.now()
          };
          await dbPut(STORE_OUTBOX, entry);
          await broadcastToClients({ type: "OUTBOX_UPDATED" });
          if (self.registration.sync) {
            try { await self.registration.sync.register("omnihub-flush-outbox"); } catch {}
          }
          reply({ ok: true, entry });
          break;
        }

        case "REMOVE_OUTBOX_MESSAGE":
          if (data.id) await dbDelete(STORE_OUTBOX, data.id);
          await broadcastToClients({ type: "OUTBOX_UPDATED" });
          reply({ ok: true });
          break;

        case "SYNC_TABS":
          await broadcastToClients(data.payload || {}, event.source ? event.source.id : null);
          reply({ ok: true });
          break;
      }
    })()
  );
});

/* ---------------- OS Notification Click & Push Events ---------------- */
self.addEventListener("notificationclick", (event) => {
  const notif = event.notification;
  const action = event.action;
  const info = notif.data || {};
  notif.close();

  if (action === "mute1h") {
    event.waitUntil(
      (async () => {
        const until = Date.now() + 3600000;
        await dbPut(STORE_META, { key: "mutedUntil", value: until });
        await broadcastToClients({ type: "MUTE_STATE_CHANGED", until });
      })()
    );
    return;
  }

  event.waitUntil(
    (async () => {
      if (info.logId) {
        const existing = await dbGet(STORE_INBOX, info.logId);
        if (existing) {
          existing.read = true;
          await dbPut(STORE_INBOX, existing);
        }
      }
      await setAppBadgeSafe(0);

      const allClients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of allClients) {
        if ("focus" in client) {
          await client.focus();
          if (info.route) {
            client.postMessage({ type: "NAVIGATE_TO", route: info.route });
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(info.url || "./");
      }
    })()
  );
});

self.addEventListener("push", (event) => {
  let payload = { title: "OmniHub", body: "You have a new message!" };
  if (event.data) {
    try {
      payload = { ...payload, ...event.data.json() };
    } catch {
      payload.body = event.data.text();
    }
  }
  event.waitUntil(dispatchOsNotification(payload));
});

self.addEventListener("sync", (event) => {
  if (event.tag === "omnihub-flush-outbox") {
    event.waitUntil(broadcastToClients({ type: "FLUSH_OUTBOX_NOW" }));
  }
});

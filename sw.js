/* ============================================================================
   OMNIHUB SERVICE WORKER (sw.js)
   Cross-OS Background Notifications & Message Management (GitHub Pages Ready)
   Supports: macOS, Windows, iOS/iPadOS (16.4+ PWA), Android, Linux
============================================================================ */
const SW_VERSION = "omnihub-sw-v2.0";
const DB_NAME = "omnihub-msg-manager";
const DB_VERSION = 1;
const STORE_INBOX = "inbox";
const STORE_META = "meta";

const DEFAULT_PREFS = {
  dms: true,
  mentions: true,
  serverMessages: true,
  friendRequests: true,
  chime: true,
  respectDnd: true
};

/* ---------- IndexedDB Persistence for Message Management ---------- */
function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_INBOX)) {
        const st = db.createObjectStore(STORE_INBOX, { keyPath: "id" });
        st.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function dbGetMeta(key, fallback = null) {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_META, "readonly");
      const req = tx.objectStore(STORE_META).get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
      req.onerror = () => resolve(fallback);
    });
  } catch {
    return fallback;
  }
}

async function dbSetMeta(key, value) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put({ key, value });
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

async function dbGetAllInbox() {
  try {
    const db = await openDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_INBOX, "readonly");
      const req = tx.objectStore(STORE_INBOX).getAll();
      req.onsuccess = () => {
        const items = (req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(items);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

async function dbPutInboxItem(item) {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_INBOX, "readwrite");
      tx.objectStore(STORE_INBOX).put(item);
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
    // Trim oldest beyond 120 items to stay lightweight across all mobile OSes
    const all = await dbGetAllInbox();
    if (all.length > 120) {
      const db2 = await openDb();
      const tx2 = db2.transaction(STORE_INBOX, "readwrite");
      const st = tx2.objectStore(STORE_INBOX);
      all.slice(120).forEach((old) => st.delete(old.id));
    }
  } catch {}
}

async function dbMarkRead(id) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_INBOX, "readwrite");
    const st = tx.objectStore(STORE_INBOX);
    const req = st.get(id);
    req.onsuccess = () => {
      if (req.result) {
        req.result.read = true;
        st.put(req.result);
      }
    };
  } catch {}
}

async function dbMarkThreadRead(threadKey) {
  try {
    const all = await dbGetAllInbox();
    const db = await openDb();
    const tx = db.transaction(STORE_INBOX, "readwrite");
    const st = tx.objectStore(STORE_INBOX);
    all.forEach((item) => {
      if (item.threadKey === threadKey && !item.read) {
        item.read = true;
        st.put(item);
      }
    });
  } catch {}
}

async function dbMarkAllRead() {
  try {
    const all = await dbGetAllInbox();
    const db = await openDb();
    const tx = db.transaction(STORE_INBOX, "readwrite");
    const st = tx.objectStore(STORE_INBOX);
    all.forEach((item) => {
      if (!item.read) {
        item.read = true;
        st.put(item);
      }
    });
  } catch {}
}

async function dbClearInbox() {
  try {
    const db = await openDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_INBOX, "readwrite");
      tx.objectStore(STORE_INBOX).clear();
      tx.oncomplete = resolve;
      tx.onerror = resolve;
    });
  } catch {}
}

/* ---------- Cross-OS App Icon Badge Sync ---------- */
async function syncAppBadge() {
  const all = await dbGetAllInbox();
  const unread = all.filter((i) => !i.read).length;
  try {
    if (self.navigator && typeof self.navigator.setAppBadge === "function") {
      if (unread > 0) await self.navigator.setAppBadge(unread);
      else if (typeof self.navigator.clearAppBadge === "function") await self.navigator.clearAppBadge();
    }
  } catch {}
  return { all, unread };
}

async function broadcastStateToClients() {
  const { all, unread } = await syncAppBadge();
  const prefs = (await dbGetMeta("prefs", DEFAULT_PREFS)) || DEFAULT_PREFS;
  const mutedThreads = (await dbGetMeta("mutedThreads", {})) || {};
  const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  list.forEach((client) => {
    client.postMessage({
      type: "INBOX_SYNC",
      inbox: all,
      unread,
      prefs,
      mutedThreads,
      swVersion: SW_VERSION
    });
  });
}

/* ---------- Cross-OS Safe Notification Display ---------- */
async function showCrossOsNotification(payload = {}) {
  const prefs = { ...DEFAULT_PREFS, ...((await dbGetMeta("prefs", DEFAULT_PREFS)) || {}) };
  const mutedThreads = (await dbGetMeta("mutedThreads", {})) || {};

  const item = {
    id: payload.id || `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: payload.title || "OmniHub",
    body: payload.body || "You have a new message",
    icon: payload.icon || "",
    category: payload.category || "dm", // dm | mention | server | friend | system
    threadKey: payload.threadKey || payload.tag || "general",
    route: payload.route || null,
    read: Boolean(payload.read),
    createdAt: payload.createdAt || Date.now()
  };

  // Always record into inbox unless explicitly marked test-only
  if (!payload.ephemeral) {
    await dbPutInboxItem(item);
  }
  await broadcastStateToClients();

  // Respect mute & category preferences (unless force-test)
  if (!payload.force) {
    if (mutedThreads[item.threadKey]) return;
    if (item.category === "dm" && !prefs.dms) return;
    if (item.category === "mention" && !prefs.mentions) return;
    if (item.category === "server" && !prefs.serverMessages) return;
    if (item.category === "friend" && !prefs.friendRequests) return;
    if (payload.userStatus === "dnd" && prefs.respectDnd) return;
  }

  // Build OS-safe notification options (iOS Safari rejects unknown/unsupported fields if strict)
  const fullOptions = {
    body: item.body,
    icon: item.icon || undefined,
    tag: item.threadKey,
    renotify: true,
    silent: false,
    data: {
      id: item.id,
      threadKey: item.threadKey,
      route: item.route,
      url: payload.url || "./"
    },
    actions: [
      { action: "open", title: "Open" },
      { action: "mark-read", title: "Mark Read" }
    ]
  };

  try {
    await self.registration.showNotification(item.title, fullOptions);
  } catch {
    // Graceful fallback for Safari iOS/iPadOS/macOS when actions/renotify are restricted
    try {
      await self.registration.showNotification(item.title, {
        body: item.body,
        tag: item.threadKey,
        data: fullOptions.data
      });
    } catch {}
  }
}

/* ---------- Service Worker Lifecycle ---------- */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      await syncAppBadge();
    })()
  );
});

/* ---------- Push Event (True Background Delivery Across All OSes) ---------- */
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let data = {};
      if (event.data) {
        try {
          data = event.data.json();
        } catch {
          data = { title: "OmniHub", body: event.data.text() };
        }
      }
      await showCrossOsNotification({
        title: data.title || data.notification?.title || "OmniHub",
        body: data.body || data.notification?.body || "New activity on OmniHub",
        icon: data.icon || data.notification?.icon || "",
        category: data.category || "dm",
        threadKey: data.tag || data.threadKey || "omnihub-push",
        route: data.route || null,
        url: data.url || "./"
      });
    })()
  );
});

/* ---------- Notification Click & Action Routing ---------- */
self.addEventListener("notificationclick", (event) => {
  const action = event.action;
  const data = event.notification.data || {};
  event.notification.close();

  event.waitUntil(
    (async () => {
      if (data.id) await dbMarkRead(data.id);
      if (data.threadKey) await dbMarkThreadRead(data.threadKey);
      await broadcastStateToClients();

      if (action === "mark-read") return;

      let hashRoute = "";
      if (data.route) {
        if (data.route.type === "dm" && data.route.dmId) hashRoute = `#dm-${data.route.dmId}`;
        else if (data.route.type === "channel" && data.route.serverId && data.route.channelId) {
          hashRoute = `#server-${data.route.serverId}-${data.route.channelId}`;
        } else if (data.route.type === "friends") hashRoute = "#friends";
      }

      const clientsList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientsList) {
        if ("focus" in client) {
          await client.focus();
          client.postMessage({ type: "NAVIGATE_TO_ROUTE", route: data.route || null });
          return;
        }
      }
      const baseUrl = new URL(data.url || "./", self.registration.scope).href;
      await self.clients.openWindow(baseUrl + hashRoute);
    })()
  );
});

/* ---------- Client <-> Worker Message Bus ---------- */
self.addEventListener("message", (event) => {
  const msg = event.data || {};
  event.waitUntil(
    (async () => {
      switch (msg.type) {
        case "SHOW_NOTIFICATION":
          await showCrossOsNotification(msg.payload || {});
          break;
        case "GET_INBOX":
          await broadcastStateToClients();
          break;
        case "MARK_READ":
          if (msg.id) await dbMarkRead(msg.id);
          await broadcastStateToClients();
          break;
        case "MARK_THREAD_READ":
          if (msg.threadKey) await dbMarkThreadRead(msg.threadKey);
          await broadcastStateToClients();
          break;
        case "MARK_ALL_READ":
          await dbMarkAllRead();
          await broadcastStateToClients();
          break;
        case "CLEAR_INBOX":
          await dbClearInbox();
          await broadcastStateToClients();
          break;
        case "SET_PREFS": {
          const merged = { ...DEFAULT_PREFS, ...(msg.prefs || {}) };
          await dbSetMeta("prefs", merged);
          await broadcastStateToClients();
          break;
        }
        case "TOGGLE_MUTE_THREAD": {
          const muted = (await dbGetMeta("mutedThreads", {})) || {};
          if (msg.threadKey) {
            if (muted[msg.threadKey]) delete muted[msg.threadKey];
            else muted[msg.threadKey] = true;
            await dbSetMeta("mutedThreads", muted);
          }
          await broadcastStateToClients();
          break;
        }
        case "PING":
          if (event.source) event.source.postMessage({ type: "PONG", swVersion: SW_VERSION });
          break;
      }
    })()
  );
});

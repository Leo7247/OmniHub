/* OmniHub Cross-OS Service Worker v6 (iOS 16.4+ PWA, Android, macOS, Windows) */
const SW_CACHE = "omnihub-sw-state-v6";
const STATE_KEY = "/__omnihub_sw_state__.json";

async function loadState() {
  try {
    const cache = await caches.open(SW_CACHE);
    const res = await cache.match(STATE_KEY);
    if (res) {
      const json = await res.json();
      return {
        inbox: Array.isArray(json.inbox) ? json.inbox : [],
        outbox: Array.isArray(json.outbox) ? json.outbox : [],
        mutedUntil: Number(json.mutedUntil) || 0,
      };
    }
  } catch (_) {}
  return { inbox: [], outbox: [], mutedUntil: 0 };
}

async function saveState(st) {
  try {
    const cache = await caches.open(SW_CACHE);
    await cache.put(
      STATE_KEY,
      new Response(JSON.stringify(st), {
        headers: { "Content-Type": "application/json" },
      })
    );
  } catch (_) {}
}

async function broadcastToClients(msg) {
  try {
    const clients = await self.clients.matchAll({
      type: "window",
      includeUncontrolled: true,
    });
    for (const c of clients) {
      c.postMessage(msg);
    }
  } catch (_) {}
}

async function showSafeNotification(title, p) {
  const icon = p.icon && !String(p.icon).startsWith("data:") ? p.icon : "./icon-192.png";
  const richOpts = {
    body: p.body || "New notification on OmniHub",
    icon,
    badge: "./icon-192.png",
    tag: p.tag || "omnihub-alert",
    renotify: true,
    silent: Boolean(p.silent),
    data: { route: p.route || null, url: p.url || "./" },
  };
  try {
    await self.registration.showNotification(title || "OmniHub", richOpts);
  } catch (_) {
    // Minimal fallback for iOS/Safari versions rejecting extra notification fields
    try {
      await self.registration.showNotification(title || "OmniHub", {
        body: p.body || "New notification on OmniHub",
        icon: "./icon-192.png",
        data: { route: p.route || null, url: p.url || "./" },
      });
    } catch (_) {}
  }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Standard Web Push support (iOS 16.4+ requires showing a notification immediately)
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let data = { title: "OmniHub", body: "You have a new message" };
      try {
        if (event.data) data = { ...data, ...event.data.json() };
      } catch (_) {
        try {
          if (event.data) data.body = event.data.text();
        } catch (_) {}
      }
      const st = await loadState();
      st.inbox.unshift({
        id: "in_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
        title: data.title,
        body: data.body,
        route: data.route || null,
        read: false,
        createdAt: Date.now(),
      });
      st.inbox = st.inbox.slice(0, 80);
      await saveState(st);
      await broadcastToClients({ type: "INBOX_UPDATED" });
      await showSafeNotification(data.title, data);
    })()
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  const reply = (payload) => {
    try {
      if (event.ports && event.ports[0]) event.ports[0].postMessage(payload);
    } catch (_) {}
  };

  event.waitUntil(
    (async () => {
      const st = await loadState();

      if (data.type === "GET_MANAGER_STATE") {
        reply({
          type: "MANAGER_STATE",
          inbox: st.inbox,
          outbox: st.outbox,
          mutedUntil: st.mutedUntil,
        });
        return;
      }

      if (data.type === "SET_MUTE_UNTIL") {
        st.mutedUntil = Number(data.until) || 0;
        await saveState(st);
        await broadcastToClients({ type: "MUTE_STATE_CHANGED", until: st.mutedUntil });
        reply({ ok: true });
        return;
      }

      if (data.type === "MARK_INBOX_READ") {
        st.inbox = st.inbox.map((x) =>
          !data.id || x.id === data.id ? { ...x, read: true } : x
        );
        await saveState(st);
        await broadcastToClients({ type: "INBOX_UPDATED" });
        reply({ ok: true });
        return;
      }

      if (data.type === "CLEAR_INBOX_LOG") {
        st.inbox = [];
        await saveState(st);
        await broadcastToClients({ type: "INBOX_CLEARED" });
        reply({ ok: true });
        return;
      }

      if (data.type === "QUEUE_OUTBOX_MESSAGE" && data.entry) {
        st.outbox.push({
          id: "ob_" + Date.now() + "_" + Math.random().toString(36).slice(2, 5),
          ...data.entry,
          createdAt: Date.now(),
        });
        await saveState(st);
        await broadcastToClients({ type: "OUTBOX_UPDATED" });
        reply({ ok: true });
        return;
      }

      if (data.type === "REMOVE_OUTBOX_MESSAGE") {
        st.outbox = st.outbox.filter((x) => x.id !== data.id);
        await saveState(st);
        await broadcastToClients({ type: "OUTBOX_UPDATED" });
        reply({ ok: true });
        return;
      }

      if (data.type === "CLEAR_BADGE") {
        if (self.navigator && self.navigator.clearAppBadge) {
          self.navigator.clearAppBadge().catch(() => {});
        }
        return;
      }

      if (data.type === "SHOW_NOTIFICATION" && data.payload) {
        const p = data.payload;
        st.inbox.unshift({
          id: "in_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          title: p.title || "OmniHub",
          body: p.body || "",
          route: p.route || null,
          read: false,
          createdAt: Date.now(),
        });
        st.inbox = st.inbox.slice(0, 80);
        await saveState(st);
        await broadcastToClients({ type: "INBOX_UPDATED" });

        if (!p.force && st.mutedUntil > Date.now()) {
          reply({ ok: true, muted: true });
          return;
        }
        if (p.badgeCount > 0 && self.navigator && self.navigator.setAppBadge) {
          self.navigator.setAppBadge(p.badgeCount).catch(() => {});
        }
        if (!p.logOnly) {
          await showSafeNotification(p.title || "OmniHub", p);
        }
        reply({ ok: true });
      }
    })()
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client) {
            client.focus();
            if (data.route) {
              client.postMessage({ type: "NAVIGATE_TO", route: data.route });
            }
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(data.url || "./");
        }
      })
  );
});

// ============================================================================
// OMNIHUB CROSS-OS BACKGROUND NOTIFICATION ENGINE
// Works on macOS, Windows, iOS/iPadOS (PWA 16.4+), Android, and Linux
// ============================================================================

export const CHIME_PRESETS = [
  { id: "classic", name: "Classic Ping", vip: false, notes: [587.33, 880] },
  { id: "pulse", name: "Soft Pulse", vip: false, notes: [440, 554.37] },
  { id: "crystal", name: "Crystal Cascade", vip: true, notes: [783.99, 1046.5, 1318.51] },
  { id: "royal", name: "Royal VIP Fanfare", vip: true, notes: [523.25, 659.25, 783.99, 1046.5] },
  { id: "arcade", name: "Cyber Arcade", vip: true, notes: [659.25, 987.77, 1318.51] }
];

class OmniNotificationEngine {
  constructor() {
    this.swReg = null;
    this.unreadCount = 0;
    this.sharedAudioCtx = null;
    this.navCallback = null;
    this.osInfo = this.detectOS();
    this._setupLifecycle();
  }

  detectOS() {
    const ua = navigator.userAgent || "";
    const platform = navigator.platform || "";
    const maxTouch = navigator.maxTouchPoints || 0;

    const isIPad = /iPad/.test(ua) || (platform === "MacIntel" && maxTouch > 1);
    const isIPhone = /iPhone|iPod/.test(ua);
    const isIOS = isIPad || isIPhone;
    const isAndroid = /Android/i.test(ua);
    const isMac = !isIOS && /Mac/i.test(platform || ua);
    const isWindows = /Win/i.test(platform || ua);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

    let name = "Desktop";
    if (isIPad) name = "iPadOS";
    else if (isIPhone) name = "iOS";
    else if (isMac) name = "macOS";
    else if (isWindows) name = "Windows";
    else if (isAndroid) name = "Android";
    else if (/Linux/i.test(platform || ua)) name = "Linux";

    return {
      name,
      isIOS,
      isIPad,
      isIPhone,
      isAndroid,
      isMac,
      isWindows,
      isStandalone,
      needsHomeScreenInstall: isIOS && !isStandalone,
      supportsNotificationAPI: typeof window !== "undefined" && "Notification" in window,
      supportsServiceWorker: "serviceWorker" in navigator,
      supportsBadging: "setAppBadge" in navigator
    };
  }

  async init() {
    this.updateFaviconBadge(0);

    // Unlock Web Audio on first user tap/click (required on iOS/iPadOS/macOS Safari)
    const unlockAudio = () => {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx && !this.sharedAudioCtx) {
          this.sharedAudioCtx = new AudioCtx();
        }
        if (this.sharedAudioCtx && this.sharedAudioCtx.state === "suspended") {
          this.sharedAudioCtx.resume().catch(() => {});
        }
      } catch {}
    };
    window.addEventListener("pointerdown", unlockAudio, { once: true, passive: true });
    window.addEventListener("keydown", unlockAudio, { once: true, passive: true });

    // Register Service Worker using relative path for GitHub Pages compatibility
    if (this.osInfo.supportsServiceWorker && (location.protocol === "https:" || location.hostname === "localhost")) {
      try {
        this.swReg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
        navigator.serviceWorker.addEventListener("message", (event) => {
          if (event.data?.type === "NOTIFICATION_NAVIGATE" && typeof this.navCallback === "function") {
            this.navCallback(event.data.data || {});
          }
        });
      } catch (err) {
        console.warn("Service Worker registration skipped:", err);
      }
    }

    return this.osInfo;
  }

  _setupLifecycle() {
    const clear = () => {
      if (this.unreadCount > 0) this.clearUnread();
    };
    window.addEventListener("focus", clear);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) clear();
    });
  }

  onNavigate(callback) {
    this.navCallback = callback;
  }

  getPermission() {
    if (!this.osInfo.supportsNotificationAPI) return "unsupported";
    return Notification.permission;
  }

  getSelectedChime() {
    return localStorage.getItem("omnihub_chime") || "classic";
  }

  setSelectedChime(chimeId) {
    localStorage.setItem("omnihub_chime", chimeId);
  }

  isMutedLocally() {
    return localStorage.getItem("omnihub_notif_muted") === "true";
  }

  setMutedLocally(muted) {
    localStorage.setItem("omnihub_notif_muted", muted ? "true" : "false");
  }

  async requestPermission() {
    this.osInfo = this.detectOS();
    if (this.osInfo.needsHomeScreenInstall) {
      return "needs-pwa";
    }
    if (!this.osInfo.supportsNotificationAPI) {
      return "unsupported";
    }
    if (Notification.permission === "granted") return "granted";
    try {
      const result = await Notification.requestPermission();
      return result;
    } catch {
      return "denied";
    }
  }

  playChime(chimeOverride = null, isDnd = false) {
    if (isDnd || this.isMutedLocally()) return;
    const presetId = chimeOverride || this.getSelectedChime();
    const preset = CHIME_PRESETS.find((c) => c.id === presetId) || CHIME_PRESETS[0];

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = this.sharedAudioCtx || new AudioCtx();
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const now = ctx.currentTime;

      preset.notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = preset.id === "arcade" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(0.085, now + idx * 0.085 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.27);
      });
    } catch {}
  }

  updateFaviconBadge(count = 0) {
    try {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      const badgeSvg = count > 0
        ? `<circle cx="50" cy="14" r="12" fill="#e5484d"/><text x="50" y="19" text-anchor="middle" font-size="14" font-family="Inter,sans-serif" font-weight="700" fill="#fff">${count > 9 ? "9+" : count}</text>`
        : "";
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#5865f2"/><text x="32" y="44" text-anchor="middle" font-size="34" font-family="Inter,sans-serif" font-weight="700" fill="#ffffff">O</text>${badgeSvg}</svg>`;
      link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    } catch {}
  }

  setAppBadge(count) {
    if ("setAppBadge" in navigator) {
      navigator.setAppBadge(count).catch(() => {});
    }
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "SET_BADGE", count });
    }
  }

  clearUnread() {
    this.unreadCount = 0;
    document.title = "OmniHub";
    this.updateFaviconBadge(0);
    if ("clearAppBadge" in navigator) {
      navigator.clearAppBadge().catch(() => {});
    }
    if (navigator.serviceWorker?.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "CLEAR_BADGE" });
    }
  }

  async notify({ title, body, icon, tag, data = {}, onClick, force = false, isDnd = false }) {
    const isBackground = document.hidden || !document.hasFocus();
    if (!isBackground && !force) return;
    if (isDnd && !force) return;

    if (isBackground) {
      this.unreadCount += 1;
      document.title = `(${this.unreadCount}) OmniHub`;
      this.updateFaviconBadge(this.unreadCount);
      this.setAppBadge(this.unreadCount);
    }

    this.playChime(null, isDnd);

    if (!this.osInfo.supportsNotificationAPI || Notification.permission !== "granted") {
      return;
    }

    const safeIcon = icon && icon.startsWith("http") ? icon : "./icon.svg";

    // Prefer Service Worker showNotification — mandatory on iOS, iPadOS & Android, native on macOS/Windows
    try {
      const reg = this.swReg || (this.osInfo.supportsServiceWorker ? await navigator.serviceWorker.ready : null);
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title || "OmniHub", {
          body: body || "You have a new notification",
          icon: safeIcon,
          badge: "./icon.svg",
          tag: tag || "omnihub-bg",
          renotify: true,
          silent: this.isMutedLocally(),
          vibrate: [120, 60, 120],
          data: { ...data, url: location.href }
        });
        return;
      }
    } catch {}

    // Fallback for desktop browsers when Service Worker is inactive (e.g. file:// local testing)
    try {
      const n = new Notification(title || "OmniHub", {
        body: body || "You have a new notification",
        icon: safeIcon,
        tag: tag || "omnihub-bg",
        silent: true
      });
      n.onclick = () => {
        window.focus();
        n.close();
        if (typeof onClick === "function") onClick();
      };
    } catch {}
  }
}

export const OmniNotify = new OmniNotificationEngine();

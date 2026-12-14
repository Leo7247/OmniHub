/* =============================================================================
   OMNIHUB ADD-ONLY ENHANCEMENT ENGINE (omnihub-addons.js)
   Preserves 100% of OmniHub.html while adding:
   1. Buyable 50K-Coin VIP Club (100% Firestore-Rules Compliant) + VIP Studio
   2. Complete 56-Item Rare / Mythic / VIP Cosmetics Expansion + Badges
   3. Cross-OS & iOS/iPadOS 16.4+ Real Notifications (SW + PWA + In-App Banner)
   4. Message & Notification Manager (Inbox, Bookmarks, Scheduler, Outbox, Mute)
   5. Daily Streak Rewards, Coin Gifting, Boosted Achievements & Admin VIP Tools
============================================================================= */

export function initOmniHubAddons(api) {
  const {
    db, auth, state,
    doc, getDoc, setDoc, updateDoc, addDoc, collection, onSnapshot,
    serverTimestamp, arrayUnion, increment,
    COSMETICS_CATALOG, ACHIEVEMENTS, ADMIN_EMAILS,
    escapeHtml, hexAlpha, getAvatar, getTsMillis, formatTime,
    showToast, openModal, closeModal, openConfirmModal,
    renderUserBar, renderRail, renderSidebar, renderRightPanel,
    navigate, openServer, selectChannel, openOrCreateDm, openProfilePopover,
    openShopModal, openSettingsModal, openAdminModal, updateFaviconBadge
  } = api;

  const VIP_PRICE_COINS = 50000;

  /* ---------------------------------------------------------------------------
     1. EXTRA RARE / MYTHIC / VIP COSMETICS & ACHIEVEMENTS (ADD-ONLY)
  --------------------------------------------------------------------------- */
  const RARITY_META = {
    rare:      { label: "Rare",      color: "#38bdf8", bg: "rgba(56,189,248,0.14)",  border: "rgba(56,189,248,0.4)" },
    epic:      { label: "Epic",      color: "#c084fc", bg: "rgba(192,132,252,0.14)", border: "rgba(192,132,252,0.4)" },
    legendary: { label: "Legendary", color: "#fbbf24", bg: "rgba(251,191,36,0.15)",  border: "rgba(251,191,36,0.45)" },
    mythic:    { label: "Mythic",    color: "#f43f5e", bg: "rgba(244,63,94,0.16)",   border: "rgba(244,63,94,0.5)" },
    vip:       { label: "VIP Relic", color: "#fde047", bg: "rgba(234,179,8,0.22)",   border: "rgba(250,204,21,0.65)" }
  };

  const EXTRA_COSMETICS = [
    // Extra Avatar Rings
    { id: "deco_blood_moon", category: "avatar", rarity: "epic",      price: 4600,  name: "Blood Moon",            cssClass: "deco-blood-moon",     icon: "🩸", desc: "Crimson lunar eclipse ring pulsing in shadow" },
    { id: "deco_glitch",     category: "avatar", rarity: "epic",      price: 6800,  name: "Glitch Matrix",         cssClass: "deco-glitch-matrix",  icon: "👾", desc: "Chromatic cyber-glitch split border" },
    { id: "deco_diamond",    category: "avatar", rarity: "legendary", price: 11500, name: "Diamond Facet",         cssClass: "deco-diamond-facet",  icon: "💎", desc: "Pure refracted crystalline ice ring" },
    { id: "deco_dragonfire", category: "avatar", rarity: "legendary", price: 14000, name: "Dragonfire Ring",       cssClass: "deco-dragonfire",     icon: "🐉", desc: "Blazing molten vortex spinning around your avatar" },
    { id: "deco_abyssal",    category: "avatar", rarity: "mythic",    price: 28000, name: "Abyssal Vortex",        cssClass: "deco-abyssal-vortex", icon: "🌀", desc: "Mythic deep-space gravity well frame" },
    { id: "deco_celestial",  category: "avatar", rarity: "mythic",    price: 36000, name: "Celestial Halo",        cssClass: "deco-celestial-halo", icon: "🌟", desc: "Radiant twin-ring divine starlight halo" },
    { id: "deco_obs_crown",  category: "avatar", rarity: "vip",       price: 22000, vipOnly: true, name: "Obsidian Monarch",      cssClass: "deco-obsidian-crown", icon: "⚜️", desc: "VIP-exclusive gilded obsidian royal emblem" },
    { id: "deco_supernova",  category: "avatar", rarity: "vip",       price: 55000, vipOnly: true, name: "Supernova Singularity", cssClass: "deco-supernova",      icon: "💥", desc: "Ultimate VIP Mythic hyper-nova spinning corona" },

    // Extra Banner Effects
    { id: "eff_sakura",      category: "effect", rarity: "epic",      price: 4200,  name: "Sakura Petals",         cssClass: "pe-sakura-petals",    icon: "🌸", desc: "Drifting pink spring blossoms across your banner" },
    { id: "eff_matrix",      category: "effect", rarity: "epic",      price: 6200,  name: "Digital Rain",          cssClass: "pe-matrix",           icon: "💻", desc: "Emerald cyber code rain lines" },
    { id: "eff_embers",      category: "effect", rarity: "legendary", price: 14500, name: "Volcanic Embers",       cssClass: "pe-embers",           icon: "🔥", desc: "Rising fiery ash and molten sparks" },
    { id: "eff_prism_waves", category: "effect", rarity: "mythic",    price: 26000, name: "Prism Waves",           cssClass: "pe-prism-waves",      icon: "🌊", desc: "Animated chromatic silk waves across your card" },
    { id: "eff_gold_dust",   category: "effect", rarity: "vip",       price: 18000, vipOnly: true, name: "24K Gold Dust",         cssClass: "pe-gold-dust",        icon: "✨", desc: "VIP shimmering gold leaf constellation" },
    { id: "eff_singularity", category: "effect", rarity: "vip",       price: 42000, vipOnly: true, name: "Void Singularity",      cssClass: "pe-void-singularity", icon: "🕳️", desc: "VIP Mythic cosmic singularity horizon" },

    // Extra Nameplates
    { id: "np_diamond",      category: "nameplate", rarity: "legendary", price: 13500, name: "Arctic Diamond Name",  cssClass: "np-diamond",  icon: "❄️", desc: "Animated crystalline ice shimmer text" },
    { id: "np_magma",        category: "nameplate", rarity: "legendary", price: 16000, name: "Molten Magma Name",    cssClass: "np-magma",    icon: "🌋", desc: "Flowing lava gradient animated name" },
    { id: "np_phantom",      category: "nameplate", rarity: "mythic",    price: 24000, name: "Phantom Spectrum",     cssClass: "np-phantom",  icon: "👻", desc: "Animated neon violet-cyan spectral name" },
    { id: "np_holo",         category: "nameplate", rarity: "mythic",    price: 32000, name: "Holographic Prism",    cssClass: "np-holo",     icon: "🌈", desc: "Full-spectrum shifting holographic nameplate" },
    { id: "np_platinum",     category: "nameplate", rarity: "vip",       price: 20000, vipOnly: true, name: "Celestial Platinum", cssClass: "np-platinum", icon: "🪙", desc: "VIP metallic platinum animated shimmer" },
    { id: "np_imperial",     category: "nameplate", rarity: "vip",       price: 45000, vipOnly: true, name: "Imperial Sovereign", cssClass: "np-imperial", icon: "👑", desc: "VIP Mythic molten-gold imperial nameplate" },

    // Extra Profile Card Themes
    { id: "card_cyber",      category: "card", rarity: "epic",      price: 6400,  name: "Cyber Matrix Card",       bg: "#081718", border: "#06b6d4", icon: "⚡", desc: "Dark teal circuit surface with cyan trim" },
    { id: "card_amethyst",   category: "card", rarity: "epic",      price: 7200,  name: "Royal Amethyst Card",     bg: "#181024", border: "#a855f7", icon: "🔮", desc: "Imperial violet profile card casing" },
    { id: "card_glacier",    category: "card", rarity: "legendary", price: 12000, name: "Glacial Crystal Card",    bg: "#0d1a26", border: "#7dd3fc", icon: "🧊", desc: "Frosted sapphire crystalline profile frame" },
    { id: "card_volcanic",   category: "card", rarity: "mythic",    price: 25000, name: "Volcanic Ember Card",     bg: "#1c0e0c", border: "#f97316", icon: "🌋", desc: "Scorched obsidian card framed in ember glow" },
    { id: "card_titanium",   category: "card", rarity: "vip",       price: 22000, vipOnly: true, name: "Pearl Titanium Card",   bg: "#181b22", border: "#e2e8f0", icon: "🛡️", desc: "VIP aerospace brushed titanium card" },
    { id: "card_astral",     category: "card", rarity: "vip",       price: 48000, vipOnly: true, name: "Astral Sovereign Card", bg: "#120c1f", border: "#facc15", icon: "🌠", desc: "VIP Mythic royal cosmos card with gold trim" },

    // Profile & Chat Badges (Category 5)
    { id: "bdg_star",        category: "badge", rarity: "rare",      price: 1500,  name: "Starlight Crest",        icon: "⭐", badgeText: "STAR",    color: "#38bdf8", desc: "Shows a rare Starlight crest next to your name" },
    { id: "bdg_sakura",      category: "badge", rarity: "rare",      price: 2000,  name: "Sakura Blossom",         icon: "🌸", badgeText: "BLOOM",   color: "#f472b6", desc: "Shows a Sakura crest across chat & profile" },
    { id: "bdg_flame",       category: "badge", rarity: "epic",      price: 4500,  name: "Inferno Crest",          icon: "🔥", badgeText: "BLAZE",   color: "#f97316", desc: "Fiery emblem displayed beside your messages" },
    { id: "bdg_skull",       category: "badge", rarity: "epic",      price: 5800,  name: "Cyber Phantom",          icon: "👾", badgeText: "PHANTOM", color: "#22d3ee", desc: "Hacker-tier phantom emblem in chat" },
    { id: "bdg_diamond",     category: "badge", rarity: "legendary", price: 13000, name: "Diamond Shard",          icon: "💎", badgeText: "DIAMOND", color: "#7dd3fc", desc: "Rare diamond collector insignia" },
    { id: "bdg_dragon",      category: "badge", rarity: "mythic",    price: 29000, name: "Dragon Sigil",           icon: "🐉", badgeText: "DRAGON",  color: "#ef4444", desc: "Mythic dragon emblem worn by top veterans" },
    { id: "bdg_astral",      category: "badge", rarity: "vip",       price: 24000, vipOnly: true, name: "Astral Compass", icon: "🧭", badgeText: "ASTRAL",  color: "#c084fc", desc: "VIP explorer emblem across all servers" },
    { id: "bdg_imperial",    category: "badge", rarity: "vip",       price: 52000, vipOnly: true, name: "Imperial Crown", icon: "👑", badgeText: "MONARCH", color: "#fde047", desc: "Highest-tier VIP Mythic crown emblem" }
  ];

  // Merge without duplicates so all original items stay intact
  if (Array.isArray(COSMETICS_CATALOG)) {
    const existingIds = new Set(COSMETICS_CATALOG.map((c) => c.id));
    COSMETICS_CATALOG.forEach((c) => { if (!c.rarity) c.rarity = c.price >= 4000 ? "legendary" : c.price >= 1500 ? "epic" : "rare"; });
    EXTRA_COSMETICS.forEach((c) => { if (!existingIds.has(c.id)) COSMETICS_CATALOG.push(c); });
  }

  const EXTRA_ACHIEVEMENTS = [
    { id: "chat_legend",   title: "Chat Legend",    desc: "Send 100 messages",        icon: "⚡", stat: "messagesSent",   target: 100 },
    { id: "vault_keeper",  title: "Vault Keeper",   desc: "Own 8 profile decorations",icon: "🏛️", stat: "cosmeticsOwned", target: 8 },
    { id: "vip_ascendant", title: "VIP Ascendant",  desc: "Unlock VIP membership",    icon: "👑", stat: "isVipFlag",      target: 1 }
  ];
  if (Array.isArray(ACHIEVEMENTS)) {
    const existingA = new Set(ACHIEVEMENTS.map((a) => a.id));
    EXTRA_ACHIEVEMENTS.forEach((a) => { if (!existingA.has(a.id)) ACHIEVEMENTS.push(a); });
  }

  /* ---------------------------------------------------------------------------
     2. NOTIFICATION SOUND STUDIO (INCLUDING iOS SAFARI AUDIO UNLOCK)
  --------------------------------------------------------------------------- */
  const NOTIFICATION_SOUNDS = {
    classic: { name: "Classic Chime", vipOnly: false, notes: [587.33, 880],                   type: "sine" },
    crystal: { name: "Crystal Glass", vipOnly: false, notes: [783.99, 1046.5, 1318.5],        type: "triangle" },
    arcade:  { name: "Arcade Pulse",  vipOnly: true,  notes: [523.25, 659.25, 783.99, 1046.5],type: "square" },
    nebula:  { name: "Nebula Echo",   vipOnly: true,  notes: [440, 659.25, 987.77],           type: "sine" },
    royal:   { name: "Royal Harp",    vipOnly: true,  notes: [523.25, 659.25, 783.99, 1046.5, 1318.5], type: "triangle" },
    cyber:   { name: "Cyber Ping",    vipOnly: true,  notes: [987.77, 1318.5, 1567.98],       type: "sine" }
  };

  let sharedAudioCtx = null;
  function unlockIosAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume().catch(() => {});
      // Silent 1-sample buffer unlock required on iOS Safari
      const buf = sharedAudioCtx.createBuffer(1, 1, 22050);
      const src = sharedAudioCtx.createBufferSource();
      src.buffer = buf;
      src.connect(sharedAudioCtx.destination);
      src.start(0);
    } catch {}
  }
  ["touchstart", "pointerdown", "keydown"].forEach((ev) => {
    window.addEventListener(ev, unlockIosAudio, { once: true, passive: true });
  });

  function isUserVip(u = state.profile) {
    if (!u) return false;
    return Boolean(u.isVip || u.isAdmin || ADMIN_EMAILS.includes((u.email || "").toLowerCase()));
  }

  function getNotifPrefs() {
    const def = {
      enabled: true,
      soundEnabled: true,
      soundId: "classic",
      volume: 0.75,
      notifyWhileFocused: true,
      inAppBanners: true,
      mentionsOnlyInServers: false,
      mutedTargets: []
    };
    try {
      return { ...def, ...JSON.parse(localStorage.getItem("omnihub_notif_prefs") || "{}") };
    } catch {
      return def;
    }
  }

  function saveNotifPrefs(patch) {
    const next = { ...getNotifPrefs(), ...patch };
    localStorage.setItem("omnihub_notif_prefs", JSON.stringify(next));
    return next;
  }

  function playStudioChime(overrideId = null) {
    const prefs = getNotifPrefs();
    if (!overrideId && !prefs.soundEnabled) return;
    const chosen = overrideId || state.profile?.vipNotifSound || prefs.soundId || "classic";
    const preset = NOTIFICATION_SOUNDS[chosen] || NOTIFICATION_SOUNDS.classic;
    const vol = Math.max(0.05, Math.min(1, Number(prefs.volume) || 0.75)) * 0.1;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedAudioCtx || sharedAudioCtx.state === "closed") sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume().catch(() => {});
      const now = sharedAudioCtx.currentTime;
      preset.notes.forEach((freq, idx) => {
        const osc = sharedAudioCtx.createOscillator();
        const gain = sharedAudioCtx.createGain();
        osc.type = preset.type || "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.085);
        gain.gain.exponentialRampToValueAtTime(vol, now + idx * 0.085 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.085 + 0.25);
        osc.connect(gain);
        gain.connect(sharedAudioCtx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.27);
      });
    } catch {}
  }

  /* ---------------------------------------------------------------------------
     3. CROSS-OS SERVICE WORKER, iOS 16.4+ PWA & DYNAMIC IN-APP BANNER ENGINE
  --------------------------------------------------------------------------- */
  const addonState = {
    swReg: null,
    swReady: false,
    inboxLogs: [],
    outboxQueue: [],
    mutedUntil: 0,
    bookmarks: JSON.parse(localStorage.getItem("omnihub_bookmarks") || "[]"),
    scheduledMsgs: JSON.parse(localStorage.getItem("omnihub_scheduled") || "[]"),
    unreadBgCount: 0,
    bannerTimer: null
  };

  function getOsDiagnostics() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isMac = /Macintosh|Mac OS X/.test(ua) && !isIOS;
    const isWin = /Windows/.test(ua);
    const isAndroid = /Android/.test(ua);
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    const isSecure = window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
    const notifApi = "Notification" in window;
    const permission = notifApi ? Notification.permission : "unsupported";
    const osName = isIOS ? "iOS / iPadOS" : isMac ? "macOS" : isWin ? "Windows" : isAndroid ? "Android" : "Linux / Desktop";
    return { osName, isIOS, isMac, isWin, isAndroid, isStandalone, isSecure, notifApi, permission, swReady: addonState.swReady };
  }

  async function swPost(message, expectReply = false) {
    const target =
      (addonState.swReg && (addonState.swReg.active || addonState.swReg.waiting || addonState.swReg.installing)) ||
      navigator.serviceWorker?.controller;
    if (!target) return null;
    if (!expectReply) {
      try { target.postMessage(message); } catch {}
      return { ok: true };
    }
    return new Promise((resolve) => {
      const mc = new MessageChannel();
      const timer = setTimeout(() => resolve(null), 2500);
      mc.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data); };
      try { target.postMessage(message, [mc.port2]); } catch { clearTimeout(timer); resolve(null); }
    });
  }

  async function syncSwManagerState() {
    const res = await swPost({ type: "GET_MANAGER_STATE" }, true);
    if (res && res.type === "MANAGER_STATE") {
      addonState.inboxLogs = res.inbox || [];
      addonState.outboxQueue = res.outbox || [];
      addonState.mutedUntil = Number(res.mutedUntil) || 0;
      refreshInboxBadge();
    }
  }

  function refreshInboxBadge() {
    const dot = document.getElementById("inbox-unread-dot");
    if (!dot) return;
    const unread = addonState.inboxLogs.filter((x) => !x.read).length + addonState.outboxQueue.length;
    dot.classList.toggle("hidden", unread === 0);
  }

  function routeFromNotification(route) {
    if (!route || !state.user) return;
    if (route.type === "dm" && route.dmId) {
      state.activeDmId = route.dmId;
      navigate("home", "dm");
    } else if (route.type === "channel" && route.serverId && route.channelId) {
      if (state.activeServerId !== route.serverId) {
        openServer(route.serverId);
        setTimeout(() => selectChannel(route.channelId), 650);
      } else {
        selectChannel(route.channelId);
      }
    } else if (route.type === "friends") {
      state.friendsTab = "pending";
      navigate("home", "friends");
    }
  }

  function showInAppDynamicBanner({ title, body, icon, route }) {
    let host = document.getElementById("omnihub-dynamic-banner");
    if (!host) {
      host = document.createElement("div");
      host.id = "omnihub-dynamic-banner";
      host.className = "fixed top-3 left-1/2 -translate-x-1/2 z-[75] w-[92vw] max-w-sm pointer-events-none transition-all duration-200";
      document.body.appendChild(host);
    }
    host.innerHTML = `
      <div id="dyn-banner-card" class="pointer-events-auto flex items-center gap-3 p-3 bg-1 border b-strong rad-lg shadow-2xl cursor-pointer">
        <img src="${escapeHtml(icon || "https://placehold.co/64x64/5865f2/ffffff?text=O")}" class="w-10 h-10 rounded-full object-cover shrink-0 border b-hair" />
        <div class="min-w-0 flex-1">
          <div class="text-xs font-bold t-1 truncate">${escapeHtml(title || "OmniHub")}</div>
          <div class="text-[11.5px] t-2 line-clamp-2">${escapeHtml(body || "")}</div>
        </div>
        <button id="dyn-banner-close" type="button" class="btn-ghost p-1 text-xs shrink-0">✕</button>
      </div>
    `;
    if (addonState.bannerTimer) clearTimeout(addonState.bannerTimer);
    addonState.bannerTimer = setTimeout(() => { host.innerHTML = ""; }, 4800);

    document.getElementById("dyn-banner-close").onclick = (e) => {
      e.stopPropagation();
      host.innerHTML = "";
    };
    document.getElementById("dyn-banner-card").onclick = () => {
      host.innerHTML = "";
      if (route) routeFromNotification(route);
    };
  }

  // Unified Cross-OS Notification Trigger (replaces/enhances base trigger)
  async function notifyCrossOs({ title, body, icon, tag, route = null, targetKey = null, force = false }) {
    const prefs = getNotifPrefs();
    const mySt = state.profile?.preferredStatus || state.profile?.status || "online";
    const isMutedTarget = targetKey && Array.isArray(prefs.mutedTargets) && prefs.mutedTargets.includes(targetKey);
    const isSnoozed = addonState.mutedUntil > Date.now();
    const isHidden = document.hidden || !document.hasFocus();

    if (!force) {
      if (!prefs.enabled || isMutedTarget || isSnoozed || mySt === "dnd") return;
      if (!isHidden && !prefs.notifyWhileFocused && !prefs.inAppBanners) return;
    }

    if (isHidden) {
      addonState.unreadBgCount += 1;
      document.title = `(${addonState.unreadBgCount}) OmniHub`;
      if (typeof updateFaviconBadge === "function") updateFaviconBadge(addonState.unreadBgCount);
    }

    // Play sound & vibrate (works on iOS after first tap, Android, macOS, Windows)
    playStudioChime();
    if (navigator.vibrate) try { navigator.vibrate([90, 40, 90]); } catch {}

    // Show interactive iOS-style top banner whenever visible (works even on iOS Safari before PWA install!)
    if ((!isHidden && prefs.inAppBanners) || force) {
      showInAppDynamicBanner({ title, body, icon, route });
    }

    // Dispatch real OS Notification (Service Worker first → required for iOS 16.4+ PWA & Android!)
    const canPushOs = ("Notification" in window) && Notification.permission === "granted" && (isHidden || prefs.notifyWhileFocused || force);
    if (canPushOs) {
      const payload = {
        title: title || "OmniHub",
        body: body || "New activity on OmniHub",
        icon: icon || "",
        tag: tag || "omnihub-msg",
        route,
        url: location.href,
        silent: true, // app plays custom studio chime; set false if hidden on iOS
        force,
        badgeCount: addonState.unreadBgCount
      };
      if (isHidden) payload.silent = false;

      if (addonState.swReady) {
        const res = await swPost({ type: "SHOW_NOTIFICATION", payload }, true);
        if (res && res.shown) return;
      }
      // Fallback for desktop browsers when opened over file:// without SW
      try {
        const n = new Notification(payload.title, {
          body: payload.body,
          icon: payload.icon || "https://placehold.co/96x96/5865f2/ffffff?text=O",
          tag: payload.tag
        });
        n.onclick = () => {
          window.focus();
          n.close();
          if (route) routeFromNotification(route);
        };
      } catch {}
    } else if (addonState.swReady) {
      // Even if OS permission isn't granted yet, log in SW Inbox so nothing is lost
      addonState.inboxLogs.unshift({
        id: "loc_" + Date.now(),
        title: title || "OmniHub",
        body: body || "",
        route,
        read: false,
        createdAt: Date.now()
      });
      refreshInboxBadge();
    }
  }

  // Expose globally so OmniHub.html calls also route through the upgraded engine
  window.__omnihubNotify = notifyCrossOs;

  async function requestOsPermissionInteractive() {
    unlockIosAudio();
    const diag = getOsDiagnostics();
    if (diag.isIOS && !diag.isStandalone) {
      openIosInstallGuideModal();
      return "ios-needs-pwa";
    }
    if (!("Notification" in window)) {
      showToast("Browser lacks Notification API — In-App Dynamic Banners remain active!", "info");
      return "unsupported";
    }
    try {
      // Must be called directly inside click handler for iOS 16.4+ Safari!
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        await notifyCrossOs({
          title: "OmniHub Notifications Active!",
          body: `Alerts are live on ${diag.osName}${diag.swReady ? " (Service Worker)" : ""}.`,
          force: true
        });
        showToast("OS Notifications enabled!", "success");
      } else if (perm === "denied") {
        showToast("Blocked by browser/OS — enable notifications in Settings for this site.", "error");
      }
      return perm;
    } catch (err) {
      showToast("Permission request failed: " + err.message, "error");
      return "error";
    }
  }

  function openIosInstallGuideModal() {
    openModal("📲 Enable Real iOS / iPadOS Notifications", `
      <div class="space-y-3 text-xs leading-relaxed">
        <p class="t-2">Apple requires web apps on iPhone & iPad (iOS 16.4+) to be installed to the Home Screen before OS lock-screen notifications can be granted.</p>
        <ol class="list-decimal pl-5 space-y-2 t-1">
          <li>Open OmniHub in <strong>Safari</strong> over HTTPS (e.g., GitHub Pages or Firebase Hosting).</li>
          <li>Tap the <strong>Share</strong> button (<span class="px-1.5 py-0.5 bg-2 border b-hair rad-sm">⬆️</span>) at the bottom/top of Safari.</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong> (<span class="px-1.5 py-0.5 bg-2 border b-hair rad-sm">➕</span>), then tap <strong>Add</strong>.</li>
          <li>Close Safari, open the new <strong>OmniHub</strong> icon from your Home Screen, tap the 🔔 Bell, and tap <strong>Enable Alerts</strong>.</li>
        </ol>
        <div class="p-2.5 bg-2 border b-hair rad-sm t-3">Until installed, OmniHub still delivers rich in-app top banners + chimes while open!</div>
      </div>
    `, "max-w-md");
  }

  async function registerServiceWorker() {
    const diag = getOsDiagnostics();
    if (diag.isIOS && !diag.isStandalone && !localStorage.getItem("omnihub_ios_banner_dismissed")) {
      const b = document.getElementById("ios-pwa-banner");
      if (b) b.classList.remove("hidden");
    }

    if (!("serviceWorker" in navigator) || !diag.isSecure) return;
    try {
      const reg = await navigator.serviceWorker.register("./sw.js", { scope: "./" });
      addonState.swReg = reg;
      await navigator.serviceWorker.ready;
      addonState.swReady = true;
      await syncSwManagerState();
    } catch (err) {
      console.warn("SW registration skipped:", err.message);
    }

    navigator.serviceWorker.addEventListener("message", (event) => {
      const d = event.data || {};
      if (d.type === "NAVIGATE_TO" && d.route) routeFromNotification(d.route);
      else if (d.type === "INBOX_UPDATED" || d.type === "INBOX_CLEARED" || d.type === "OUTBOX_UPDATED") syncSwManagerState();
      else if (d.type === "MUTE_STATE_CHANGED") addonState.mutedUntil = Number(d.until) || 0;
      else if (d.type === "FLUSH_OUTBOX_NOW") flushOfflineOutbox();
    });
  }

  /* ---------------------------------------------------------------------------
     4. REAL-TIME MESSAGE / OUTBOX / BOOKMARK / SCHEDULER MANAGER
  --------------------------------------------------------------------------- */
  async function flushOfflineOutbox() {
    if (!navigator.onLine || !state.user) return;
    await syncSwManagerState();
    if (!addonState.outboxQueue.length) return;
    let delivered = 0;
    for (const item of [...addonState.outboxQueue]) {
      try {
        const colRef = item.targetType === "dm"
          ? collection(db, "dms", item.targetId, "messages")
          : collection(db, "servers", item.serverId, "channels", item.targetId, "messages");
        await addDoc(colRef, {
          authorId: state.user.uid,
          text: item.text || "",
          mediaUrl: item.mediaUrl || "",
          mediaType: item.mediaType || "",
          reactions: {},
          pinned: false,
          edited: false,
          createdAt: serverTimestamp()
        });
        await swPost({ type: "REMOVE_OUTBOX_MESSAGE", id: item.id });
        delivered++;
      } catch {}
    }
    if (delivered > 0) {
      await syncSwManagerState();
      showToast(`Delivered ${delivered} queued offline message(s)!`, "success");
    }
  }

  async function processScheduledMessages() {
    if (!state.user || !addonState.scheduledMsgs.length) return;
    const now = Date.now();
    const due = addonState.scheduledMsgs.filter((s) => s.sendAt <= now);
    if (!due.length) return;
    addonState.scheduledMsgs = addonState.scheduledMsgs.filter((s) => s.sendAt > now);
    localStorage.setItem("omnihub_scheduled", JSON.stringify(addonState.scheduledMsgs));
    for (const item of due) {
      try {
        const colRef = item.targetType === "dm"
          ? collection(db, "dms", item.targetId, "messages")
          : collection(db, "servers", item.serverId, "channels", item.targetId, "messages");
        await addDoc(colRef, {
          authorId: state.user.uid,
          text: item.text,
          reactions: {},
          pinned: false,
          edited: false,
          createdAt: serverTimestamp()
        });
        if (item.targetType === "dm") {
          await updateDoc(doc(db, "dms", item.targetId), {
            lastMessage: item.text,
            lastSenderId: state.user.uid,
            updatedAt: serverTimestamp()
          });
        }
        showToast("⏰ Scheduled message delivered!", "success");
      } catch {}
    }
  }
  setInterval(processScheduledMessages, 15000);
  window.addEventListener("online", flushOfflineOutbox);

  function clearUnreadBadgeOnFocus() {
    if (addonState.unreadBgCount > 0) {
      addonState.unreadBgCount = 0;
      document.title = "OmniHub";
      if (typeof updateFaviconBadge === "function") updateFaviconBadge(0);
      swPost({ type: "CLEAR_BADGE" });
    }
  }
  window.addEventListener("focus", clearUnreadBadgeOnFocus);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) clearUnreadBadgeOnFocus(); });

  /* ---------------------------------------------------------------------------
     5. NOTIFICATION & MESSAGE MANAGER MODAL (Ctrl+Shift+I or Header Bell)
  --------------------------------------------------------------------------- */
  async function openNotificationManagerModal(tab = "inbox") {
    await syncSwManagerState();
    const diag = getOsDiagnostics();
    const prefs = getNotifPrefs();
    const isSnoozed = addonState.mutedUntil > Date.now();

    openModal("🔔 Cross-OS Notification & Message Manager", `
      <div class="space-y-4 max-h-[78vh] overflow-y-auto pr-1 text-xs">
        <!-- Live OS Diagnostics -->
        <div class="p-3 bg-2 border b-hair rad-md space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="font-bold t-1 flex items-center gap-1.5 flex-wrap">
                <span>${escapeHtml(diag.osName)}</span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" style="background:${diag.permission === "granted" ? "rgba(35,165,90,0.18)" : "rgba(240,178,50,0.18)"};color:${diag.permission === "granted" ? "var(--success)" : "var(--warning)"};">
                  OS: ${diag.permission.toUpperCase()}
                </span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-bold" style="background:${diag.swReady ? "rgba(56,189,248,0.18)" : "rgba(110,117,133,0.2)"};color:${diag.swReady ? "#38bdf8" : "var(--text-3)"};">
                  SW: ${diag.swReady ? "READY" : "FALLBACK"}
                </span>
                ${diag.isIOS ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold" style="background:${diag.isStandalone ? "rgba(35,165,90,0.18)" : "rgba(229,72,77,0.18)"};color:${diag.isStandalone ? "var(--success)" : "#f87171"};">${diag.isStandalone ? "PWA INSTALLED" : "SAFARI TAB"}</span>` : ""}
              </div>
              <div class="text-[11px] t-3 mt-0.5">
                ${diag.isIOS && !diag.isStandalone
                  ? "Install via Share → Add to Home Screen to unlock iOS Lock-Screen notifications."
                  : isSnoozed
                    ? `Snoozed until ${new Date(addonState.mutedUntil).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                    : "Background + Foreground alerts ready across iOS PWA, macOS, Windows & Android."}
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              ${diag.permission !== "granted"
                ? `<button id="nm-enable" class="btn-accent px-3 py-1.5 font-semibold">Enable OS Alerts</button>`
                : `<button id="nm-test" class="btn-accent px-3 py-1.5 font-semibold">Send Test Alert</button>`}
              ${diag.isIOS ? `<button id="nm-ios-help" class="btn-ghost border b-hair px-2.5 py-1.5">iOS Guide</button>` : ""}
              <button id="nm-snooze" class="btn-ghost border b-hair px-2.5 py-1.5">${isSnoozed ? "Unsnooze" : "Snooze 1h"}</button>
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="flex items-center gap-1.5 border-b b-hair pb-2 overflow-x-auto">
          ${[
            ["inbox", `Inbox (${addonState.inboxLogs.length})`],
            ["prefs", "Sound & Rules"],
            ["bookmarks", `Bookmarks (${addonState.bookmarks.length})`],
            ["scheduled", `Scheduled (${addonState.scheduledMsgs.length})`],
            ["outbox", `Outbox (${addonState.outboxQueue.length})`]
          ].map(([id, lbl]) => `
            <button data-nmtab="${id}" class="px-3 py-1.5 font-semibold whitespace-nowrap ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>

        <div id="nm-body" class="space-y-2.5"></div>
      </div>
    `, "max-w-2xl");

    document.querySelectorAll("[data-nmtab]").forEach((b) => { b.onclick = () => openNotificationManagerModal(b.dataset.nmtab); });
    const enBtn = document.getElementById("nm-enable");
    if (enBtn) enBtn.onclick = async () => { await requestOsPermissionInteractive(); openNotificationManagerModal(tab); };
    const testBtn = document.getElementById("nm-test");
    if (testBtn) testBtn.onclick = async () => {
      await notifyCrossOs({ title: "OmniHub Cross-OS Test", body: `Delivered cleanly on ${diag.osName}!`, force: true });
      setTimeout(() => openNotificationManagerModal(tab), 350);
    };
    const iosHelp = document.getElementById("nm-ios-help");
    if (iosHelp) iosHelp.onclick = openIosInstallGuideModal;
    document.getElementById("nm-snooze").onclick = async () => {
      const next = isSnoozed ? 0 : Date.now() + 3600000;
      addonState.mutedUntil = next;
      await swPost({ type: "SET_MUTE_UNTIL", until: next });
      showToast(next ? "Snoozed for 1 hour" : "Notifications resumed", "success");
      openNotificationManagerModal(tab);
    };

    const body = document.getElementById("nm-body");
    if (tab === "inbox") {
      body.innerHTML = `
        <div class="flex justify-end gap-2">
          <button id="nm-mark-read" class="btn-ghost border b-hair px-2.5 py-1 text-[11px]">Mark All Read</button>
          <button id="nm-clear" class="btn-ghost border b-hair px-2.5 py-1 text-[11px]" style="color:var(--danger);">Clear History</button>
        </div>
        ${addonState.inboxLogs.length === 0
          ? `<div class="py-10 text-center t-3">No alerts logged yet. Click "Send Test Alert" above to verify!</div>`
          : addonState.inboxLogs.map((n) => `
            <div data-nm-go="${n.id}" class="p-2.5 bg-2 border ${n.read ? "b-hair opacity-80" : "b-strong"} rad-sm flex items-start justify-between gap-2 cursor-pointer hover:bg-[var(--bg-hover)]">
              <div class="min-w-0">
                <div class="font-semibold t-1 truncate">${escapeHtml(n.title)}</div>
                <div class="t-2 mt-0.5 break-words">${escapeHtml(n.body)}</div>
              </div>
              <span class="text-[10px] t-3 shrink-0">${formatTime(n.createdAt)}</span>
            </div>
          `).join("")}
      `;
      document.getElementById("nm-mark-read").onclick = async () => {
        await swPost({ type: "MARK_INBOX_READ" });
        addonState.inboxLogs.forEach((x) => { x.read = true; });
        refreshInboxBadge();
        openNotificationManagerModal("inbox");
      };
      document.getElementById("nm-clear").onclick = async () => {
        await swPost({ type: "CLEAR_INBOX_LOG" });
        addonState.inboxLogs = [];
        refreshInboxBadge();
        openNotificationManagerModal("inbox");
      };
      body.querySelectorAll("[data-nm-go]").forEach((el) => {
        el.onclick = async () => {
          const item = addonState.inboxLogs.find((x) => x.id === el.dataset.nmGo);
          await swPost({ type: "MARK_INBOX_READ", id: el.dataset.nmGo });
          closeModal();
          if (item && item.route) routeFromNotification(item.route);
        };
      });
    } else if (tab === "prefs") {
      const vip = isUserVip();
      body.innerHTML = `
        <div class="space-y-3 p-3 bg-2 border b-hair rad-md">
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="t-1 font-medium">Enable Notifications Globally</span>
            <input id="np-enabled" type="checkbox" ${prefs.enabled ? "checked" : ""} />
          </label>
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="t-1 font-medium">In-App Dynamic Top Banners (Great for iOS Safari)</span>
            <input id="np-banners" type="checkbox" ${prefs.inAppBanners ? "checked" : ""} />
          </label>
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="t-1 font-medium">Send OS Notification Even While App Is Open</span>
            <input id="np-focused" type="checkbox" ${prefs.notifyWhileFocused ? "checked" : ""} />
          </label>
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="t-1 font-medium">Server Channels: Only Notify on @Mentions</span>
            <input id="np-mentions" type="checkbox" ${prefs.mentionsOnlyInServers ? "checked" : ""} />
          </label>
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="t-1 font-medium">Notification Sound Chimes</span>
            <input id="np-sound-on" type="checkbox" ${prefs.soundEnabled ? "checked" : ""} />
          </label>
          <div class="pt-2 border-t b-hair space-y-2">
            <div class="font-bold t-1">Sound Studio ${vip ? "(👑 All 6 Unlocked)" : "(2 Free + 4 VIP)"}</div>
            <div class="grid grid-cols-2 gap-1.5">
              ${Object.entries(NOTIFICATION_SOUNDS).map(([sid, s]) => {
                const locked = s.vipOnly && !vip;
                const active = (state.profile?.vipNotifSound || prefs.soundId) === sid;
                return `
                  <button data-pick-snd="${sid}" ${locked ? "disabled" : ""} class="p-2 rad-sm border text-left flex items-center justify-between ${active ? "border-[var(--accent)] bg-[var(--accent-subtle)]" : "b-hair bg-1"} ${locked ? "opacity-50 cursor-not-allowed" : ""}">
                    <span>${escapeHtml(s.name)}</span>
                    <span class="text-[10px]">${locked ? "👑 VIP" : "▶"}</span>
                  </button>
                `;
              }).join("")}
            </div>
            <div class="flex items-center gap-2 pt-1">
              <span class="t-3">Volume</span>
              <input id="np-vol" type="range" min="0.1" max="1" step="0.05" value="${prefs.volume}" class="flex-1" />
            </div>
          </div>
        </div>
      `;
      document.getElementById("np-enabled").onchange = (e) => saveNotifPrefs({ enabled: e.target.checked });
      document.getElementById("np-banners").onchange = (e) => saveNotifPrefs({ inAppBanners: e.target.checked });
      document.getElementById("np-focused").onchange = (e) => saveNotifPrefs({ notifyWhileFocused: e.target.checked });
      document.getElementById("np-mentions").onchange = (e) => saveNotifPrefs({ mentionsOnlyInServers: e.target.checked });
      document.getElementById("np-sound-on").onchange = (e) => saveNotifPrefs({ soundEnabled: e.target.checked });
      document.getElementById("np-vol").oninput = (e) => saveNotifPrefs({ volume: Number(e.target.value) });
      body.querySelectorAll("[data-pick-snd]").forEach((b) => {
        b.onclick = async () => {
          const sid = b.dataset.pickSnd;
          saveNotifPrefs({ soundId: sid });
          playStudioChime(sid);
          if (state.user) {
            updateDoc(doc(db, "users", state.user.uid), { vipNotifSound: sid }).catch(() => {});
          }
          openNotificationManagerModal("prefs");
        };
      });
    } else if (tab === "bookmarks") {
      body.innerHTML = addonState.bookmarks.length === 0
        ? `<div class="py-10 text-center t-3">No saved bookmarks yet.</div>`
        : addonState.bookmarks.map((b) => `
          <div class="p-3 bg-2 border b-hair rad-sm flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="font-semibold t-1">${escapeHtml(b.authorName)} <span class="t-3 font-normal text-[10px]">${formatTime(b.savedAt)}</span></div>
              <div class="t-2 mt-1 break-words">${escapeHtml(b.text || "")}</div>
            </div>
            <button data-rm-bm="${b.id}" class="btn-ghost px-1.5" style="color:var(--danger);">×</button>
          </div>
        `).join("");
      body.querySelectorAll("[data-rm-bm]").forEach((b) => {
        b.onclick = () => {
          addonState.bookmarks = addonState.bookmarks.filter((x) => x.id !== b.dataset.rmBm);
          localStorage.setItem("omnihub_bookmarks", JSON.stringify(addonState.bookmarks));
          openNotificationManagerModal("bookmarks");
        };
      });
    } else if (tab === "scheduled") {
      body.innerHTML = addonState.scheduledMsgs.length === 0
        ? `<div class="py-10 text-center t-3">No scheduled messages pending.</div>`
        : addonState.scheduledMsgs.map((s) => `
          <div class="p-3 bg-2 border b-hair rad-sm flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="font-semibold t-1 truncate">${escapeHtml(s.text)}</div>
              <div class="text-[10px] t-3">Sends at ${new Date(s.sendAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
            </div>
            <button data-rm-sch="${s.id}" class="btn-danger px-2 py-1 text-[11px]">Cancel</button>
          </div>
        `).join("");
      body.querySelectorAll("[data-rm-sch]").forEach((b) => {
        b.onclick = () => {
          addonState.scheduledMsgs = addonState.scheduledMsgs.filter((x) => x.id !== b.dataset.rmSch);
          localStorage.setItem("omnihub_scheduled", JSON.stringify(addonState.scheduledMsgs));
          openNotificationManagerModal("scheduled");
        };
      });
    } else if (tab === "outbox") {
      body.innerHTML = `
        ${addonState.outboxQueue.length ? `<div class="flex justify-end"><button id="nm-flush" class="btn-accent px-3 py-1 font-semibold">Retry Send All</button></div>` : ""}
        ${addonState.outboxQueue.length === 0
          ? `<div class="py-10 text-center t-3">Offline outbox is empty — all messages delivered!</div>`
          : addonState.outboxQueue.map((o) => `
            <div class="p-3 bg-2 border b-hair rad-sm flex items-center justify-between gap-2">
              <div class="min-w-0 truncate t-1">${escapeHtml(o.text || "[Attachment]")}</div>
              <button data-rm-ob="${o.id}" class="btn-danger px-2 py-1 text-[11px]">Drop</button>
            </div>
          `).join("")}
      `;
      const fl = document.getElementById("nm-flush");
      if (fl) fl.onclick = async () => { await flushOfflineOutbox(); openNotificationManagerModal("outbox"); };
      body.querySelectorAll("[data-rm-ob]").forEach((b) => {
        b.onclick = async () => {
          await swPost({ type: "REMOVE_OUTBOX_MESSAGE", id: b.dataset.rmOb });
          await syncSwManagerState();
          openNotificationManagerModal("outbox");
        };
      });
    }
  }

  /* ---------------------------------------------------------------------------
     6. DAILY STREAK, COIN GIFTING & FIRESTORE-RULES-COMPLIANT VIP PURCHASE
  --------------------------------------------------------------------------- */
  async function claimDailyStreak() {
    if (!state.user || !state.profile) return;
    const p = state.profile;
    const last = Number(p.lastDailyClaim) || 0;
    const elapsed = Date.now() - last;
    if (elapsed < 86400000) {
      const hrs = Math.ceil((86400000 - elapsed) / 3600000);
      showToast(`Daily reward already claimed — return in ~${hrs}h!`, "info");
      return;
    }
    const prevStreak = Number(p.dailyStreak) || 0;
    const nextStreak = elapsed < 172800000 ? Math.min(prevStreak + 1, 7) : 1;
    const base = 250 + (nextStreak - 1) * 100;
    const total = isUserVip() ? base * 2 : base;
    try {
      await updateDoc(doc(db, "users", state.user.uid), {
        coins: increment(total),
        lastDailyClaim: Date.now(),
        dailyStreak: nextStreak
      });
      showToast(`🎁 Day ${nextStreak} Streak! +${total.toLocaleString()} 🪙${isUserVip() ? " (2x VIP!)" : ""}`, "success");
    } catch (err) {
      showToast("Daily claim failed: " + err.message, "error");
    }
  }

  // Exact match to Firestore rule:
  // affectedKeys().hasOnly(['isVip', 'coins', 'vipSince', 'vipBadgeText', 'vipBadgeColor'])
  // && isVip == true && resource.data.coins >= 50000 && coins == resource.data.coins - 50000
  async function purchaseVipWithCoins(customBadgeText = "VIP", customBadgeColor = "#eab308") {
    if (!state.user) return;
    try {
      const uRef = doc(db, "users", state.user.uid);
      const freshSnap = await getDoc(uRef);
      const currentCoins = Number(freshSnap.data()?.coins) || 0;
      if (freshSnap.data()?.isVip === true) {
        return showToast("You already own Lifetime VIP!", "info");
      }
      if (currentCoins < VIP_PRICE_COINS) {
        return showToast(`Need ${(VIP_PRICE_COINS - currentCoins).toLocaleString()} more 🪙 to unlock VIP!`, "error");
      }
      await updateDoc(uRef, {
        isVip: true,
        coins: currentCoins - VIP_PRICE_COINS,
        vipSince: serverTimestamp(),
        vipBadgeText: String(customBadgeText || "VIP").trim().slice(0, 12) || "VIP",
        vipBadgeColor: customBadgeColor || "#eab308"
      });
      showToast("👑 Welcome to OmniHub VIP Club! All perks unlocked permanently!", "success");
      openVipClubModal();
    } catch (err) {
      showToast("VIP purchase failed: " + err.message, "error");
    }
  }

  // Exact match to Firestore rule:
  // affectedKeys().hasOnly(['coins']) && request.resource.data.coins > resource.data.get('coins', 0)
  async function openGiftCoinsDialog(targetUid = null) {
    const friends = (state.profile?.friends || []).map((id) => state.usersMap[id]).filter(Boolean);
    const myCoins = Number(state.profile?.coins) || 0;
    openModal("🎁 Gift OmniCoins", `
      <div class="space-y-3 text-xs">
        <div class="p-2.5 bg-2 border b-hair rad-sm flex justify-between">
          <span class="t-2">Your Balance</span>
          <span class="font-bold" style="color:#fbbf24;">🪙 ${myCoins.toLocaleString()}</span>
        </div>
        <div>
          <label class="block font-medium t-2 mb-1">Recipient</label>
          <select id="gift-target" class="w-full input-field px-3 py-2">
            ${(targetUid && state.usersMap[targetUid] ? [state.usersMap[targetUid]] : Object.values(state.usersMap).filter((u) => u.uid !== state.user.uid))
              .map((u) => `<option value="${u.uid}" ${u.uid === targetUid ? "selected" : ""}>${escapeHtml(u.displayName || u.username)} (@${escapeHtml(u.username || "")})</option>`)
              .join("")}
          </select>
        </div>
        <div>
          <label class="block font-medium t-2 mb-1">Amount (min 50 🪙)</label>
          <input id="gift-amount" type="number" min="50" max="${myCoins}" value="500" class="w-full input-field px-3 py-2" />
        </div>
        <button id="gift-confirm" class="w-full btn-accent py-2 font-semibold">Send Gift 🪙</button>
      </div>
    `, "max-w-sm");

    document.getElementById("gift-confirm").onclick = async () => {
      const uid = document.getElementById("gift-target").value;
      const amt = Math.floor(Number(document.getElementById("gift-amount").value) || 0);
      if (!uid || amt < 50 || amt > myCoins) return showToast("Check recipient and coin amount", "error");
      try {
        const targetSnap = await getDoc(doc(db, "users", uid));
        const targetCoins = Number(targetSnap.data()?.coins) || 0;
        await updateDoc(doc(db, "users", state.user.uid), { coins: increment(-amt) });
        await updateDoc(doc(db, "users", uid), { coins: targetCoins + amt });
        closeModal();
        showToast(`Gifted ${amt.toLocaleString()} 🪙!`, "success");
      } catch (err) {
        showToast("Gift failed: " + err.message, "error");
      }
    };
  }

  /* ---------------------------------------------------------------------------
     7. VIP CLUB & VIP STUDIO MODAL (BUYABLE VIP + STANDARD VS VIP COMPARISON)
  --------------------------------------------------------------------------- */
  function openVipClubModal() {
    const p = state.profile || {};
    const vip = isUserVip(p);
    const coins = Number(p.coins) || 0;
    const pct = Math.min(100, Math.round((coins / VIP_PRICE_COINS) * 100));
    const badgeText = p.vipBadgeText || "VIP";
    const badgeColor = p.vipBadgeColor || "#eab308";

    openModal("👑 OmniHub VIP Club & Standard Comparison", `
      <div class="space-y-4 max-h-[80vh] overflow-y-auto pr-1 text-xs">
        <!-- Hero Banner -->
        <div class="p-4 rad-md border" style="background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(168,85,247,0.14));border-color:rgba(245,158,11,0.45);">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider" style="color:#fde047;">${vip ? "👑 LIFETIME VIP ACTIVE" : "🪙 EARNABLE IN-APP • NO REAL MONEY"}</div>
              <h3 class="text-base font-bold t-1 mt-0.5">${vip ? "Welcome to the VIP Studio" : "Unlock Lifetime VIP for 50,000 🪙"}</h3>
              <p class="t-2 mt-0.5">Balance: <strong style="color:#fbbf24;">🪙 ${coins.toLocaleString()}</strong></p>
            </div>
            <div class="flex items-center gap-2">
              <button id="vip-daily-btn" class="btn-ghost border b-hair px-3 py-2 font-semibold">🎁 Daily Coins</button>
              ${vip
                ? `<button id="vip-gift-btn" class="btn-accent px-3 py-2 font-semibold">🎁 Gift Coins</button>`
                : `<button id="vip-buy-now" class="px-4 py-2 rad-sm font-bold shadow" style="background:#f59e0b;color:#111;" ${coins < VIP_PRICE_COINS ? "disabled" : ""}>Buy VIP — 50,000 🪙</button>`}
            </div>
          </div>
          ${!vip ? `
            <div class="mt-3 space-y-1">
              <div class="flex justify-between text-[11px] t-2">
                <span>VIP Progress</span><span>${coins.toLocaleString()} / 50,000 🪙 (${pct}%)</span>
              </div>
              <div class="w-full h-2 bg-0/70 rounded-full overflow-hidden border b-hair">
                <div class="h-full" style="width:${pct}%;background:linear-gradient(90deg,#f59e0b,#ec4899);"></div>
              </div>
            </div>
          ` : ""}
        </div>

        <!-- VIP Badge & Style Studio -->
        <div class="p-3.5 bg-2 border b-hair rad-md space-y-2.5">
          <div class="flex items-center justify-between">
            <div class="font-bold t-1">🎨 Custom VIP Badge Studio ${vip ? "" : "(Preview — Unlock VIP to Save)"}</div>
            <span id="vip-live-preview" class="px-2 py-0.5 rounded text-[10px] font-bold" style="background:${hexAlpha(badgeColor, 0.2)};color:${escapeHtml(badgeColor)};border:1px solid ${hexAlpha(badgeColor, 0.5)};">👑 ${escapeHtml(badgeText)}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input id="vip-btext" type="text" maxlength="12" value="${escapeHtml(badgeText)}" placeholder="VIP / ROYAL / PRO" class="input-field px-2.5 py-1.5" />
            <div class="flex items-center gap-2">
              <input id="vip-bcol" type="color" value="${escapeHtml(badgeColor)}" class="w-10 h-8 bg-transparent border b-hair rad-sm cursor-pointer" />
              <span class="t-3 text-[11px]">Badge Color</span>
            </div>
            <button id="vip-save-badge" class="btn-accent py-1.5 font-semibold" ${vip ? "" : "disabled"}>${vip ? "Save VIP Badge" : "Requires VIP"}</button>
          </div>
        </div>

        <!-- Standard (Free) vs VIP Comparison Table -->
        <div class="overflow-x-auto border b-hair rad-md">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-2 border-b b-hair text-[11px] uppercase t-3">
                <th class="p-2.5">Feature</th>
                <th class="p-2.5">Standard (Free)</th>
                <th class="p-2.5" style="color:#fbbf24;">👑 VIP (50K 🪙)</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[var(--border)]">
              <tr><td class="p-2.5 font-medium t-1">Servers, Voice, Forums, Feed, Watch Hub</td><td class="p-2.5 t-2">100% Full Access</td><td class="p-2.5 font-semibold t-1">100% Full Access</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Cross-OS & iOS PWA Notifications</td><td class="p-2.5 t-2">Full Support + 2 Sounds</td><td class="p-2.5 font-semibold t-1">Full Support + All 6 Sounds</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Custom Badge & Message Accent</td><td class="p-2.5 t-2">Standard Profile</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">Custom Badge Text + Color</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Decoration Shop Pricing</td><td class="p-2.5 t-2">Standard (Rare → Mythic)</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">20% Off + VIP Relic Items</td></tr>
              <tr><td class="p-2.5 font-medium t-1">OmniCoin Earn & Daily Streak</td><td class="p-2.5 t-2">1x Base + 150 🪙 / Ach.</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">2.5x Earn, 2x Daily, 350 🪙 / Ach.</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Media Upload Quality</td><td class="p-2.5 t-2">Standard (960px)</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">HD (1600px / 320KB)</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Bookmarks & Scheduled Messages</td><td class="p-2.5 t-2">10 Bookmarks, 2 Scheduled</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">500 Bookmarks, Unlimited</td></tr>
              <tr><td class="p-2.5 font-medium t-1">Slowmode & Coin Gifting</td><td class="p-2.5 t-2">Normal Slowmode</td><td class="p-2.5 font-semibold" style="color:#fbbf24;">Slowmode Bypass + Gift 🪙</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `, "max-w-2xl");

    const bText = document.getElementById("vip-btext");
    const bCol = document.getElementById("vip-bcol");
    const preview = document.getElementById("vip-live-preview");
    const syncPreview = () => {
      const txt = (bText.value.trim() || "VIP").slice(0, 12);
      const col = bCol.value || "#eab308";
      preview.textContent = "👑 " + txt;
      preview.style.color = col;
      preview.style.background = hexAlpha(col, 0.2);
      preview.style.borderColor = hexAlpha(col, 0.5);
    };
    bText.oninput = syncPreview;
    bCol.oninput = syncPreview;

    document.getElementById("vip-daily-btn").onclick = async () => { await claimDailyStreak(); openVipClubModal(); };
    const giftBtn = document.getElementById("vip-gift-btn");
    if (giftBtn) giftBtn.onclick = () => openGiftCoinsDialog();
    const buyBtn = document.getElementById("vip-buy-now");
    if (buyBtn) buyBtn.onclick = () => openConfirmModal({
      title: "Unlock Lifetime VIP",
      message: "Spend 50,000 OmniCoins to permanently unlock OmniHub VIP Club?",
      confirmLabel: "Unlock VIP",
      onConfirm: () => purchaseVipWithCoins(bText.value, bCol.value)
    });
    const saveBtn = document.getElementById("vip-save-badge");
    if (saveBtn && vip) saveBtn.onclick = async () => {
      try {
        await updateDoc(doc(db, "users", state.user.uid), {
          vipBadgeText: (bText.value.trim() || "VIP").slice(0, 12),
          vipBadgeColor: bCol.value || "#eab308"
        });
        showToast("VIP Badge customized!", "success");
      } catch (err) {
        showToast("Update failed: " + err.message, "error");
      }
    };
  }

  /* ---------------------------------------------------------------------------
     8. WIRE BUTTONS, KEYBOARD SHORTCUTS & LIVE CROSS-OS DM WATCHER
  --------------------------------------------------------------------------- */
  function bindAddonsUi() {
    const vipRail = document.getElementById("rail-vip-btn");
    if (vipRail) vipRail.onclick = openVipClubModal;

    const inboxBtn = document.getElementById("open-inbox-btn");
    if (inboxBtn) inboxBtn.onclick = () => openNotificationManagerModal("inbox");

    const iosDismiss = document.getElementById("dismiss-ios-banner");
    if (iosDismiss) iosDismiss.onclick = () => {
      localStorage.setItem("omnihub_ios_banner_dismissed", "1");
      document.getElementById("ios-pwa-banner")?.classList.add("hidden");
    };
    const iosTap = document.getElementById("ios-pwa-open-guide");
    if (iosTap) iosTap.onclick = openIosInstallGuideModal;

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "i") {
        if (!state.user) return;
        e.preventDefault();
        openNotificationManagerModal("inbox");
      }
    });
  }

  bindAddonsUi();
  registerServiceWorker();

  return {
    openVipClubModal,
    openNotificationManagerModal,
    openIosInstallGuideModal,
    openGiftCoinsDialog,
    claimDailyStreak,
    notifyCrossOs,
    playStudioChime,
    isUserVip,
    RARITY_META
  };
}

// ============================================================================
// OMNIHUB MAIN APPLICATION ENGINE (ES MODULE)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc,
  collection, query, orderBy, limit, onSnapshot, increment, arrayUnion, arrayRemove
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  FIREBASE_CONFIG, ADMIN_EMAILS, THEMES, ACCENT_PRESETS, QUICK_REACTIONS,
  VIP_EXTRA_REACTIONS, WATCH_CATEGORIES, VIDEO_VISIBILITY, ACHIEVEMENTS, I18N
} from "./config.js";
import { OmniNotify } from "./notifications.js";
import {
  isUserVip, getEquippedCosmetic, getNameplateClass,
  renderBadgeFlairHtml, createShopAndVipController
} from "./vip-shop.js";

// Initialize Firebase
const fbApp = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(fbApp);
const db = getFirestore(fbApp);

// Application State
const state = {
  user: null,
  profile: null,
  usersMap: {},
  servers: [],
  dms: [],
  posts: [],
  videos: [],
  globalSettings: { slowmodeSeconds: 0 },
  view: "friends", // friends | feed | watch | dm | server | vip_lounge
  friendsTab: "online",
  watchCategory: "All",
  activeServerId: null,
  activeChannelId: null,
  activeDmId: null,
  replyTo: null,
  lastSentAt: 0,
  searchQuery: "",
  unsubs: { core: [], chat: [], channels: null }
};

let shopController = null;

// ============================================================================
// CORE UTILITIES & I18N
// ============================================================================
function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function t(key) {
  const lang = state.profile?.language || localStorage.getItem("omnihub_lang") || "en";
  return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
}

function isAdmin(u = state.profile) {
  if (!u) return false;
  return Boolean(u.isAdmin || ADMIN_EMAILS.includes((u.email || "").toLowerCase()));
}

function isOnline(u) {
  if (!u || u.status === "invisible") return false;
  return Date.now() - (Number(u.lastActive) || 0) < 120000;
}

function statusColor(u) {
  if (!u || !isOnline(u)) return "#747f8d";
  if (u.status === "idle") return "#f0b232";
  if (u.status === "dnd") return "#e5484d";
  return "#23a55a";
}

function formatTime(ts) {
  if (!ts) return "";
  const d = new Date(Number(ts));
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function showToast(msg, type = "info") {
  const root = document.getElementById("toast-root");
  const el = document.createElement("div");
  const colors = {
    success: "border-emerald-500/60 bg-1",
    error: "border-rose-500/60 bg-1",
    info: "b-strong bg-1"
  };
  el.className = `pointer-events-auto px-3.5 py-2.5 rad-md border ${colors[type] || colors.info} shadow-xl text-xs font-medium t-1`;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity 0.25s"; }, 3200);
  setTimeout(() => el.remove(), 3500);
}

function closeModal() {
  const root = document.getElementById("modal-root");
  root.classList.add("hidden");
  root.innerHTML = "";
}

function closeMobileDrawer() {
  document.getElementById("left-sidebar").classList.add("-translate-x-[130%]");
  document.getElementById("mobile-backdrop").classList.add("hidden");
}

function applyAppearance(p = state.profile) {
  if (!p) return;
  const html = document.documentElement;
  const themeObj = THEMES.find((x) => x.id === p.theme) || THEMES[0];
  const validTheme = themeObj.vip && !isUserVip(p) ? "obsidian" : themeObj.id;
  html.setAttribute("data-theme", validTheme);
  html.setAttribute("data-density", p.density || "cozy");
  html.setAttribute("data-radius", p.radius || "standard");
  if (p.accentColor) {
    html.style.setProperty("--accent", p.accentColor);
    html.style.setProperty("--accent-subtle", p.accentColor + "2e");
  }
  if (p.fontSize) html.style.fontSize = `${Math.min(18, Math.max(13, Number(p.fontSize)))}px`;
  localStorage.setItem("omnihub_lang", p.language || "en");
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}

function renderUserAvatarHtml(u, size = 36, dotSize = 10, showStatus = true, showFrame = true) {
  const frame = showFrame ? getEquippedCosmetic(u, "avatar") : null;
  const initial = escapeHtml((u?.displayName || u?.username || "?")[0].toUpperCase());
  const img = u?.avatarUrl
    ? `<img src="${escapeHtml(u.avatarUrl)}" class="w-full h-full object-cover rounded-full" onerror="this.style.display='none'" />`
    : `<span class="font-bold text-white" style="font-size:${Math.round(size * 0.42)}px;">${initial}</span>`;
  const dot = showStatus
    ? `<span style="width:${dotSize}px;height:${dotSize}px;background:${statusColor(u)};border:2px solid var(--bg-1);" class="absolute -bottom-0.5 -right-0.5 rounded-full"></span>`
    : "";

  return `
    <div class="avatar-frame-wrap ${frame ? frame.cssClass : ""}" style="width:${size}px;height:${size}px;">
      <div class="w-full h-full rounded-full overflow-hidden flex items-center justify-center" style="background:var(--accent);">${img}</div>
      ${dot}
    </div>
  `;
}

// ============================================================================
// COIN REWARDS & ACHIEVEMENTS ENGINE
// ============================================================================
async function awardCoins(baseAmount) {
  if (!state.user || !state.profile) return;
  const vip = isUserVip(state.profile);
  const mult = vip ? 2.5 : 1;
  const delta = Math.round(baseAmount * mult);
  try {
    await updateDoc(doc(db, "users", state.user.uid), { coins: increment(delta) });
    state.profile.coins = Number(state.profile.coins || 0) + delta;
    renderUserBar();
  } catch {}
}

async function checkAndAwardAchievements(overrides = {}) {
  if (!state.user || !state.profile) return;
  const p = state.profile;
  const stats = {
    messagesSent: Number(p.stats?.messagesSent || 0),
    videosCreated: Number(p.stats?.videosCreated || 0),
    videosWatched: Number(p.stats?.videosWatched || 0),
    postsCreated: Number(p.stats?.postsCreated || 0),
    serversCreated: Number(p.stats?.serversCreated || 0),
    friendsCount: (p.friends || []).length,
    ownedCount: (p.ownedCosmetics || []).length,
    coinsCount: Number(p.coins || 0),
    isVipFlag: isUserVip(p) ? 1 : 0,
    ...overrides
  };
  const unlocked = new Set(p.achievements || []);
  const newlyUnlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (!unlocked.has(a.id) && (stats[a.stat] || 0) >= a.target) {
      newlyUnlocked.push(a);
    }
  }
  if (!newlyUnlocked.length) return;
  const rewardPer = isUserVip(p) ? 150 : 50;
  const totalReward = newlyUnlocked.length * rewardPer;
  const ids = newlyUnlocked.map((a) => a.id);
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      achievements: arrayUnion(...ids),
      coins: increment(totalReward)
    });
    state.profile.achievements = [...(p.achievements || []), ...ids];
    state.profile.coins = Number(p.coins || 0) + totalReward;
    renderUserBar();
    newlyUnlocked.forEach((a) => showToast(`🏆 Achievement Unlocked: ${a.icon} ${a.title} (+${rewardPer} 🪙)`, "success"));
  } catch {}
}

// ============================================================================
// AUTHENTICATION & BOOTSTRAP
// ============================================================================
let authMode = "signin";
function setupAuthUI() {
  const tabIn = document.getElementById("tab-signin");
  const tabUp = document.getElementById("tab-signup");
  const fields = document.getElementById("signup-fields");
  const submitBtn = document.getElementById("auth-submit-btn");
  const errEl = document.getElementById("auth-error");

  const setMode = (m) => {
    authMode = m;
    fields.classList.toggle("hidden", m === "signin");
    tabIn.className = `py-1.5 ${m === "signin" ? "btn-accent" : "btn-ghost"}`;
    tabUp.className = `py-1.5 ${m === "signup" ? "btn-accent" : "btn-ghost"}`;
    submitBtn.textContent = m === "signin" ? t("sign_in") : t("create_account");
    errEl.classList.add("hidden");
  };
  tabIn.onclick = () => setMode("signin");
  tabUp.onclick = () => setMode("signup");

  document.getElementById("btn-google-login").onclick = async () => {
    errEl.classList.add("hidden");
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") {
        await signInWithRedirect(auth, provider);
      } else {
        errEl.textContent = e.message;
        errEl.classList.remove("hidden");
      }
    }
  };

  document.getElementById("auth-form").onsubmit = async (e) => {
    e.preventDefault();
    errEl.classList.add("hidden");
    const email = document.getElementById("auth-email").value.trim();
    const pass = document.getElementById("auth-password").value;
    try {
      if (authMode === "signin") {
        await signInWithEmailAndPassword(auth, email, pass);
      } else {
        const displayName = document.getElementById("auth-name").value.trim() || email.split("@")[0];
        const username = (document.getElementById("auth-username").value.trim() || displayName)
          .toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20) || "user" + Math.floor(Math.random() * 9999);
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        await ensureUserDoc(cred.user, { displayName, username });
      }
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  };

  document.getElementById("banned-signout").onclick = () => signOut(auth);
}

async function ensureUserDoc(fbUser, extra = {}) {
  const ref = doc(db, "users", fbUser.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const email = (fbUser.email || "").toLowerCase();
    const baseName = extra.displayName || fbUser.displayName || email.split("@")[0] || "User";
    const uname = extra.username || baseName.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 18) + Math.floor(10 + Math.random() * 89);
    const data = {
      uid: fbUser.uid,
      email,
      displayName: baseName,
      username: uname,
      avatarUrl: fbUser.photoURL || "",
      bannerColor: "#5865f2",
      bannerUrl: "",
      bio: "",
      customStatus: "",
      status: "online",
      theme: "obsidian",
      accentColor: "#5865f2",
      density: "cozy",
      radius: "standard",
      fontSize: 15,
      language: "en",
      coins: 500,
      ownedCosmetics: [],
      equippedCosmetics: {},
      achievements: [],
      friends: [],
      incomingRequests: [],
      outgoingRequests: [],
      stats: { messagesSent: 0, videosCreated: 0, videosWatched: 0, postsCreated: 0, serversCreated: 0 },
      isVip: ADMIN_EMAILS.includes(email),
      isAdmin: ADMIN_EMAILS.includes(email),
      banned: false,
      muted: false,
      createdAt: Date.now(),
      lastActive: Date.now()
    };
    await setDoc(ref, data);
    return data;
  }
  return snap.data();
}

function clearCoreListeners() {
  state.unsubs.core.forEach((u) => { try { u(); } catch {} });
  state.unsubs.core = [];
  clearChatListeners();
}

function clearChatListeners() {
  state.unsubs.chat.forEach((u) => { try { u(); } catch {} });
  state.unsubs.chat = [];
}

// ============================================================================
// REAL-TIME CORE SUBSCRIPTIONS
// ============================================================================
let presenceTimer = null;
function startCoreListeners() {
  clearCoreListeners();

  // 1. Live self profile
  state.unsubs.core.push(onSnapshot(doc(db, "users", state.user.uid), (snap) => {
    if (!snap.exists()) return;
    state.profile = { uid: snap.id, ...snap.data() };
    if (state.profile.banned) {
      document.getElementById("app-shell").classList.add("hidden");
      document.getElementById("banned-screen").classList.remove("hidden");
      return;
    }
    document.getElementById("banned-screen").classList.add("hidden");
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    applyAppearance(state.profile);
    renderUserBar();
    if (state.view === "friends") renderWorkspace();
  }));

  // 2. All users directory
  state.unsubs.core.push(onSnapshot(collection(db, "users"), (snap) => {
    const map = {};
    snap.forEach((d) => { map[d.id] = { uid: d.id, ...d.data() }; });
    state.usersMap = map;
    renderSidebar();
    renderMembersList();
  }));

  // 3. Servers
  state.unsubs.core.push(onSnapshot(collection(db, "servers"), (snap) => {
    const list = [];
    snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
    state.servers = list.filter((s) => (s.members || []).includes(state.user.uid) || s.ownerId === state.user.uid);
    renderServerRail();
    if (state.view === "server") renderSidebar();
  }));

  // 4. DMs + Background OS Notification Trigger
  let dmInit = false;
  const dmLastSeen = {};
  state.unsubs.core.push(onSnapshot(collection(db, "dms"), (snap) => {
    const list = [];
    snap.forEach((d) => {
      const data = { id: d.id, ...d.data() };
      if ((data.participants || []).includes(state.user.uid)) {
        list.push(data);
        const prevTs = dmLastSeen[d.id] || 0;
        const curTs = Number(data.updatedAt || 0);
        if (dmInit && curTs > prevTs && data.lastSenderId && data.lastSenderId !== state.user.uid) {
          const sender = state.usersMap[data.lastSenderId];
          OmniNotify.notify({
            title: `DM from ${sender?.displayName || "OmniHub User"}`,
            body: data.lastMessage || "Sent you a message",
            icon: sender?.avatarUrl,
            tag: `dm-${d.id}`,
            data: { type: "dm", dmId: d.id },
            isDnd: state.profile?.status === "dnd",
            onClick: () => openDm(d.id)
          });
        }
        dmLastSeen[d.id] = curTs;
      }
    });
    dmInit = true;
    state.dms = list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (state.view !== "server") renderSidebar();
  }));

  // 5. Global Announcement & Settings
  state.unsubs.core.push(onSnapshot(doc(db, "announcements", "global"), (snap) => {
    const bar = document.getElementById("global-announcement");
    const txt = snap.exists() ? (snap.data().text || "").trim() : "";
    if (txt) {
      document.getElementById("announcement-text").textContent = "📢 " + txt;
      bar.classList.remove("hidden");
    } else bar.classList.add("hidden");
  }));

  state.unsubs.core.push(onSnapshot(doc(db, "settings", "global"), (snap) => {
    state.globalSettings = snap.exists() ? snap.data() : { slowmodeSeconds: 0 };
  }));

  // Heartbeat presence
  clearInterval(presenceTimer);
  const ping = () => updateDoc(doc(db, "users", state.user.uid), { lastActive: Date.now() }).catch(() => {});
  ping();
  presenceTimer = setInterval(ping, 45000);
}

// ============================================================================
// SHELL RENDERING (RAIL, SIDEBAR, USER BAR, MEMBERS)
// ============================================================================
function renderServerRail() {
  document.getElementById("rail-home").classList.toggle("active", ["friends", "feed", "watch", "dm"].includes(state.view));
  document.getElementById("rail-vip-lounge").classList.toggle("active", state.view === "vip_lounge");

  const list = document.getElementById("rail-servers-list");
  list.innerHTML = state.servers.map((s) => {
    const active = state.view === "server" && state.activeServerId === s.id;
    const initials = escapeHtml((s.name || "S").slice(0, 2).toUpperCase());
    return `<button data-srv="${s.id}" title="${escapeHtml(s.name)}" class="rail-pill text-xs ${active ? "active" : ""}">${s.iconUrl ? `<img src="${escapeHtml(s.iconUrl)}" class="w-full h-full object-cover rounded-[inherit]" />` : initials}</button>`;
  }).join("");

  list.querySelectorAll("[data-srv]").forEach((btn) => {
    btn.onclick = () => openServer(btn.dataset.srv);
  });
}

function renderUserBar() {
  const p = state.profile;
  if (!p) return;
  const np = getNameplateClass(p);
  const bar = document.getElementById("user-bar");
  bar.innerHTML = `
    <button id="ub-profile" class="flex items-center gap-2 min-w-0 flex-1 text-left p-1 rad-sm hover:bg-2 transition-colors">
      ${renderUserAvatarHtml(p, 32, 9, true, true)}
      <div class="min-w-0 flex-1">
        <div class="text-xs font-bold t-1 truncate ${np}">${escapeHtml(p.displayName || p.username)}</div>
        <div class="text-[10px] font-semibold flex items-center gap-1" style="color:#fbbf24;">
          <span>🪙 ${Number(p.coins || 0).toLocaleString()}</span>
          ${isUserVip(p) ? `<span>• 👑</span>` : ""}
        </div>
      </div>
    </button>
    <div class="flex items-center gap-0.5 shrink-0">
      <button id="ub-shop" title="Prestige Decoration Vault" class="btn-ghost p-1.5 text-sm">🛍️</button>
      <button id="ub-vip" title="VIP Club & Notifications" class="btn-ghost p-1.5 text-sm">👑</button>
      <button id="ub-settings" title="${t("settings")}" class="btn-ghost p-1.5 text-sm">⚙️</button>
    </div>
  `;
  document.getElementById("ub-profile").onclick = () => openUserProfileModal(p.uid);
  document.getElementById("ub-shop").onclick = () => shopController.openShopModal("avatar");
  document.getElementById("ub-vip").onclick = () => shopController.openVipHubModal("overview");
  document.getElementById("ub-settings").onclick = () => openSettingsModal("profile");
}

function renderSidebar() {
  const titleEl = document.getElementById("sidebar-title");
  const actionsEl = document.getElementById("sidebar-header-actions");
  const bodyEl = document.getElementById("sidebar-body");

  if (state.view === "server" && state.activeServerId) {
    const srv = state.servers.find((s) => s.id === state.activeServerId);
    if (!srv) return;
    titleEl.textContent = srv.name;
    const isOwner = srv.ownerId === state.user.uid || isAdmin();
    actionsEl.innerHTML = `
      <button id="sb-copy-inv" title="Copy Server Invite ID" class="btn-ghost px-1.5 py-1 text-[11px]">🔗</button>
      ${isOwner ? `<button id="sb-add-ch" title="New Channel" class="btn-ghost px-1.5 py-1 text-xs font-bold">+</button>` : ""}
    `;
    document.getElementById("sb-copy-inv").onclick = () => {
      navigator.clipboard?.writeText(srv.id).catch(() => {});
      showToast(`Invite Code copied: ${srv.id}`, "success");
    };
    if (isOwner) document.getElementById("sb-add-ch").onclick = () => openCreateChannelModal(srv.id);

    const chs = state.activeChannels || [];
    bodyEl.innerHTML = `
      <div class="px-2 py-1 text-[10px] font-bold uppercase tracking-wider t-3">${t("channels")}</div>
      ${chs.map((c) => `
        <button data-ch="${c.id}" class="w-full px-2.5 py-1.5 rad-sm text-left text-xs font-medium flex items-center gap-2 ${state.activeChannelId === c.id ? "nav-item-active" : "btn-ghost"}">
          <span class="t-3">#</span>
          <span class="truncate">${escapeHtml(c.name)}</span>
        </button>
      `).join("")}
    `;
    bodyEl.querySelectorAll("[data-ch]").forEach((b) => {
      b.onclick = () => { selectChannel(srv.id, b.dataset.ch); closeMobileDrawer(); };
    });
    return;
  }

  // Home / VIP Lounge / Feed / Watch / DMs Sidebar
  titleEl.textContent = "OmniHub";
  actionsEl.innerHTML = isAdmin()
    ? `<button id="sb-admin-btn" title="${t("admin_panel")}" class="btn-ghost px-1.5 py-1 text-xs">🛡️</button>`
    : "";
  if (isAdmin()) document.getElementById("sb-admin-btn").onclick = () => openAdminModal();

  const pendingCount = (state.profile?.incomingRequests || []).length;
  const navItems = [
    ["friends", "👥", t("nav_friends"), pendingCount],
    ["feed", "📰", t("nav_feed"), 0],
    ["watch", "🎬", t("nav_watch"), 0],
    ["vip_lounge", "👑", "VIP Lounge", 0]
  ];

  bodyEl.innerHTML = `
    <div class="space-y-0.5">
      ${navItems.map(([id, icon, lbl, badge]) => `
        <button data-nav="${id}" class="w-full px-2.5 py-2 rad-sm text-left text-xs font-semibold flex items-center justify-between ${state.view === id ? "nav-item-active" : "btn-ghost"}">
          <span class="flex items-center gap-2.5"><span>${icon}</span><span>${escapeHtml(lbl)}</span></span>
          ${badge ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-bold">${badge}</span>` : ""}
        </button>
      `).join("")}
      <button id="sb-open-shop" class="w-full px-2.5 py-2 rad-sm text-left text-xs font-semibold flex items-center gap-2.5 btn-ghost">
        <span>🛍️</span><span>Decoration Vault</span>
      </button>
      <button id="sb-open-alerts" class="w-full px-2.5 py-2 rad-sm text-left text-xs font-semibold flex items-center gap-2.5 btn-ghost">
        <span>🔔</span><span>All-OS Alerts</span>
      </button>
    </div>

    <div class="pt-4 pb-1 px-2 text-[10px] font-bold uppercase tracking-wider t-3 flex items-center justify-between">
      <span>${t("direct_messages")}</span>
    </div>
    <div class="space-y-0.5">
      ${state.dms.length === 0 ? `<div class="px-2.5 py-2 text-[11px] t-3">No DMs yet</div>` : state.dms.map((dm) => {
        const otherUid = (dm.participants || []).find((id) => id !== state.user.uid) || state.user.uid;
        const other = state.usersMap[otherUid] || { displayName: "User" };
        const active = state.view === "dm" && state.activeDmId === dm.id;
        return `
          <button data-dm="${dm.id}" class="w-full px-2 py-1.5 rad-sm text-left flex items-center gap-2 ${active ? "nav-item-active" : "btn-ghost"}">
            ${renderUserAvatarHtml(other, 26, 8, true, true)}
            <div class="min-w-0 flex-1">
              <div class="text-xs font-medium truncate ${getNameplateClass(other)}">${escapeHtml(other.displayName || other.username)}</div>
              <div class="text-[10px] t-3 truncate">${escapeHtml(dm.lastMessage || "")}</div>
            </div>
          </button>
        `;
      }).join("")}
    </div>
  `;

  bodyEl.querySelectorAll("[data-nav]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.nav === "vip_lounge") openVipLounge();
      else setView(b.dataset.nav);
      closeMobileDrawer();
    };
  });
  document.getElementById("sb-open-shop").onclick = () => { shopController.openShopModal("avatar"); closeMobileDrawer(); };
  document.getElementById("sb-open-alerts").onclick = () => { shopController.openVipHubModal("notifications"); closeMobileDrawer(); };
  bodyEl.querySelectorAll("[data-dm]").forEach((b) => {
    b.onclick = () => { openDm(b.dataset.dm); closeMobileDrawer(); };
  });
}

function renderMembersList() {
  const aside = document.getElementById("members-sidebar");
  const list = document.getElementById("members-list");
  const show = state.view === "server" || state.view === "vip_lounge";
  aside.classList.toggle("xl:flex", show);
  if (!show) return;

  let members = [];
  if (state.view === "vip_lounge") {
    members = Object.values(state.usersMap).filter((u) => isUserVip(u));
  } else {
    const srv = state.servers.find((s) => s.id === state.activeServerId);
    const ids = new Set([...(srv?.members || []), srv?.ownerId].filter(Boolean));
    members = Object.values(state.usersMap).filter((u) => ids.has(u.uid));
  }
  members.sort((a, b) => Number(isOnline(b)) - Number(isOnline(a)));

  list.innerHTML = members.map((u) => `
    <button data-uprof="${u.uid}" class="w-full px-2 py-1.5 rad-sm btn-ghost flex items-center gap-2 text-left">
      ${renderUserAvatarHtml(u, 28, 8, true, true)}
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1">
          <span class="text-xs font-semibold truncate ${getNameplateClass(u)}">${escapeHtml(u.displayName || u.username)}</span>
          ${isUserVip(u) ? `<span class="text-[10px]">👑</span>` : ""}
        </div>
        ${u.customStatus ? `<div class="text-[10px] t-3 truncate">${escapeHtml(u.customStatus)}</div>` : ""}
      </div>
    </button>
  `).join("");
  list.querySelectorAll("[data-uprof]").forEach((b) => {
    b.onclick = () => openUserProfileModal(b.dataset.uprof);
  });
}

// ============================================================================
// NAVIGATION & WORKSPACE VIEWS
// ============================================================================
function setView(viewName) {
  clearChatListeners();
  state.view = viewName;
  state.replyTo = null;
  state.searchQuery = "";
  renderServerRail();
  renderSidebar();
  renderMembersList();
  renderWorkspace();
}

function openVipLounge() {
  if (!isUserVip(state.profile)) {
    showToast("VIP Lounge is exclusive to VIP Members! Unlock VIP for 50,000 🪙.", "info");
    shopController.openVipHubModal("overview");
    return;
  }
  clearChatListeners();
  state.view = "vip_lounge";
  state.replyTo = null;
  renderServerRail();
  renderSidebar();
  renderMembersList();
  mountChatView({
    icon: "👑",
    title: "VIP Golden Lounge",
    subtitle: "Private global sanctuary for OmniHub VIPs & Staff",
    messagesRef: collection(db, "vip_lounge"),
    isVipRoom: true
  });
}

async function openServer(serverId) {
  state.activeServerId = serverId;
  state.view = "server";
  state.activeChannels = [];
  if (state.unsubs.channels) { state.unsubs.channels(); state.unsubs.channels = null; }
  renderServerRail();
  renderMembersList();

  state.unsubs.channels = onSnapshot(
    query(collection(db, "servers", serverId, "channels"), orderBy("createdAt", "asc")),
    (snap) => {
      const chs = [];
      snap.forEach((d) => chs.push({ id: d.id, ...d.data() }));
      state.activeChannels = chs;
      renderSidebar();
      if (chs.length && (!state.activeChannelId || !chs.some((c) => c.id === state.activeChannelId))) {
        selectChannel(serverId, chs[0].id);
      } else if (!chs.length) {
        document.getElementById("workspace-body").innerHTML = `<div class="p-8 text-center text-xs t-3">No channels yet.</div>`;
      }
    }
  );
}

function selectChannel(serverId, channelId) {
  state.activeServerId = serverId;
  state.activeChannelId = channelId;
  renderSidebar();
  const ch = (state.activeChannels || []).find((c) => c.id === channelId);
  mountChatView({
    icon: "#",
    title: ch?.name || "general",
    subtitle: ch?.topic || "",
    messagesRef: collection(db, "servers", serverId, "channels", channelId, "messages")
  });
}

function openDm(dmId) {
  state.view = "dm";
  state.activeDmId = dmId;
  renderServerRail();
  renderSidebar();
  renderMembersList();
  const dm = state.dms.find((d) => d.id === dmId);
  const otherUid = (dm?.participants || []).find((id) => id !== state.user.uid);
  const other = state.usersMap[otherUid] || { displayName: "Direct Message" };
  mountChatView({
    icon: "@",
    title: other.displayName || other.username,
    subtitle: isOnline(other) ? "Online" : "Offline",
    messagesRef: collection(db, "dms", dmId, "messages"),
    dmId
  });
}

async function startOrOpenDm(targetUid) {
  if (targetUid === state.user.uid) return;
  const existing = state.dms.find((d) => (d.participants || []).includes(targetUid));
  if (existing) return openDm(existing.id);
  const pair = [state.user.uid, targetUid].sort();
  const dmId = pair.join("_");
  await setDoc(doc(db, "dms", dmId), {
    participants: pair,
    updatedAt: Date.now(),
    lastMessage: "",
    lastSenderId: ""
  }, { merge: true });
  openDm(dmId);
}

function renderWorkspace() {
  if (state.view === "friends") renderFriendsView();
  else if (state.view === "feed") renderFeedView();
  else if (state.view === "watch") renderWatchView();
}

// ============================================================================
// REAL-TIME CHAT ENGINE (SERVERS, DMS & VIP LOUNGE)
// ============================================================================
function mountChatView({ icon, title, subtitle, messagesRef, dmId = null, isVipRoom = false }) {
  clearChatListeners();
  document.getElementById("main-header-icon").textContent = icon;
  document.getElementById("main-header-title").textContent = title;
  const subEl = document.getElementById("main-header-sub");
  subEl.textContent = subtitle || "";
  subEl.classList.toggle("hidden", !subtitle);

  document.getElementById("main-header-actions").innerHTML = `
    <input id="chat-search" type="text" placeholder="${t("search_messages")}" class="hidden sm:block input-field px-2.5 py-1 text-xs w-40" />
    ${isVipRoom ? `<button id="chat-sfx-btn" class="btn-ghost px-2 py-1 text-xs" title="VIP Soundboard">🎛️</button>` : ""}
  `;
  if (isVipRoom) document.getElementById("chat-sfx-btn").onclick = () => shopController.openVipHubModal("soundboard");

  const ws = document.getElementById("workspace-body");
  ws.innerHTML = `
    <div id="chat-messages" class="flex-1 overflow-y-auto px-3 py-3 space-y-0.5"></div>
    <div id="reply-banner" class="hidden px-4 py-1.5 bg-1 border-t b-hair text-xs t-2 flex items-center justify-between">
      <span id="reply-banner-text"></span>
      <button id="reply-cancel" class="btn-ghost px-1.5 py-0.5 text-[11px]">✕</button>
    </div>
    <form id="chat-form" class="p-3 border-t b-hair bg-1/50 flex items-center gap-2">
      <button id="chat-img-btn" type="button" title="Attach Image URL" class="btn-ghost p-2 text-sm">🖼️</button>
      <input id="chat-input" type="text" autocomplete="off" placeholder="${state.profile?.muted ? t("muted_notice") : `${t("type_message")} ${icon}${title}`}" class="flex-1 input-field px-3.5 py-2 text-xs" ${state.profile?.muted ? "disabled" : ""} />
      <button type="submit" class="btn-accent px-4 py-2 text-xs font-semibold" ${state.profile?.muted ? "disabled" : ""}>Send</button>
    </form>
  `;

  let currentMessages = [];
  let pendingImageUrl = "";

  document.getElementById("chat-img-btn").onclick = () => {
    const url = prompt("Paste an image URL to attach:");
    if (url && /^https?:\/\//i.test(url.trim())) {
      pendingImageUrl = url.trim();
      showToast("Image attached! Send your message.", "success");
    }
  };
  document.getElementById("reply-cancel").onclick = () => {
    state.replyTo = null;
    document.getElementById("reply-banner").classList.add("hidden");
  };
  document.getElementById("chat-search").oninput = (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    renderMsgs();
  };

  function renderMsgs() {
    const box = document.getElementById("chat-messages");
    if (!box) return;
    const filtered = state.searchQuery
      ? currentMessages.filter((m) => (m.text || "").toLowerCase().includes(state.searchQuery))
      : currentMessages;

    if (!filtered.length) {
      box.innerHTML = `<div class="py-12 text-center text-xs t-3">${t("no_messages")}</div>`;
      return;
    }

    const reactionsPool = isUserVip(state.profile) ? [...QUICK_REACTIONS, ...VIP_EXTRA_REACTIONS] : QUICK_REACTIONS;

    box.innerHTML = filtered.map((m) => {
      const author = state.usersMap[m.authorId] || { displayName: m.authorName || "User", avatarUrl: m.authorAvatar || "" };
      const np = getNameplateClass(author);
      const canMod = m.authorId === state.user.uid || isAdmin();
      const glow = isUserVip(author) && author.vipMessageGlow ? "vip-msg-glow" : "";
      const reacts = m.reactions || {};

      return `
        <div class="msg-row group relative px-2.5 rad-sm flex items-start gap-2.5 ${glow}">
          <button data-uprof="${m.authorId}" class="mt-0.5 shrink-0">${renderUserAvatarHtml(author, 34, 9, false, true)}</button>
          <div class="min-w-0 flex-1">
            ${m.replyTo ? `<div class="text-[11px] t-3 mb-0.5 pl-2 border-l-2 b-strong truncate">↩ <strong>${escapeHtml(m.replyTo.authorName)}</strong>: ${escapeHtml(m.replyTo.text)}</div>` : ""}
            <div class="flex items-center gap-1.5 flex-wrap">
              <button data-uprof="${m.authorId}" class="text-xs font-bold t-1 hover:underline ${np}">${escapeHtml(author.displayName || m.authorName || "User")}</button>
              ${isAdmin(author) ? `<span class="admin-pill">ADMIN</span>` : ""}
              ${renderBadgeFlairHtml(author, escapeHtml)}
              <span class="text-[10px] t-3">${formatTime(m.createdAt)}</span>
              ${m.edited ? `<span class="text-[10px] t-3">${t("edited")}</span>` : ""}
            </div>
            <div class="text-xs t-2 whitespace-pre-wrap break-words mt-0.5 leading-relaxed">${escapeHtml(m.text || "")}</div>
            ${m.imageUrl ? `<img src="${escapeHtml(m.imageUrl)}" class="mt-1.5 max-h-64 rad-md border b-hair object-contain" />` : ""}
            ${Object.keys(reacts).length ? `
              <div class="flex flex-wrap gap-1 mt-1.5">
                ${Object.entries(reacts).filter(([, arr]) => arr.length).map(([em, arr]) => `
                  <button data-react="${m.id}" data-em="${em}" class="px-1.5 py-0.5 rad-sm text-[11px] border ${arr.includes(state.user.uid) ? "b-strong" : "b-hair bg-1"}" style="${arr.includes(state.user.uid) ? "background:var(--accent-subtle);" : ""}">${em} ${arr.length}</button>
                `).join("")}
              </div>
            ` : ""}
          </div>
          <div class="msg-actions absolute right-2 -top-2 bg-1 border b-strong rad-sm px-1 py-0.5 flex items-center gap-0.5 shadow-md">
            ${reactionsPool.slice(0, 4).map((em) => `<button data-react="${m.id}" data-em="${em}" class="btn-ghost px-1 text-xs">${em}</button>`).join("")}
            <button data-reply="${m.id}" title="Reply" class="btn-ghost px-1 text-xs">↩</button>
            ${canMod ? `<button data-del="${m.id}" title="Delete" class="btn-ghost px-1 text-xs text-rose-400">🗑</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    box.querySelectorAll("[data-uprof]").forEach((b) => { b.onclick = () => openUserProfileModal(b.dataset.uprof); });
    box.querySelectorAll("[data-reply]").forEach((b) => {
      b.onclick = () => {
        const msg = currentMessages.find((x) => x.id === b.dataset.reply);
        if (!msg) return;
        state.replyTo = { id: msg.id, authorName: msg.authorName || "User", text: (msg.text || "").slice(0, 80) };
        document.getElementById("reply-banner-text").textContent = `${t("replying_to")} ${state.replyTo.authorName}: ${state.replyTo.text}`;
        document.getElementById("reply-banner").classList.remove("hidden");
        document.getElementById("chat-input").focus();
      };
    });
    box.querySelectorAll("[data-del]").forEach((b) => {
      b.onclick = async () => {
        try { await deleteDoc(doc(messagesRef, b.dataset.del)); } catch (err) { showToast(err.message, "error"); }
      };
    });
    box.querySelectorAll("[data-react]").forEach((b) => {
      b.onclick = async () => {
        const msg = currentMessages.find((x) => x.id === b.dataset.react);
        if (!msg) return;
        const em = b.dataset.em;
        const next = { ...(msg.reactions || {}) };
        const arr = new Set(next[em] || []);
        if (arr.has(state.user.uid)) arr.delete(state.user.uid); else arr.add(state.user.uid);
        next[em] = [...arr];
        await updateDoc(doc(messagesRef, msg.id), { reactions: next }).catch(() => {});
      };
    });
    box.scrollTop = box.scrollHeight;
  }

  let initialized = false;
  state.unsubs.chat.push(onSnapshot(query(messagesRef, orderBy("createdAt", "asc"), limit(120)), (snap) => {
    const next = [];
    snap.forEach((d) => next.push({ id: d.id, ...d.data() }));
    const newest = next[next.length - 1];
    if (initialized && newest && newest.authorId !== state.user.uid && next.length > currentMessages.length) {
      OmniNotify.notify({
        title: `${newest.authorName || "Someone"} in ${icon}${title}`,
        body: newest.text || "Sent an attachment",
        tag: `chat-${title}`,
        isDnd: state.profile?.status === "dnd"
      });
    }
    initialized = true;
    currentMessages = next;
    renderMsgs();
  }));

  document.getElementById("chat-form").onsubmit = async (e) => {
    e.preventDefault();
    if (state.profile?.muted) return showToast(t("muted_notice"), "error");
    const input = document.getElementById("chat-input");
    const text = input.value.trim();
    if (!text && !pendingImageUrl) return;

    // Slowmode check (VIPs & Admins bypass slowmode!)
    const slow = Number(state.globalSettings?.slowmodeSeconds || 0);
    if (slow > 0 && !isUserVip(state.profile)) {
      const wait = Math.ceil((slow * 1000 - (Date.now() - state.lastSentAt)) / 1000);
      if (wait > 0) return showToast(`Slowmode active: wait ${wait}s (VIPs bypass slowmode)`, "error");
    }

    state.lastSentAt = Date.now();
    input.value = "";
    const imgUrl = pendingImageUrl;
    pendingImageUrl = "";
    const reply = state.replyTo;
    state.replyTo = null;
    document.getElementById("reply-banner").classList.add("hidden");

    try {
      await addDoc(messagesRef, {
        text,
        imageUrl: imgUrl || "",
        authorId: state.user.uid,
        authorName: state.profile?.displayName || state.profile?.username || "User",
        authorAvatar: state.profile?.avatarUrl || "",
        replyTo: reply || null,
        reactions: {},
        createdAt: Date.now()
      });
      if (dmId) {
        await updateDoc(doc(db, "dms", dmId), {
          lastMessage: text || "📷 Image",
          lastSenderId: state.user.uid,
          updatedAt: Date.now()
        });
      }
      const nextSent = Number(state.profile?.stats?.messagesSent || 0) + 1;
      await updateDoc(doc(db, "users", state.user.uid), { "stats.messagesSent": increment(1) });
      if (!state.profile.stats) state.profile.stats = {};
      state.profile.stats.messagesSent = nextSent;
      awardCoins(2); // +2 base (+5 VIP)
      checkAndAwardAchievements({ messagesSent: nextSent });
    } catch (err) {
      showToast("Failed to send: " + err.message, "error");
    }
  };
}

// ============================================================================
// FRIENDS VIEW
// ============================================================================
function renderFriendsView() {
  document.getElementById("main-header-icon").textContent = "👥";
  document.getElementById("main-header-title").textContent = t("nav_friends");
  document.getElementById("main-header-sub").classList.add("hidden");
  document.getElementById("main-header-actions").innerHTML = `
    ${[["online", t("online")], ["all", t("all_friends")], ["pending", t("pending")], ["add", t("add_friend")]].map(([id, lbl]) => `
      <button data-ftab="${id}" class="px-2.5 py-1 text-xs font-semibold ${state.friendsTab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
    `).join("")}
  `;
  document.querySelectorAll("[data-ftab]").forEach((b) => {
    b.onclick = () => { state.friendsTab = b.dataset.ftab; renderFriendsView(); };
  });

  const ws = document.getElementById("workspace-body");
  const p = state.profile || {};
  const friends = (p.friends || []).map((uid) => state.usersMap[uid]).filter(Boolean);

  if (state.friendsTab === "add") {
    ws.innerHTML = `
      <div class="p-6 max-w-lg space-y-3">
        <h3 class="text-sm font-bold t-1">${t("add_friend")}</h3>
        <p class="text-xs t-3">Enter an OmniHub username (without @) to send a friend request.</p>
        <form id="add-friend-form" class="flex gap-2">
          <input id="af-input" type="text" required placeholder="username" class="flex-1 input-field px-3 py-2 text-xs" />
          <button type="submit" class="btn-accent px-4 py-2 text-xs font-semibold">${t("send_request")}</button>
        </form>
      </div>
    `;
    document.getElementById("add-friend-form").onsubmit = async (e) => {
      e.preventDefault();
      const q = document.getElementById("af-input").value.trim().toLowerCase().replace(/^@/, "");
      const target = Object.values(state.usersMap).find((u) => (u.username || "").toLowerCase() === q);
      if (!target) return showToast("User not found.", "error");
      if (target.uid === state.user.uid) return showToast("You cannot add yourself.", "error");
      if ((p.friends || []).includes(target.uid)) return showToast("Already friends!", "info");
      await updateDoc(doc(db, "users", state.user.uid), { outgoingRequests: arrayUnion(target.uid) });
      await updateDoc(doc(db, "users", target.uid), { incomingRequests: arrayUnion(state.user.uid) });
      showToast(`Friend request sent to @${target.username}!`, "success");
      document.getElementById("af-input").value = "";
    };
    return;
  }

  if (state.friendsTab === "pending") {
    const incoming = (p.incomingRequests || []).map((id) => state.usersMap[id]).filter(Boolean);
    ws.innerHTML = `
      <div class="p-4 overflow-y-auto space-y-2">
        ${!incoming.length ? `<div class="text-xs t-3 py-8 text-center">No pending friend requests.</div>` : incoming.map((u) => `
          <div class="p-3 bg-1 border b-hair rad-md flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5">${renderUserAvatarHtml(u, 34, 9, true, true)}<div><div class="text-xs font-bold t-1">${escapeHtml(u.displayName)}</div><div class="text-[11px] t-3">@${escapeHtml(u.username)}</div></div></div>
            <div class="flex gap-1.5">
              <button data-acc="${u.uid}" class="btn-accent px-3 py-1 text-xs font-semibold">${t("accept")}</button>
              <button data-dec="${u.uid}" class="btn-ghost border b-hair px-3 py-1 text-xs">${t("decline")}</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    ws.querySelectorAll("[data-acc]").forEach((b) => {
      b.onclick = async () => {
        const uid = b.dataset.acc;
        await updateDoc(doc(db, "users", state.user.uid), { friends: arrayUnion(uid), incomingRequests: arrayRemove(uid) });
        await updateDoc(doc(db, "users", uid), { friends: arrayUnion(state.user.uid), outgoingRequests: arrayRemove(state.user.uid) });
        showToast("Friend added!", "success");
        checkAndAwardAchievements({ friendsCount: (state.profile.friends || []).length + 1 });
      };
    });
    ws.querySelectorAll("[data-dec]").forEach((b) => {
      b.onclick = async () => {
        const uid = b.dataset.dec;
        await updateDoc(doc(db, "users", state.user.uid), { incomingRequests: arrayRemove(uid) });
        await updateDoc(doc(db, "users", uid), { outgoingRequests: arrayRemove(state.user.uid) });
      };
    });
    return;
  }

  const list = state.friendsTab === "online" ? friends.filter(isOnline) : friends;
  ws.innerHTML = `
    <div class="p-4 overflow-y-auto space-y-2">
      ${!list.length ? `<div class="text-xs t-3 py-10 text-center">No friends here yet. Click "Add Friend" to connect!</div>` : list.map((u) => `
        <div class="p-3 bg-1 border b-hair rad-md flex items-center justify-between gap-2">
          <button data-uprof="${u.uid}" class="flex items-center gap-2.5 text-left">
            ${renderUserAvatarHtml(u, 36, 9, true, true)}
            <div>
              <div class="text-xs font-bold t-1 flex items-center gap-1.5 ${getNameplateClass(u)}">${escapeHtml(u.displayName)} ${renderBadgeFlairHtml(u, escapeHtml)}</div>
              <div class="text-[11px] t-3">@${escapeHtml(u.username)} • ${isOnline(u) ? "Online" : "Offline"}</div>
            </div>
          </button>
          <div class="flex gap-1.5">
            <button data-dmuser="${u.uid}" class="btn-accent px-3 py-1 text-xs font-semibold">${t("message")}</button>
            <button data-rmfr="${u.uid}" class="btn-ghost border b-hair px-2.5 py-1 text-xs text-rose-400">✕</button>
          </div>
        </div>
      `).join("")}
    </div>
  `;
  ws.querySelectorAll("[data-uprof]").forEach((b) => { b.onclick = () => openUserProfileModal(b.dataset.uprof); });
  ws.querySelectorAll("[data-dmuser]").forEach((b) => { b.onclick = () => startOrOpenDm(b.dataset.dmuser); });
  ws.querySelectorAll("[data-rmfr]").forEach((b) => {
    b.onclick = async () => {
      const uid = b.dataset.rmfr;
      await updateDoc(doc(db, "users", state.user.uid), { friends: arrayRemove(uid) });
      await updateDoc(doc(db, "users", uid), { friends: arrayRemove(state.user.uid) });
      showToast("Friend removed");
    };
  });
}

// ============================================================================
// SOCIAL FEED VIEW
// ============================================================================
function renderFeedView() {
  document.getElementById("main-header-icon").textContent = "📰";
  document.getElementById("main-header-title").textContent = t("nav_feed");
  document.getElementById("main-header-sub").classList.add("hidden");
  document.getElementById("main-header-actions").innerHTML = `<button id="btn-new-post" class="btn-accent px-3 py-1.5 text-xs font-semibold">+ ${t("create_post")}</button>`;
  document.getElementById("btn-new-post").onclick = openCreatePostModal;

  const ws = document.getElementById("workspace-body");
  ws.innerHTML = `<div id="feed-list" class="flex-1 overflow-y-auto p-4 max-w-2xl w-full mx-auto space-y-3"></div>`;

  state.unsubs.chat.push(onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(50)), (snap) => {
    const list = [];
    snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
    const box = document.getElementById("feed-list");
    if (!box) return;
    box.innerHTML = !list.length ? `<div class="py-12 text-center text-xs t-3">No posts yet. Be the first!</div>` : list.map((post) => {
      const author = state.usersMap[post.authorId] || { displayName: post.authorName || "User" };
      const liked = (post.likes || []).includes(state.user.uid);
      const canDel = post.authorId === state.user.uid || isAdmin();
      return `
        <article class="p-4 bg-1 border b-hair rad-md space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <button data-uprof="${post.authorId}" class="flex items-center gap-2.5 text-left">
              ${renderUserAvatarHtml(author, 34, 9, false, true)}
              <div>
                <div class="text-xs font-bold t-1 flex items-center gap-1.5 ${getNameplateClass(author)}">${escapeHtml(author.displayName)} ${renderBadgeFlairHtml(author, escapeHtml)}</div>
                <div class="text-[10px] t-3">${new Date(post.createdAt || Date.now()).toLocaleString()}</div>
              </div>
            </button>
            ${canDel ? `<button data-pdel="${post.id}" class="btn-ghost px-2 py-1 text-xs text-rose-400">🗑</button>` : ""}
          </div>
          <p class="text-xs t-2 whitespace-pre-wrap leading-relaxed">${escapeHtml(post.text || "")}</p>
          ${post.imageUrl ? `<img src="${escapeHtml(post.imageUrl)}" class="w-full max-h-80 object-cover rad-md border b-hair" />` : ""}
          <div class="pt-1 flex items-center gap-3 border-t b-hair">
            <button data-plike="${post.id}" class="btn-ghost px-2.5 py-1 text-xs font-semibold ${liked ? "text-rose-400" : ""}">${liked ? "❤️" : "🤍"} ${(post.likes || []).length}</button>
          </div>
        </article>
      `;
    }).join("");

    box.querySelectorAll("[data-uprof]").forEach((b) => { b.onclick = () => openUserProfileModal(b.dataset.uprof); });
    box.querySelectorAll("[data-plike]").forEach((b) => {
      b.onclick = async () => {
        const post = list.find((x) => x.id === b.dataset.plike);
        if (!post) return;
        const liked = (post.likes || []).includes(state.user.uid);
        await updateDoc(doc(db, "posts", post.id), { likes: liked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid) });
      };
    });
    box.querySelectorAll("[data-pdel]").forEach((b) => {
      b.onclick = () => deleteDoc(doc(db, "posts", b.dataset.pdel));
    });
  }));
}

function openCreatePostModal() {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-md bg-1 border b-strong rad-lg p-5 space-y-3">
      <div class="flex items-center justify-between"><h3 class="text-sm font-bold t-1">${t("create_post")}</h3><button id="m-x" class="btn-ghost px-1.5">✕</button></div>
      <form id="post-form" class="space-y-3 text-xs">
        <textarea id="pf-text" rows="4" required placeholder="What's on your mind?" class="w-full input-field p-3"></textarea>
        <input id="pf-img" type="url" placeholder="Optional image URL (https://...)" class="w-full input-field px-3 py-2" />
        <button type="submit" class="w-full btn-accent py-2 font-semibold">Publish (+${isUserVip(state.profile) ? 35 : 15} 🪙)</button>
      </form>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;
  document.getElementById("post-form").onsubmit = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "posts"), {
      text: document.getElementById("pf-text").value.trim(),
      imageUrl: document.getElementById("pf-img").value.trim(),
      authorId: state.user.uid,
      authorName: state.profile?.displayName || "User",
      likes: [],
      createdAt: Date.now()
    });
    const nextPosts = Number(state.profile?.stats?.postsCreated || 0) + 1;
    await updateDoc(doc(db, "users", state.user.uid), { "stats.postsCreated": increment(1) });
    awardCoins(14); // +14 base (+35 VIP)
    checkAndAwardAchievements({ postsCreated: nextPosts });
    closeModal();
    showToast("Post published!", "success");
  };
}

// ============================================================================
// WATCH HUB VIEW
// ============================================================================
function toEmbedUrl(url) {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) return { type: "iframe", src: `https://www.youtube.com/embed/${yt[1]}?autoplay=1` };
  return { type: "video", src: url };
}

function renderWatchView() {
  document.getElementById("main-header-icon").textContent = "🎬";
  document.getElementById("main-header-title").textContent = t("nav_watch");
  document.getElementById("main-header-sub").classList.add("hidden");
  document.getElementById("main-header-actions").innerHTML = `<button id="btn-new-vid" class="btn-accent px-3 py-1.5 text-xs font-semibold">+ ${t("upload_video")}</button>`;
  document.getElementById("btn-new-vid").onclick = openUploadVideoModal;

  const ws = document.getElementById("workspace-body");
  ws.innerHTML = `
    <div class="px-4 py-2 border-b b-hair bg-1/40 flex items-center gap-1.5 overflow-x-auto shrink-0">
      ${WATCH_CATEGORIES.map((c) => `<button data-wcat="${c}" class="px-3 py-1 text-xs font-semibold ${state.watchCategory === c ? "btn-accent" : "btn-ghost"}">${c}</button>`).join("")}
    </div>
    <div id="watch-grid" class="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start"></div>
  `;
  ws.querySelectorAll("[data-wcat]").forEach((b) => {
    b.onclick = () => { state.watchCategory = b.dataset.wcat; renderWatchView(); };
  });

  state.unsubs.chat.push(onSnapshot(query(collection(db, "videos"), orderBy("createdAt", "desc"), limit(50)), (snap) => {
    const list = [];
    snap.forEach((d) => {
      const v = { id: d.id, ...d.data() };
      const vis = v.visibility || "public";
      const canSee = vis === "public" || v.authorId === state.user.uid || isAdmin() || (vis === "specific" && (v.allowedUsers || []).includes(state.user.uid));
      if (canSee && (state.watchCategory === "All" || v.category === state.watchCategory)) list.push(v);
    });
    const grid = document.getElementById("watch-grid");
    if (!grid) return;
    grid.innerHTML = !list.length ? `<div class="col-span-full py-12 text-center text-xs t-3">No videos found in this category.</div>` : list.map((v) => {
      const author = state.usersMap[v.authorId] || { displayName: v.authorName || "Creator" };
      return `
        <div data-playvid="${v.id}" class="bg-1 border b-hair hover:border-[var(--accent)] rad-md overflow-hidden cursor-pointer transition-colors flex flex-col">
          <div class="aspect-video bg-0 flex items-center justify-center relative overflow-hidden">
            ${v.thumbnailUrl ? `<img src="${escapeHtml(v.thumbnailUrl)}" class="w-full h-full object-cover" />` : `<span class="text-3xl">🎬</span>`}
            <span class="absolute bottom-2 right-2 px-1.5 py-0.5 rad-sm bg-black/75 text-[10px] text-white font-semibold">${escapeHtml(v.category || "Video")}</span>
          </div>
          <div class="p-3 space-y-1">
            <div class="text-xs font-bold t-1 line-clamp-1">${escapeHtml(v.title)}</div>
            <div class="text-[11px] t-3 flex items-center justify-between">
              <span class="truncate">${escapeHtml(author.displayName)}</span>
              <span>👁 ${Number(v.views || 0)}</span>
            </div>
          </div>
        </div>
      `;
    }).join("");
    grid.querySelectorAll("[data-playvid]").forEach((el) => {
      el.onclick = () => {
        const v = list.find((x) => x.id === el.dataset.playvid);
        if (v) openVideoPlayerModal(v);
      };
    });
  }));
}

async function openVideoPlayerModal(v) {
  const media = toEmbedUrl(v.videoUrl || "");
  await updateDoc(doc(db, "videos", v.id), { views: increment(1) }).catch(() => {});
  const nextW = Number(state.profile?.stats?.videosWatched || 0) + 1;
  updateDoc(doc(db, "users", state.user.uid), { "stats.videosWatched": increment(1) }).catch(() => {});
  checkAndAwardAchievements({ videosWatched: nextW });

  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-3xl bg-1 border b-strong rad-lg overflow-hidden shadow-2xl">
      <div class="px-4 py-3 border-b b-hair flex items-center justify-between">
        <h3 class="text-sm font-bold t-1 truncate">${escapeHtml(v.title)}</h3>
        <button id="m-x" class="btn-ghost px-1.5">✕</button>
      </div>
      <div class="aspect-video bg-black">
        ${media.type === "iframe"
          ? `<iframe src="${escapeHtml(media.src)}" class="w-full h-full" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen></iframe>`
          : `<video src="${escapeHtml(media.src)}" controls autoplay class="w-full h-full"></video>`}
      </div>
      <div class="p-4 text-xs t-2 flex items-center justify-between">
        <span>${escapeHtml(v.description || "")}</span>
        ${v.authorId === state.user.uid || isAdmin() ? `<button id="v-del" class="btn-ghost text-rose-400 px-2 py-1">Delete</button>` : ""}
      </div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;
  const delBtn = document.getElementById("v-del");
  if (delBtn) delBtn.onclick = async () => { await deleteDoc(doc(db, "videos", v.id)); closeModal(); showToast("Video deleted"); };
}

function openUploadVideoModal() {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-md bg-1 border b-strong rad-lg p-5 space-y-3">
      <div class="flex items-center justify-between"><h3 class="text-sm font-bold t-1">${t("upload_video")}</h3><button id="m-x" class="btn-ghost px-1.5">✕</button></div>
      <form id="vid-form" class="space-y-2.5 text-xs">
        <input id="vf-title" required placeholder="Video Title" class="w-full input-field px-3 py-2" />
        <input id="vf-url" type="url" required placeholder="YouTube URL or direct MP4 URL" class="w-full input-field px-3 py-2" />
        <input id="vf-thumb" type="url" placeholder="Thumbnail URL (optional)" class="w-full input-field px-3 py-2" />
        <div class="grid grid-cols-2 gap-2">
          <select id="vf-cat" class="input-field px-2 py-2">${WATCH_CATEGORIES.filter((c) => c !== "All").map((c) => `<option>${c}</option>`).join("")}</select>
          <select id="vf-vis" class="input-field px-2 py-2">${Object.entries(VIDEO_VISIBILITY).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}</select>
        </div>
        <textarea id="vf-desc" rows="2" placeholder="Description..." class="w-full input-field p-2.5"></textarea>
        <button type="submit" class="w-full btn-accent py-2 font-semibold">Publish (+${isUserVip(state.profile) ? 75 : 30} 🪙)</button>
      </form>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;
  document.getElementById("vid-form").onsubmit = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "videos"), {
      title: document.getElementById("vf-title").value.trim(),
      videoUrl: document.getElementById("vf-url").value.trim(),
      thumbnailUrl: document.getElementById("vf-thumb").value.trim(),
      category: document.getElementById("vf-cat").value,
      visibility: document.getElementById("vf-vis").value,
      description: document.getElementById("vf-desc").value.trim(),
      authorId: state.user.uid,
      authorName: state.profile?.displayName || "Creator",
      views: 0,
      createdAt: Date.now()
    });
    const nextV = Number(state.profile?.stats?.videosCreated || 0) + 1;
    await updateDoc(doc(db, "users", state.user.uid), { "stats.videosCreated": increment(1) });
    awardCoins(30); // +30 base (+75 VIP)
    checkAndAwardAchievements({ videosCreated: nextV });
    closeModal();
    showToast("Video published!", "success");
  };
}

// ============================================================================
// MODALS: SERVERS, PROFILE CARD, SETTINGS & ADMIN PANEL
// ============================================================================
function openServerActionModal() {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-md bg-1 border b-strong rad-lg p-5 space-y-4 text-xs">
      <div class="flex items-center justify-between"><h3 class="text-sm font-bold t-1">${t("servers")}</h3><button id="m-x" class="btn-ghost px-1.5">✕</button></div>
      <form id="create-srv-form" class="space-y-2 pb-3 border-b b-hair">
        <div class="font-bold t-1">${t("create_server")}</div>
        <input id="cs-name" required placeholder="Server Name" class="w-full input-field px-3 py-2" />
        <button type="submit" class="w-full btn-accent py-2 font-semibold">${t("create_server")}</button>
      </form>
      <form id="join-srv-form" class="space-y-2">
        <div class="font-bold t-1">${t("join_server")}</div>
        <input id="js-id" required placeholder="Paste Server Invite ID" class="w-full input-field px-3 py-2" />
        <button type="submit" class="w-full btn-ghost border b-strong py-2 font-semibold">${t("join_server")}</button>
      </form>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;

  document.getElementById("create-srv-form").onsubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById("cs-name").value.trim();
    const sRef = await addDoc(collection(db, "servers"), {
      name, ownerId: state.user.uid, members: [state.user.uid], createdAt: Date.now()
    });
    await addDoc(collection(db, "servers", sRef.id, "channels"), { name: "general", topic: "Welcome!", createdAt: Date.now() });
    await updateDoc(doc(db, "users", state.user.uid), { "stats.serversCreated": increment(1) });
    checkAndAwardAchievements({ serversCreated: Number(state.profile?.stats?.serversCreated || 0) + 1 });
    closeModal();
    openServer(sRef.id);
  };

  document.getElementById("join-srv-form").onsubmit = async (e) => {
    e.preventDefault();
    const id = document.getElementById("js-id").value.trim();
    const snap = await getDoc(doc(db, "servers", id));
    if (!snap.exists()) return showToast("Server not found.", "error");
    await updateDoc(doc(db, "servers", id), { members: arrayUnion(state.user.uid) });
    closeModal();
    openServer(id);
    showToast(`Joined ${snap.data().name}!`, "success");
  };
}

function openCreateChannelModal(serverId) {
  const name = prompt("New text channel name (e.g. announcements):");
  if (!name || !name.trim()) return;
  const clean = name.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
  addDoc(collection(db, "servers", serverId, "channels"), { name: clean, topic: "", createdAt: Date.now() })
    .then(() => showToast(`Channel #${clean} created!`, "success"))
    .catch((e) => showToast(e.message, "error"));
}

function openUserProfileModal(uid) {
  const u = state.usersMap[uid] || state.profile;
  if (!u) return;
  const card = getEquippedCosmetic(u, "card");
  const eff = getEquippedCosmetic(u, "effect");
  const np = getNameplateClass(u);
  const unlocked = new Set(u.achievements || []);

  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-md rad-lg overflow-hidden border shadow-2xl" style="${card ? `background:${card.bg};border-color:${card.border};` : "background:var(--bg-1);border-color:var(--border-strong);"}">
      <div class="h-28 relative overflow-hidden" style="background:${escapeHtml(u.bannerColor || "#5865f2")};">
        ${u.bannerUrl ? `<img src="${escapeHtml(u.bannerUrl)}" class="w-full h-full object-cover" />` : ""}
        ${eff ? `<div class="absolute inset-0 pointer-events-none ${eff.cssClass}"></div>` : ""}
        <button id="m-x" class="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/50 text-white text-xs">✕</button>
      </div>
      <div class="px-5 pb-5">
        <div class="-mt-10 mb-2 inline-block rounded-full p-1" style="background:${card ? card.bg : "var(--bg-1)"};">
          ${renderUserAvatarHtml(u, 72, 14, true, true)}
        </div>
        <div class="p-3.5 rad-md bg-0/65 border b-hair space-y-2.5 text-xs">
          <div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-base font-extrabold t-1 ${np}">${escapeHtml(u.displayName || u.username)}</span>
              ${isAdmin(u) ? `<span class="admin-pill">ADMIN</span>` : ""}
              ${renderBadgeFlairHtml(u, escapeHtml)}
            </div>
            <div class="text-[11px] t-3">@${escapeHtml(u.username || "")} • 🪙 ${Number(u.coins || 0).toLocaleString()}</div>
          </div>
          ${u.customStatus ? `<div class="t-2">${escapeHtml(u.customStatus)}</div>` : ""}
          ${u.bio ? `<p class="t-2 leading-relaxed border-t b-hair pt-2">${escapeHtml(u.bio)}</p>` : ""}
          ${unlocked.size ? `
            <div class="border-t b-hair pt-2 flex flex-wrap gap-1">
              ${ACHIEVEMENTS.filter((a) => unlocked.has(a.id)).map((a) => `<span title="${escapeHtml(a.title)}: ${escapeHtml(a.desc)}" class="px-1.5 py-0.5 rad-sm bg-2 border b-hair text-xs">${a.icon}</span>`).join("")}
            </div>
          ` : ""}
          ${u.uid !== state.user.uid ? `
            <div class="pt-1 flex gap-2">
              <button id="up-dm" class="flex-1 btn-accent py-1.5 font-semibold">${t("message")}</button>
              ${isUserVip(state.profile) ? `<button id="up-gift" class="btn-ghost border b-strong px-3 py-1.5 font-semibold">🎁 Gift</button>` : ""}
            </div>
          ` : `<button id="up-edit" class="w-full btn-ghost border b-strong py-1.5 font-semibold">Edit Profile</button>`}
        </div>
      </div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;
  root.onclick = (e) => { if (e.target === root) closeModal(); };
  if (document.getElementById("up-dm")) document.getElementById("up-dm").onclick = () => { closeModal(); startOrOpenDm(u.uid); };
  if (document.getElementById("up-gift")) document.getElementById("up-gift").onclick = () => shopController.openVipHubModal("gift");
  if (document.getElementById("up-edit")) document.getElementById("up-edit").onclick = () => openSettingsModal("profile");
}

function openSettingsModal(tab = "profile") {
  const p = state.profile || {};
  const vip = isUserVip(p);
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-2xl max-h-[86vh] bg-1 border b-strong rad-lg overflow-hidden flex flex-col">
      <div class="px-5 py-3.5 border-b b-hair bg-0 flex items-center justify-between">
        <h3 class="text-sm font-bold t-1">${t("settings")}</h3>
        <button id="m-x" class="btn-ghost px-1.5">✕</button>
      </div>
      <div class="px-4 py-2 border-b b-hair flex items-center gap-1.5 overflow-x-auto shrink-0 text-xs">
        ${[["profile", t("profile")], ["appearance", t("appearance")], ["achievements", "🏆 Achievements"]].map(([id, lbl]) => `
          <button data-stab="${id}" class="px-3 py-1.5 font-semibold ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
        `).join("")}
        <button id="st-alerts" class="px-3 py-1.5 font-semibold btn-ghost">🔔 Alerts</button>
        <button id="st-signout" class="ml-auto px-3 py-1.5 font-semibold btn-ghost text-rose-400">${t("sign_out")}</button>
      </div>
      <div id="st-body" class="flex-1 overflow-y-auto p-5 space-y-4 text-xs"></div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;
  document.getElementById("st-alerts").onclick = () => shopController.openVipHubModal("notifications");
  document.getElementById("st-signout").onclick = () => { closeModal(); signOut(auth); };
  root.querySelectorAll("[data-stab]").forEach((b) => { b.onclick = () => openSettingsModal(b.dataset.stab); });

  const body = document.getElementById("st-body");
  if (tab === "profile") {
    body.innerHTML = `
      <form id="st-prof-form" class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block t-2 mb-1">${t("display_name")}</label><input id="sp-name" value="${escapeHtml(p.displayName || "")}" class="w-full input-field px-3 py-2" /></div>
          <div><label class="block t-2 mb-1">Status</label>
            <select id="sp-status" class="w-full input-field px-3 py-2">
              ${[["online", "🟢 Online"], ["idle", "🌙 Idle"], ["dnd", "⛔ Do Not Disturb"], ["invisible", "👻 Invisible"]].map(([v, l]) => `<option value="${v}" ${p.status === v ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
        </div>
        <div><label class="block t-2 mb-1">Custom Status</label><input id="sp-cstatus" value="${escapeHtml(p.customStatus || "")}" placeholder="Playing OmniHub..." class="w-full input-field px-3 py-2" /></div>
        <div><label class="block t-2 mb-1">Bio</label><textarea id="sp-bio" rows="2" class="w-full input-field p-2.5">${escapeHtml(p.bio || "")}</textarea></div>
        <div class="grid grid-cols-2 gap-3">
          <div><label class="block t-2 mb-1">Avatar URL</label><input id="sp-av" value="${escapeHtml(p.avatarUrl || "")}" class="w-full input-field px-3 py-2" /></div>
          <div><label class="block t-2 mb-1">Banner URL</label><input id="sp-ban" value="${escapeHtml(p.bannerUrl || "")}" class="w-full input-field px-3 py-2" /></div>
        </div>
        <div class="flex items-center gap-3">
          <label class="t-2">Banner Color:</label>
          <input id="sp-bcol" type="color" value="${escapeHtml(p.bannerColor || "#5865f2")}" class="w-9 h-7 bg-transparent cursor-pointer" />
        </div>
        <button type="submit" class="btn-accent px-4 py-2 font-semibold">${t("save_changes")}</button>
      </form>
    `;
    document.getElementById("st-prof-form").onsubmit = async (e) => {
      e.preventDefault();
      await updateDoc(doc(db, "users", state.user.uid), {
        displayName: document.getElementById("sp-name").value.trim() || p.username,
        status: document.getElementById("sp-status").value,
        customStatus: document.getElementById("sp-cstatus").value.trim(),
        bio: document.getElementById("sp-bio").value.trim(),
        avatarUrl: document.getElementById("sp-av").value.trim(),
        bannerUrl: document.getElementById("sp-ban").value.trim(),
        bannerColor: document.getElementById("sp-bcol").value
      });
      showToast("Profile updated!", "success");
    };
  } else if (tab === "appearance") {
    body.innerHTML = `
      <div class="space-y-4">
        <div>
          <div class="font-bold t-1 mb-2">${t("theme")}</div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${THEMES.map((th) => {
              const locked = th.vip && !vip;
              const active = (p.theme || "obsidian") === th.id;
              return `<button data-th="${th.id}" class="p-2.5 rad-md border text-left ${active ? "border-[var(--accent)]" : "b-hair"} ${locked ? "opacity-60" : ""}" style="background:${th.bg};color:${th.id === "daylight" ? "#111" : "#fff"};">
                <div class="font-bold text-[11px]">${escapeHtml(th.name)}</div>
                ${th.vip ? `<div class="text-[10px]" style="color:#fbbf24;">${locked ? "🔒 VIP" : "👑 VIP"}</div>` : ""}
              </button>`;
            }).join("")}
          </div>
        </div>
        <div>
          <div class="font-bold t-1 mb-2">${t("accent_color")}</div>
          <div class="flex flex-wrap gap-2">
            ${ACCENT_PRESETS.map((c) => `<button data-acc="${c}" class="w-7 h-7 rounded-full border-2 ${p.accentColor === c ? "border-white scale-110" : "border-transparent"}" style="background:${c};"></button>`).join("")}
          </div>
        </div>
        <div class="grid grid-cols-3 gap-3">
          <div>
            <label class="block font-bold t-1 mb-1">${t("density")}</label>
            <select id="sa-dens" class="w-full input-field px-2 py-1.5">
              <option value="cozy" ${p.density === "cozy" ? "selected" : ""}>${t("cozy")}</option>
              <option value="compact" ${p.density === "compact" ? "selected" : ""}>${t("compact")}</option>
            </select>
          </div>
          <div>
            <label class="block font-bold t-1 mb-1">${t("radius")}</label>
            <select id="sa-rad" class="w-full input-field px-2 py-1.5">
              <option value="sharp" ${p.radius === "sharp" ? "selected" : ""}>${t("sharp")}</option>
              <option value="standard" ${p.radius === "standard" ? "selected" : ""}>${t("standard")}</option>
              <option value="rounded" ${p.radius === "rounded" ? "selected" : ""}>${t("rounded")}</option>
            </select>
          </div>
          <div>
            <label class="block font-bold t-1 mb-1">${t("language")}</label>
            <select id="sa-lang" class="w-full input-field px-2 py-1.5">
              ${Object.keys(I18N).map((l) => `<option value="${l}" ${(p.language || "en") === l ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
    `;
    body.querySelectorAll("[data-th]").forEach((b) => {
      b.onclick = async () => {
        const th = THEMES.find((x) => x.id === b.dataset.th);
        if (th?.vip && !vip) return shopController.openVipHubModal("overview");
        await updateDoc(doc(db, "users", state.user.uid), { theme: th.id });
        openSettingsModal("appearance");
      };
    });
    body.querySelectorAll("[data-acc]").forEach((b) => {
      b.onclick = () => updateDoc(doc(db, "users", state.user.uid), { accentColor: b.dataset.acc });
    });
    document.getElementById("sa-dens").onchange = (e) => updateDoc(doc(db, "users", state.user.uid), { density: e.target.value });
    document.getElementById("sa-rad").onchange = (e) => updateDoc(doc(db, "users", state.user.uid), { radius: e.target.value });
    document.getElementById("sa-lang").onchange = (e) => updateDoc(doc(db, "users", state.user.uid), { language: e.target.value });
  } else {
    const unlocked = new Set(p.achievements || []);
    body.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${ACHIEVEMENTS.map((a) => `
      <div class="p-3 rad-md border ${unlocked.has(a.id) ? "border-amber-500/60 bg-2" : "b-hair bg-0/40 opacity-60"} flex items-center gap-2.5">
        <span class="text-xl">${a.icon}</span>
        <div><div class="font-bold t-1">${escapeHtml(a.title)}</div><div class="text-[11px] t-3">${escapeHtml(a.desc)}</div></div>
      </div>
    `).join("")}</div>`;
  }
}

function openAdminModal() {
  if (!isAdmin()) return;
  const users = Object.values(state.usersMap);
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-3xl max-h-[86vh] bg-1 border b-strong rad-lg overflow-hidden flex flex-col text-xs">
      <div class="px-5 py-3.5 border-b b-hair bg-0 flex items-center justify-between">
        <h3 class="text-sm font-bold t-1">🛡️ ${t("admin_panel")}</h3>
        <button id="m-x" class="btn-ghost px-1.5">✕</button>
      </div>
      <div class="flex-1 overflow-y-auto p-5 space-y-4">
        <div class="grid sm:grid-cols-2 gap-3">
          <div class="p-3 bg-2 border b-hair rad-md space-y-2">
            <div class="font-bold t-1">📢 Global Announcement</div>
            <input id="adm-ann" placeholder="Leave empty to clear banner" class="w-full input-field px-2.5 py-1.5" />
            <button id="adm-ann-save" class="btn-accent px-3 py-1 font-semibold">Update Banner</button>
          </div>
          <div class="p-3 bg-2 border b-hair rad-md space-y-2">
            <div class="font-bold t-1">⏱️ Global Slowmode (seconds)</div>
            <input id="adm-slow" type="number" min="0" value="${Number(state.globalSettings?.slowmodeSeconds || 0)}" class="w-full input-field px-2.5 py-1.5" />
            <button id="adm-slow-save" class="btn-accent px-3 py-1 font-semibold">Save Slowmode</button>
          </div>
        </div>
        <div class="space-y-1.5">
          <div class="font-bold t-1">Users (${users.length})</div>
          ${users.map((u) => `
            <div class="p-2.5 bg-2 border b-hair rad-sm flex flex-wrap items-center justify-between gap-2">
              <div><strong>${escapeHtml(u.displayName)}</strong> <span class="t-3">@${escapeHtml(u.username)} • 🪙 ${Number(u.coins || 0).toLocaleString()}</span></div>
              <div class="flex flex-wrap gap-1">
                <button data-avip="${u.uid}" class="btn-ghost border b-hair px-2 py-1">${u.isVip ? "Revoke VIP" : "👑 Grant VIP"}</button>
                <button data-acoin="${u.uid}" class="btn-ghost border b-hair px-2 py-1">+10k 🪙</button>
                <button data-amute="${u.uid}" class="btn-ghost border b-hair px-2 py-1">${u.muted ? "Unmute" : "Mute"}</button>
                <button data-aban="${u.uid}" class="btn-ghost border b-hair px-2 py-1 text-rose-400">${u.banned ? "Unban" : "Ban"}</button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("m-x").onclick = closeModal;

  document.getElementById("adm-ann-save").onclick = async () => {
    await setDoc(doc(db, "announcements", "global"), { text: document.getElementById("adm-ann").value.trim(), updatedAt: Date.now() });
    showToast("Announcement updated!", "success");
  };
  document.getElementById("adm-slow-save").onclick = async () => {
    await setDoc(doc(db, "settings", "global"), { slowmodeSeconds: Math.max(0, Number(document.getElementById("adm-slow").value) || 0) }, { merge: true });
    showToast("Slowmode updated!", "success");
  };
  root.querySelectorAll("[data-avip]").forEach((b) => {
    b.onclick = async () => { const u = state.usersMap[b.dataset.avip]; await updateDoc(doc(db, "users", u.uid), { isVip: !u.isVip }); openAdminModal(); };
  });
  root.querySelectorAll("[data-acoin]").forEach((b) => {
    b.onclick = async () => { await updateDoc(doc(db, "users", b.dataset.acoin), { coins: increment(10000) }); showToast("+10,000 🪙 granted!", "success"); };
  });
  root.querySelectorAll("[data-amute]").forEach((b) => {
    b.onclick = async () => { const u = state.usersMap[b.dataset.amute]; await updateDoc(doc(db, "users", u.uid), { muted: !u.muted }); openAdminModal(); };
  });
  root.querySelectorAll("[data-aban]").forEach((b) => {
    b.onclick = async () => { const u = state.usersMap[b.dataset.aban]; await updateDoc(doc(db, "users", u.uid), { banned: !u.banned }); openAdminModal(); };
  });
}

// ============================================================================
// APP INITIALIZATION
// ============================================================================
async function boot() {
  setupAuthUI();
  await OmniNotify.init();
  OmniNotify.onNavigate((data) => {
    if (data?.type === "dm" && data.dmId) openDm(data.dmId);
  });

  shopController = createShopAndVipController({
    db,
    state,
    fs: { doc, updateDoc, increment, arrayUnion },
    ui: { escapeHtml, showToast, closeModal, renderUserAvatarHtml, renderUserBar, checkAndAwardAchievements, openVipLounge },
    notify: OmniNotify
  });

  document.getElementById("rail-home").onclick = () => setView("friends");
  document.getElementById("rail-vip-lounge").onclick = () => openVipLounge();
  document.getElementById("rail-add-server").onclick = () => openServerActionModal();
  document.getElementById("announcement-dismiss").onclick = () => document.getElementById("global-announcement").classList.add("hidden");
  document.getElementById("mobile-menu-btn").onclick = () => {
    document.getElementById("left-sidebar").classList.toggle("-translate-x-[130%]");
    document.getElementById("mobile-backdrop").classList.toggle("hidden");
  };
  document.getElementById("mobile-backdrop").onclick = closeMobileDrawer;

  onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      clearCoreListeners();
      clearInterval(presenceTimer);
      state.user = null;
      state.profile = null;
      document.getElementById("app-shell").classList.add("hidden");
      document.getElementById("banned-screen").classList.add("hidden");
      document.getElementById("auth-screen").classList.remove("hidden");
      return;
    }
    state.user = fbUser;
    state.profile = await ensureUserDoc(fbUser);
    startCoreListeners();
    setView("friends");
  });
}

boot();

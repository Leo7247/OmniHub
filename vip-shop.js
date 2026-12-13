// ============================================================================
// OMNIHUB VIP CLUB, RARE DECORATION VAULT, MYSTERY CRATE & NOTIFICATION CENTER
// ============================================================================

import {
  ADMIN_EMAILS,
  VIP_PRICE,
  RARITIES,
  COSMETICS_CATALOG,
  VIP_PERKS,
  SOUNDBOARD_FX
} from "./config.js";
import { CHIME_PRESETS } from "./notifications.js";

export function isUserVip(u) {
  if (!u) return false;
  const email = (u.email || "").toLowerCase();
  return Boolean(u.isVip || u.isAdmin || ADMIN_EMAILS.includes(email));
}

export function getRarityMeta(rarityId = "common") {
  return RARITIES[rarityId] || RARITIES.common;
}

export function getEquippedCosmetic(u, category) {
  const eq = u?.equippedCosmetics || {};
  const itemId = eq[category];
  if (!itemId) return null;
  return COSMETICS_CATALOG.find((c) => c.id === itemId && c.category === category) || null;
}

export function getNameplateClass(u) {
  const np = getEquippedCosmetic(u, "nameplate");
  return np ? np.cssClass : "";
}

export function renderBadgeFlairHtml(u, escapeHtml) {
  if (!u) return "";
  const badge = getEquippedCosmetic(u, "badge");
  const vip = isUserVip(u);
  const flairText = vip && u.vipFlairText ? String(u.vipFlairText).slice(0, 14) : "";
  const flairEmoji = vip && u.vipFlairEmoji ? String(u.vipFlairEmoji).slice(0, 4) : "";

  let html = "";
  if (badge) {
    html += `<span title="${escapeHtml(badge.name)}" class="text-xs leading-none shrink-0">${badge.badgeIcon}</span>`;
  }
  if (vip) {
    const label = flairText ? `${flairEmoji || "👑"} ${escapeHtml(flairText)}` : `${flairEmoji || "👑"} VIP`;
    html += `<span class="vip-pill shrink-0">${label}</span>`;
  }
  return html;
}

export function playSoundboardFx(fxId) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (freq, start, dur, type = "sine", vol = 0.09, slideTo = null) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + start + dur);
      g.gain.setValueAtTime(0.001, now + start);
      g.gain.exponentialRampToValueAtTime(vol, now + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (fxId === "fanfare") {
      tone(523.25, 0, 0.14, "triangle");
      tone(659.25, 0.12, 0.14, "triangle");
      tone(783.99, 0.24, 0.16, "triangle");
      tone(1046.5, 0.38, 0.36, "triangle", 0.11);
    } else if (fxId === "laser") {
      tone(1200, 0, 0.22, "sawtooth", 0.07, 180);
    } else if (fxId === "coin") {
      tone(987.77, 0, 0.08, "square", 0.06);
      tone(1318.51, 0.08, 0.26, "square", 0.06);
    } else if (fxId === "levelup") {
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => tone(f, i * 0.075, 0.18, "sine", 0.08));
    } else if (fxId === "chime") {
      tone(1046.5, 0, 0.45, "sine", 0.08);
      tone(1567.98, 0.07, 0.55, "sine", 0.06);
    } else if (fxId === "airhorn") {
      [420, 424, 630].forEach((f) => tone(f, 0, 0.55, "sawtooth", 0.045));
    }
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch {}
}

export function createShopAndVipController(ctx) {
  const { db, state, fs, ui, notify } = ctx;
  const { doc, updateDoc, increment, arrayUnion } = fs;
  const { escapeHtml, showToast, closeModal, renderUserAvatarHtml, renderUserBar, checkAndAwardAchievements, openVipLounge } = ui;

  async function claimDailyCoins() {
    const p = state.profile || {};
    const canClaim = Date.now() - (Number(p.lastDailyClaim) || 0) >= 86400000;
    if (!canClaim) {
      showToast("You already claimed today's daily OmniCoins!", "info");
      return false;
    }
    const vip = isUserVip(p);
    const reward = vip ? 350 : 100;
    await updateDoc(doc(db, "users", state.user.uid), {
      coins: increment(reward),
      lastDailyClaim: Date.now()
    });
    state.profile.coins = Number(p.coins ?? 0) + reward;
    state.profile.lastDailyClaim = Date.now();
    renderUserBar();
    showToast(`🎁 Claimed +${reward.toLocaleString()} Daily OmniCoins!${vip ? " (VIP Bonus)" : ""}`, "success");
    checkAndAwardAchievements({ coinsCount: state.profile.coins });
    return true;
  }

  async function buyVipWithCoins() {
    const p = state.profile || {};
    if (isUserVip(p)) {
      showToast("You already have permanent VIP Membership!", "info");
      return false;
    }
    const coins = Number(p.coins ?? 0);
    if (coins < VIP_PRICE) {
      showToast(`You need ${(VIP_PRICE - coins).toLocaleString()} more OmniCoins to unlock VIP!`, "error");
      return false;
    }
    const nextCoins = coins - VIP_PRICE;
    try {
      await updateDoc(doc(db, "users", state.user.uid), {
        coins: nextCoins,
        isVip: true,
        vipSince: Date.now()
      });
      state.profile.coins = nextCoins;
      state.profile.isVip = true;
      state.profile.vipSince = Date.now();
      renderUserBar();
      playSoundboardFx("fanfare");
      showToast("👑 Welcome to OmniHub VIP! All VIP perks are now unlocked!", "success");
      checkAndAwardAchievements({ isVipFlag: 1 });
      return true;
    } catch (err) {
      showToast("VIP purchase failed: " + err.message, "error");
      return false;
    }
  }

  async function openMysteryCrate() {
    const CRATE_COST = 8500;
    const p = state.profile || {};
    const coins = Number(p.coins ?? 0);
    const vip = isUserVip(p);
    const owned = new Set(p.ownedCosmetics || []);

    const pool = COSMETICS_CATALOG.filter((item) => !owned.has(item.id) && (!item.vipOnly || vip));
    if (pool.length === 0) {
      showToast("You already own every available item in this vault!", "info");
      return;
    }
    if (coins < CRATE_COST) {
      showToast(`Need ${(CRATE_COST - coins).toLocaleString()} more OmniCoins for a Relic Crate!`, "error");
      return;
    }

    // Weighted rarity roll (favors rare/epic with a thrilling shot at Legendary/Mythic/Celestial)
    const weights = { common: 34, rare: 30, epic: 20, legendary: 11, mythic: 4, celestial: 1 };
    const weighted = pool.map((it) => ({ item: it, w: weights[it.rarity] || 10 }));
    const totalW = weighted.reduce((sum, x) => sum + x.w, 0);
    let r = Math.random() * totalW;
    let won = weighted[0].item;
    for (const entry of weighted) {
      r -= entry.w;
      if (r <= 0) { won = entry.item; break; }
    }

    const nextEq = { ...(p.equippedCosmetics || {}), [won.category]: won.id };
    try {
      await updateDoc(doc(db, "users", state.user.uid), {
        coins: increment(-CRATE_COST),
        ownedCosmetics: arrayUnion(won.id),
        equippedCosmetics: nextEq
      });
      state.profile.coins = coins - CRATE_COST;
      state.profile.ownedCosmetics = [...(p.ownedCosmetics || []), won.id];
      state.profile.equippedCosmetics = nextEq;
      renderUserBar();
      playSoundboardFx(won.rarity === "celestial" || won.rarity === "mythic" ? "fanfare" : "levelup");
      const rm = getRarityMeta(won.rarity);
      showToast(`🎁 Unboxed [${rm.label.toUpperCase()}] ${won.icon} ${won.name} (Worth ${won.price.toLocaleString()} 🪙)!`, "success");
      checkAndAwardAchievements({ ownedCount: state.profile.ownedCosmetics.length });
      openShopModal(won.category, "all");
    } catch (err) {
      showToast("Crate opening failed: " + err.message, "error");
    }
  }

  // --------------------------------------------------------------------------
  // RARE & EXPENSIVE DECORATION SHOP MODAL
  // --------------------------------------------------------------------------
  function openShopModal(activeCat = "avatar", rarityFilter = "all", previewOverride = null) {
    const p = state.profile || {};
    const coins = Number(p.coins ?? 0);
    const vip = isUserVip(p);
    const owned = new Set(p.ownedCosmetics || []);
    const equipped = { ...(p.equippedCosmetics || {}) };
    const previewEq = { ...equipped, ...(previewOverride || {}) };
    const canClaimDaily = Date.now() - (Number(p.lastDailyClaim) || 0) >= 86400000;
    const dailyReward = vip ? 350 : 100;

    const pvUser = { ...p, equippedCosmetics: previewEq };
    const pvCard = getEquippedCosmetic(pvUser, "card");
    const pvEffect = getEquippedCosmetic(pvUser, "effect");
    const pvNp = getNameplateClass(pvUser);

    let items = COSMETICS_CATALOG.filter((c) => c.category === activeCat);
    if (rarityFilter === "vip") items = items.filter((c) => c.vipOnly);
    else if (rarityFilter !== "all") items = items.filter((c) => c.rarity === rarityFilter);

    const catLabels = [
      ["avatar", "Avatar Frames (14)"],
      ["effect", "Banner Effects (8)"],
      ["nameplate", "Nameplates (9)"],
      ["card", "Card Themes (7)"],
      ["badge", "Flair Badges (6)"]
    ];

    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="w-full max-w-5xl h-[88vh] bg-1 border b-strong rad-lg shadow-2xl overflow-hidden flex flex-col">
        <!-- Shop Header -->
        <div class="px-5 py-3.5 border-b b-hair bg-0 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2.5">
            <span class="text-xl">🛍️</span>
            <div>
              <h3 class="text-sm font-bold t-1 flex items-center gap-2">
                <span>OmniHub Prestige Vault</span>
                <span class="text-[10px] px-2 py-0.5 rad-sm font-semibold" style="background:rgba(251,191,36,0.16);color:#fbbf24;">${owned.size}/${COSMETICS_CATALOG.length} Collected</span>
              </h3>
              <p class="text-[11px] t-3">Rare & mythic profile decorations • Unlock permanent VIP for ${VIP_PRICE.toLocaleString()} 🪙</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <div class="px-3 py-1.5 rad-sm bg-2 border b-strong text-xs font-bold flex items-center gap-1.5" style="color:#fbbf24;">
              <span>🪙</span>
              <span>${coins.toLocaleString()}</span>
            </div>
            <button id="shop-daily" type="button" class="px-3 py-1.5 text-xs font-semibold ${canClaimDaily ? "btn-accent" : "btn-ghost border b-hair opacity-60"}">
              ${canClaimDaily ? `🎁 +${dailyReward} Daily` : "✓ Claimed"}
            </button>
            <button id="shop-vip-btn" type="button" class="px-3 py-1.5 rad-sm text-xs font-bold border" style="background:rgba(251,191,36,0.16);border-color:#d97706;color:#fbbf24;">
              ${vip ? "👑 VIP Club" : `👑 Buy VIP (${(VIP_PRICE / 1000)}k 🪙)`}
            </button>
            <button id="modal-close-btn" class="btn-ghost p-1"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
        </div>

        <div class="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          <!-- Left: Live Profile Preview + Mystery Crate -->
          <div class="lg:w-72 bg-0/60 border-b lg:border-b-0 lg:border-r b-hair p-4 shrink-0 overflow-y-auto space-y-3">
            <div class="text-[11px] font-bold uppercase tracking-wider t-3">Live Profile Preview</div>
            <div class="rad-md overflow-hidden border bg-2 shadow-xl" style="${pvCard ? `background:${pvCard.bg};border-color:${pvCard.border};` : "border-color:var(--border-strong);"}">
              <div class="h-24 w-full relative overflow-hidden" style="background:${escapeHtml(p.bannerColor || "#5865f2")};">
                ${p.bannerUrl ? `<img src="${escapeHtml(p.bannerUrl)}" class="w-full h-full object-cover" />` : ""}
                ${pvEffect ? `<div class="absolute inset-0 pointer-events-none ${pvEffect.cssClass}"></div>` : ""}
              </div>
              <div class="px-3.5 pb-3.5">
                <div class="-mt-9 mb-2 inline-block rounded-full p-1" style="background:${pvCard ? pvCard.bg : "var(--bg-2)"};">
                  ${renderUserAvatarHtml(pvUser, 64, 13, true, true)}
                </div>
                <div class="p-2.5 rad-sm bg-1/90 border b-hair space-y-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-sm font-bold t-1 ${pvNp}">${escapeHtml(p.displayName || p.username || "User")}</span>
                    ${renderBadgeFlairHtml(pvUser, escapeHtml)}
                  </div>
                  <div class="text-[11px] t-3">@${escapeHtml(p.username || "user")}</div>
                  ${p.customStatus ? `<div class="text-[11px] t-2">${escapeHtml(p.customStatus)}</div>` : ""}
                </div>
              </div>
            </div>

            <!-- Mystery Relic Crate -->
            <div class="p-3 rad-md border space-y-2" style="background:rgba(168,85,247,0.09);border-color:rgba(168,85,247,0.45);">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold t-1">🎁 Mystery Relic Crate</span>
                <span class="text-[10px] font-bold" style="color:#fbbf24;">8,500 🪙</span>
              </div>
              <p class="text-[11px] t-3 leading-snug">Unbox a guaranteed unowned decoration — chance to pull Legendary, Mythic, or Celestial items worth up to 250,000 🪙!</p>
              <button id="shop-crate-btn" type="button" class="w-full py-1.5 text-xs font-semibold rad-sm ${coins >= 8500 ? "btn-accent" : "btn-ghost border b-hair opacity-55"}">Open Relic Crate (8,500 🪙)</button>
            </div>

            <!-- Earning Guide -->
            <div class="p-3 rad-sm bg-2 border b-hair text-[11px] t-3 space-y-1">
              <div class="font-semibold t-1">OmniCoin Rates ${vip ? "<span style='color:#fbbf24;'>(VIP 2.5× Active)</span>" : ""}</div>
              <div>• Daily Check-in: <strong class="t-1">+${vip ? 350 : 100} 🪙</strong></div>
              <div>• Chat Message: <strong class="t-1">+${vip ? 5 : 2} 🪙</strong></div>
              <div>• Feed Post: <strong class="t-1">+${vip ? 35 : 15} 🪙</strong></div>
              <div>• Video Upload: <strong class="t-1">+${vip ? 75 : 30} 🪙</strong></div>
              <div>• Achievements: <strong class="t-1">+${vip ? 150 : 50} 🪙</strong></div>
            </div>
          </div>

          <!-- Right: Categories, Rarity Filters & Grid -->
          <div class="flex-1 flex flex-col min-w-0 min-h-0">
            <div class="px-4 py-2.5 border-b b-hair flex items-center gap-1.5 overflow-x-auto shrink-0">
              ${catLabels.map(([id, lbl]) => `
                <button data-scat="${id}" class="px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${activeCat === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
              `).join("")}
            </div>
            <div class="px-4 py-2 border-b b-hair bg-0/40 flex items-center gap-1.5 overflow-x-auto shrink-0">
              <span class="text-[10px] font-bold uppercase t-3 mr-1">Rarity:</span>
              ${[["all", "All"], ["common", "Common"], ["rare", "Rare"], ["epic", "Epic"], ["legendary", "Legendary"], ["mythic", "Mythic"], ["celestial", "Celestial"], ["vip", "👑 VIP Only"]].map(([rid, lbl]) => {
                const rm = RARITIES[rid];
                const active = rarityFilter === rid;
                return `<button data-rfilt="${rid}" class="px-2 py-0.5 rad-sm text-[11px] font-semibold border whitespace-nowrap ${active ? "b-strong" : "b-hair opacity-80"}" style="${active ? `background:${rm ? rm.bg : "var(--accent-subtle)"};color:${rm ? rm.color : "var(--accent)"};border-color:${rm ? rm.border : "var(--accent)"};` : `color:${rm ? rm.color : "var(--text-2)"};`}">${lbl}</button>`;
              }).join("")}
            </div>

            <div class="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
              ${items.length === 0 ? `<div class="col-span-full text-center text-xs t-3 py-12">No items match this rarity filter.</div>` : items.map((item) => {
                const isOwned = owned.has(item.id);
                const isEq = equipped[item.category] === item.id;
                const lockedByVip = Boolean(item.vipOnly && !vip);
                const canAfford = coins >= item.price && !lockedByVip;
                const rm = getRarityMeta(item.rarity);
                return `
                  <div class="p-3.5 bg-2 border rad-md flex flex-col justify-between gap-3 transition-colors" style="border-color:${isEq ? "var(--accent)" : rm.border};">
                    <div class="flex items-start gap-3">
                      <div class="w-11 h-11 rad-md bg-0 border flex items-center justify-center text-xl shrink-0" style="border-color:${rm.border};background:${rm.bg};">${item.icon}</div>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center justify-between gap-1">
                          <span class="text-xs font-bold t-1 truncate">${escapeHtml(item.name)}</span>
                          ${isEq ? `<span class="text-[10px] px-1.5 py-0.5 rad-sm font-semibold shrink-0" style="background:var(--accent-subtle);color:var(--accent);">Equipped</span>` : ""}
                        </div>
                        <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span class="text-[10px] px-1.5 py-0.2 rad-sm font-bold uppercase" style="background:${rm.bg};color:${rm.color};">${rm.label}</span>
                          ${item.vipOnly ? `<span class="text-[10px] px-1.5 py-0.2 rad-sm font-bold" style="background:rgba(251,191,36,0.18);color:#fbbf24;">👑 VIP</span>` : ""}
                        </div>
                        <p class="text-[11px] t-3 mt-1 leading-snug">${escapeHtml(item.desc)}</p>
                      </div>
                    </div>
                    <div class="flex items-center justify-between gap-2 pt-2 border-t b-hair">
                      <button data-sprev="${item.id}" class="btn-ghost border b-hair px-2.5 py-1 text-[11px]">Preview</button>
                      ${isOwned
                        ? `<button data-seq="${item.id}" class="px-3 py-1 text-[11px] font-semibold ${isEq ? "btn-ghost border b-hair" : "btn-accent"}">${isEq ? "Unequip" : "Equip"}</button>`
                        : lockedByVip
                          ? `<button data-sneedvip class="px-3 py-1 rad-sm text-[11px] font-semibold border" style="background:rgba(251,191,36,0.12);border-color:#d97706;color:#fbbf24;">🔒 VIP • 🪙 ${item.price.toLocaleString()}</button>`
                          : `<button data-sbuy="${item.id}" class="px-3 py-1 text-[11px] font-semibold ${canAfford ? "btn-accent" : "btn-ghost border b-hair opacity-55"}">🪙 ${item.price.toLocaleString()} Buy</button>`}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;
    root.classList.remove("hidden");
    document.getElementById("modal-close-btn").onclick = closeModal;
    root.onclick = (e) => { if (e.target === root) closeModal(); };

    document.getElementById("shop-daily").onclick = async () => {
      if (await claimDailyCoins()) openShopModal(activeCat, rarityFilter, previewOverride);
    };
    document.getElementById("shop-vip-btn").onclick = () => openVipHubModal("overview");
    document.getElementById("shop-crate-btn").onclick = openMysteryCrate;

    root.querySelectorAll("[data-scat]").forEach((b) => {
      b.onclick = () => openShopModal(b.dataset.scat, rarityFilter, previewOverride);
    });
    root.querySelectorAll("[data-rfilt]").forEach((b) => {
      b.onclick = () => openShopModal(activeCat, b.dataset.rfilt, previewOverride);
    });
    root.querySelectorAll("[data-sprev]").forEach((b) => {
      b.onclick = () => {
        const item = COSMETICS_CATALOG.find((c) => c.id === b.dataset.sprev);
        if (!item) return;
        openShopModal(activeCat, rarityFilter, { ...(previewOverride || {}), [item.category]: item.id });
      };
    });
    root.querySelectorAll("[data-sneedvip]").forEach((b) => {
      b.onclick = () => openVipHubModal("overview");
    });
    root.querySelectorAll("[data-sbuy]").forEach((b) => {
      b.onclick = async () => {
        const item = COSMETICS_CATALOG.find((c) => c.id === b.dataset.sbuy);
        if (!item) return;
        if (item.vipOnly && !vip) return openVipHubModal("overview");
        if (coins < item.price) return showToast(`Need ${(item.price - coins).toLocaleString()} more OmniCoins!`, "error");
        const nextEq = { ...equipped, [item.category]: item.id };
        try {
          await updateDoc(doc(db, "users", state.user.uid), {
            coins: increment(-item.price),
            ownedCosmetics: arrayUnion(item.id),
            equippedCosmetics: nextEq
          });
          state.profile.coins = coins - item.price;
          state.profile.ownedCosmetics = [...(p.ownedCosmetics || []), item.id];
          state.profile.equippedCosmetics = nextEq;
          renderUserBar();
          playSoundboardFx("coin");
          showToast(`Purchased & equipped ${item.name}!`, "success");
          checkAndAwardAchievements({ ownedCount: state.profile.ownedCosmetics.length });
          openShopModal(activeCat, rarityFilter);
        } catch (err) { showToast("Purchase failed: " + err.message, "error"); }
      };
    });
    root.querySelectorAll("[data-seq]").forEach((b) => {
      b.onclick = async () => {
        const item = COSMETICS_CATALOG.find((c) => c.id === b.dataset.seq);
        if (!item) return;
        const nextEq = { ...equipped };
        if (nextEq[item.category] === item.id) delete nextEq[item.category];
        else nextEq[item.category] = item.id;
        try {
          await updateDoc(doc(db, "users", state.user.uid), { equippedCosmetics: nextEq });
          state.profile.equippedCosmetics = nextEq;
          renderUserBar();
          showToast(nextEq[item.category] ? `Equipped ${item.name}` : `Unequipped ${item.name}`, "success");
          openShopModal(activeCat, rarityFilter);
        } catch (err) { showToast("Equip failed: " + err.message, "error"); }
      };
    });
  }

  // --------------------------------------------------------------------------
  // VIP CLUB, COIN GIFTING, FLAIR, SOUNDBOARD & CROSS-OS NOTIFICATIONS MODAL
  // --------------------------------------------------------------------------
  function openVipHubModal(tab = "overview") {
    const p = state.profile || {};
    const vip = isUserVip(p);
    const coins = Number(p.coins ?? 0);
    const pct = Math.min(100, Math.round((coins / VIP_PRICE) * 100));
    const os = notify.detectOS();
    const perm = notify.getPermission();

    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="w-full max-w-3xl max-h-[88vh] bg-1 border rad-lg shadow-2xl overflow-hidden flex flex-col" style="border-color:${vip ? "#d97706" : "var(--border-strong)"};">
        <div class="px-5 py-3.5 border-b b-hair bg-0 flex items-center justify-between gap-2 shrink-0">
          <div class="flex items-center gap-2.5">
            <span class="text-xl">👑</span>
            <div>
              <h3 class="text-sm font-bold t-1 flex items-center gap-2">
                <span>OmniHub VIP Club</span>
                ${vip ? `<span class="vip-pill">ACTIVE MEMBER</span>` : `<span class="text-[10px] px-2 py-0.5 rad-sm bg-2 border b-hair t-3">${VIP_PRICE.toLocaleString()} 🪙 Unlock</span>`}
              </h3>
              <p class="text-[11px] t-3">Balance: <strong style="color:#fbbf24;">🪙 ${coins.toLocaleString()}</strong></p>
            </div>
          </div>
          <button id="modal-close-btn" class="btn-ghost p-1"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
        </div>

        <div class="px-4 py-2 border-b b-hair bg-0/50 flex items-center gap-1.5 overflow-x-auto shrink-0">
          ${[
            ["overview", "👑 VIP Perks & Unlock"],
            ["flair", "✨ VIP Flair & Chimes"],
            ["gift", "🎁 Gift OmniCoins"],
            ["soundboard", "🎛️ VIP Soundboard"],
            ["notifications", "🔔 All-OS Alerts"]
          ].map(([id, lbl]) => `
            <button data-vtab="${id}" class="px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>

        <div id="vip-tab-body" class="flex-1 overflow-y-auto p-5 space-y-4"></div>
      </div>
    `;
    root.classList.remove("hidden");
    document.getElementById("modal-close-btn").onclick = closeModal;
    root.onclick = (e) => { if (e.target === root) closeModal(); };
    root.querySelectorAll("[data-vtab]").forEach((b) => { b.onclick = () => openVipHubModal(b.dataset.vtab); });

    const body = document.getElementById("vip-tab-body");

    if (tab === "overview") {
      body.innerHTML = `
        <div class="p-4 rad-md border space-y-3" style="background:linear-gradient(135deg, rgba(251,191,36,0.14), rgba(168,85,247,0.12));border-color:#d97706;">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="text-sm font-bold t-1">${vip ? "👑 You are an OmniHub VIP Legend!" : `Unlock Permanent VIP for ${VIP_PRICE.toLocaleString()} OmniCoins`}</div>
              <div class="text-xs t-2 mt-0.5">${vip ? "Enjoy 2.5× coin rewards, the private VIP Lounge, zero slowmode, VIP themes, and Mythic/Celestial vault access." : "Grind messages, posts, videos, achievements, and daily rewards to earn VIP forever — no real money needed."}</div>
            </div>
            ${vip
              ? `<button id="vip-enter-lounge" class="btn-accent px-4 py-2 text-xs font-bold shrink-0">🏛️ Enter VIP Lounge</button>`
              : `<button id="vip-buy-now" class="px-4 py-2 rad-sm text-xs font-bold shrink-0 ${coins >= VIP_PRICE ? "btn-accent" : "bg-2 border b-strong t-3"}">👑 Unlock VIP (${VIP_PRICE.toLocaleString()} 🪙)</button>`}
          </div>
          ${!vip ? `
            <div class="space-y-1">
              <div class="flex justify-between text-[11px] t-2">
                <span>Progress to VIP</span>
                <span class="font-bold" style="color:#fbbf24;">${coins.toLocaleString()} / ${VIP_PRICE.toLocaleString()} 🪙 (${pct}%)</span>
              </div>
              <div class="h-2 w-full bg-0 rounded-full overflow-hidden border b-hair">
                <div class="h-full transition-all" style="width:${pct}%;background:linear-gradient(90deg, #f59e0b, #fbbf24);"></div>
              </div>
            </div>
          ` : ""}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          ${VIP_PERKS.map((pk) => `
            <div class="p-3 bg-2 border b-hair rad-md flex items-start gap-2.5">
              <span class="text-xl shrink-0">${pk.icon}</span>
              <div>
                <div class="text-xs font-bold t-1">${escapeHtml(pk.title)}</div>
                <div class="text-[11px] t-3 mt-0.5 leading-snug">${escapeHtml(pk.desc)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      `;

      const buyBtn = document.getElementById("vip-buy-now");
      if (buyBtn) buyBtn.onclick = async () => {
        if (await buyVipWithCoins()) openVipHubModal("overview");
      };
      const loungeBtn = document.getElementById("vip-enter-lounge");
      if (loungeBtn) loungeBtn.onclick = () => { closeModal(); openVipLounge(); };
    } else if (tab === "flair") {
      const curChime = notify.getSelectedChime();
      body.innerHTML = `
        <div class="p-4 bg-2 border b-hair rad-md space-y-3 text-xs">
          <div class="font-bold t-1">Custom VIP Chat Flair ${vip ? "" : `<span class="t-3 font-normal">(VIP Required)</span>`}</div>
          <p class="t-3">Customize the prestige badge shown right beside your name in messages, servers, and profiles.</p>
          <div class="grid grid-cols-3 gap-2">
            <input id="vf-emoji" type="text" maxlength="4" value="${escapeHtml(p.vipFlairEmoji || "👑")}" placeholder="👑" class="input-field px-3 py-2 text-center" ${vip ? "" : "disabled"} />
            <input id="vf-text" type="text" maxlength="14" value="${escapeHtml(p.vipFlairText || "VIP")}" placeholder="LEGEND" class="col-span-2 input-field px-3 py-2" ${vip ? "" : "disabled"} />
          </div>
          <label class="flex items-center gap-2 t-2 cursor-pointer">
            <input id="vf-glow" type="checkbox" ${p.vipMessageGlow ? "checked" : ""} ${vip ? "" : "disabled"} />
            <span>Enable Golden VIP Message Highlight in chat</span>
          </label>
          <button id="vf-save" class="btn-accent px-4 py-2 font-semibold" ${vip ? "" : "disabled"}>Save VIP Flair</button>
        </div>

        <div class="p-4 bg-2 border b-hair rad-md space-y-2.5 text-xs">
          <div class="font-bold t-1">Notification Sound Chimes</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            ${CHIME_PRESETS.map((c) => {
              const locked = c.vip && !vip;
              const selected = curChime === c.id;
              return `
                <div class="p-2.5 bg-1 border ${selected ? "b-strong" : "b-hair"} rad-sm flex items-center justify-between gap-2">
                  <div>
                    <div class="font-semibold t-1">${escapeHtml(c.name)} ${c.vip ? `<span class="text-[10px]" style="color:#fbbf24;">👑 VIP</span>` : ""}</div>
                  </div>
                  <div class="flex items-center gap-1.5">
                    <button data-chime-test="${c.id}" class="btn-ghost border b-hair px-2 py-1 text-[11px]">▶</button>
                    <button data-chime-sel="${c.id}" class="px-2.5 py-1 text-[11px] font-semibold ${selected ? "btn-accent" : "btn-ghost border b-hair"}" ${locked ? "disabled" : ""}>${locked ? "🔒" : selected ? "Active" : "Use"}</button>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;

      document.getElementById("vf-save").onclick = async () => {
        if (!vip) return showToast("Unlock VIP first!", "error");
        const emoji = document.getElementById("vf-emoji").value.trim() || "👑";
        const text = document.getElementById("vf-text").value.trim().slice(0, 14) || "VIP";
        const glow = document.getElementById("vf-glow").checked;
        await updateDoc(doc(db, "users", state.user.uid), {
          vipFlairEmoji: emoji,
          vipFlairText: text,
          vipMessageGlow: glow
        });
        state.profile.vipFlairEmoji = emoji;
        state.profile.vipFlairText = text;
        state.profile.vipMessageGlow = glow;
        showToast("VIP Flair saved!", "success");
      };
      body.querySelectorAll("[data-chime-test]").forEach((b) => {
        b.onclick = () => notify.playChime(b.dataset.chimeTest, false);
      });
      body.querySelectorAll("[data-chime-sel]").forEach((b) => {
        b.onclick = () => {
          notify.setSelectedChime(b.dataset.chimeSel);
          notify.playChime(b.dataset.chimeSel, false);
          showToast("Notification chime updated!", "success");
          openVipHubModal("flair");
        };
      });
    } else if (tab === "gift") {
      const others = Object.values(state.usersMap).filter((u) => u.uid !== state.user.uid);
      body.innerHTML = `
        <div class="p-4 bg-2 border b-hair rad-md space-y-3 text-xs">
          <div class="font-bold t-1">🎁 Gift OmniCoins to Friends ${vip ? "" : `<span class="t-3 font-normal">(VIP Exclusive)</span>`}</div>
          <p class="t-3">Transfer OmniCoins directly from your vault to any OmniHub user (10 to 100,000 🪙 per gift).</p>
          <div>
            <label class="block font-medium t-2 mb-1">Recipient</label>
            <select id="vg-target" class="w-full input-field px-3 py-2" ${vip ? "" : "disabled"}>
              ${others.length === 0 ? `<option value="">No other users found</option>` : others.map((u) => `<option value="${u.uid}">${escapeHtml(u.displayName || u.username)} (@${escapeHtml(u.username || "")})</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block font-medium t-2 mb-1">Amount (Available: ${coins.toLocaleString()} 🪙)</label>
            <input id="vg-amt" type="number" min="10" max="100000" value="500" class="w-full input-field px-3 py-2" ${vip ? "" : "disabled"} />
          </div>
          <button id="vg-send" class="btn-accent px-4 py-2 font-semibold" ${vip ? "" : "disabled"}>Send OmniCoins Gift</button>
        </div>
      `;
      document.getElementById("vg-send").onclick = async () => {
        if (!vip) return showToast("VIP Membership is required to gift coins!", "error");
        const targetUid = document.getElementById("vg-target").value;
        const amt = Math.floor(Number(document.getElementById("vg-amt").value) || 0);
        if (!targetUid) return showToast("Select a recipient", "error");
        if (amt < 10 || amt > 100000) return showToast("Gift amount must be between 10 and 100,000 🪙", "error");
        if (coins < amt) return showToast("Insufficient OmniCoins!", "error");
        try {
          await updateDoc(doc(db, "users", state.user.uid), { coins: increment(-amt) });
          await updateDoc(doc(db, "users", targetUid), { coins: increment(amt) });
          state.profile.coins = coins - amt;
          renderUserBar();
          playSoundboardFx("coin");
          const rec = state.usersMap[targetUid];
          showToast(`🎁 Gifted ${amt.toLocaleString()} 🪙 to ${rec?.displayName || "user"}!`, "success");
          openVipHubModal("gift");
        } catch (err) {
          showToast("Gift failed: " + err.message, "error");
        }
      };
    } else if (tab === "soundboard") {
      body.innerHTML = `
        <div class="space-y-3 text-xs">
          <div class="p-3 bg-2 border b-hair rad-md t-2">
            Trigger crisp Web Audio synthesizer effects anytime ${vip ? "— active for your VIP account!" : "(Unlock VIP to use the soundboard)."}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            ${SOUNDBOARD_FX.map((fx) => `
              <button data-sfx="${fx.id}" class="p-4 bg-2 border b-hair hover:border-[var(--accent)] rad-md flex flex-col items-center gap-2 transition-colors ${vip ? "" : "opacity-55"}">
                <span class="text-2xl">${fx.icon}</span>
                <span class="font-semibold t-1">${escapeHtml(fx.name)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `;
      body.querySelectorAll("[data-sfx]").forEach((b) => {
        b.onclick = () => {
          if (!vip) return showToast("Unlock VIP to trigger Soundboard FX!", "error");
          playSoundboardFx(b.dataset.sfx);
        };
      });
    } else if (tab === "notifications") {
      const muted = notify.isMutedLocally();
      body.innerHTML = `
        <div class="space-y-3 text-xs">
          <div class="p-4 bg-2 border b-hair rad-md space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="font-bold t-1">Detected Device: ${escapeHtml(os.name)} ${os.isStandalone ? "(Installed PWA)" : "(Browser)"}</div>
              <span class="px-2 py-0.5 rad-sm font-semibold text-[10px]" style="background:${perm === "granted" ? "rgba(35,165,90,0.18)" : "rgba(240,178,50,0.18)"};color:${perm === "granted" ? "var(--success)" : "var(--warning)"};">
                ${perm === "granted" ? "ACTIVE" : os.needsHomeScreenInstall ? "ADD TO HOME SCREEN" : perm.toUpperCase()}
              </span>
            </div>
            <p class="t-3 leading-relaxed">
              OmniHub uses a PWA Service Worker (<code>sw.js</code>) so background notifications, click-to-focus routing, and app icon badges work natively across <strong>macOS, Windows, iOS, iPadOS, Android, and Linux</strong>.
            </p>
            ${os.needsHomeScreenInstall ? `
              <div class="p-3 rad-sm border space-y-1" style="background:rgba(88,101,242,0.12);border-color:var(--accent);">
                <div class="font-bold t-1">📱 iOS / iPadOS Required Step (Apple Web Push Rule)</div>
                <div class="t-2">1. Tap the Safari <strong>Share</strong> icon (square with upward arrow).</div>
                <div class="t-2">2. Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</div>
                <div class="t-2">3. Open OmniHub from your Home Screen icon, then tap <strong>Enable Background Alerts</strong> below.</div>
              </div>
            ` : ""}
            <div class="flex flex-wrap gap-2 pt-2">
              <button id="nc-enable" class="btn-accent px-3.5 py-2 font-semibold">${perm === "granted" ? "🔔 Send Test Notification" : "🔔 Enable Background Alerts"}</button>
              <button id="nc-mute" class="btn-ghost border b-hair px-3 py-2 font-medium">${muted ? "🔇 Chimes Muted (Unmute)" : "🔊 Chimes On (Mute)"}</button>
            </div>
          </div>

          <div class="p-3.5 bg-2 border b-hair rad-md space-y-1.5 t-3">
            <div class="font-semibold t-1">OS Compatibility Checklist</div>
            <div>• <strong>macOS / Windows:</strong> Works in Chrome, Edge, Safari 16+, and Firefox — plus Dock/Taskbar badges when installed as a PWA.</div>
            <div>• <strong>iOS / iPadOS (16.4+):</strong> Works natively when added to Home Screen via Safari over GitHub Pages HTTPS.</div>
            <div>• <strong>Android:</strong> Dispatches via Service Worker with vibration and notification drawer grouping.</div>
          </div>
        </div>
      `;

      document.getElementById("nc-enable").onclick = async () => {
        const res = await notify.requestPermission();
        if (res === "needs-pwa") {
          showToast("On iOS/iPadOS, tap Share → Add to Home Screen first!", "info");
        } else if (res === "granted") {
          await notify.notify({
            title: "OmniHub All-OS Alerts Active!",
            body: `Native background notifications are ready on ${os.name}.`,
            force: true
          });
          showToast("Test notification sent!", "success");
          openVipHubModal("notifications");
        } else {
          showToast("Allow notifications in your browser or OS system settings.", "error");
        }
      };

      document.getElementById("nc-mute").onclick = () => {
        notify.setMutedLocally(!muted);
        showToast(!muted ? "Notification chimes muted" : "Notification chimes enabled");
        openVipHubModal("notifications");
      };
    }
  }

  return {
    claimDailyCoins,
    buyVipWithCoins,
    openShopModal,
    openVipHubModal
  };
}

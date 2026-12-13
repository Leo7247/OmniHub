/* =============================================================================
   OMNIHUB v4 — COMPLETE MODULAR APPLICATION ENGINE
   Firebase v10.12.2 Modular + Cross-OS SW Notifications + VIP Club + Rare Shop
============================================================================= */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  createUserWithEmailAndPassword, signInWithPopup, signInWithRedirect,
  getRedirectResult, GoogleAuthProvider, signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc,
  addDoc, collection, query, where, orderBy, onSnapshot,
  serverTimestamp, arrayUnion, arrayRemove, increment, getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* -----------------------------------------------------------------------------
   1. FIREBASE CONFIGURATION & CONSTANTS
----------------------------------------------------------------------------- */
const firebaseConfig = {
  apiKey: "AIzaSyDxgmQiCZumFQp74Lg0jdOm-sWyfhTHG1k",
  authDomain: "omnihubentertament.firebaseapp.com",
  projectId: "omnihubentertament",
  storageBucket: "omnihubentertament.firebasestorage.app",
  messagingSenderId: "921287277718",
  appId: "1:921287277718:web:9db9f557aefe99951796b7",
  measurementId: "G-1MCH7TNHQF"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

const ADMIN_EMAILS = ["leolam6367@gmail.com", "ianyfeature@gmail.com"];
const VIP_PERMANENT_COST = 25000;
const VIP_PASS_7D_COST = 6000;

const THEMES = [
  { id: "obsidian", name: "Obsidian", bg: "#0b0c0e", vipOnly: false },
  { id: "ash", name: "Discord Ash", bg: "#2b2d31", vipOnly: false },
  { id: "oled", name: "Midnight OLED", bg: "#000000", vipOnly: false },
  { id: "nord", name: "Nord Frost", bg: "#2e3440", vipOnly: false },
  { id: "daylight", name: "Daylight", bg: "#f3f4f6", vipOnly: false },
  { id: "royal-gold", name: "Royal Gold", bg: "#1b170e", vipOnly: true },
  { id: "cyber-velvet", name: "Cyber Velvet", bg: "#19112c", vipOnly: true },
  { id: "rose-luxe", name: "Rose Luxe", bg: "#24131b", vipOnly: true }
];

const ACCENT_PRESETS = [
  "#5865f2", "#3b82f6", "#10b981", "#f59e0b",
  "#e5484d", "#ec4899", "#8b5cf6", "#14b8a6"
];
const QUICK_REACTIONS = ["👍", "❤️", "😂", "🔥", "😮", "🎉"];
const WATCH_CATEGORIES = ["All", "Gaming", "Music", "Tech", "Vlogs", "Clips", "Other"];
const INTEREST_TAGS = ["Gaming", "Music", "Coding", "Design", "Movies", "Anime", "Sports", "Tech", "Art", "Podcasts"];

const VIDEO_VISIBILITY = {
  public: { label: "Public", desc: "Anyone on OmniHub can discover and watch" },
  unlisted: { label: "People with Link", desc: "Hidden from Watch Hub, viewable via direct link" },
  specific: { label: "Specific Users", desc: "Only users you select can view this video" },
  private: { label: "Private", desc: "Only you can view this video" }
};

const RARITIES = {
  common:    { label: "Common",        rank: 1, cls: "rarity-common" },
  rare:      { label: "Rare",          rank: 2, cls: "rarity-rare" },
  epic:      { label: "Epic",          rank: 3, cls: "rarity-epic" },
  legendary: { label: "Legendary",     rank: 4, cls: "rarity-legendary" },
  mythic:    { label: "Mythic",        rank: 5, cls: "rarity-mythic" },
  vip:       { label: "VIP Exclusive", rank: 6, cls: "rarity-vip" }
};

const ACHIEVEMENTS = [
  { id: "first_chat",        title: "First Words",       desc: "Send your first message",            icon: "💬", stat: "messagesSent",   target: 1,   reward: 75 },
  { id: "chatterbox",        title: "Chatterbox",        desc: "Send 25 messages",                   icon: "🗣️", stat: "messagesSent",   target: 25,  reward: 150 },
  { id: "chat_legend",       title: "Chat Legend",       desc: "Send 100 messages",                  icon: "⚡", stat: "messagesSent",   target: 100, reward: 400 },
  { id: "chat_titan",        title: "Chat Titan",        desc: "Send 500 messages",                  icon: "🌌", stat: "messagesSent",   target: 500, reward: 1200 },
  { id: "first_video",       title: "Director's Debut",  desc: "Publish your first video",           icon: "🎬", stat: "videosCreated",  target: 1,   reward: 120 },
  { id: "video_creator",     title: "Content Creator",   desc: "Publish 5 videos",                   icon: "🎥", stat: "videosCreated",  target: 5,   reward: 400 },
  { id: "video_watcher",     title: "Avid Viewer",       desc: "Watch 5 videos",                     icon: "🍿", stat: "videosWatched",  target: 5,   reward: 100 },
  { id: "first_post",        title: "Town Crier",        desc: "Publish your first feed post",       icon: "📝", stat: "postsCreated",   target: 1,   reward: 100 },
  { id: "social_butterfly",  title: "Social Butterfly",  desc: "Add your first friend",              icon: "🤝", stat: "friendsCount",   target: 1,   reward: 100 },
  { id: "community_builder", title: "Community Builder", desc: "Create a server",                    icon: "🏗️", stat: "serversCreated", target: 1,   reward: 200 },
  { id: "vip_ascended",      title: "VIP Ascended",      desc: "Unlock OmniHub VIP membership",      icon: "👑", stat: "vipUnlocked",    target: 1,   reward: 500 },
  { id: "collector_5",       title: "Style Collector",   desc: "Own 5 decorating items",             icon: "🎨", stat: "ownedCount",     target: 5,   reward: 350 },
  { id: "mythic_owner",      title: "Mythic Curator",    desc: "Own a Mythic or VIP rarity item",    icon: "💎", stat: "mythicOwned",    target: 1,   reward: 750 },
  { id: "generous_tipper",   title: "Generous Soul",     desc: "Gift OmniCoins to another member",   icon: "🎁", stat: "giftsSent",      target: 1,   reward: 250 },
  { id: "lucky_spinner",     title: "Vault Roller",      desc: "Spin the Lucky Vault 3 times",       icon: "🎰", stat: "spinsCount",     target: 3,   reward: 300 },
  { id: "voice_socialite",   title: "Voice Socialite",   desc: "Join a server voice channel",        icon: "🎙️", stat: "voiceJoins",     target: 1,   reward: 120 }
];

const DAILY_QUESTS = [
  { id: "q_msg5",   title: "Active Conversationalist", desc: "Send 5 messages today",          stat: "dailyMessages", target: 5,  reward: 250, icon: "💬" },
  { id: "q_post1",  title: "Feed Contributor",         desc: "Publish 1 post on the Feed",     stat: "dailyPosts",    target: 1,  reward: 350, icon: "📝" },
  { id: "q_watch2", title: "Watch Hub Explorer",       desc: "Watch 2 videos in Watch Hub",    stat: "dailyWatched",  target: 2,  reward: 300, icon: "📺" },
  { id: "q_react3", title: "Community Hype",           desc: "React to 3 messages or posts",   stat: "dailyReacts",   target: 3,  reward: 200, icon: "🔥" }
];

const SPIN_REWARDS = [
  { label: "150 🪙",           coins: 150,  weight: 30 },
  { label: "350 🪙",           coins: 350,  weight: 28 },
  { label: "650 🪙",           coins: 650,  weight: 20 },
  { label: "1,200 🪙 Rare!",   coins: 1200, weight: 12 },
  { label: "2,200 🪙 Epic!",   coins: 2200, weight: 7  },
  { label: "4,000 🪙 JACKPOT!",coins: 4000, weight: 3  }
];

/* 56 Rare, Expensive & VIP-Exclusive Decorating Items across 6 Categories */
const COSMETICS_CATALOG = [
  // ---- 1. AVATAR FRAMES (14) ----
  { id: "deco_cyber",     category: "avatar", rarity: "common",    price: 450,   name: "Cyber Halo",            cssClass: "deco-cyber-halo",       icon: "💠", desc: "Electric cyan hologram ring around your avatar" },
  { id: "deco_frost",     category: "avatar", rarity: "common",    price: 600,   name: "Frost Crystal",         cssClass: "deco-frost-crystal",    icon: "❄️", desc: "Glacial ice ring with crisp crystal sheen" },
  { id: "deco_sakura",    category: "avatar", rarity: "rare",      price: 1100,  name: "Sakura Bloom",          cssClass: "deco-sakura-bloom",     icon: "🌸", desc: "Soft pulsing cherry blossom frame" },
  { id: "deco_emerald",   category: "avatar", rarity: "rare",      price: 1450,  name: "Emerald Circuit",       cssClass: "deco-emerald-circuit",  icon: "🔋", desc: "Dual-lined matrix emerald border" },
  { id: "deco_solar",     category: "avatar", rarity: "epic",      price: 2600,  name: "Solar Flare",           cssClass: "deco-solar-flare",      icon: "☀️", desc: "Rotating amber corona ring" },
  { id: "deco_void",      category: "avatar", rarity: "epic",      price: 3400,  name: "Void Eclipse",          cssClass: "deco-void-eclipse",     icon: "🔮", desc: "Pulsing amethyst twilight aura" },
  { id: "deco_bloodmoon", category: "avatar", rarity: "epic",      price: 4200,  name: "Blood Moon Ring",       cssClass: "deco-blood-moon",       icon: "🩸", desc: "Radiant crimson lunar eclipse halo" },
  { id: "deco_nebula",    category: "avatar", rarity: "legendary", price: 6800,  name: "Nebula Vortex",         cssClass: "deco-nebula-vortex",    icon: "🌀", desc: "Swirling cosmic indigo & magenta vortex" },
  { id: "deco_crown",     category: "avatar", rarity: "legendary", price: 8500,  name: "Royal Sovereign",       cssClass: "deco-royal-crown",      icon: "👑", crest: "👑", desc: "Gilded champion ring crowned with a gold crest" },
  { id: "deco_prism",     category: "avatar", rarity: "legendary", price: 11500, name: "Prism Spectrum",        cssClass: "deco-prism-aura",       icon: "🌈", desc: "Full-spectrum rotating chromatic ring" },
  { id: "deco_dragon",    category: "avatar", rarity: "mythic",    price: 22000, name: "Celestial Dragon",      cssClass: "deco-celestial-dragon", icon: "🐉", crest: "🔥", desc: "Mythic molten gold-crimson dragon flame halo" },
  { id: "deco_singular",  category: "avatar", rarity: "mythic",    price: 35000, name: "Singularity Horizon",   cssClass: "deco-singularity",      icon: "🕳️", crest: "✦",  desc: "Ultra-rare reverse-spinning black hole event horizon" },
  { id: "deco_vip_dia",   category: "avatar", rarity: "vip",       price: 15000, name: "VIP Diamond Crown",     cssClass: "deco-vip-diamond",      icon: "💎", crest: "💎", vipOnly: true, desc: "VIP Exclusive crystalline diamond refraction ring" },
  { id: "deco_vip_emp",   category: "avatar", rarity: "vip",       price: 45000, name: "VIP Emperor Astral",    cssClass: "deco-vip-emperor",      icon: "⚜️", crest: "👑", vipOnly: true, desc: "Ultimate VIP Mythic 24K spinning imperial halo" },

  // ---- 2. BANNER EFFECTS (10) ----
  { id: "eff_grid",       category: "effect", rarity: "common",    price: 500,   name: "Cyber Grid",            cssClass: "pe-grid",               icon: "🌐", desc: "Architectural blueprint grid overlay" },
  { id: "eff_starfield",  category: "effect", rarity: "rare",      price: 1200,  name: "Starfield Drift",       cssClass: "pe-starfield",          icon: "✨", desc: "Floating starlight particles on your banner" },
  { id: "eff_sakura",     category: "effect", rarity: "rare",      price: 1650,  name: "Falling Sakura",        cssClass: "pe-sakura",             icon: "🌸", desc: "Drifting pink blossom petals across your profile" },
  { id: "eff_confetti",   category: "effect", rarity: "epic",      price: 2800,  name: "Festival Sparks",       cssClass: "pe-confetti",           icon: "🎉", desc: "Celebratory floating sparks across your card" },
  { id: "eff_matrix",     category: "effect", rarity: "epic",      price: 3600,  name: "Matrix Rain",           cssClass: "pe-matrix",             icon: "🟩", desc: "Cascading emerald digital rain curtain" },
  { id: "eff_aurora",     category: "effect", rarity: "legendary", price: 6500,  name: "Northern Aurora",       cssClass: "pe-aurora",             icon: "🌌", desc: "Soft drifting arctic aurora banner glow" },
  { id: "eff_embers",     category: "effect", rarity: "legendary", price: 8200,  name: "Volcanic Embers",       cssClass: "pe-embers",             icon: "🔥", desc: "Rising golden-orange sparks across your banner" },
  { id: "eff_goldshimmer",category: "effect", rarity: "legendary", price: 10500, name: "24K Gold Shimmer",      cssClass: "pe-gold-shimmer",       icon: "✨", desc: "Sweeping metallic gold sheen across your banner" },
  { id: "eff_supernova",  category: "effect", rarity: "mythic",    price: 20000, name: "Cosmic Supernova",      cssClass: "pe-supernova",          icon: "💥", desc: "Mythic pulsing nebula core & deep-space stars" },
  { id: "eff_vip_dust",   category: "effect", rarity: "vip",       price: 14000, name: "VIP Diamond Dust",      cssClass: "pe-vip-diamond-dust",   icon: "💎", vipOnly: true, desc: "VIP Exclusive sparkling diamond & gold mist" },

  // ---- 3. NAMEPLATES (10) ----
  { id: "np_cyber",       category: "nameplate", rarity: "common",    price: 400,   name: "Cyber Cyan Name",      cssClass: "np-cyber",        icon: "💠", desc: "Vibrant cyan display name across chat & members" },
  { id: "np_emerald",     category: "nameplate", rarity: "common",    price: 450,   name: "Emerald Mint Name",    cssClass: "np-emerald",      icon: "🌿", desc: "Crisp emerald display name highlight" },
  { id: "np_rose",        category: "nameplate", rarity: "rare",      price: 950,   name: "Sakura Rose Name",     cssClass: "np-rose",         icon: "🌹", desc: "Warm rose pink display name accent" },
  { id: "np_amethyst",    category: "nameplate", rarity: "rare",      price: 1350,  name: "Amethyst Royal Name",  cssClass: "np-amethyst",     icon: "🍇", desc: "Regal violet nameplate tint" },
  { id: "np_crimson",     category: "nameplate", rarity: "epic",      price: 2500,  name: "Crimson Flame Name",   cssClass: "np-crimson",      icon: "🔥", desc: "Bold crimson display name styling" },
  { id: "np_gold",        category: "nameplate", rarity: "epic",      price: 3800,  name: "24K Gold Foil Name",   cssClass: "np-gold",         icon: "🏆", desc: "Prestigious golden nameplate across OmniHub" },
  { id: "np_sunset",      category: "nameplate", rarity: "legendary", price: 7200,  name: "Neon Sunset Gradient", cssClass: "np-sunset-grad",  icon: "🌅", desc: "Warm sunset orange-to-magenta gradient name" },
  { id: "np_aurora",      category: "nameplate", rarity: "legendary", price: 8400,  name: "Aurora Wave Gradient", cssClass: "np-aurora-grad",  icon: "🌊", desc: "Emerald-to-cyan-to-indigo gradient nameplate" },
  { id: "np_mythic",      category: "nameplate", rarity: "mythic",    price: 18500, name: "Mythic Prismatic",     cssClass: "np-mythic-prism", icon: "🌈", desc: "Animated full-spectrum moving chromatic text" },
  { id: "np_vip_imp",     category: "nameplate", rarity: "vip",       price: 16000, name: "VIP Imperial Shimmer", cssClass: "np-vip-imperial", icon: "👑", vipOnly: true, desc: "VIP Exclusive animated liquid-gold nameplate" },

  // ---- 4. PROFILE CARD THEMES (8) ----
  { id: "card_forest",    category: "card", rarity: "common",    price: 650,   name: "Deep Pine Card",         bg: "#0f1c18", border: "#1f6f54", icon: "🌲", desc: "Rich evergreen profile card backdrop" },
  { id: "card_velvet",    category: "card", rarity: "rare",      price: 1400,  name: "Midnight Velvet Card",   bg: "#141224", border: "#4c3f91", icon: "🌌", desc: "Deep indigo profile card surface & border" },
  { id: "card_crimson",   category: "card", rarity: "epic",      price: 3000,  name: "Crimson Slate Card",     bg: "#1c1014", border: "#9f2b3c", icon: "🩸", desc: "Rich burgundy-slate profile card finish" },
  { id: "card_cyberglass",category: "card", rarity: "epic",      price: 4200,  name: "Cyber Matrix Card",      bg: "#08141c", border: "#0284c7", icon: "🧊", desc: "Sleek deep-cyan cybernetic card housing" },
  { id: "card_obsgold",   category: "card", rarity: "legendary", price: 7800,  name: "Obsidian & Gold Card",   bg: "#14120e", border: "#d97706", icon: "⚜️", desc: "Luxury dark slate card trimmed in warm gold" },
  { id: "card_astral",    category: "card", rarity: "legendary", price: 11000, name: "Astral Nebula Card",     bg: "#170b24", border: "#c026d3", icon: "🪐", desc: "Deep cosmic violet profile card with orchid edge" },
  { id: "card_voidcryst", category: "card", rarity: "mythic",    price: 24000, name: "Mythic Void Crystal",    bg: "#090412", border: "#f43f5e", icon: "🔮", desc: "Ultra-rare obsidian-void crystal bordered in rose" },
  { id: "card_vip_marble",category: "card", rarity: "vip",       price: 20000, name: "VIP Sovereign Gold",     bg: "#171207", border: "#fde047", icon: "🏛️", vipOnly: true, desc: "VIP Exclusive imperial gold-trimmed grand card" },

  // ---- 5. PROFILE BADGES / CRESTS (8) ----
  { id: "badge_owl",      category: "badge", rarity: "common",    price: 550,   name: "Night Owl",            badgeText: "🦉 NIGHT OWL",    badgeBg: "rgba(99,102,241,0.18)", badgeColor: "#818cf8", icon: "🦉", desc: "Displayed beside your name in chat & profile" },
  { id: "badge_arch",     category: "badge", rarity: "rare",      price: 1500,  name: "Architect",            badgeText: "📐 ARCHITECT",    badgeBg: "rgba(56,189,248,0.18)", badgeColor: "#38bdf8", icon: "📐", desc: "Sleek builder crest next to your username" },
  { id: "badge_samurai",  category: "badge", rarity: "epic",      price: 3500,  name: "Cyber Samurai",        badgeText: "⚔️ SAMURAI",      badgeBg: "rgba(244,63,94,0.18)",  badgeColor: "#fb7185", icon: "⚔️", desc: "Fierce crimson blade insignia" },
  { id: "badge_oracle",   category: "badge", rarity: "legendary", price: 8000,  name: "Arcane Oracle",        badgeText: "🔮 ORACLE",       badgeBg: "rgba(168,85,247,0.22)", badgeColor: "#d8b4fe", icon: "🔮", desc: "Mystic violet emblem of mastery" },
  { id: "badge_whale",    category: "badge", rarity: "legendary", price: 15000, name: "Diamond Tycoon",       badgeText: "💎 TYCOON",       badgeBg: "rgba(14,165,233,0.22)", badgeColor: "#7dd3fc", icon: "💎", desc: "Proof of serious OmniCoin wealth" },
  { id: "badge_phoenix",  category: "badge", rarity: "mythic",    price: 28000, name: "Mythic Phoenix",       badgeText: "🔥 PHOENIX",      badgeBg: "rgba(249,115,22,0.24)", badgeColor: "#fdba74", icon: "🔥", desc: "Mythic immortal flame crest" },
  { id: "badge_vip_inf",  category: "badge", rarity: "vip",       price: 22000, name: "VIP Infinity Crown",   badgeText: "♾️ INFINITY",     badgeBg: "rgba(250,204,21,0.22)", badgeColor: "#fde047", icon: "♾️", vipOnly: true, desc: "VIP Exclusive timeless gold crest" },
  { id: "badge_vip_emp",  category: "badge", rarity: "vip",       price: 50000, name: "Celestial Emperor",    badgeText: "👑 EMPEROR",      badgeBg: "rgba(234,179,8,0.28)",  badgeColor: "#fef08a", icon: "👑", vipOnly: true, desc: "The rarest 50,000 🪙 VIP status symbol on OmniHub" },

  // ---- 6. CHAT MESSAGE FLAIRS (6) ----
  { id: "flair_cobalt",   category: "flair", rarity: "rare",      price: 1300,  name: "Cobalt Edge Flair",    cssClass: "flair-cobalt",    icon: "🔷", desc: "Clean cyan left-border glow on every message you send" },
  { id: "flair_sakura",   category: "flair", rarity: "rare",      price: 1600,  name: "Sakura Petal Flair",   cssClass: "flair-sakura",    icon: "🌸", desc: "Soft cherry blossom highlight on your chat rows" },
  { id: "flair_emerald",  category: "flair", rarity: "epic",      price: 3200,  name: "Emerald Terminal",     cssClass: "flair-emerald",   icon: "💚", desc: "Matrix green terminal accent on your messages" },
  { id: "flair_gold",     category: "flair", rarity: "legendary", price: 9500,  name: "Gilded Gold Flair",    cssClass: "flair-gold",      icon: "🌟", desc: "Warm golden luxury trim on all your chat messages" },
  { id: "flair_mythic",   category: "flair", rarity: "mythic",    price: 25000, name: "Mythic Prismatic Row", cssClass: "flair-mythic",    icon: "☄️", desc: "Mythic crimson-to-violet aura across your chat lines" },
  { id: "flair_vip_roy",  category: "flair", rarity: "vip",       price: 18000, name: "VIP Royal Signature",  cssClass: "flair-vip-royal", icon: "👑", vipOnly: true, desc: "VIP Exclusive sovereign gold spotlight on messages" }
];

const SOUNDBOARD_CLIPS = [
  { id: "fanfare",  label: "🎺 Fanfare",  vipOnly: false },
  { id: "applause", label: "👏 Pop",      vipOnly: false },
  { id: "airhorn",  label: "📢 Airhorn",  vipOnly: true },
  { id: "laser",    label: "⚡ Sci-Fi",   vipOnly: true },
  { id: "harp",     label: "✨ VIP Harp", vipOnly: true },
  { id: "coin",     label: "🪙 Jackpot",  vipOnly: true }
];

/* -----------------------------------------------------------------------------
   2. 6-LANGUAGE I18N DICTIONARY
----------------------------------------------------------------------------- */
const I18N = {
  en: {
    auth_subtitle: "Servers, messaging, social feed, and video.",
    continue_google: "Continue with Google", or_email: "or with email",
    sign_in: "Sign In", create_account: "Create Account",
    display_name: "Display Name", username: "Username", email: "Email", password: "Password",
    welcome_omnihub: "Welcome to OmniHub", sign_out: "Sign Out",
    account_suspended: "Account Suspended", account_suspended_desc: "Your account has been suspended by an OmniHub administrator.",
    nav_home: "Home", nav_feed: "Feed", nav_watch: "Watch Hub", nav_friends: "Friends", servers: "Servers",
    direct_messages: "Direct Messages", channels: "Text Channels", members: "Members",
    create_server: "Create Server", join_server: "Join Server",
    online: "Online", all_friends: "All", pending: "Pending", add_friend: "Add Friend",
    send_request: "Send Request", message: "Message", accept: "Accept", decline: "Decline",
    cancel: "Cancel", remove: "Remove", upload_video: "Upload Video", create_post: "Create Post",
    settings: "Settings", admin_panel: "Admin Panel", save_changes: "Save Changes",
    appearance: "Appearance", profile: "Profile", language: "Language",
    theme: "Theme", accent_color: "Accent Color", density: "Message Density", font_size: "Font Size", radius: "Corner Radius",
    cozy: "Cozy", compact: "Compact", sharp: "Sharp", standard: "Standard", rounded: "Rounded",
    replying_to: "Replying to", pinned_messages: "Pinned Messages", search_messages: "Search messages...",
    type_message: "Message", edited: "(edited)", muted_notice: "You are muted and cannot send messages.",
    no_messages: "No messages yet. Start the conversation!"
  },
  "zh-TW": {
    auth_subtitle: "伺服器、即時通訊、動態牆與影音中心。",
    continue_google: "使用 Google 繼續", or_email: "或使用電子郵件",
    sign_in: "登入", create_account: "建立帳號",
    display_name: "顯示名稱", username: "使用者名稱", email: "電子郵件", password: "密碼",
    welcome_omnihub: "歡迎來到 OmniHub", sign_out: "登出",
    account_suspended: "帳號已停權", account_suspended_desc: "您的帳號已被 OmniHub 管理員停權。",
    nav_home: "首頁", nav_feed: "動態牆", nav_watch: "影音中心", nav_friends: "好友", servers: "伺服器",
    direct_messages: "私人訊息", channels: "文字頻道", members: "成員",
    create_server: "建立伺服器", join_server: "加入伺服器",
    online: "線上", all_friends: "全部", pending: "待處理", add_friend: "新增好友",
    send_request: "發送邀請", message: "傳送訊息", accept: "接受", decline: "拒絕",
    cancel: "取消", remove: "移除", upload_video: "上傳影片", create_post: "發佈貼文",
    settings: "設定", admin_panel: "管理員面板", save_changes: "儲存變更",
    appearance: "外觀", profile: "個人資料", language: "語言",
    theme: "主題", accent_color: "強調色", density: "訊息密度", font_size: "字體大小", radius: "圓角風格",
    cozy: "舒適", compact: "緊湊", sharp: "銳利", standard: "標準", rounded: "圓潤",
    replying_to: "回覆", pinned_messages: "已釘選訊息", search_messages: "搜尋訊息...",
    type_message: "傳送訊息", edited: "(已編輯)", muted_notice: "您已被禁言，無法發送訊息。",
    no_messages: "尚無訊息，開始聊天吧！"
  },
  "zh-CN": {
    auth_subtitle: "服务器、即时通讯、动态与视频中心。",
    continue_google: "使用 Google 继续", or_email: "或使用电子邮箱",
    sign_in: "登录", create_account: "创建账号",
    display_name: "显示名称", username: "用户名", email: "电子邮箱", password: "密码",
    welcome_omnihub: "欢迎来到 OmniHub", sign_out: "退出登录",
    account_suspended: "账号已封禁", account_suspended_desc: "您的账号已被 OmniHub 管理员封禁。",
    nav_home: "首页", nav_feed: "动态", nav_watch: "视频中心", nav_friends: "好友", servers: "服务器",
    direct_messages: "私信", channels: "文字频道", members: "成员",
    create_server: "创建服务器", join_server: "加入服务器",
    online: "在线", all_friends: "全部", pending: "待处理", add_friend: "添加好友",
    send_request: "发送请求", message: "发消息", accept: "接受", decline: "拒绝",
    cancel: "取消", remove: "移除", upload_video: "上传视频", create_post: "发布动态",
    settings: "设置", admin_panel: "管理员面板", save_changes: "保存更改",
    appearance: "外观", profile: "个人资料", language: "语言",
    theme: "主题", accent_color: "主题色", density: "消息密度", font_size: "字体大小", radius: "圆角风格",
    cozy: "舒适", compact: "紧凑", sharp: "锐利", standard: "标准", rounded: "圆润",
    replying_to: "回复", pinned_messages: "置顶消息", search_messages: "搜索消息...",
    type_message: "发送消息", edited: "(已编辑)", muted_notice: "您已被禁言，无法发送消息。",
    no_messages: "暂无消息，开始聊天吧！"
  },
  ja: {
    auth_subtitle: "サーバー、チャット、フィード、動画をひとつに。",
    continue_google: "Google で続行", or_email: "またはメールで",
    sign_in: "ログイン", create_account: "アカウント作成",
    display_name: "表示名", username: "ユーザー名", email: "メールアドレス", password: "パスワード",
    welcome_omnihub: "OmniHub へようこそ", sign_out: "ログアウト",
    account_suspended: "アカウント停止", account_suspended_desc: "このアカウントは管理者によって停止されました。",
    nav_home: "ホーム", nav_feed: "フィード", nav_watch: "動画ハブ", nav_friends: "フレンド", servers: "サーバー",
    direct_messages: "ダイレクトメッセージ", channels: "テキストチャンネル", members: "メンバー",
    create_server: "サーバー作成", join_server: "サーバー参加",
    online: "オンライン", all_friends: "すべて", pending: "保留中", add_friend: "フレンド追加",
    send_request: "申請する", message: "メッセージ", accept: "承認", decline: "拒否",
    cancel: "キャンセル", remove: "削除", upload_video: "動画をアップロード", create_post: "投稿を作成",
    settings: "設定", admin_panel: "管理者パネル", save_changes: "保存",
    appearance: "外観", profile: "プロフィール", language: "言語",
    theme: "テーマ", accent_color: "アクセントカラー", density: "メッセージ密度", font_size: "フォントサイズ", radius: "角丸",
    cozy: "標準", compact: "コンパクト", sharp: "シャープ", standard: "標準", rounded: "丸み",
    replying_to: "返信先", pinned_messages: "ピン留め", search_messages: "メッセージを検索...",
    type_message: "メッセージを入力", edited: "(編集済み)", muted_notice: "ミュートされているため送信できません。",
    no_messages: "メッセージはまだありません。"
  },
  ko: {
    auth_subtitle: "서버, 메시징, 소셜 피드, 비디오를 한 곳에서.",
    continue_google: "Google로 계속하기", or_email: "또는 이메일로",
    sign_in: "로그인", create_account: "계정 만들기",
    display_name: "표시 이름", username: "사용자 이름", email: "이메일", password: "비밀번호",
    welcome_omnihub: "OmniHub에 오신 것을 환영합니다", sign_out: "로그아웃",
    account_suspended: "계정 정지됨", account_suspended_desc: "관리자에 의해 계정이 정지되었습니다.",
    nav_home: "홈", nav_feed: "피드", nav_watch: "워치 허브", nav_friends: "친구", servers: "서버",
    direct_messages: "다이렉트 메시지", channels: "텍스트 채널", members: "멤버",
    create_server: "서버 만들기", join_server: "서버 참가",
    online: "온라인", all_friends: "전체", pending: "대기 중", add_friend: "친구 추가",
    send_request: "요청 보내기", message: "메시지", accept: "수락", decline: "거절",
    cancel: "취소", remove: "삭제", upload_video: "동영상 업로드", create_post: "게시물 작성",
    settings: "설정", admin_panel: "관리자 패널", save_changes: "저장",
    appearance: "화면", profile: "프로필", language: "언어",
    theme: "테마", accent_color: "강조 색상", density: "메시지 밀도", font_size: "글꼴 크기", radius: "모서리",
    cozy: "여유롭게", compact: "컴팩트", sharp: "각진", standard: "표준", rounded: "둥근",
    replying_to: "답장 대상", pinned_messages: "고정된 메시지", search_messages: "메시지 검색...",
    type_message: "메시지 입력", edited: "(수정됨)", muted_notice: "음소거 상태여서 메시지를 보낼 수 없습니다.",
    no_messages: "아직 메시지가 없습니다."
  },
  es: {
    auth_subtitle: "Servidores, mensajería, feed social y videos.",
    continue_google: "Continuar con Google", or_email: "o con correo",
    sign_in: "Iniciar sesión", create_account: "Crear cuenta",
    display_name: "Nombre", username: "Usuario", email: "Correo electrónico", password: "Contraseña",
    welcome_omnihub: "Bienvenido a OmniHub", sign_out: "Cerrar sesión",
    account_suspended: "Cuenta suspendida", account_suspended_desc: "Tu cuenta ha sido suspendida por un administrador.",
    nav_home: "Inicio", nav_feed: "Feed", nav_watch: "Videos", nav_friends: "Amigos", servers: "Servidores",
    direct_messages: "Mensajes directos", channels: "Canales de texto", members: "Miembros",
    create_server: "Crear servidor", join_server: "Unirse a servidor",
    online: "En línea", all_friends: "Todos", pending: "Pendientes", add_friend: "Añadir amigo",
    send_request: "Enviar solicitud", message: "Mensaje", accept: "Aceptar", decline: "Rechazar",
    cancel: "Cancelar", remove: "Eliminar", upload_video: "Subir video", create_post: "Crear publicación",
    settings: "Ajustes", admin_panel: "Panel de Admin", save_changes: "Guardar",
    appearance: "Apariencia", profile: "Perfil", language: "Idioma",
    theme: "Tema", accent_color: "Color de acento", density: "Densidad", font_size: "Tamaño de fuente", radius: "Bordes",
    cozy: "Cómodo", compact: "Compacto", sharp: "Recto", standard: "Estándar", rounded: "Redondeado",
    replying_to: "Respondiendo a", pinned_messages: "Mensajes fijados", search_messages: "Buscar mensajes...",
    type_message: "Mensaje", edited: "(editado)", muted_notice: "Estás silenciado y no puedes enviar mensajes.",
    no_messages: "Aún no hay mensajes."
  }
};

let currentLang = localStorage.getItem("omnihub_lang") || "en";
const t = (k) => (I18N[currentLang] && I18N[currentLang][k]) || I18N.en[k] || k;

function applyTranslations() {
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  const authSel = document.getElementById("auth-lang-select");
  if (authSel) authSel.value = currentLang;
}

/* -----------------------------------------------------------------------------
   3. THEME & APPEARANCE PREFERENCES
----------------------------------------------------------------------------- */
function shadeHex(hex, pct) {
  const n = parseInt(hex.replace("#", ""), 16);
  const a = Math.round(2.55 * pct);
  const r = Math.max(0, Math.min(255, (n >> 16) + a));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + a));
  const b = Math.max(0, Math.min(255, (n & 0xff) + a));
  return "#" + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
}
function hexAlpha(hex, a) {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16) || 88;
  const g = parseInt(c.slice(2, 4), 16) || 101;
  const b = parseInt(c.slice(4, 6), 16) || 242;
  return `rgba(${r},${g},${b},${a})`;
}
function applyPreferences() {
  const theme = localStorage.getItem("omnihub_theme") || "obsidian";
  const accent = localStorage.getItem("omnihub_accent") || "#5865f2";
  const density = localStorage.getItem("omnihub_density") || "cozy";
  const fontSize = localStorage.getItem("omnihub_fontsize") || "14.5px";
  const radius = localStorage.getItem("omnihub_radius") || "standard";

  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-density", density);
  document.documentElement.setAttribute("data-radius", radius);
  document.documentElement.style.setProperty("--font-size", fontSize);
  document.documentElement.style.setProperty("--accent", accent);
  document.documentElement.style.setProperty("--accent-hover", shadeHex(accent, -14));
  document.documentElement.style.setProperty("--accent-subtle", hexAlpha(accent, 0.14));

  const thObj = THEMES.find((x) => x.id === theme);
  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme && thObj) metaTheme.setAttribute("content", thObj.bg);
}
applyPreferences();

/* -----------------------------------------------------------------------------
   4. APPLICATION STATE
----------------------------------------------------------------------------- */
const state = {
  user: null,
  profile: null,
  isAdmin: false,
  usersMap: {},
  servers: [],
  channels: [],
  dms: [],
  posts: [],
  videos: [],
  mediaSettings: { cloudName: "", uploadPreset: "" },
  announcement: "",
  platformSettings: {
    maintenanceMode: false,
    allowRegistrations: true,
    allowPublicServers: true,
    allowVideoUploads: true,
    slowmodeSeconds: 0
  },
  adminTab: "overview",
  lastSentAt: 0,
  scope: "home",
  homeSub: "friends",
  friendsTab: "online",
  feedFilter: "all",
  watchCategory: "All",
  watchSearch: "",
  activeServerId: null,
  activeChannelId: null,
  activeDmId: null,
  activeVideoId: null,
  activeForumThreadId: null,
  rightPanelOpen: true,
  collapsedCategories: {},
  serverSettingsTab: "overview",
  activeVoice: null,
  localStream: null,
  audioCtx: null,
  speakingTimer: null,
  isSpeaking: false,
  messages: [],
  replyTo: null,
  editingMsgId: null,
  pendingAttachment: null,
  searchQuery: "",
  // Cross-OS Background Notifications & Presence
  swRegistration: null,
  notifBus: null,
  recentNotifTags: new Map(),
  unreadBgCount: 0,
  unreadDms: {},
  unreadChannels: {},
  dmSnapshotsInitialized: false,
  knownIncomingReqs: null,
  knownGiftAt: 0,
  presenceHeartbeatTimer: null,
  idleCheckTimer: null,
  lastActivityAt: Date.now(),
  autoIdleActive: false,
  unsubs: {}
};

/* -----------------------------------------------------------------------------
   5. UNIVERSAL CROSS-OS BACKGROUND NOTIFICATION ENGINE
      Works on macOS, Windows, Linux, Android, iOS 16.4+ & iPadOS 16.4+ (PWA)
----------------------------------------------------------------------------- */
function detectPlatformInfo() {
  const ua = navigator.userAgent || "";
  const plt = navigator.platform || "";
  const maxTouch = navigator.maxTouchPoints || 0;
  const isIPad = /iPad/.test(ua) || (plt === "MacIntel" && maxTouch > 1);
  const isIPhone = /iPhone|iPod/.test(ua);
  const isIOS = isIPad || isIPhone;
  const isAndroid = /Android/i.test(ua);
  const isMac = !isIOS && /Mac/i.test(plt + ua);
  const isWin = /Win/i.test(plt + ua);
  const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const osName = isIPad ? "iPadOS" : isIPhone ? "iOS" : isMac ? "macOS" : isWin ? "Windows" : isAndroid ? "Android" : "Linux / Desktop";
  const hasNotificationApi = "Notification" in window;
  const hasSW = "serviceWorker" in navigator;
  const hasBadge = "setAppBadge" in navigator;
  return { osName, isIOS, isIPad, isIPhone, isAndroid, isMac, isWin, isStandalone, hasNotificationApi, hasSW, hasBadge };
}

function getNotifPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem("omnihub_notif_prefs") || "{}");
    return {
      dms: saved.dms !== false,
      channels: saved.channels !== false,
      friends: saved.friends !== false,
      gifts: saved.gifts !== false,
      alwaysShow: Boolean(saved.alwaysShow),
      sound: saved.sound || "chime"
    };
  } catch {
    return { dms: true, channels: true, friends: true, gifts: true, alwaysShow: false, sound: "chime" };
  }
}

function saveNotifPrefs(patch) {
  const next = { ...getNotifPrefs(), ...patch };
  localStorage.setItem("omnihub_notif_prefs", JSON.stringify(next));
  return next;
}

async function initCrossOsServiceWorker() {
  if ("BroadcastChannel" in window) {
    try {
      state.notifBus = new BroadcastChannel("omnihub_notif_bus_v4");
      state.notifBus.onmessage = (ev) => {
        if (ev.data?.type === "NOTIF_SENT" && ev.data.tag) {
          state.recentNotifTags.set(ev.data.tag, Date.now());
        } else if (ev.data?.type === "CLEAR_BADGE") {
          clearAllBadges(false);
        }
      };
    } catch {}
  }

  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
    return;
  }
  try {
    const reg = await navigator.serviceWorker.register("./omnihub_sw.js", { scope: "./" });
    state.swRegistration = reg;
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type === "NOTIFICATION_CLICK" && event.data.data) {
        handleNotificationDeepLink(event.data.data);
      }
    });
  } catch (err) {
    console.warn("SW registration skipped:", err.message);
  }
}

function handleNotificationDeepLink(data = {}) {
  clearAllBadges(true);
  if (data.kind === "dm" && data.dmId) {
    delete state.unreadDms[data.dmId];
    state.activeDmId = data.dmId;
    navigate("home", "dm");
  } else if (data.kind === "channel" && data.serverId && data.channelId) {
    if (state.activeServerId !== data.serverId) {
      openServer(data.serverId);
      setTimeout(() => selectChannel(data.channelId), 350);
    } else {
      selectChannel(data.channelId);
    }
  } else if (data.kind === "friends") {
    state.friendsTab = "pending";
    navigate("home", "friends");
  } else if (data.kind === "vip") {
    openVipHubModal("overview");
  }
}

function playSoundClip(preset = "chime") {
  if (preset === "silent") return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const playTone = (freq, start, dur, type = "sine", vol = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    };

    if (preset === "chime") {
      playTone(587.33, 0, 0.22, "sine", 0.08);
      playTone(880.0, 0.09, 0.25, "sine", 0.08);
    } else if (preset === "crystal") {
      playTone(1046.5, 0, 0.18, "triangle", 0.07);
      playTone(1318.5, 0.08, 0.22, "triangle", 0.07);
      playTone(1568.0, 0.16, 0.30, "sine", 0.06);
    } else if (preset === "retro") {
      playTone(440, 0, 0.08, "square", 0.04);
      playTone(660, 0.08, 0.12, "square", 0.04);
    } else if (preset === "vip_harp" || preset === "harp") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => playTone(f, i * 0.06, 0.35, "triangle", 0.06));
    } else if (preset === "fanfare") {
      playTone(523.25, 0, 0.14, "sawtooth", 0.04);
      playTone(659.25, 0.14, 0.14, "sawtooth", 0.04);
      playTone(783.99, 0.28, 0.14, "sawtooth", 0.04);
      playTone(1046.5, 0.42, 0.40, "triangle", 0.07);
    } else if (preset === "airhorn") {
      [392, 415, 440].forEach((f) => playTone(f, 0, 0.35, "sawtooth", 0.05));
    } else if (preset === "laser") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.32);
    } else if (preset === "coin") {
      playTone(987.77, 0, 0.10, "square", 0.05);
      playTone(1318.5, 0.10, 0.32, "square", 0.05);
    } else if (preset === "applause") {
      [280, 360, 440, 520, 640].forEach((f, i) => playTone(f, i * 0.04, 0.12, "triangle", 0.06));
    }
    setTimeout(() => ctx.close().catch(() => {}), 950);
  } catch {}
}

function updateFaviconBadge(count = 0) {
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

function setNativeAppBadge(count) {
  try {
    if ("setAppBadge" in navigator) {
      if (count > 0) navigator.setAppBadge(count).catch(() => {});
      else if ("clearAppBadge" in navigator) navigator.clearAppBadge().catch(() => {});
    }
  } catch {}
}

function clearAllBadges(broadcast = true) {
  if (state.unreadBgCount > 0) {
    state.unreadBgCount = 0;
    document.title = "OmniHub";
    updateFaviconBadge(0);
    setNativeAppBadge(0);
    if (broadcast && state.notifBus) {
      try { state.notifBus.postMessage({ type: "CLEAR_BADGE" }); } catch {}
    }
  }
}

async function requestCrossOsNotificationPermission() {
  const info = detectPlatformInfo();
  if (info.isIOS && !info.isStandalone && !info.hasNotificationApi) {
    showToast("On iOS/iPadOS: Tap Share → Add to Home Screen first to enable native OS notifications!", "info");
    return "ios-install-needed";
  }
  if (!info.hasNotificationApi) {
    showToast("This browser does not expose the Web Notification API.", "error");
    return "unsupported";
  }
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return "denied";
  }
}

async function triggerBackgroundNotification({ title, body, icon, tag, data = {}, category = "dms", onClick, force = false }) {
  const prefs = getNotifPrefs();
  if (!force && category && prefs[category] === false) return;

  const isBackground = document.hidden || !document.hasFocus();
  if (!isBackground && !prefs.alwaysShow && !force) return;

  const mySt = getEffectiveStatus(state.profile, true);
  if (mySt === "dnd" && !force) return;

  // Multi-tab deduplication (prevent 3 open tabs from firing 3 identical OS notifications)
  const dedupKey = tag || `${title}:${body}`;
  const lastFired = state.recentNotifTags.get(dedupKey) || 0;
  if (!force && Date.now() - lastFired < 2500) return;
  state.recentNotifTags.set(dedupKey, Date.now());
  if (state.notifBus) {
    try { state.notifBus.postMessage({ type: "NOTIF_SENT", tag: dedupKey }); } catch {}
  }

  if (isBackground) {
    state.unreadBgCount += 1;
    document.title = `(${state.unreadBgCount}) OmniHub`;
    updateFaviconBadge(state.unreadBgCount);
    setNativeAppBadge(state.unreadBgCount);
  }

  const chosenSound = prefs.sound === "vip_harp" && !isUserVip(state.profile) ? "chime" : prefs.sound;
  playSoundClip(chosenSound);

  if (!("Notification" in window) || Notification.permission !== "granted") return;

  const payload = {
    title: title || "OmniHub",
    body: body || "New notification on OmniHub",
    icon: icon || "https://placehold.co/128x128/5865f2/ffffff?text=O",
    badge: "https://placehold.co/96x96/5865f2/ffffff?text=O",
    tag: dedupKey,
    silent: chosenSound !== "silent",
    data: { ...data, url: location.href.split("#")[0] }
  };

  // Primary cross-OS delivery via Service Worker (Works on iOS/iPadOS PWA, macOS, Windows, Android)
  try {
    if ("serviceWorker" in navigator) {
      const reg = state.swRegistration || (await navigator.serviceWorker.getRegistration("./"));
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: payload.icon,
          badge: payload.badge,
          tag: payload.tag,
          renotify: true,
          silent: payload.silent,
          vibrate: [140, 60, 140],
          data: payload.data
        });
        return;
      }
    }
  } catch {}

  // Fallback for desktop contexts without active SW (e.g. file:// or restricted iframe)
  try {
    const n = new Notification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      tag: payload.tag,
      silent: payload.silent
    });
    n.onclick = () => {
      window.focus();
      n.close();
      if (typeof onClick === "function") onClick();
      else handleNotificationDeepLink(data);
    };
  } catch {}
}

window.addEventListener("focus", () => clearAllBadges(true));
document.addEventListener("visibilitychange", () => { if (!document.hidden) clearAllBadges(true); });
updateFaviconBadge(0);
initCrossOsServiceWorker();

/* -----------------------------------------------------------------------------
   6. VIP, COSMETICS, PRESENCE & GENERAL UTILITIES
----------------------------------------------------------------------------- */
function escapeHtml(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function isUserVip(u) {
  if (!u) return false;
  if (u.isVip === true) return true;
  if (Number(u.vipUntil) > Date.now()) return true;
  if (ADMIN_EMAILS.includes((u.email || "").toLowerCase()) || u.isAdmin === true) return true;
  return false;
}

function getEffectiveStatus(u, isSelf = false) {
  if (!u) return "offline";
  const pref = u.preferredStatus || u.status || "online";
  if (pref === "invisible") return isSelf ? "invisible" : "offline";
  if (isSelf) {
    if (state.autoIdleActive && pref === "online") return "idle";
    return pref;
  }
  if (u.isOnline === false) return "offline";
  const lastSeenMs = getTsMillis(u.lastSeen);
  if (lastSeenMs > 0 && Date.now() - lastSeenMs > 75000) return "offline";
  if (lastSeenMs === 0 && u.isOnline !== true && pref === "offline") return "offline";
  return pref === "offline" ? "offline" : pref;
}

function getStatusLabel(st) {
  if (st === "online") return "Online";
  if (st === "idle") return "Idle";
  if (st === "dnd") return "Do Not Disturb";
  if (st === "invisible") return "Invisible";
  return "Offline";
}

function getEquippedCosmetic(u, category) {
  const eq = u?.equippedCosmetics || {};
  const itemId = eq[category];
  if (!itemId) return null;
  const found = COSMETICS_CATALOG.find((c) => c.id === itemId && c.category === category) || null;
  if (found && found.vipOnly && !isUserVip(u)) return null;
  return found;
}

function renderUserAvatarHtml(u, sizePx = 36, statusSizePx = 10, showStatus = true, isSelf = false) {
  const deco = getEquippedCosmetic(u, "avatar");
  const effStatus = getEffectiveStatus(u, isSelf);
  const crest = deco && deco.crest ? deco.crest : "";
  return `
    <div class="av-deco-wrap" style="width:${sizePx}px;height:${sizePx}px;">
      <img src="${getAvatar(u)}" class="w-full h-full rounded-full object-cover bg-3" />
      ${deco ? `<span class="av-deco-ring ${deco.cssClass}"></span>` : ""}
      ${crest ? `<span class="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[11px] z-10 pointer-events-none">${crest}</span>` : ""}
      ${showStatus ? `<span class="status-dot st-${effStatus} absolute -bottom-0.5 -right-0.5 z-10" style="width:${statusSizePx}px;height:${statusSizePx}px;"></span>` : ""}
    </div>
  `;
}

function getNameplateAttrs(u, fallbackColor = "") {
  if (fallbackColor) return { cls: "", style: `color:${fallbackColor};` };
  if (isUserVip(u) && u?.vipConfig?.useCustomGradient && u.vipConfig.grad1 && u.vipConfig.grad2) {
    const g1 = escapeHtml(u.vipConfig.grad1);
    const g2 = escapeHtml(u.vipConfig.grad2);
    return {
      cls: "np-vip-custom",
      style: `background-image:linear-gradient(90deg, ${g1}, ${g2}, ${g1});`
    };
  }
  const np = getEquippedCosmetic(u, "nameplate");
  return { cls: np ? np.cssClass : "", style: "" };
}

function renderUserInlineBadges(u) {
  let out = "";
  const eqBadge = getEquippedCosmetic(u, "badge");
  if (eqBadge) {
    out += `<span class="text-[9px] px-1.5 py-0.5 rounded font-bold shrink-0" style="background:${eqBadge.badgeBg};color:${eqBadge.badgeColor};">${escapeHtml(eqBadge.badgeText)}</span>`;
  }
  if (isUserVip(u)) {
    const customLabel = (u?.vipConfig?.badgeLabel || "").trim();
    const customColor = u?.vipConfig?.badgeColor || "#fde047";
    if (customLabel) {
      out += `<span class="text-[9px] px-1.5 py-0.5 rounded font-extrabold shrink-0 border" style="background:rgba(250,204,21,0.16);border-color:${escapeHtml(customColor)};color:${escapeHtml(customColor)};">${escapeHtml(customLabel.slice(0, 14))}</span>`;
    } else if (!eqBadge) {
      out += `<span class="text-[9px] px-1.5 py-0.5 rounded font-extrabold shrink-0" style="background:rgba(250,204,21,0.2);color:#fde047;">👑 VIP</span>`;
    }
  }
  return out;
}

function getMessageFlairClass(u) {
  const fl = getEquippedCosmetic(u, "flair");
  if (fl) return fl.cssClass;
  if (isUserVip(u) && u?.vipConfig?.chatGlow) return "flair-vip-royal";
  return "";
}

function getAvatar(u) {
  if (u && u.avatarUrl) return escapeHtml(u.avatarUrl);
  const letter = ((u?.displayName || u?.username || "U")[0] || "U").toUpperCase();
  return `https://placehold.co/96x96/5865f2/ffffff?text=${encodeURIComponent(letter)}`;
}

function getTsMillis(ts) {
  if (!ts) return 0;
  if (typeof ts === "number") return ts;
  if (typeof ts.toMillis === "function") return ts.toMillis();
  if (typeof ts.seconds === "number") return ts.seconds * 1000;
  return 0;
}

function formatTime(ts) {
  const ms = getTsMillis(ts);
  if (!ms) return "";
  const d = new Date(ms);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return timeStr;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${timeStr}`;
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getYoutubeId(text = "") {
  const m = String(text).match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
}

function renderMarkdown(raw = "") {
  let html = escapeHtml(raw);
  html = html.replace(/```([\s\S]*?)```/g, '<pre class="md-code-block">$1</pre>');
  html = html.replace(/`([^`]+)`/g, '<code class="md-inline-code">$1</code>');
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  html = html.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="underline" style="color:var(--accent);">$1</a>');
  html = html.replace(/\n/g, "<br>");
  return html;
}

function genInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function showToast(msg, type = "info") {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const el = document.createElement("div");
  const border = type === "error" ? "var(--danger)" : type === "success" ? "var(--success)" : "var(--border-strong)";
  el.className = "pointer-events-auto px-3.5 py-2 rad-sm bg-1 border shadow-xl text-xs font-medium t-1 max-w-xs";
  el.style.borderColor = border;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.remove(); }, 3600);
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("Copied to clipboard!", "success")).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand("copy");
    showToast("Copied to clipboard!", "success");
  } catch {
    showToast("Unable to copy text", "error");
  } finally {
    document.body.removeChild(ta);
  }
}

function openModal(title, bodyHtml, maxWidth = "max-w-lg") {
  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full ${maxWidth} bg-1 border b-strong rad-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
      <div class="px-4 py-3 border-b b-hair flex items-center justify-between gap-2 shrink-0">
        <h3 class="text-sm font-semibold t-1 truncate">${escapeHtml(title)}</h3>
        <button id="modal-close-btn" class="btn-ghost p-1 shrink-0"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="p-4 overflow-y-auto">${bodyHtml}</div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("modal-close-btn").onclick = closeModal;
  root.onclick = (e) => { if (e.target === root) closeModal(); };
}

function closeModal() {
  const root = document.getElementById("modal-root");
  if (root) { root.classList.add("hidden"); root.innerHTML = ""; }
}

function openConfirmModal({ title = "Confirm", message = "Are you sure?", confirmLabel = "Confirm", onConfirm }) {
  const root = document.getElementById("confirm-modal-root");
  root.innerHTML = `
    <div class="w-full max-w-sm bg-1 border b-strong rad-lg shadow-2xl overflow-hidden">
      <div class="px-4 py-3 border-b b-hair flex items-center justify-between">
        <h3 class="text-sm font-semibold t-1">${escapeHtml(title)}</h3>
        <button id="cfm-close" class="btn-ghost p-1"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>
      <div class="p-4 space-y-4">
        <p class="text-xs t-2 leading-relaxed">${escapeHtml(message)}</p>
        <div class="flex justify-end gap-2">
          <button id="cfm-cancel" class="btn-ghost border b-hair px-3 py-1.5 text-xs font-medium">Cancel</button>
          <button id="cfm-ok" class="btn-danger px-3.5 py-1.5 text-xs font-semibold">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>
  `;
  root.classList.remove("hidden");
  const hide = () => root.classList.add("hidden");
  document.getElementById("cfm-close").onclick = hide;
  document.getElementById("cfm-cancel").onclick = hide;
  root.onclick = (e) => { if (e.target === root) hide(); };
  document.getElementById("cfm-ok").onclick = async () => {
    hide();
    if (typeof onConfirm === "function") await onConfirm();
  };
}

function openLightbox(url) {
  const root = document.getElementById("lightbox-root");
  const img = document.getElementById("lightbox-img");
  if (!root || !img || !url) return;
  img.src = url;
  root.classList.remove("hidden");
}
document.getElementById("lightbox-close").onclick = () => document.getElementById("lightbox-root").classList.add("hidden");
document.getElementById("lightbox-root").onclick = (e) => {
  if (e.target.id === "lightbox-root") e.target.classList.add("hidden");
};

function compressImageToDataUrl(file, maxDim = 960, maxBytes = 180000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        while (dataUrl.length > maxBytes && quality > 0.25) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve({ url: dataUrl, mediaType: "image", thumbnailUrl: dataUrl });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function uploadMedia(file, onProgress) {
  const isVideo = file.type.startsWith("video/");
  const cn = (state.mediaSettings.cloudName || localStorage.getItem("omnihub_cloud_name") || "").trim();
  const pr = (state.mediaSettings.uploadPreset || localStorage.getItem("omnihub_upload_preset") || "").trim();

  if (!cn || !pr) {
    if (isVideo) {
      return Promise.reject(new Error("Configure Cloudinary in Settings → Media or Admin Panel to upload video files, or paste a direct video/YouTube URL."));
    }
    if (typeof onProgress === "function") onProgress(50);
    return compressImageToDataUrl(file).then((res) => {
      if (typeof onProgress === "function") onProgress(100);
      return res;
    });
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append("file", file);
    fd.append("upload_preset", pr);
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${encodeURIComponent(cn)}/auto/upload`);
    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };
    xhr.onerror = () => reject(new Error("Network error uploading media"));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          const secureUrl = data.secure_url || data.url;
          const thumb = isVideo && secureUrl ? secureUrl.replace(/\.(mp4|webm|mov)(\?.*)?$/i, ".jpg") : secureUrl;
          resolve({ url: secureUrl, mediaType: isVideo ? "video" : "image", thumbnailUrl: thumb });
        } catch {
          reject(new Error("Invalid response from media host"));
        }
      } else {
        reject(new Error("Media upload failed — check Cloudinary Cloud Name and Unsigned Preset"));
      }
    };
    xhr.send(fd);
  });
}

function canViewVideo(v, isDirect = false) {
  if (!v) return false;
  const vis = v.visibility || "public";
  if (state.isAdmin || v.authorId === state.user?.uid) return true;
  if (vis === "public") return true;
  if (vis === "unlisted") return Boolean(isDirect);
  if (vis === "specific") return Array.isArray(v.allowedUsers) && v.allowedUsers.includes(state.user?.uid);
  return false;
}

function getUserStatValue(p, stat) {
  if (!p) return 0;
  if (stat === "friendsCount") return (p.friends || []).length;
  if (stat === "ownedCount") return (p.ownedCosmetics || []).length;
  if (stat === "vipUnlocked") return isUserVip(p) ? 1 : 0;
  if (stat === "mythicOwned") {
    const owned = p.ownedCosmetics || [];
    return owned.some((id) => {
      const it = COSMETICS_CATALOG.find((c) => c.id === id);
      return it && (it.rarity === "mythic" || it.rarity === "vip");
    }) ? 1 : 0;
  }
  return Number(p.stats?.[stat]) || 0;
}

function getDailyProgress(statKey) {
  const today = getTodayKey();
  const dp = state.profile?.dailyProgress || {};
  if (dp.date !== today) return 0;
  return Number(dp[statKey]) || 0;
}

async function trackUserAction(statKey, dailyStatKey = null) {
  if (!state.user || !statKey) return;
  const today = getTodayKey();
  const patch = { [`stats.${statKey}`]: increment(1) };
  if (dailyStatKey) {
    const curDate = state.profile?.dailyProgress?.date;
    if (curDate !== today) {
      patch.dailyProgress = { date: today, [dailyStatKey]: 1 };
    } else {
      patch[`dailyProgress.${dailyStatKey}`] = increment(1);
    }
  }
  try {
    await updateDoc(doc(db, "users", state.user.uid), patch);
    const curVal = getUserStatValue(state.profile, statKey) + 1;
    await checkAndAwardAchievements({ [statKey]: curVal });
  } catch (err) {
    console.warn("Track action error:", err);
  }
}

async function checkAndAwardAchievements(overrides = {}) {
  if (!state.user || !state.profile) return;
  const earned = new Set(state.profile.achievements || []);
  const newlyUnlocked = ACHIEVEMENTS.filter((ach) => {
    if (earned.has(ach.id)) return false;
    const val = overrides[ach.stat] !== undefined ? overrides[ach.stat] : getUserStatValue(state.profile, ach.stat);
    return val >= ach.target;
  });
  if (newlyUnlocked.length === 0) return;
  const newIds = newlyUnlocked.map((a) => a.id);
  const mult = isUserVip(state.profile) ? 2 : 1;
  const totalBonus = newlyUnlocked.reduce((s, a) => s + (a.reward || 100) * mult, 0);
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      achievements: arrayUnion(...newIds),
      coins: increment(totalBonus)
    });
    newlyUnlocked.forEach((ach) => {
      showToast(`🏆 Achievement Unlocked: ${ach.icon} ${ach.title}! (+${(ach.reward || 100) * mult} 🪙)`, "success");
    });
  } catch (err) {
    console.warn("Achievement award sync error:", err);
  }
}

function renderAchievementBadges(achIds = []) {
  const list = Array.isArray(achIds) ? achIds : [];
  if (list.length === 0) return "";
  const badges = list.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
  if (badges.length === 0) return "";
  return `
    <div class="pt-2.5 border-t b-hair">
      <div class="text-[10px] font-bold uppercase tracking-wider t-3 mb-1.5">Achievements (${badges.length}/${ACHIEVEMENTS.length})</div>
      <div class="flex flex-wrap gap-1.5">
        ${badges.map((a) => `<span title="${escapeHtml(a.title + " — " + a.desc)}" class="inline-flex items-center gap-1 px-2 py-0.5 rad-sm bg-2 border b-hair text-[11px] t-1"><span>${a.icon}</span><span>${escapeHtml(a.title)}</span></span>`).join("")}
      </div>
    </div>
  `;
}

async function claimDailyBonus() {
  if (!state.user || !state.profile) return false;
  const p = state.profile;
  const last = Number(p.lastDailyClaim) || 0;
  if (Date.now() - last < 86400000) {
    showToast("You already claimed today's Daily OmniCoins!", "info");
    return false;
  }
  const withinStreak = last > 0 && Date.now() - last < 172800000;
  const nextStreak = withinStreak ? Math.min(7, (Number(p.dailyStreak) || 0) + 1) : 1;
  const baseCoins = isUserVip(p) ? 500 : 100;
  const streakBonus = (nextStreak - 1) * (isUserVip(p) ? 100 : 25);
  const total = baseCoins + streakBonus;
  await updateDoc(doc(db, "users", state.user.uid), {
    coins: increment(total),
    lastDailyClaim: Date.now(),
    dailyStreak: nextStreak
  });
  showToast(`🎁 Day ${nextStreak} Streak! Claimed +${total.toLocaleString()} OmniCoins!`, "success");
  return true;
}

/* -----------------------------------------------------------------------------
   7. AUTHENTICATION, ONBOARDING & LOCKOUT FLOW
----------------------------------------------------------------------------- */
let authMode = "login";
const authErr = document.getElementById("auth-error");
const authSubmit = document.getElementById("auth-submit");
const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");

document.getElementById("auth-lang-select").onchange = (e) => {
  currentLang = e.target.value;
  localStorage.setItem("omnihub_lang", currentLang);
  applyTranslations();
};

function setAuthMode(mode) {
  authMode = mode;
  authErr.classList.add("hidden");
  tabLogin.style.borderColor = mode === "login" ? "var(--accent)" : "transparent";
  tabLogin.style.color = mode === "login" ? "var(--text-1)" : "var(--text-3)";
  tabRegister.style.borderColor = mode === "register" ? "var(--accent)" : "transparent";
  tabRegister.style.color = mode === "register" ? "var(--text-1)" : "var(--text-3)";
  authSubmit.textContent = mode === "login" ? t("sign_in") : t("create_account");
}
tabLogin.onclick = () => setAuthMode("login");
tabRegister.onclick = () => setAuthMode("register");

getRedirectResult(auth).catch((err) => {
  if (err && err.message) {
    authErr.textContent = err.message.replace("Firebase: ", "");
    authErr.classList.remove("hidden");
  }
});

document.getElementById("google-signin-btn").onclick = async () => {
  authErr.classList.add("hidden");
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    if (err.code === "auth/popup-blocked" || err.code === "auth/cancelled-popup-request") {
      try { await signInWithRedirect(auth, googleProvider); } catch (e2) {
        authErr.textContent = e2.message.replace("Firebase: ", "");
        authErr.classList.remove("hidden");
      }
    } else {
      authErr.textContent = err.message.replace("Firebase: ", "");
      authErr.classList.remove("hidden");
    }
  }
};

document.getElementById("auth-form").onsubmit = async (e) => {
  e.preventDefault();
  authErr.classList.add("hidden");
  const email = document.getElementById("auth-email").value.trim();
  const password = document.getElementById("auth-password").value;
  if (authMode === "register" && !state.platformSettings.allowRegistrations && !ADMIN_EMAILS.includes(email.toLowerCase())) {
    authErr.textContent = "New registrations are currently disabled by an administrator.";
    authErr.classList.remove("hidden");
    return;
  }
  authSubmit.disabled = true;
  try {
    if (authMode === "login") await signInWithEmailAndPassword(auth, email, password);
    else await createUserWithEmailAndPassword(auth, email, password);
  } catch (err) {
    authErr.textContent = err.message.replace("Firebase: ", "");
    authErr.classList.remove("hidden");
  } finally {
    authSubmit.disabled = false;
  }
};

document.getElementById("banned-logout-btn").onclick = () => signOut(auth);
document.getElementById("maint-logout-btn").onclick = () => signOut(auth);

function checkAdminStatus(user = state.user, profile = state.profile) {
  const authEmail = (user?.email || "").trim().toLowerCase();
  const profEmail = (profile?.email || "").trim().toLowerCase();
  return ADMIN_EMAILS.includes(authEmail) || ADMIN_EMAILS.includes(profEmail) || profile?.isAdmin === true;
}

function syncAdminButtons() {
  const show = Boolean(state.isAdmin);
  const b1 = document.getElementById("open-admin-btn");
  const b2 = document.getElementById("header-admin-btn");
  if (b1) b1.classList.toggle("hidden", !show);
  if (b2) {
    b2.classList.toggle("hidden", !show);
    b2.classList.toggle("inline-flex", show);
  }
}

function applyLockoutState() {
  if (!state.profile) return;
  if (state.profile.banned && !state.isAdmin) {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("onboarding-screen").classList.add("hidden");
    document.getElementById("maintenance-screen").classList.add("hidden");
    document.getElementById("banned-screen").classList.remove("hidden");
    return;
  }
  document.getElementById("banned-screen").classList.add("hidden");

  if (state.platformSettings.maintenanceMode && !state.isAdmin) {
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("onboarding-screen").classList.add("hidden");
    document.getElementById("maintenance-screen").classList.remove("hidden");
    return;
  }
  document.getElementById("maintenance-screen").classList.add("hidden");
  document.getElementById("app-shell").classList.remove("hidden");
}

function startOnboarding(profile) {
  let step = 1;
  let obAvatar = profile.avatarUrl || "";
  let obBannerColor = profile.bannerColor || "#5865f2";
  let obInterests = new Set(profile.interests || []);

  document.getElementById("onboarding-screen").classList.remove("hidden");
  document.getElementById("ob-avatar-preview").src = getAvatar(profile);
  document.getElementById("ob-avatar-url").value = obAvatar;
  document.getElementById("ob-displayname").value = profile.displayName || "";
  document.getElementById("ob-username").value = profile.username || "";
  document.getElementById("ob-bio").value = profile.bio || "";
  document.getElementById("ob-status").value = profile.status || "online";
  document.getElementById("ob-lang").value = currentLang;
  document.getElementById("ob-customstatus").value = profile.customStatus || "";

  const bcWrap = document.getElementById("ob-banner-colors");
  bcWrap.innerHTML = ACCENT_PRESETS.map((c) => `<button type="button" data-bc="${c}" class="w-7 h-7 rounded-full border-2" style="background:${c}; border-color:${obBannerColor === c ? "#fff" : "transparent"};"></button>`).join("");
  bcWrap.querySelectorAll("[data-bc]").forEach((b) => {
    b.onclick = () => {
      obBannerColor = b.dataset.bc;
      bcWrap.querySelectorAll("[data-bc]").forEach((x) => { x.style.borderColor = x.dataset.bc === obBannerColor ? "#fff" : "transparent"; });
    };
  });

  const tg = document.getElementById("ob-theme-grid");
  const curTh = localStorage.getItem("omnihub_theme") || "obsidian";
  tg.innerHTML = THEMES.filter((x) => !x.vipOnly).map((th) => `<button type="button" data-ob-th="${th.id}" class="p-2 rad-sm border text-[11px] font-medium flex flex-col items-center gap-1.5 ${curTh === th.id ? "b-strong bg-3" : "b-hair bg-2"}"><span class="w-5 h-5 rounded-full border b-strong" style="background:${th.bg}"></span><span class="truncate w-full text-center">${th.name.split(" ")[0]}</span></button>`).join("");
  tg.querySelectorAll("[data-ob-th]").forEach((b) => {
    b.onclick = () => {
      localStorage.setItem("omnihub_theme", b.dataset.obTh);
      applyPreferences();
      tg.querySelectorAll("[data-ob-th]").forEach((x) => x.classList.toggle("bg-3", x.dataset.obTh === b.dataset.obTh));
    };
  });

  const intWrap = document.getElementById("ob-interests");
  const renderInt = () => {
    intWrap.innerHTML = INTEREST_TAGS.map((tag) => {
      const on = obInterests.has(tag);
      return `<button type="button" data-int="${tag}" class="px-3 py-1 rad-sm text-xs border ${on ? "btn-accent border-transparent" : "btn-ghost b-hair"}">${tag}</button>`;
    }).join("");
    intWrap.querySelectorAll("[data-int]").forEach((b) => {
      b.onclick = () => {
        if (obInterests.has(b.dataset.int)) obInterests.delete(b.dataset.int);
        else obInterests.add(b.dataset.int);
        renderInt();
      };
    });
  };
  renderInt();

  document.getElementById("ob-avatar-file").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const r = await uploadMedia(f);
      obAvatar = r.url;
      document.getElementById("ob-avatar-preview").src = r.url;
      document.getElementById("ob-avatar-url").value = r.url;
    } catch (err) { showToast(err.message, "error"); }
  };
  document.getElementById("ob-avatar-url").oninput = (e) => {
    obAvatar = e.target.value.trim();
    if (obAvatar) document.getElementById("ob-avatar-preview").src = obAvatar;
  };

  const renderStep = () => {
    [1, 2, 3].forEach((n) => {
      document.getElementById(`ob-step-${n}`).classList.toggle("hidden", step !== n);
      document.getElementById(`ob-dot-${n}`).style.backgroundColor = n <= step ? "var(--accent)" : "var(--bg-3)";
    });
    const labels = ["Step 1 of 3 — Identity", "Step 2 of 3 — Status & Bio", "Step 3 of 3 — Theme & Interests"];
    document.getElementById("ob-step-label").textContent = labels[step - 1];
    document.getElementById("ob-back-btn").classList.toggle("invisible", step === 1);
    document.getElementById("ob-next-btn").textContent = step === 3 ? "Finish Setup" : "Continue";
  };

  document.getElementById("ob-back-btn").onclick = () => { if (step > 1) { step--; renderStep(); } };
  document.getElementById("ob-next-btn").onclick = async () => {
    if (step < 3) { step++; renderStep(); return; }
    currentLang = document.getElementById("ob-lang").value;
    localStorage.setItem("omnihub_lang", currentLang);
    applyTranslations();
    const dn = document.getElementById("ob-displayname").value.trim() || profile.displayName || "User";
    const un = (document.getElementById("ob-username").value.trim() || dn).toLowerCase().replace(/[^a-z0-9_]/g, "") || "user";
    const st = document.getElementById("ob-status").value || "online";
    try {
      await updateDoc(doc(db, "users", state.user.uid), {
        displayName: dn,
        username: un,
        avatarUrl: obAvatar,
        bannerColor: obBannerColor,
        bio: document.getElementById("ob-bio").value.trim(),
        status: st === "invisible" ? "offline" : st,
        preferredStatus: st,
        customStatus: document.getElementById("ob-customstatus").value.trim(),
        interests: Array.from(obInterests),
        onboarded: true
      });
      document.getElementById("onboarding-screen").classList.add("hidden");
      showToast("Welcome to OmniHub!", "success");
    } catch (err) {
      showToast("Failed to save profile: " + err.message, "error");
    }
  };
  renderStep();
}

function cleanupListeners() {
  Object.values(state.unsubs).forEach((fn) => { if (typeof fn === "function") fn(); });
  state.unsubs = {};
  if (state.presenceHeartbeatTimer) { clearInterval(state.presenceHeartbeatTimer); state.presenceHeartbeatTimer = null; }
  if (state.idleCheckTimer) { clearInterval(state.idleCheckTimer); state.idleCheckTimer = null; }
}

/* -----------------------------------------------------------------------------
   8. REAL-TIME PRESENCE HEARTBEAT & AUTO-IDLE ENGINE
----------------------------------------------------------------------------- */
async function writePresenceUpdate(extra = {}) {
  if (!state.user) return;
  const pref = state.profile?.preferredStatus || state.profile?.status || "online";
  const effectiveSelf = state.autoIdleActive && pref === "online" ? "idle" : pref;
  try {
    await updateDoc(doc(db, "users", state.user.uid), {
      isOnline: true,
      status: effectiveSelf === "invisible" ? "offline" : effectiveSelf,
      preferredStatus: pref,
      lastSeen: Date.now(),
      ...extra
    });
  } catch {}
}

function markOfflineBestEffort() {
  if (!state.user) return;
  try {
    updateDoc(doc(db, "users", state.user.uid), {
      isOnline: false,
      status: "offline",
      lastSeen: Date.now()
    }).catch(() => {});
  } catch {}
}

function startPresenceEngine() {
  if (state.presenceHeartbeatTimer) clearInterval(state.presenceHeartbeatTimer);
  if (state.idleCheckTimer) clearInterval(state.idleCheckTimer);
  state.lastActivityAt = Date.now();
  state.autoIdleActive = false;

  const recordActivity = () => {
    state.lastActivityAt = Date.now();
    if (state.autoIdleActive) {
      state.autoIdleActive = false;
      renderUserBar();
      writePresenceUpdate();
    }
  };

  ["mousemove", "keydown", "pointerdown", "touchstart", "scroll"].forEach((evt) => {
    window.addEventListener(evt, recordActivity, { passive: true });
  });

  writePresenceUpdate();
  state.presenceHeartbeatTimer = setInterval(() => {
    if (state.user) writePresenceUpdate();
  }, 25000);

  state.idleCheckTimer = setInterval(() => {
    if (!state.user || !state.profile) return;
    const pref = state.profile.preferredStatus || state.profile.status || "online";
    if (pref === "online" && !state.autoIdleActive && Date.now() - state.lastActivityAt > 180000) {
      state.autoIdleActive = true;
      renderUserBar();
      writePresenceUpdate();
    }
    if (state.scope === "home") {
      renderSidebar();
      if (state.homeSub === "friends") renderFriendsView();
    } else if (state.scope === "server" || state.scope === "feed") {
      renderRightPanel();
    }
  }, 15000);
}

window.addEventListener("pagehide", markOfflineBestEffort);
window.addEventListener("beforeunload", () => {
  markOfflineBestEffort();
  if (state.activeVoice && state.user) {
    updateDoc(doc(db, "servers", state.activeVoice.serverId), {
      [`voiceStates.${state.user.uid}`]: null
    }).catch(() => {});
  }
});

onAuthStateChanged(auth, async (user) => {
  cleanupListeners();
  if (!user) {
    state.user = null;
    state.profile = null;
    state.isAdmin = false;
    syncAdminButtons();
    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("onboarding-screen").classList.add("hidden");
    document.getElementById("banned-screen").classList.add("hidden");
    document.getElementById("maintenance-screen").classList.add("hidden");
    document.getElementById("auth-screen").classList.remove("hidden");
    applyTranslations();
    return;
  }

  state.user = user;
  state.isAdmin = checkAdminStatus(user, null);
  syncAdminButtons();

  const uRef = doc(db, "users", user.uid);
  const snap = await getDoc(uRef);
  if (!snap.exists()) {
    const base = user.displayName || (user.email || "user").split("@")[0];
    await setDoc(uRef, {
      uid: user.uid,
      email: (user.email || "").toLowerCase(),
      displayName: base,
      username: base.toLowerCase().replace(/[^a-z0-9_]/g, "") || "user",
      avatarUrl: user.photoURL || "",
      bannerUrl: "",
      bannerColor: "#5865f2",
      bio: "",
      status: "online",
      preferredStatus: "online",
      isOnline: true,
      lastSeen: Date.now(),
      customStatus: "",
      coins: 500,
      ownedCosmetics: [],
      equippedCosmetics: {},
      vipConfig: { useCustomGradient: false, grad1: "#fde047", grad2: "#f59e0b", badgeLabel: "", badgeColor: "#fde047", chatGlow: true },
      vipUntil: 0,
      lastDailyClaim: 0,
      dailyStreak: 0,
      lastSpinAt: 0,
      claimedQuests: {},
      dailyProgress: { date: getTodayKey() },
      bookmarks: [],
      interests: [],
      isAdmin: ADMIN_EMAILS.includes((user.email || "").toLowerCase()),
      isVip: false,
      banned: false,
      muted: false,
      onboarded: false,
      friends: [],
      incomingRequests: [],
      outgoingRequests: [],
      following: [],
      achievements: [],
      stats: { messagesSent: 0, videosCreated: 0, videosWatched: 0, postsCreated: 0, serversCreated: 0, giftsSent: 0, spinsCount: 0, voiceJoins: 0 },
      createdAt: serverTimestamp()
    });
  }

  document.getElementById("auth-screen").classList.add("hidden");
  syncAdminButtons();
  startCoreListeners();
  startPresenceEngine();
});

/* -----------------------------------------------------------------------------
   9. CORE REAL-TIME FIRESTORE LISTENERS
----------------------------------------------------------------------------- */
function startCoreListeners() {
  let onboardingShown = false;
  state.dmSnapshotsInitialized = false;
  state.knownIncomingReqs = null;
  state.knownGiftAt = 0;

  state.unsubs.profile = onSnapshot(doc(db, "users", state.user.uid), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    if (typeof data.coins !== "number") {
      updateDoc(doc(db, "users", state.user.uid), { coins: 500 }).catch(() => {});
      data.coins = 500;
    }

    // Incoming Friend Request Notifications
    const newInc = Array.isArray(data.incomingRequests) ? data.incomingRequests : [];
    if (state.knownIncomingReqs !== null) {
      const added = newInc.filter((uid) => !state.knownIncomingReqs.includes(uid));
      added.forEach((uid) => {
        const sender = state.usersMap[uid] || { displayName: "Someone" };
        triggerBackgroundNotification({
          title: "New Friend Request",
          body: `${sender.displayName || sender.username} sent you a friend request on OmniHub.`,
          icon: getAvatar(sender),
          tag: `fr-${uid}`,
          category: "friends",
          data: { kind: "friends" },
          onClick: () => { state.friendsTab = "pending"; navigate("home", "friends"); }
        });
      });
    }
    state.knownIncomingReqs = [...newInc];

    // Incoming Coin Gift Notification
    if (data.lastGift && data.lastGift.at && state.knownGiftAt > 0 && data.lastGift.at > state.knownGiftAt) {
      const g = data.lastGift;
      showToast(`🎁 ${g.fromName} gifted you +${Number(g.amount).toLocaleString()} OmniCoins!`, "success");
      triggerBackgroundNotification({
        title: "OmniCoins Gift Received! 🪙",
        body: `${g.fromName} sent you +${Number(g.amount).toLocaleString()} OmniCoins${g.note ? `: "${g.note}"` : "!"}`,
        tag: `gift-${g.at}`,
        category: "gifts",
        data: { kind: "vip" }
      });
    }
    state.knownGiftAt = data.lastGift?.at || Date.now();

    state.profile = { uid: snap.id, ...data };
    state.isAdmin = checkAdminStatus(state.user, state.profile);
    syncAdminButtons();
    applyLockoutState();
    if ((state.profile.banned || state.platformSettings.maintenanceMode) && !state.isAdmin) return;

    // Protect VIP theme if VIP expired
    const curTh = localStorage.getItem("omnihub_theme") || "obsidian";
    const thObj = THEMES.find((x) => x.id === curTh);
    if (thObj && thObj.vipOnly && !isUserVip(state.profile)) {
      localStorage.setItem("omnihub_theme", "obsidian");
      applyPreferences();
    }

    renderUserBar();
    if (!state.profile.onboarded && !onboardingShown) {
      onboardingShown = true;
      startOnboarding(state.profile);
    }
    if (state.scope === "home" && state.homeSub === "friends") renderFriendsView();
  });

  state.unsubs.platform = onSnapshot(doc(db, "settings", "platform"), (snap) => {
    if (snap.exists()) {
      const d = snap.data();
      state.platformSettings = {
        maintenanceMode: Boolean(d.maintenanceMode),
        allowRegistrations: d.allowRegistrations !== false,
        allowPublicServers: d.allowPublicServers !== false,
        allowVideoUploads: d.allowVideoUploads !== false,
        slowmodeSeconds: Number(d.slowmodeSeconds) || 0
      };
      applyLockoutState();
    }
  });

  state.unsubs.users = onSnapshot(collection(db, "users"), (snap) => {
    const map = {};
    snap.forEach((d) => { map[d.id] = { uid: d.id, ...d.data() }; });
    state.usersMap = map;
    if (state.scope === "home") {
      renderSidebar();
      if (state.homeSub === "friends") renderFriendsView();
    }
    if (state.scope === "server" || state.scope === "feed") renderRightPanel();
  });

  const srvQ = query(collection(db, "servers"), where("members", "array-contains", state.user.uid));
  state.unsubs.servers = onSnapshot(srvQ, (snap) => {
    state.servers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderRail();
    if (state.scope === "server") {
      if (!state.servers.find((s) => s.id === state.activeServerId)) navigate("home", "friends");
      else {
        renderSidebar();
        renderRightPanel();
      }
    }
  });

  const dmQ = query(collection(db, "dms"), where("participants", "array-contains", state.user.uid));
  state.unsubs.dms = onSnapshot(dmQ, (snap) => {
    const prevMap = {};
    state.dms.forEach((d) => { prevMap[d.id] = d; });

    state.dms = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => getTsMillis(b.updatedAt) - getTsMillis(a.updatedAt));

    if (state.dmSnapshotsInitialized) {
      state.dms.forEach((dm) => {
        const old = prevMap[dm.id];
        const oldTs = old ? getTsMillis(old.updatedAt) : 0;
        const newTs = getTsMillis(dm.updatedAt);
        const senderId = dm.lastSenderId || (dm.participants || []).find((id) => id !== state.user.uid);
        if (newTs > oldTs && senderId && senderId !== state.user.uid && dm.lastMessage) {
          const isViewingThisDm = state.scope === "home" && state.homeSub === "dm" && state.activeDmId === dm.id && !document.hidden && document.hasFocus();
          if (!isViewingThisDm) {
            state.unreadDms[dm.id] = (state.unreadDms[dm.id] || 0) + 1;
            const sender = state.usersMap[senderId] || { displayName: "Direct Message" };
            triggerBackgroundNotification({
              title: `${sender.displayName || sender.username}`,
              body: dm.lastMessage,
              icon: getAvatar(sender),
              tag: `dm-${dm.id}-${newTs}`,
              category: "dms",
              data: { kind: "dm", dmId: dm.id },
              onClick: () => {
                delete state.unreadDms[dm.id];
                state.activeDmId = dm.id;
                navigate("home", "dm");
              }
            });
          }
        }
      });
    }
    state.dmSnapshotsInitialized = true;
    if (state.scope === "home") renderSidebar();
  });

  state.unsubs.media = onSnapshot(doc(db, "settings", "media"), (snap) => {
    if (snap.exists()) {
      state.mediaSettings = {
        cloudName: snap.data().cloudName || "",
        uploadPreset: snap.data().uploadPreset || ""
      };
    }
  });

  state.unsubs.announcement = onSnapshot(doc(db, "settings", "announcement"), (snap) => {
    const text = snap.exists() ? (snap.data().text || "").trim() : "";
    const prev = state.announcement;
    state.announcement = text;
    const bar = document.getElementById("global-announcement");
    if (text) {
      document.getElementById("global-announcement-text").textContent = text;
      bar.classList.remove("hidden");
      if (prev && text !== prev) {
        triggerBackgroundNotification({ title: "OmniHub Announcement", body: text, tag: "ann-global" });
      }
    } else {
      bar.classList.add("hidden");
    }
  });

  applyTranslations();
  if (location.hash.startsWith("#video-")) {
    state.activeVideoId = location.hash.slice(7);
    navigate("watch");
  } else if (location.hash.startsWith("#invite-")) {
    const code = location.hash.slice(8).trim().toUpperCase();
    history.replaceState(null, "", location.pathname);
    navigate("home", "friends");
    if (code) joinServerByCode(code);
  } else {
    navigate("home", "friends");
  }
}

window.addEventListener("hashchange", () => {
  if (!state.user) return;
  if (location.hash.startsWith("#video-")) {
    state.activeVideoId = location.hash.slice(7);
    navigate("watch");
  } else if (location.hash.startsWith("#invite-")) {
    const code = location.hash.slice(8).trim().toUpperCase();
    history.replaceState(null, "", location.pathname);
    if (code) joinServerByCode(code);
  }
});

document.getElementById("dismiss-announcement").onclick = () => {
  document.getElementById("global-announcement").classList.add("hidden");
};

/* -----------------------------------------------------------------------------
   10. NAVIGATION, RAIL, SIDEBAR, RIGHT PANEL & STATUS SWITCHER
----------------------------------------------------------------------------- */
function renderUserBar() {
  const p = state.profile;
  if (!p) return;
  const effSt = getEffectiveStatus(p, true);
  const deco = getEquippedCosmetic(p, "avatar");
  const np = getNameplateAttrs(p);
  const vip = isUserVip(p);

  document.getElementById("me-avatar").src = getAvatar(p);
  const ring = document.getElementById("me-deco-ring");
  if (ring) {
    ring.className = deco ? `av-deco-ring ${deco.cssClass}` : "av-deco-ring hidden";
  }
  const dnEl = document.getElementById("me-displayname");
  dnEl.textContent = p.displayName || p.username || "User";
  dnEl.className = `text-xs font-semibold t-1 truncate ${np.cls}`;
  dnEl.setAttribute("style", np.style);

  const vipPill = document.getElementById("me-vip-pill");
  if (vipPill) vipPill.classList.toggle("hidden", !vip);

  document.getElementById("me-customstatus").textContent = p.customStatus || getStatusLabel(effSt);
  document.getElementById("me-status-dot").className = `status-dot st-${effSt} absolute -bottom-0.5 -right-0.5 z-10`;
  const coinsEl = document.getElementById("me-coins-badge");
  if (coinsEl) coinsEl.textContent = Number(p.coins ?? 0).toLocaleString();
}

function toggleStatusSwitcherPopover() {
  const pop = document.getElementById("status-switcher-popover");
  if (!pop) return;
  if (!pop.classList.contains("hidden")) {
    pop.classList.add("hidden");
    return;
  }
  const p = state.profile || {};
  const curPref = p.preferredStatus || p.status || "online";
  const canClaimDaily = Date.now() - (Number(p.lastDailyClaim) || 0) >= 86400000;
  const info = detectPlatformInfo();
  const notifPerm = info.hasNotificationApi ? Notification.permission : "unsupported";
  const dailyRewardLabel = isUserVip(p) ? "+500+ VIP 🪙" : "+100+ Daily 🪙";

  pop.innerHTML = `
    <div class="flex items-center justify-between pb-1.5 border-b b-hair">
      <span class="text-[11px] font-bold uppercase tracking-wider t-3">Presence & Quick Hub</span>
      <button id="ssp-close" class="btn-ghost p-0.5"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </div>
    <div class="space-y-1">
      ${[
        ["online", "Online", "Active & receiving OS alerts"],
        ["idle", "Idle", "Away from keyboard"],
        ["dnd", "Do Not Disturb", "Mutes desktop/mobile alerts"],
        ["invisible", "Invisible", "Appear offline to everyone"]
      ].map(([id, lbl, sub]) => `
        <button type="button" data-set-st="${id}" class="w-full flex items-center justify-between gap-2 px-2 py-1.5 rad-sm text-left ${curPref === id ? "bg-3 border b-strong" : "btn-ghost"}">
          <div class="flex items-center gap-2 min-w-0">
            <span class="status-dot st-${id} shrink-0"></span>
            <div class="min-w-0">
              <div class="text-xs font-medium t-1">${lbl}</div>
              <div class="text-[10px] t-3 truncate">${sub}</div>
            </div>
          </div>
          ${curPref === id ? `<span class="text-xs font-bold" style="color:var(--accent);">✓</span>` : ""}
        </button>
      `).join("")}
    </div>
    <div class="pt-1.5 border-t b-hair space-y-1.5">
      <div class="flex gap-1.5">
        <input id="ssp-custom-inp" type="text" value="${escapeHtml(p.customStatus || "")}" placeholder="Set a custom status..." class="flex-1 input-field px-2 py-1 text-xs" />
        <button id="ssp-custom-save" type="button" class="btn-accent px-2.5 py-1 text-[11px] font-semibold">Set</button>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button id="ssp-daily" type="button" class="py-1.5 px-2 rad-sm text-[11px] font-semibold border b-hair ${canClaimDaily ? "btn-accent border-transparent" : "btn-ghost opacity-60"}">
          ${canClaimDaily ? `🎁 ${dailyRewardLabel}` : "✓ Claimed Today"}
        </button>
        <button id="ssp-vip" type="button" class="py-1.5 px-2 rad-sm text-[11px] font-semibold btn-vip">
          👑 ${isUserVip(p) ? "VIP Club" : "Get VIP"}
        </button>
      </div>
      <button id="ssp-notif" type="button" class="w-full py-1.5 px-2 rad-sm text-[11px] font-medium btn-ghost border b-hair flex items-center justify-between">
        <span>🔔 ${escapeHtml(info.osName)} Alerts</span>
        <span class="text-[10px] font-semibold" style="color:${notifPerm === "granted" ? "var(--success)" : "var(--warning)"};">
          ${notifPerm === "granted" ? "Active (Test)" : info.isIOS && !info.isStandalone ? "Add to Home" : notifPerm === "denied" ? "Blocked" : "Enable"}
        </span>
      </button>
      <button id="ssp-view-prof" type="button" class="w-full py-1.5 px-2 rad-sm text-[11px] font-medium btn-ghost border b-hair text-center">
        View My Discord Profile Card
      </button>
    </div>
  `;
  pop.classList.remove("hidden");
  document.getElementById("ssp-close").onclick = () => pop.classList.add("hidden");

  pop.querySelectorAll("[data-set-st]").forEach((btn) => {
    btn.onclick = async () => {
      const nextSt = btn.dataset.setSt;
      state.autoIdleActive = false;
      state.profile.preferredStatus = nextSt;
      state.profile.status = nextSt === "invisible" ? "offline" : nextSt;
      renderUserBar();
      pop.classList.add("hidden");
      await writePresenceUpdate({ preferredStatus: nextSt, status: nextSt === "invisible" ? "offline" : nextSt });
      showToast(`Status set to ${getStatusLabel(nextSt)}`, "success");
    };
  });

  document.getElementById("ssp-custom-save").onclick = async () => {
    const val = document.getElementById("ssp-custom-inp").value.trim();
    state.profile.customStatus = val;
    renderUserBar();
    pop.classList.add("hidden");
    await updateDoc(doc(db, "users", state.user.uid), { customStatus: val });
    showToast(val ? "Custom status updated" : "Custom status cleared", "success");
  };

  document.getElementById("ssp-daily").onclick = async () => {
    await claimDailyBonus();
    pop.classList.add("hidden");
  };

  document.getElementById("ssp-vip").onclick = () => {
    pop.classList.add("hidden");
    openVipHubModal("overview");
  };

  document.getElementById("ssp-notif").onclick = async () => {
    pop.classList.add("hidden");
    if (info.isIOS && !info.isStandalone) {
      openSettingsModal("notifications");
      return;
    }
    if (notifPerm === "granted") {
      await triggerBackgroundNotification({
        title: `OmniHub (${info.osName})`,
        body: "Background Service Worker notifications & chime are working cleanly!",
        force: true
      });
      showToast("Sent OS test notification!", "success");
    } else {
      const res = await requestCrossOsNotificationPermission();
      if (res === "granted") {
        await triggerBackgroundNotification({
          title: "OmniHub Alerts Enabled!",
          body: `Background alerts are now active on ${info.osName}.`,
          force: true
        });
        showToast("Background notifications enabled!", "success");
      } else {
        openSettingsModal("notifications");
      }
    }
  };

  document.getElementById("ssp-view-prof").onclick = () => {
    pop.classList.add("hidden");
    openProfilePopover(state.user.uid);
  };
}

function renderRail() {
  document.getElementById("rail-home-btn").classList.toggle("active", state.scope === "home");
  document.getElementById("rail-feed-btn").classList.toggle("active", state.scope === "feed");
  document.getElementById("rail-watch-btn").classList.toggle("active", state.scope === "watch");

  const list = document.getElementById("server-rail-list");
  list.innerHTML = "";
  state.servers.forEach((srv) => {
    const btn = document.createElement("button");
    btn.className = `rail-btn ${state.scope === "server" && state.activeServerId === srv.id ? "active" : ""}`;
    btn.title = srv.name;
    if (srv.iconUrl) {
      btn.innerHTML = `<span class="rail-pill"></span><img src="${escapeHtml(srv.iconUrl)}" class="w-full h-full object-cover rounded-[inherit]" />`;
    } else {
      const ini = (srv.name || "S").split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
      btn.style.backgroundColor = srv.color || "var(--bg-3)";
      btn.innerHTML = `<span class="rail-pill"></span><span class="text-xs font-bold text-white">${escapeHtml(ini)}</span>`;
    }
    btn.onclick = () => openServer(srv.id);
    list.appendChild(btn);
  });
}

function stopChatListeners() {
  if (state.unsubs.messages) { state.unsubs.messages(); state.unsubs.messages = null; }
  if (state.unsubs.typing) { state.unsubs.typing(); state.unsubs.typing = null; }
}

function closeMobileDrawer() {
  const dr = document.getElementById("left-drawer");
  const bd = document.getElementById("mobile-drawer-backdrop");
  if (dr) dr.classList.remove("open");
  if (bd) bd.classList.add("hidden");
}

function openMobileDrawer() {
  const dr = document.getElementById("left-drawer");
  const bd = document.getElementById("mobile-drawer-backdrop");
  if (dr) dr.classList.add("open");
  if (bd) bd.classList.remove("hidden");
}

function navigate(scope, sub = null) {
  stopChatListeners();
  if (scope !== "server" && state.unsubs.channels) { state.unsubs.channels(); state.unsubs.channels = null; }
  state.scope = scope;
  state.replyTo = null;
  state.editingMsgId = null;
  state.pendingAttachment = null;
  state.searchQuery = "";
  state.activeForumThreadId = null;

  if (scope === "home") {
    state.homeSub = sub || "friends";
    if (state.homeSub !== "dm") state.activeDmId = null;
  } else if (scope === "feed") {
    state.activeServerId = null;
  } else if (scope === "watch") {
    state.activeServerId = null;
  }

  closeMobileDrawer();
  renderRail();
  renderSidebar();
  renderRightPanel();

  if (scope === "home" && state.homeSub === "friends") renderFriendsView();
  else if (scope === "home" && state.homeSub === "dm" && state.activeDmId) openChatView("dm", state.activeDmId);
  else if (scope === "feed") renderFeedView();
  else if (scope === "watch") renderWatchView();
}

function openServer(serverId) {
  stopChatListeners();
  if (state.unsubs.channels) { state.unsubs.channels(); state.unsubs.channels = null; }
  state.scope = "server";
  state.activeServerId = serverId;
  state.activeChannelId = null;
  state.activeForumThreadId = null;
  renderRail();
  renderRightPanel();

  const chQ = query(collection(db, "servers", serverId, "channels"), orderBy("createdAt", "asc"));
  state.unsubs.channels = onSnapshot(chQ, (snap) => {
    state.channels = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderSidebar();
    if (!state.activeChannelId && state.channels.length > 0) {
      const firstText = state.channels.find((c) => (c.type || "text") !== "voice") || state.channels[0];
      selectChannel(firstText.id);
    } else if (state.activeChannelId) {
      const curCh = state.channels.find((c) => c.id === state.activeChannelId);
      if (!curCh && state.channels.length > 0) selectChannel(state.channels[0].id);
    }
  });
}

function selectChannel(channelId) {
  const ch = state.channels.find((c) => c.id === channelId);
  if (!ch) return;
  const chType = ch.type || "text";
  if (chType === "voice") {
    joinVoiceChannel(state.activeServerId, ch);
    state.activeChannelId = channelId;
    closeMobileDrawer();
    renderSidebar();
    renderVoiceStageView(ch);
    return;
  }
  state.activeChannelId = channelId;
  state.activeForumThreadId = null;
  state.replyTo = null;
  state.editingMsgId = null;
  state.pendingAttachment = null;
  state.searchQuery = "";
  closeMobileDrawer();
  renderSidebar();
  if (chType === "forum") renderForumChannelView(ch);
  else openChatView("channel", channelId);
}

function getChannelIconSvg(type = "text") {
  if (type === "voice") {
    return `<svg class="w-4 h-4 shrink-0 t-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
  }
  if (type === "announcement") {
    return `<svg class="w-4 h-4 shrink-0 t-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`;
  }
  if (type === "forum") {
    return `<svg class="w-4 h-4 shrink-0 t-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h6"/></svg>`;
  }
  return `<span class="t-3 font-semibold text-base leading-none w-4 text-center shrink-0">#</span>`;
}

function renderSidebar() {
  const headerEl = document.getElementById("sidebar-header");
  const titleEl = document.getElementById("sidebar-title");
  const actionsEl = document.getElementById("sidebar-header-actions");
  const contentEl = document.getElementById("sidebar-content");
  actionsEl.innerHTML = "";
  contentEl.innerHTML = "";
  headerEl.onclick = null;
  headerEl.classList.remove("cursor-pointer", "hover:bg-[var(--bg-hover)]");

  if (state.scope === "home") {
    titleEl.textContent = "OmniHub";
    const pendingCount = (state.profile?.incomingRequests || []).length;

    const qsBtn = document.createElement("button");
    qsBtn.className = "w-full mb-2 px-2.5 py-1.5 rad-sm bg-0 border b-hair text-xs t-3 hover:t-1 flex items-center justify-between transition-colors";
    qsBtn.innerHTML = `<span>Find or start a conversation</span><kbd class="text-[10px] px-1.5 py-0.5 rad-sm bg-2 border b-hair">Ctrl+K</kbd>`;
    qsBtn.onclick = openQuickSwitcherModal;
    contentEl.appendChild(qsBtn);

    const frBtn = document.createElement("button");
    frBtn.className = `nav-item w-full flex items-center justify-between px-2.5 py-2 text-sm ${state.homeSub === "friends" ? "active" : ""}`;
    frBtn.innerHTML = `
      <span class="flex items-center gap-2.5">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        <span>${escapeHtml(t("nav_friends"))}</span>
      </span>
      ${pendingCount ? `<span class="px-1.5 py-0.5 text-[10px] font-bold rounded-full text-white" style="background:var(--danger);">${pendingCount}</span>` : ""}
    `;
    frBtn.onclick = () => navigate("home", "friends");
    contentEl.appendChild(frBtn);

    // Quick VIP & Shop shortcut card in Home Sidebar
    const vipShortcut = document.createElement("button");
    vipShortcut.className = "nav-item w-full flex items-center justify-between px-2.5 py-2 text-xs mt-1 border b-hair";
    vipShortcut.style.background = isUserVip(state.profile) ? "rgba(250,204,21,0.10)" : "var(--bg-2)";
    vipShortcut.innerHTML = `
      <span class="flex items-center gap-2 font-semibold" style="color:#fde047;">
        <span>👑</span>
        <span>${isUserVip(state.profile) ? "VIP Lounge & Quests" : "VIP Club (25,000 🪙)"}</span>
      </span>
      <span class="text-[10px] t-3">Open</span>
    `;
    vipShortcut.onclick = () => openVipHubModal("overview");
    contentEl.appendChild(vipShortcut);

    const dmHdr = document.createElement("div");
    dmHdr.className = "pt-4 pb-1 px-2 text-[11px] font-semibold uppercase tracking-wider t-3 flex items-center justify-between";
    dmHdr.innerHTML = `<span>${escapeHtml(t("direct_messages"))}</span>`;
    contentEl.appendChild(dmHdr);

    if (state.dms.length === 0) {
      contentEl.insertAdjacentHTML("beforeend", `<div class="px-2.5 py-2 text-xs t-3">No direct messages yet.</div>`);
    } else {
      state.dms.forEach((dm) => {
        const otherUid = (dm.participants || []).find((id) => id !== state.user.uid) || state.user.uid;
        const other = state.usersMap[otherUid] || { displayName: "User", status: "offline" };
        const unread = state.unreadDms[dm.id] || 0;
        const np = getNameplateAttrs(other);
        const btn = document.createElement("button");
        btn.className = `nav-item w-full flex items-center gap-2.5 px-2 py-1.5 text-left ${state.homeSub === "dm" && state.activeDmId === dm.id ? "active" : ""}`;
        btn.innerHTML = `
          ${renderUserAvatarHtml(other, 32, 10, true, false)}
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-1">
              <span class="text-xs font-medium t-1 truncate ${np.cls}" style="${np.style}">${escapeHtml(other.displayName || other.username)}</span>
              ${unread > 0
                ? `<span class="px-1.5 py-0.2 text-[10px] font-bold rounded-full text-white shrink-0" style="background:var(--danger);">${unread}</span>`
                : `<span class="text-[10px] t-3 shrink-0">${formatTime(dm.updatedAt)}</span>`}
            </div>
            <div class="text-[11px] ${unread > 0 ? "t-1 font-semibold" : "t-3"} truncate">${escapeHtml(dm.lastMessage || "Start chatting")}</div>
          </div>
        `;
        btn.onclick = () => { delete state.unreadDms[dm.id]; state.activeDmId = dm.id; navigate("home", "dm"); };
        contentEl.appendChild(btn);
      });
    }
  } else if (state.scope === "feed") {
    titleEl.textContent = t("nav_feed");
    [{ id: "all", label: "All Posts" }, { id: "friends", label: "Friends" }, { id: "media", label: "Media" }].forEach((f) => {
      const btn = document.createElement("button");
      btn.className = `nav-item w-full flex items-center gap-2.5 px-2.5 py-2 text-sm ${state.feedFilter === f.id ? "active" : ""}`;
      btn.textContent = f.label;
      btn.onclick = () => { state.feedFilter = f.id; renderSidebar(); renderFeedList(); };
      contentEl.appendChild(btn);
    });
  } else if (state.scope === "watch") {
    titleEl.textContent = t("nav_watch");
    WATCH_CATEGORIES.forEach((cat) => {
      const btn = document.createElement("button");
      btn.className = `nav-item w-full flex items-center gap-2.5 px-2.5 py-2 text-sm ${state.watchCategory === cat ? "active" : ""}`;
      btn.textContent = cat;
      btn.onclick = () => { state.watchCategory = cat; state.activeVideoId = null; renderSidebar(); renderWatchContent(); };
      contentEl.appendChild(btn);
    });
  } else if (state.scope === "server") {
    const srv = state.servers.find((s) => s.id === state.activeServerId);
    if (!srv) return;
    const isOwnerOrAdmin = srv.ownerId === state.user.uid || state.isAdmin;

    titleEl.innerHTML = `<span class="inline-flex items-center gap-1.5 truncate">${srv.isPublic ? `<svg class="w-3.5 h-3.5 shrink-0" style="color:var(--accent);" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2L3 6v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V6l-9-4z"/></svg>` : ""}<span class="truncate">${escapeHtml(srv.name)}</span></span>`;
    headerEl.classList.add("cursor-pointer", "hover:bg-[var(--bg-hover)]");
    headerEl.onclick = () => openServerMenuModal(srv, isOwnerOrAdmin);

    const chev = document.createElement("span");
    chev.className = "t-3";
    chev.innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m6 9 6 6 6-6"/></svg>`;
    actionsEl.appendChild(chev);

    const memberCount = (srv.members || []).length;
    const boostTier = memberCount >= 15 ? "Level 3" : memberCount >= 8 ? "Level 2" : memberCount >= 3 ? "Level 1" : "Base";
    const ban = document.createElement("div");
    ban.className = "mb-2 rad-sm overflow-hidden border b-hair relative";
    ban.style.background = srv.bannerColor || "var(--bg-3)";
    ban.innerHTML = `
      ${srv.bannerUrl ? `<img src="${escapeHtml(srv.bannerUrl)}" class="w-full h-20 object-cover block" />` : `<div class="h-10 w-full"></div>`}
      <div class="px-2.5 py-1.5 bg-0/90 backdrop-blur-sm space-y-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-semibold t-1 flex items-center gap-1"><span style="color:#f472b6;">✦</span> ${boostTier}</span>
          <span class="t-3">${memberCount} members</span>
          <button type="button" data-inv-quick class="font-semibold shrink-0 hover:underline" style="color:var(--accent);">Invite</button>
        </div>
        ${srv.description ? `<div class="text-[10px] t-3 truncate">${escapeHtml(srv.description)}</div>` : ""}
      </div>
    `;
    ban.querySelector("[data-inv-quick]").onclick = (e) => { e.stopPropagation(); openInviteModal(srv); };
    contentEl.appendChild(ban);

    const events = Array.isArray(srv.events) ? srv.events : [];
    const evBtn = document.createElement("button");
    evBtn.className = "nav-item w-full flex items-center justify-between px-2.5 py-1.5 text-xs mb-1";
    evBtn.innerHTML = `
      <span class="flex items-center gap-2">
        <svg class="w-3.5 h-3.5 t-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>
        <span>Events</span>
      </span>
      ${events.length > 0 ? `<span class="px-1.5 py-0.2 rounded-full text-[10px] font-semibold" style="background:var(--accent-subtle);color:var(--accent);">${events.length}</span>` : `<span class="text-[10px] t-3">Schedule</span>`}
    `;
    evBtn.onclick = () => openServerEventsModal(srv, isOwnerOrAdmin);
    contentEl.appendChild(evBtn);
    contentEl.insertAdjacentHTML("beforeend", `<div class="h-px bg-[var(--border)] my-1.5"></div>`);

    const catOrder = [];
    const grouped = {};
    state.channels.forEach((ch) => {
      const catName = (ch.category || ((ch.type || "text") === "voice" ? "Voice Channels" : "Text Channels")).trim();
      if (!grouped[catName]) { grouped[catName] = []; catOrder.push(catName); }
      grouped[catName].push(ch);
    });
    if (catOrder.length === 0) {
      catOrder.push("Text Channels");
      grouped["Text Channels"] = [];
    }

    const voiceStates = srv.voiceStates || {};

    catOrder.forEach((catName) => {
      const catKey = `${srv.id}:${catName}`;
      const isCollapsed = Boolean(state.collapsedCategories[catKey]);

      const catHdr = document.createElement("div");
      catHdr.className = "pt-2.5 pb-1 px-1 text-[11px] font-semibold uppercase tracking-wider t-3 flex items-center justify-between group";
      catHdr.innerHTML = `
        <button type="button" data-cat-toggle class="flex items-center gap-1 hover:t-1 transition-colors truncate flex-1 text-left">
          <svg class="w-3 h-3 shrink-0 transition-transform ${isCollapsed ? "-rotate-90" : ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
          <span class="truncate">${escapeHtml(catName)}</span>
        </button>
        ${isOwnerOrAdmin ? `<button type="button" data-cat-add class="btn-ghost p-0.5" title="Create Channel in ${escapeHtml(catName)}"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></button>` : ""}
      `;
      catHdr.querySelector("[data-cat-toggle]").onclick = () => {
        state.collapsedCategories[catKey] = !isCollapsed;
        renderSidebar();
      };
      const addBtn = catHdr.querySelector("[data-cat-add]");
      if (addBtn) addBtn.onclick = (e) => { e.stopPropagation(); openCreateChannelModal(srv.id, catName); };
      contentEl.appendChild(catHdr);

      (grouped[catName] || []).forEach((ch) => {
        const chType = ch.type || "text";
        const isActive = state.activeChannelId === ch.id;
        const voiceMembers = chType === "voice"
          ? Object.entries(voiceStates).filter(([, vs]) => vs && vs.channelId === ch.id)
          : [];

        if (isCollapsed && !isActive && voiceMembers.length === 0) return;

        const row = document.createElement("div");
        row.className = `ch-row nav-item relative w-full flex items-center justify-between gap-1 px-2 py-1.5 text-sm cursor-pointer ${isActive ? "active" : ""}`;
        const hasUnread = !isActive && Boolean(state.unreadChannels[ch.id]);
        row.innerHTML = `
          ${hasUnread ? `<span class="ch-unread-pill"></span>` : ""}
          <div class="flex items-center gap-2 min-w-0 flex-1">
            ${getChannelIconSvg(chType)}
            <span class="truncate ${hasUnread ? "font-semibold t-1" : ""}">${escapeHtml(ch.name)}</span>
            ${ch.locked ? `<svg class="w-3 h-3 t-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>` : ""}
          </div>
          <div class="flex items-center gap-1 shrink-0">
            ${chType === "voice" && voiceMembers.length > 0 ? `<span class="text-[10px] px-1.5 rounded-full bg-3 t-2">${voiceMembers.length}</span>` : ""}
            ${isOwnerOrAdmin ? `<button type="button" data-ch-edit class="ch-gear btn-ghost p-0.5" title="Edit Channel"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>` : ""}
          </div>
        `;
        row.onclick = () => { delete state.unreadChannels[ch.id]; selectChannel(ch.id); };
        const editBtn = row.querySelector("[data-ch-edit]");
        if (editBtn) editBtn.onclick = (e) => { e.stopPropagation(); openEditChannelModal(srv.id, ch); };
        contentEl.appendChild(row);

        if (chType === "voice" && voiceMembers.length > 0) {
          const vList = document.createElement("div");
          vList.className = "pl-6 pr-1 py-0.5 space-y-0.5";
          voiceMembers.forEach(([vUid, vs]) => {
            const uObj = state.usersMap[vUid] || { displayName: vs.displayName || "User", avatarUrl: vs.avatarUrl };
            const vItem = document.createElement("button");
            vItem.className = "w-full flex items-center justify-between gap-2 px-2 py-1 rad-sm btn-ghost text-left";
            vItem.innerHTML = `
              <div class="flex items-center gap-2 min-w-0">
                <img src="${getAvatar(uObj)}" class="w-5 h-5 rounded-full object-cover shrink-0 ${vs.speaking && !vs.muted ? "voice-speaking" : ""}" />
                <span class="text-xs t-2 truncate">${escapeHtml(uObj.displayName || vs.displayName || "User")}</span>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                ${vs.screenOn ? `<span class="text-[9px] px-1 rounded font-bold text-white" style="background:var(--danger);">LIVE</span>` : ""}
                ${vs.muted ? `<svg class="w-3 h-3" style="color:var(--danger);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="2" x2="22" y1="2" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" x2="12" y1="19" y2="22"/></svg>` : ""}
              </div>
            `;
            vItem.onclick = () => openProfilePopover(vUid);
            vList.appendChild(vItem);
          });
          contentEl.appendChild(vList);
        }
      });
    });
  }
  renderVoiceDock();
}

function renderRightPanel() {
  const panel = document.getElementById("right-panel");
  if (!state.rightPanelOpen) {
    panel.classList.add("hidden");
    panel.classList.remove("lg:flex");
    return;
  }

  if (state.scope === "server") {
    const srv = state.servers.find((s) => s.id === state.activeServerId);
    if (!srv) { panel.classList.add("hidden"); panel.classList.remove("lg:flex"); return; }
    panel.classList.remove("hidden");
    panel.classList.add("lg:flex");

    const members = (srv.members || []).map((id) => state.usersMap[id]).filter(Boolean);
    const roles = Array.isArray(srv.roles) ? srv.roles : [];
    const memberRoles = srv.memberRoles || {};

    const getMemberTopRole = (uid) => {
      const rIds = memberRoles[uid] || [];
      return roles.find((r) => rIds.includes(r.id) && r.hoist !== false) || null;
    };
    const getMemberColor = (uid) => {
      const rIds = memberRoles[uid] || [];
      const found = roles.find((r) => rIds.includes(r.id));
      return found ? found.color : "";
    };

    const isOnline = (u) => {
      const st = getEffectiveStatus(u, u.uid === state.user?.uid);
      return st !== "offline" && st !== "invisible";
    };
    const onlineMembers = members.filter(isOnline);
    const offlineMembers = members.filter((u) => !isOnline(u));

    const roleBuckets = {};
    const unroledOnline = [];
    onlineMembers.forEach((u) => {
      const topRole = getMemberTopRole(u.uid);
      if (topRole) {
        if (!roleBuckets[topRole.id]) roleBuckets[topRole.id] = { role: topRole, users: [] };
        roleBuckets[topRole.id].users.push(u);
      } else {
        unroledOnline.push(u);
      }
    });

    const renderMemberRow = (u, isOff = false) => {
      const isAdm = ADMIN_EMAILS.includes((u.email || "").toLowerCase()) || u.isAdmin === true;
      const isOwn = u.uid === srv.ownerId;
      const roleColor = getMemberColor(u.uid);
      const np = getNameplateAttrs(u, roleColor);
      return `
        <button data-rp-uid="${u.uid}" class="w-full flex items-center gap-2.5 p-1.5 rad-sm btn-ghost text-left ${isOff ? "opacity-55" : ""}">
          ${renderUserAvatarHtml(u, 28, 9, true, u.uid === state.user?.uid)}
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1">
              <span class="text-xs font-medium truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
              ${isOwn ? `<svg class="w-3 h-3 shrink-0" style="color:var(--warning);" title="Server Owner" viewBox="0 0 24 24" fill="currentColor"><path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"/></svg>` : ""}
              ${isAdm ? `<span class="text-[9px] px-1 rounded font-semibold" style="background:rgba(240,178,50,0.18);color:var(--warning);">STAFF</span>` : isUserVip(u) ? `<span class="text-[9px] px-1 rounded font-bold" style="background:rgba(250,204,21,0.18);color:#fde047;">VIP</span>` : ""}
            </div>
            ${u.customStatus ? `<div class="text-[10px] t-3 truncate">${escapeHtml(u.customStatus)}</div>` : ""}
          </div>
        </button>
      `;
    };

    let html = "";
    roles.forEach((r) => {
      const bucket = roleBuckets[r.id];
      if (bucket && bucket.users.length > 0) {
        html += `<div class="text-[11px] font-semibold uppercase tracking-wider t-3 mt-3 mb-1.5 first:mt-0">${escapeHtml(r.name)} — ${bucket.users.length}</div>`;
        html += bucket.users.map((u) => renderMemberRow(u, false)).join("");
      }
    });
    if (unroledOnline.length > 0) {
      html += `<div class="text-[11px] font-semibold uppercase tracking-wider t-3 mt-3 mb-1.5 first:mt-0">Online — ${unroledOnline.length}</div>`;
      html += unroledOnline.map((u) => renderMemberRow(u, false)).join("");
    }
    if (offlineMembers.length > 0) {
      html += `<div class="text-[11px] font-semibold uppercase tracking-wider t-3 mt-3 mb-1.5 first:mt-0">Offline — ${offlineMembers.length}</div>`;
      html += offlineMembers.map((u) => renderMemberRow(u, true)).join("");
    }

    panel.innerHTML = html || `<div class="text-xs t-3">No members.</div>`;
    panel.querySelectorAll("[data-rp-uid]").forEach((b) => { b.onclick = () => openProfilePopover(b.dataset.rpUid); });
  } else if (state.scope === "feed") {
    panel.classList.remove("hidden");
    panel.classList.add("lg:flex");
    const allUsers = Object.values(state.usersMap);
    const onlineUsers = allUsers.filter((u) => {
      const st = getEffectiveStatus(u, u.uid === state.user?.uid);
      return st !== "offline" && st !== "invisible";
    });
    const vips = allUsers.filter((u) => isUserVip(u));
    panel.innerHTML = `
      <div class="text-[11px] font-semibold uppercase tracking-wider t-3 mb-2">Community</div>
      <div class="grid grid-cols-2 gap-2 mb-3">
        <div class="p-2.5 bg-2 border b-hair rad-sm"><div class="text-sm font-bold t-1">${allUsers.length}</div><div class="text-[10px] t-3">Members</div></div>
        <div class="p-2.5 bg-2 border b-hair rad-sm"><div class="text-sm font-bold" style="color:var(--success);">${onlineUsers.length}</div><div class="text-[10px] t-3">Online</div></div>
      </div>
      ${vips.length > 0 ? `
        <div class="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style="color:#fde047;">👑 VIP Spotlight (${vips.length})</div>
        <div class="space-y-1 mb-3">
          ${vips.slice(0, 5).map((u) => {
            const np = getNameplateAttrs(u);
            return `
              <button data-rp-uid="${u.uid}" class="w-full flex items-center gap-2 p-1.5 rad-sm btn-ghost text-left border b-hair" style="background:rgba(250,204,21,0.05);">
                ${renderUserAvatarHtml(u, 26, 8, true, u.uid === state.user?.uid)}
                <span class="text-xs truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
              </button>
            `;
          }).join("")}
        </div>
      ` : ""}
      <div class="text-[11px] font-semibold uppercase tracking-wider t-3 mb-2">Active Members</div>
      <div class="space-y-1">
        ${onlineUsers.slice(0, 12).map((u) => {
          const np = getNameplateAttrs(u);
          return `
            <button data-rp-uid="${u.uid}" class="w-full flex items-center gap-2 p-1.5 rad-sm btn-ghost text-left">
              ${renderUserAvatarHtml(u, 28, 9, true, u.uid === state.user?.uid)}
              <span class="text-xs t-1 truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
            </button>
          `;
        }).join("")}
      </div>
    `;
    panel.querySelectorAll("[data-rp-uid]").forEach((b) => { b.onclick = () => openProfilePopover(b.dataset.rpUid); });
  } else if (state.scope === "watch" && state.activeVideoId) {
    panel.classList.remove("hidden");
    panel.classList.add("lg:flex");
    const upNext = state.videos.filter((v) => v.id !== state.activeVideoId && canViewVideo(v, false)).slice(0, 10);
    panel.innerHTML = `
      <div class="text-[11px] font-semibold uppercase tracking-wider t-3 mb-2">Up Next</div>
      <div class="space-y-2">
        ${upNext.length === 0 ? `<div class="text-xs t-3">No more videos.</div>` : upNext.map((v) => `
          <button data-upnext="${v.id}" class="w-full text-left p-1.5 rad-sm btn-ghost flex gap-2">
            <div class="w-20 aspect-video bg-black rad-sm overflow-hidden shrink-0">
              ${v.thumbnailUrl ? `<img src="${escapeHtml(v.thumbnailUrl)}" class="w-full h-full object-cover" />` : ""}
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-medium t-1 line-clamp-2">${escapeHtml(v.title)}</div>
              <div class="text-[10px] t-3 mt-0.5">${v.views || 0} views</div>
            </div>
          </button>
        `).join("")}
      </div>
    `;
    panel.querySelectorAll("[data-upnext]").forEach((b) => {
      b.onclick = () => {
        state.activeVideoId = b.dataset.upnext;
        updateDoc(doc(db, "videos", state.activeVideoId), { views: increment(1) }).catch(() => {});
        trackUserAction("videosWatched", "dailyWatched");
        renderWatchContent();
        renderRightPanel();
      };
    });
  } else {
    panel.classList.add("hidden");
    panel.classList.remove("lg:flex");
  }
}

document.getElementById("toggle-right-panel-btn").onclick = () => {
  state.rightPanelOpen = !state.rightPanelOpen;
  renderRightPanel();
};

/* -----------------------------------------------------------------------------
   11. REAL-TIME MESSAGING (CHANNELS & DMs) — FLAIRS, BOOKMARKS, VIP COMMANDS
----------------------------------------------------------------------------- */
let typingTimer = null;

function openChatView(type, targetId) {
  stopChatListeners();
  const hdrIcon = document.getElementById("main-header-icon");
  const hdrTitle = document.getElementById("main-header-title");
  const hdrSub = document.getElementById("main-header-subtitle");
  const hdrActions = document.getElementById("main-header-actions");

  let msgCol, typingCol, placeholder, activeCh = null, activeSrv = null, contextLabel = "";
  if (type === "channel") {
    activeCh = state.channels.find((c) => c.id === targetId);
    activeSrv = state.servers.find((s) => s.id === state.activeServerId);
    hdrIcon.innerHTML = getChannelIconSvg(activeCh?.type || "text");
    hdrTitle.textContent = activeCh ? activeCh.name : "channel";
    hdrSub.textContent = activeCh?.topic ? `| ${activeCh.topic}` : "";
    contextLabel = `${activeSrv?.name || "Server"} #${activeCh?.name || "channel"}`;
    msgCol = collection(db, "servers", state.activeServerId, "channels", targetId, "messages");
    typingCol = collection(db, "servers", state.activeServerId, "channels", targetId, "typing");
    placeholder = activeCh?.locked
      ? "This channel is locked"
      : `${t("type_message")} #${activeCh ? activeCh.name : ""} (try /daily, /roll, /vip)`;
  } else {
    const dm = state.dms.find((d) => d.id === targetId);
    const otherUid = (dm?.participants || []).find((id) => id !== state.user.uid) || state.user.uid;
    const other = state.usersMap[otherUid] || { displayName: "User" };
    hdrIcon.innerHTML = `<span class="text-base font-semibold">@</span>`;
    hdrTitle.textContent = other.displayName || other.username || "User";
    hdrSub.textContent = other.customStatus || "";
    contextLabel = `DM with ${other.displayName || other.username}`;
    msgCol = collection(db, "dms", targetId, "messages");
    typingCol = collection(db, "dms", targetId, "typing");
    placeholder = `${t("type_message")} @${other.displayName || "User"}`;
  }

  const isOwnerOrAdmin = activeSrv ? (activeSrv.ownerId === state.user.uid || state.isAdmin) : false;
  const isReadOnlyChannel = type === "channel" && activeCh && (activeCh.locked || (activeCh.type === "announcement" && !isOwnerOrAdmin));

  hdrActions.innerHTML = `
    ${type === "channel" ? `
      <button id="chat-poll-btn" class="btn-ghost p-1.5" title="Create Poll">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>
      </button>
    ` : ""}
    <button id="chat-pins-btn" class="btn-ghost p-1.5" title="${escapeHtml(t("pinned_messages"))}">
      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg>
    </button>
    <input id="chat-search-input" type="text" placeholder="${escapeHtml(t("search_messages"))}" class="w-28 sm:w-40 input-field px-2.5 py-1 text-xs" />
  `;
  if (document.getElementById("chat-poll-btn")) {
    document.getElementById("chat-poll-btn").onclick = () => openCreatePollModal(msgCol);
  }
  document.getElementById("chat-pins-btn").onclick = openPinnedModal;
  document.getElementById("chat-search-input").oninput = (e) => {
    state.searchQuery = e.target.value.trim().toLowerCase();
    renderMessages(msgCol, false, contextLabel);
  };

  const mainView = document.getElementById("main-view");
  mainView.innerHTML = `
    <div id="chat-dropzone" class="flex-1 flex flex-col min-h-0 relative">
      ${activeCh?.topic ? `
        <div class="px-4 py-1.5 bg-1 border-b b-hair text-xs t-2 flex items-center justify-between gap-2 shrink-0">
          <span class="truncate">${escapeHtml(activeCh.topic)}</span>
          ${activeCh.type === "announcement" ? `<span class="text-[10px] px-1.5 py-0.5 rad-sm font-semibold shrink-0" style="background:var(--accent-subtle);color:var(--accent);">ANNOUNCEMENT</span>` : ""}
        </div>
      ` : ""}
      <div id="messages-container" class="flex-1 overflow-y-auto py-3 select-text"></div>
      <div id="typing-indicator" class="px-4 h-5 text-[11px] t-3 flex items-center shrink-0"></div>

      <div id="chat-attach-preview" class="hidden mx-4 mb-1.5 p-2 bg-3 border b-hair rad-sm flex items-center justify-between gap-2 text-xs">
        <span id="chat-attach-name" class="t-1 truncate"></span>
        <button id="chat-attach-clear" class="btn-ghost p-1"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>

      <div id="chat-upload-wrap" class="hidden mx-4 mb-1.5">
        <div class="h-1.5 w-full bg-0 rounded-full overflow-hidden"><div id="chat-upload-bar" class="h-full transition-all" style="width:0%;background:var(--accent);"></div></div>
        <div id="chat-upload-text" class="text-[10px] t-3 mt-0.5">Uploading... 0%</div>
      </div>

      <div id="reply-bar" class="hidden mx-4 px-3 py-1.5 bg-3 border border-b-0 b-hair rounded-t-[var(--radius-sm)] flex items-center justify-between text-xs">
        <span id="reply-bar-text" class="t-2 truncate"></span>
        <button id="reply-bar-close" class="btn-ghost p-0.5"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      </div>

      <div class="px-4 pb-3 pt-1 shrink-0">
        ${isReadOnlyChannel ? `
          <div class="bg-1 border b-hair rad-md px-3.5 py-2.5 text-xs t-3 text-center">
            ${activeCh.locked ? "🔒 This channel is locked by server moderators." : "📢 Only server moderators can post in this announcement channel."}
          </div>
        ` : `
          <div class="bg-0 border b-hair rad-md flex items-center gap-2 px-2.5 py-2 focus-within:border-[var(--accent)] transition-colors">
            <label class="btn-ghost p-1.5 cursor-pointer shrink-0" title="Upload Image or Video">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
              <input id="chat-file-input" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" class="hidden" />
            </label>
            ${type === "channel" ? `
              <button id="composer-poll-btn" type="button" class="btn-ghost p-1.5 shrink-0" title="Create Poll">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>
              </button>
            ` : ""}
            <input id="chat-input" type="text" placeholder="${escapeHtml(placeholder)}" class="flex-1 bg-transparent text-sm t-1 outline-none" autocomplete="off" />
            <button id="chat-send-btn" class="btn-accent px-3 py-1.5 text-xs font-semibold shrink-0">Send</button>
          </div>
        `}
      </div>
    </div>
  `;

  if (isReadOnlyChannel) {
    const q = query(msgCol, orderBy("createdAt", "asc"));
    state.unsubs.messages = onSnapshot(q, (snap) => {
      state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      renderMessages(msgCol, true, contextLabel);
    });
    return;
  }

  const chatInput = document.getElementById("chat-input");
  const fileInput = document.getElementById("chat-file-input");
  const compPollBtn = document.getElementById("composer-poll-btn");
  if (compPollBtn) compPollBtn.onclick = () => openCreatePollModal(msgCol);

  document.getElementById("reply-bar-close").onclick = () => {
    state.replyTo = null;
    document.getElementById("reply-bar").classList.add("hidden");
  };
  document.getElementById("chat-attach-clear").onclick = () => {
    state.pendingAttachment = null;
    document.getElementById("chat-attach-preview").classList.add("hidden");
  };

  async function handleFileSelect(file) {
    if (!file) return;
    const wrap = document.getElementById("chat-upload-wrap");
    const bar = document.getElementById("chat-upload-bar");
    const txt = document.getElementById("chat-upload-text");
    wrap.classList.remove("hidden");
    try {
      const media = await uploadMedia(file, (pct) => {
        bar.style.width = `${pct}%`;
        txt.textContent = `Uploading ${file.name}... ${pct}%`;
      });
      state.pendingAttachment = media;
      document.getElementById("chat-attach-name").textContent = `Attached: ${file.name} (${media.mediaType})`;
      document.getElementById("chat-attach-preview").classList.remove("hidden");
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      wrap.classList.add("hidden");
      bar.style.width = "0%";
    }
  }

  fileInput.onchange = (e) => { handleFileSelect(e.target.files[0]); fileInput.value = ""; };
  const dz = document.getElementById("chat-dropzone");
  dz.ondragover = (e) => { e.preventDefault(); };
  dz.ondrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFileSelect(e.dataTransfer.files[0]);
  };

  async function sendMsg() {
    if (state.profile?.muted && !state.isAdmin) {
      showToast(t("muted_notice"), "error");
      return;
    }
    const chSlow = Number(activeCh?.slowmode) || 0;
    const slowSec = Math.max(Number(state.platformSettings.slowmodeSeconds) || 0, chSlow);
    const bypassSlowmode = state.isAdmin || isOwnerOrAdmin || isUserVip(state.profile);
    if (slowSec > 0 && !bypassSlowmode) {
      const elapsed = (Date.now() - state.lastSentAt) / 1000;
      if (elapsed < slowSec) {
        showToast(`Slowmode active: wait ${Math.ceil(slowSec - elapsed)}s (VIP bypasses slowmode!)`, "error");
        return;
      }
    }
    const text = chatInput.value.trim();
    const media = state.pendingAttachment;
    if (!text && !media) return;

    // Slash commands
    let formattedText = text;
    if (!media && text.startsWith("/")) {
      const parts = text.split(" ");
      const cmd = parts[0].toLowerCase();
      const rest = parts.slice(1).join(" ").trim();
      if (cmd === "/coins") {
        chatInput.value = "";
        showToast(`🪙 OmniCoins Balance: ${Number(state.profile?.coins ?? 0).toLocaleString()} coins`, "info");
        return;
      }
      if (cmd === "/daily") {
        chatInput.value = "";
        await claimDailyBonus();
        return;
      }
      if (cmd === "/shop") { chatInput.value = ""; openShopModal(); return; }
      if (cmd === "/vip") { chatInput.value = ""; openVipHubModal("overview"); return; }
      if (cmd === "/roll") {
        const max = Math.max(2, Math.min(10000, parseInt(rest, 10) || 100));
        const res = Math.floor(Math.random() * max) + 1;
        formattedText = `🎲 Rolled **${res}** (1–${max})`;
      } else if (cmd === "/flip") {
        formattedText = `🪙 Coin Flip: **${Math.random() < 0.5 ? "HEADS" : "TAILS"}**`;
      } else if (cmd === "/sparkle") {
        if (!isUserVip(state.profile)) {
          showToast("👑 /sparkle is a VIP-exclusive command!", "error");
          return;
        }
        formattedText = `✨👑 **${rest || "VIP Presence"}** 👑✨`;
      } else {
        formattedText = text
          .replace(/^\/shrug\b/i, "¯\\_(ツ)_/¯")
          .replace(/^\/tableflip\b/i, "(╯°□°)╯︵ ┻━┻")
          .replace(/^\/unflip\b/i, "┬─┬ ノ( ゜-゜ノ)");
      }
    }

    state.lastSentAt = Date.now();
    chatInput.value = "";
    state.pendingAttachment = null;
    document.getElementById("chat-attach-preview").classList.add("hidden");

    const payload = {
      authorId: state.user.uid,
      text: formattedText,
      mediaUrl: media ? media.url : "",
      mediaType: media ? media.mediaType : "",
      replyTo: state.replyTo ? { id: state.replyTo.id, authorName: state.replyTo.authorName, text: state.replyTo.text.slice(0, 80) } : null,
      reactions: {},
      pinned: false,
      edited: false,
      createdAt: serverTimestamp()
    };
    state.replyTo = null;
    document.getElementById("reply-bar").classList.add("hidden");

    try {
      await addDoc(msgCol, payload);
      if (type === "dm") {
        await updateDoc(doc(db, "dms", targetId), {
          lastMessage: formattedText || (media ? `[${media.mediaType}]` : ""),
          lastSenderId: state.user.uid,
          updatedAt: serverTimestamp()
        });
      }
      deleteDoc(doc(typingCol, state.user.uid)).catch(() => {});
      trackUserAction("messagesSent", "dailyMessages");
      const coinGain = isUserVip(state.profile) ? 4 : 2;
      updateDoc(doc(db, "users", state.user.uid), { coins: increment(coinGain) }).catch(() => {});
    } catch (err) {
      showToast("Failed to send: " + err.message, "error");
    }
  }

  document.getElementById("chat-send-btn").onclick = sendMsg;
  chatInput.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMsg(); }
  };
  chatInput.oninput = () => {
    setDoc(doc(typingCol, state.user.uid), {
      name: state.profile?.displayName || state.profile?.username || "Someone",
      updatedAt: Date.now()
    }).catch(() => {});
    if (typingTimer) clearTimeout(typingTimer);
    typingTimer = setTimeout(() => { deleteDoc(doc(typingCol, state.user.uid)).catch(() => {}); }, 3500);
  };

  let initialSnapshot = true;
  const q = query(msgCol, orderBy("createdAt", "asc"));
  state.unsubs.messages = onSnapshot(q, (snap) => {
    const prevIds = new Set(state.messages.map((m) => m.id));
    state.messages = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (!initialSnapshot && type === "channel") {
      state.messages.forEach((m) => {
        if (!prevIds.has(m.id) && m.authorId !== state.user.uid) {
          const sender = state.usersMap[m.authorId] || { displayName: "Member" };
          const srv = state.servers.find((s) => s.id === state.activeServerId);
          triggerBackgroundNotification({
            title: `#${activeCh?.name || "channel"} (${srv?.name || "Server"})`,
            body: `${sender.displayName}: ${m.text || "[Attachment]"}`,
            icon: getAvatar(sender),
            tag: `ch-${targetId}-${m.id}`,
            category: "channels",
            data: { kind: "channel", serverId: state.activeServerId, channelId: targetId }
          });
        }
      });
    }
    initialSnapshot = false;
    renderMessages(msgCol, true, contextLabel);
  });

  state.unsubs.typing = onSnapshot(typingCol, (snap) => {
    const now = Date.now();
    const names = [];
    snap.forEach((d) => {
      if (d.id !== state.user.uid && d.data().updatedAt && now - d.data().updatedAt < 5000) {
        names.push(d.data().name || "Someone");
      }
    });
    const el = document.getElementById("typing-indicator");
    if (el) el.textContent = names.length === 1 ? `${names[0]} is typing...` : names.length > 1 ? `${names.slice(0, 2).join(", ")} are typing...` : "";
  });
}

async function toggleBookmarkMessage(msg, author, contextLabel) {
  if (!state.user || !state.profile) return;
  const cur = Array.isArray(state.profile.bookmarks) ? [...state.profile.bookmarks] : [];
  const existsIdx = cur.findIndex((b) => b.id === msg.id);
  if (existsIdx >= 0) {
    cur.splice(existsIdx, 1);
    await updateDoc(doc(db, "users", state.user.uid), { bookmarks: cur });
    showToast("Removed from Saved Bookmarks");
  } else {
    cur.unshift({
      id: msg.id,
      authorName: author.displayName || author.username || "User",
      authorAvatar: author.avatarUrl || "",
      text: (msg.text || (msg.poll ? `Poll: ${msg.poll.question}` : "[media]")).slice(0, 240),
      context: contextLabel || "Chat",
      savedAt: Date.now()
    });
    await updateDoc(doc(db, "users", state.user.uid), { bookmarks: cur.slice(0, 50) });
    showToast("🔖 Saved to Bookmarks!", "success");
  }
}

function renderMessages(msgCol, scrollBottom = false, contextLabel = "Chat") {
  const container = document.getElementById("messages-container");
  if (!container) return;
  const list = state.searchQuery
    ? state.messages.filter((m) => (m.text || "").toLowerCase().includes(state.searchQuery) || (m.poll?.question || "").toLowerCase().includes(state.searchQuery))
    : state.messages;

  if (list.length === 0) {
    container.innerHTML = `<div class="h-full flex items-center justify-center text-xs t-3">${escapeHtml(t("no_messages"))}</div>`;
    return;
  }

  const activeSrv = state.scope === "server" ? state.servers.find((s) => s.id === state.activeServerId) : null;
  const getAuthorRoleColor = (uid) => {
    if (!activeSrv) return "";
    const roles = Array.isArray(activeSrv.roles) ? activeSrv.roles : [];
    const rIds = (activeSrv.memberRoles || {})[uid] || [];
    const found = roles.find((r) => rIds.includes(r.id));
    return found ? found.color : "";
  };

  container.innerHTML = "";
  let prevAuthor = null;
  let prevTime = 0;

  list.forEach((msg) => {
    const author = state.usersMap[msg.authorId] || { displayName: "Unknown", username: "unknown" };
    const tsMs = getTsMillis(msg.createdAt);
    const grouped = !msg.replyTo && !msg.poll && prevAuthor === msg.authorId && (tsMs - prevTime < 300000);
    prevAuthor = msg.authorId;
    prevTime = tsMs;

    const isOwn = msg.authorId === state.user.uid;
    const isSrvMod = activeSrv && activeSrv.ownerId === state.user.uid;
    const canDel = isOwn || state.isAdmin || isSrvMod;
    const roleColor = getAuthorRoleColor(msg.authorId);
    const np = getNameplateAttrs(author, roleColor);
    const flairCls = getMessageFlairClass(author);

    const row = document.createElement("div");
    row.className = `msg-row ${grouped ? "" : "msg-group-start"} ${flairCls}`;

    const replyHtml = msg.replyTo ? `
      <div class="flex items-center gap-1.5 text-[11px] t-3 mb-1 pl-12">
        <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
        <span class="font-medium t-2">${escapeHtml(msg.replyTo.authorName)}</span>
        <span class="truncate">${escapeHtml(msg.replyTo.text || "[media]")}</span>
      </div>
    ` : "";

    let pollHtml = "";
    if (msg.poll && Array.isArray(msg.poll.options)) {
      const votes = msg.poll.votes || {};
      const totalVotes = Object.keys(votes).length;
      const myVote = votes[state.user.uid];
      pollHtml = `
        <div class="mt-2 max-w-md p-3.5 bg-1 border b-strong rad-md space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider" style="color:var(--accent);">📊 Poll</span>
            <span class="text-[11px] t-3">${totalVotes} vote${totalVotes === 1 ? "" : "s"}</span>
          </div>
          <div class="text-sm font-semibold t-1">${escapeHtml(msg.poll.question)}</div>
          <div class="space-y-1.5">
            ${msg.poll.options.map((opt, idx) => {
              const count = Object.values(votes).filter((v) => v === idx).length;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const chosen = myVote === idx;
              return `
                <button type="button" data-poll-opt="${idx}" class="w-full relative overflow-hidden p-2 rad-sm border text-left transition-colors ${chosen ? "b-strong" : "b-hair hover:bg-[var(--bg-hover)]"}" style="background:var(--bg-2);">
                  <div class="poll-bar absolute inset-y-0 left-0 pointer-events-none" style="width:${pct}%;background:${chosen ? "var(--accent-subtle)" : "rgba(255,255,255,0.05)"};"></div>
                  <div class="relative flex items-center justify-between gap-2 text-xs">
                    <span class="font-medium t-1 flex items-center gap-1.5">${chosen ? `<span style="color:var(--accent);">✓</span>` : ""}${escapeHtml(opt)}</span>
                    <span class="text-[11px] t-2 font-semibold shrink-0">${pct}% (${count})</span>
                  </div>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    let mediaHtml = "";
    if (msg.mediaUrl) {
      if (msg.mediaType === "video") {
        mediaHtml = `<div class="mt-2 max-w-md"><video src="${escapeHtml(msg.mediaUrl)}" controls playsinline class="rad-sm border b-hair max-h-72 w-full bg-black"></video></div>`;
      } else {
        mediaHtml = `<div class="mt-2"><img src="${escapeHtml(msg.mediaUrl)}" data-lb="${escapeHtml(msg.mediaUrl)}" class="rad-sm border b-hair max-h-72 max-w-full cursor-pointer object-contain" /></div>`;
      }
    }
    const ytId = getYoutubeId(msg.text || "");
    if (ytId) {
      mediaHtml += `<div class="mt-2 max-w-md aspect-video rad-sm overflow-hidden border b-hair bg-black"><iframe src="https://www.youtube.com/embed/${ytId}" class="w-full h-full" frameborder="0" allowfullscreen></iframe></div>`;
    }

    const rx = msg.reactions || {};
    const rxHtml = Object.entries(rx).filter(([, u]) => Array.isArray(u) && u.length > 0).map(([em, u]) => {
      const on = u.includes(state.user.uid);
      return `<button data-rx="${escapeHtml(em)}" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border" style="background:${on ? "var(--accent-subtle)" : "var(--bg-3)"};border-color:${on ? "var(--accent)" : "var(--border)"};">${em}<span class="text-[11px] t-2">${u.length}</span></button>`;
    }).join("");

    const bodyHtml = msg.poll ? "" : (state.editingMsgId === msg.id ? `
      <div class="mt-1 flex items-center gap-2">
        <input id="edit-msg-inp" type="text" value="${escapeHtml(msg.text || "")}" class="flex-1 input-field px-2.5 py-1 text-sm" />
        <button id="edit-save-btn" class="btn-accent px-2.5 py-1 text-xs font-medium">Save</button>
        <button id="edit-cancel-btn" class="btn-ghost px-2 py-1 text-xs">Cancel</button>
      </div>
    ` : `<div class="text-sm t-1 leading-relaxed break-words">${renderMarkdown(msg.text || "")}${msg.edited ? ` <span class="text-[10px] t-3">${escapeHtml(t("edited"))}</span>` : ""}</div>`);

    row.innerHTML = `
      ${replyHtml}
      <div class="flex items-start gap-3">
        ${grouped
          ? `<div class="w-9 shrink-0 text-[10px] t-3 text-right pt-1 msg-compact-time">${formatTime(msg.createdAt).split(" ").pop()}</div>`
          : `<div data-puid="${msg.authorId}" class="cursor-pointer shrink-0 mt-0.5">${renderUserAvatarHtml(author, 36, 9, false, false)}</div>`}
        <div class="min-w-0 flex-1">
          ${grouped ? "" : `
            <div class="flex items-center flex-wrap gap-1.5 mb-0.5">
              <button data-puid="${msg.authorId}" class="text-sm font-semibold hover:underline ${np.cls}" style="${np.style}">${escapeHtml(author.displayName || author.username)}</button>
              ${renderUserInlineBadges(author)}
              <span class="text-[11px] t-3">${formatTime(msg.createdAt)}</span>
              ${msg.pinned ? `<span class="text-[10px] px-1.5 rounded border b-hair t-3">Pinned</span>` : ""}
            </div>
          `}
          ${bodyHtml}
          ${pollHtml}
          ${mediaHtml}
          ${rxHtml ? `<div class="flex flex-wrap gap-1.5 mt-1.5">${rxHtml}</div>` : ""}
        </div>
      </div>

      <div class="msg-toolbar">
        ${QUICK_REACTIONS.map((em) => `<button data-qrx="${em}" class="btn-ghost px-1.5 py-0.5 text-xs">${em}</button>`).join("")}
        <button data-act="reply" class="btn-ghost p-1" title="Reply"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg></button>
        <button data-act="bookmark" class="btn-ghost p-1" title="Save Bookmark"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg></button>
        <button data-act="pin" class="btn-ghost p-1" title="${msg.pinned ? "Unpin" : "Pin"}"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="12" x2="12" y1="17" y2="22"/><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z"/></svg></button>
        ${isOwn && !msg.poll ? `<button data-act="edit" class="btn-ghost p-1" title="Edit"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>` : ""}
        ${canDel ? `<button data-act="delete" class="btn-ghost p-1" style="color:var(--danger);" title="Delete"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg></button>` : ""}
      </div>
    `;

    row.querySelectorAll("[data-poll-opt]").forEach((b) => {
      b.onclick = async () => {
        const optIdx = Number(b.dataset.pollOpt);
        const curVotes = { ...(msg.poll.votes || {}) };
        if (curVotes[state.user.uid] === optIdx) delete curVotes[state.user.uid];
        else curVotes[state.user.uid] = optIdx;
        await updateDoc(doc(msgCol, msg.id), { "poll.votes": curVotes });
      };
    });

    row.querySelectorAll("[data-puid]").forEach((el) => { el.onclick = () => openProfilePopover(el.dataset.puid); });
    row.querySelectorAll("[data-lb]").forEach((el) => { el.onclick = () => openLightbox(el.dataset.lb); });
    row.querySelectorAll("[data-rx],[data-qrx]").forEach((b) => {
      b.onclick = async () => {
        const em = b.dataset.rx || b.dataset.qrx;
        const next = { ...(msg.reactions || {}) };
        const arr = Array.isArray(next[em]) ? [...next[em]] : [];
        const idx = arr.indexOf(state.user.uid);
        if (idx >= 0) arr.splice(idx, 1); else { arr.push(state.user.uid); trackUserAction("reactionsGiven", "dailyReacts"); }
        next[em] = arr;
        await updateDoc(doc(msgCol, msg.id), { reactions: next });
      };
    });

    row.querySelector('[data-act="reply"]').onclick = () => {
      state.replyTo = { id: msg.id, authorName: author.displayName || author.username, text: msg.poll ? `Poll: ${msg.poll.question}` : (msg.text || "") };
      document.getElementById("reply-bar-text").textContent = `${t("replying_to")} ${state.replyTo.authorName}: ${state.replyTo.text.slice(0, 60)}`;
      document.getElementById("reply-bar").classList.remove("hidden");
      document.getElementById("chat-input")?.focus();
    };
    row.querySelector('[data-act="bookmark"]').onclick = () => toggleBookmarkMessage(msg, author, contextLabel);
    row.querySelector('[data-act="pin"]').onclick = async () => {
      await updateDoc(doc(msgCol, msg.id), { pinned: !msg.pinned });
      showToast(msg.pinned ? "Unpinned" : "Pinned", "success");
    };
    const eb = row.querySelector('[data-act="edit"]');
    if (eb) eb.onclick = () => { state.editingMsgId = msg.id; renderMessages(msgCol, false, contextLabel); };
    const dbBtn = row.querySelector('[data-act="delete"]');
    if (dbBtn) dbBtn.onclick = () => openConfirmModal({
      title: "Delete Message",
      message: "Are you sure you want to permanently delete this message?",
      confirmLabel: "Delete",
      onConfirm: async () => {
        await deleteDoc(doc(msgCol, msg.id));
        showToast("Message deleted");
      }
    });

    if (state.editingMsgId === msg.id) {
      row.querySelector("#edit-save-btn").onclick = async () => {
        const val = row.querySelector("#edit-msg-inp").value.trim();
        if (val) await updateDoc(doc(msgCol, msg.id), { text: val, edited: true });
        state.editingMsgId = null;
        renderMessages(msgCol, false, contextLabel);
      };
      row.querySelector("#edit-cancel-btn").onclick = () => { state.editingMsgId = null; renderMessages(msgCol, false, contextLabel); };
    }

    container.appendChild(row);
  });

  if (scrollBottom) container.scrollTop = container.scrollHeight;
}

function openCreatePollModal(msgCol) {
  const vip = isUserVip(state.profile);
  const maxOpts = vip ? 8 : 4;
  openModal(vip ? "Create VIP Super Poll (Up to 8 Options)" : "Create Server Poll", `
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Question *</label>
        <input id="poll-q" type="text" placeholder="What game should we play tonight?" class="w-full input-field px-3 py-2 text-sm" />
      </div>
      <div class="space-y-1.5">
        <label class="block text-xs font-medium t-2">Options (2 to ${maxOpts})</label>
        ${Array.from({ length: maxOpts }, (_, i) => `<input type="text" class="poll-opt-inp w-full input-field px-3 py-1.5 text-xs" placeholder="Option ${i + 1}${i >= 2 ? " (optional)" : ""}" />`).join("")}
      </div>
      <button id="poll-submit" class="w-full btn-accent py-2 text-xs font-semibold">Post Poll</button>
    </div>
  `);
  document.getElementById("poll-submit").onclick = async () => {
    const q = document.getElementById("poll-q").value.trim();
    const opts = Array.from(document.querySelectorAll(".poll-opt-inp")).map((i) => i.value.trim()).filter(Boolean);
    if (!q || opts.length < 2) return showToast("Enter a question and at least 2 options", "error");
    await addDoc(msgCol, {
      authorId: state.user.uid,
      text: "",
      poll: { question: q, options: opts.slice(0, maxOpts), votes: {} },
      reactions: {},
      pinned: false,
      createdAt: serverTimestamp()
    });
    closeModal();
    showToast("Poll posted!", "success");
    trackUserAction("messagesSent", "dailyMessages");
  };
}

function openPinnedModal() {
  const pinned = state.messages.filter((m) => m.pinned);
  openModal(t("pinned_messages"), `
    <div class="space-y-2 max-h-96 overflow-y-auto">
      ${pinned.length === 0 ? `<p class="text-xs t-3 py-8 text-center">No pinned messages yet.</p>` : pinned.map((m) => {
        const a = state.usersMap[m.authorId] || { displayName: "User" };
        return `<div class="p-3 rad-sm bg-3 border b-hair"><div class="flex justify-between text-xs mb-1"><span class="font-semibold t-1">${escapeHtml(a.displayName)}</span><span class="t-3">${formatTime(m.createdAt)}</span></div><div class="text-xs t-2">${renderMarkdown(m.text || "[media]")}</div></div>`;
      }).join("")}
    </div>
  `);
}

/* -----------------------------------------------------------------------------
   12. FRIENDS HUB, DIRECT MESSAGES & DISCORD PROFILE POPOVER (+ COIN TIPPING)
----------------------------------------------------------------------------- */
async function sendFriendReq(targetUid) {
  await updateDoc(doc(db, "users", state.user.uid), { outgoingRequests: arrayUnion(targetUid) });
  await updateDoc(doc(db, "users", targetUid), { incomingRequests: arrayUnion(state.user.uid) });
  showToast("Friend request sent!", "success");
}
async function acceptFriendReq(targetUid) {
  await updateDoc(doc(db, "users", state.user.uid), {
    incomingRequests: arrayRemove(targetUid),
    friends: arrayUnion(targetUid)
  });
  await updateDoc(doc(db, "users", targetUid), {
    outgoingRequests: arrayRemove(state.user.uid),
    friends: arrayUnion(state.user.uid)
  });
  showToast("Friend added!", "success");
  checkAndAwardAchievements({ friendsCount: (state.profile?.friends?.length || 0) + 1 });
}
async function declineFriendReq(targetUid) {
  await updateDoc(doc(db, "users", state.user.uid), { incomingRequests: arrayRemove(targetUid) });
  await updateDoc(doc(db, "users", targetUid), { outgoingRequests: arrayRemove(state.user.uid) });
  showToast("Request declined");
}
async function cancelFriendReq(targetUid) {
  await updateDoc(doc(db, "users", state.user.uid), { outgoingRequests: arrayRemove(targetUid) });
  await updateDoc(doc(db, "users", targetUid), { incomingRequests: arrayRemove(state.user.uid) });
  showToast("Request cancelled");
}
async function removeFriend(targetUid) {
  await updateDoc(doc(db, "users", state.user.uid), { friends: arrayRemove(targetUid) });
  await updateDoc(doc(db, "users", targetUid), { friends: arrayRemove(state.user.uid) });
  showToast("Friend removed");
}

async function openOrCreateDm(otherUid) {
  if (!otherUid || otherUid === state.user.uid) return;
  const pair = [state.user.uid, otherUid].sort();
  const dmId = `${pair[0]}_${pair[1]}`;
  const ref = doc(db, "dms", dmId);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, { participants: pair, lastMessage: "", lastSenderId: "", updatedAt: serverTimestamp() });
  }
  closeModal();
  state.activeDmId = dmId;
  navigate("home", "dm");
}

function renderFriendsView() {
  document.getElementById("main-header-icon").innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>`;
  document.getElementById("main-header-title").textContent = t("nav_friends");
  document.getElementById("main-header-subtitle").textContent = "";
  document.getElementById("main-header-actions").innerHTML = "";

  const p = state.profile || {};
  const friends = p.friends || [];
  const incoming = p.incomingRequests || [];
  const outgoing = p.outgoingRequests || [];

  const mv = document.getElementById("main-view");
  mv.innerHTML = `
    <div class="px-4 py-2.5 border-b b-hair flex items-center gap-2 overflow-x-auto shrink-0">
      ${["online", "all", "pending", "add"].map((tab) => {
        const lbl = tab === "online" ? t("online") : tab === "all" ? t("all_friends") : tab === "pending" ? `${t("pending")} (${incoming.length + outgoing.length})` : t("add_friend");
        return `<button data-ftab="${tab}" class="px-3 py-1.5 text-xs font-medium whitespace-nowrap ${state.friendsTab === tab ? "btn-accent" : "btn-ghost"}">${escapeHtml(lbl)}</button>`;
      }).join("")}
    </div>
    <div id="friends-body" class="flex-1 overflow-y-auto p-4 max-w-3xl w-full mx-auto"></div>
  `;
  mv.querySelectorAll("[data-ftab]").forEach((b) => { b.onclick = () => { state.friendsTab = b.dataset.ftab; renderFriendsView(); }; });

  const body = document.getElementById("friends-body");
  if (state.friendsTab === "add") {
    body.innerHTML = `
      <div class="space-y-4">
        <div>
          <h3 class="text-sm font-semibold t-1 mb-1">${escapeHtml(t("add_friend"))}</h3>
          <p class="text-xs t-3 mb-3">Search registered users by @username, display name, or email.</p>
          <input id="fr-search" type="text" placeholder="Search users..." class="w-full input-field px-3 py-2 text-sm" />
        </div>
        <div id="fr-results" class="space-y-2"></div>
      </div>
    `;
    const draw = (q = "") => {
      const ql = q.trim().toLowerCase();
      const res = Object.values(state.usersMap).filter((u) => {
        if (u.uid === state.user.uid) return false;
        if (!ql) return true;
        return (u.username || "").toLowerCase().includes(ql) || (u.displayName || "").toLowerCase().includes(ql) || (u.email || "").toLowerCase().includes(ql);
      }).slice(0, 25);
      const el = document.getElementById("fr-results");
      el.innerHTML = "";
      res.forEach((u) => {
        const isF = friends.includes(u.uid), isOut = outgoing.includes(u.uid), isIn = incoming.includes(u.uid);
        const np = getNameplateAttrs(u);
        const row = document.createElement("div");
        row.className = "flex items-center justify-between p-3 rad-md bg-1 border b-hair";
        row.innerHTML = `
          <div class="flex items-center gap-3 min-w-0 cursor-pointer" data-prof>
            ${renderUserAvatarHtml(u, 36, 10, true, false)}
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="text-sm font-medium t-1 truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
                ${renderUserInlineBadges(u)}
              </div>
              <div class="text-xs t-3 truncate">@${escapeHtml(u.username || "")}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button data-dm class="btn-ghost border b-hair px-2.5 py-1.5 text-xs">${escapeHtml(t("message"))}</button>
            ${isF ? `<span class="text-xs t-3 px-2">Friends</span>`
              : isOut ? `<button data-can class="btn-ghost border b-hair px-2.5 py-1.5 text-xs">${escapeHtml(t("cancel"))}</button>`
              : isIn ? `<button data-acc class="btn-accent px-2.5 py-1.5 text-xs">${escapeHtml(t("accept"))}</button>`
              : `<button data-send class="btn-accent px-2.5 py-1.5 text-xs">${escapeHtml(t("send_request"))}</button>`}
          </div>
        `;
        row.querySelector("[data-prof]").onclick = () => openProfilePopover(u.uid);
        row.querySelector("[data-dm]").onclick = () => openOrCreateDm(u.uid);
        if (row.querySelector("[data-send]")) row.querySelector("[data-send]").onclick = () => sendFriendReq(u.uid);
        if (row.querySelector("[data-acc]")) row.querySelector("[data-acc]").onclick = () => acceptFriendReq(u.uid);
        if (row.querySelector("[data-can]")) row.querySelector("[data-can]").onclick = () => cancelFriendReq(u.uid);
        el.appendChild(row);
      });
    };
    document.getElementById("fr-search").oninput = (e) => draw(e.target.value);
    draw("");
  } else if (state.friendsTab === "pending") {
    const items = [...incoming.map((uid) => ({ uid, dir: "in" })), ...outgoing.map((uid) => ({ uid, dir: "out" }))];
    if (items.length === 0) { body.innerHTML = `<div class="text-center text-xs t-3 py-14">No pending friend requests.</div>`; return; }
    items.forEach(({ uid, dir }) => {
      const u = state.usersMap[uid];
      if (!u) return;
      const card = document.createElement("div");
      card.className = "flex items-center justify-between p-3 mb-2 rad-md bg-1 border b-hair";
      card.innerHTML = `
        <div class="flex items-center gap-3">
          ${renderUserAvatarHtml(u, 36, 10, true, false)}
          <div>
            <div class="text-sm font-medium t-1">${escapeHtml(u.displayName || u.username)}</div>
            <div class="text-xs t-3">${dir === "in" ? "Incoming Friend Request" : "Outgoing Friend Request"}</div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          ${dir === "in"
            ? `<button data-acc class="btn-accent px-3 py-1.5 text-xs">${escapeHtml(t("accept"))}</button><button data-dec class="btn-ghost border b-hair px-3 py-1.5 text-xs">${escapeHtml(t("decline"))}</button>`
            : `<button data-can class="btn-ghost border b-hair px-3 py-1.5 text-xs">${escapeHtml(t("cancel"))}</button>`}
        </div>
      `;
      if (dir === "in") {
        card.querySelector("[data-acc]").onclick = () => acceptFriendReq(uid);
        card.querySelector("[data-dec]").onclick = () => declineFriendReq(uid);
      } else {
        card.querySelector("[data-can]").onclick = () => cancelFriendReq(uid);
      }
      body.appendChild(card);
    });
  } else {
    const list = friends.map((id) => state.usersMap[id]).filter(Boolean).filter((u) => {
      const st = getEffectiveStatus(u, false);
      return state.friendsTab === "online" ? (st !== "offline" && st !== "invisible") : true;
    });
    if (list.length === 0) {
      body.innerHTML = `<div class="text-center text-xs t-3 py-14">${state.friendsTab === "online" ? "No friends online right now." : "No friends yet. Switch to Add Friend to connect!"}</div>`;
      return;
    }
    list.forEach((u) => {
      const np = getNameplateAttrs(u);
      const effSt = getEffectiveStatus(u, false);
      const row = document.createElement("div");
      row.className = "flex items-center justify-between p-3 mb-2 rad-md bg-1 border b-hair";
      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0 cursor-pointer" data-prof>
          ${renderUserAvatarHtml(u, 38, 10, true, false)}
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-sm font-medium truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
              ${renderUserInlineBadges(u)}
            </div>
            <div class="text-xs t-3 truncate">${escapeHtml(u.customStatus || getStatusLabel(effSt))}</div>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button data-tip class="btn-ghost border b-hair px-2.5 py-1.5 text-xs" style="color:#fbbf24;" title="Gift OmniCoins">🪙 Tip</button>
          <button data-dm class="btn-accent px-3 py-1.5 text-xs">${escapeHtml(t("message"))}</button>
          <button data-rem class="btn-ghost border b-hair px-2.5 py-1.5 text-xs" style="color:var(--danger);">${escapeHtml(t("remove"))}</button>
        </div>
      `;
      row.querySelector("[data-prof]").onclick = () => openProfilePopover(u.uid);
      row.querySelector("[data-tip]").onclick = () => openTipModal(u.uid);
      row.querySelector("[data-dm]").onclick = () => openOrCreateDm(u.uid);
      row.querySelector("[data-rem]").onclick = () => openConfirmModal({
        title: "Remove Friend",
        message: `Remove ${u.displayName || u.username} from your friends list?`,
        confirmLabel: "Remove",
        onConfirm: () => removeFriend(u.uid)
      });
      body.appendChild(row);
    });
  }
}

function openProfilePopover(uid) {
  const u = state.usersMap[uid] || (uid === state.user?.uid ? state.profile : null);
  if (!u) return;
  const isMe = uid === state.user.uid;
  const cardTheme = getEquippedCosmetic(u, "card");
  const effect = getEquippedCosmetic(u, "effect");
  const np = getNameplateAttrs(u);
  const effSt = getEffectiveStatus(u, isMe);
  const vip = isUserVip(u);
  const isAdm = ADMIN_EMAILS.includes((u.email || "").toLowerCase()) || u.isAdmin === true;

  const root = document.getElementById("modal-root");
  root.innerHTML = `
    <div class="w-full max-w-md border rad-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]" style="background:${cardTheme ? cardTheme.bg : "var(--bg-1)"}; border-color:${cardTheme ? cardTheme.border : "var(--border-strong)"};">
      <div class="h-28 relative shrink-0 overflow-hidden" style="background:${escapeHtml(u.bannerColor || "#5865f2")};">
        ${u.bannerUrl ? `<img src="${escapeHtml(u.bannerUrl)}" class="w-full h-full object-cover" />` : ""}
        ${effect ? `<div class="absolute inset-0 pointer-events-none ${effect.cssClass}"></div>` : ""}
        <button id="prof-close" class="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/70">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      </div>
      <div class="px-5 pb-5 -mt-10 relative overflow-y-auto space-y-3">
        <div class="flex items-end justify-between gap-2">
          <div class="p-1 rounded-full" style="background:${cardTheme ? cardTheme.bg : "var(--bg-1)"};">
            ${renderUserAvatarHtml(u, 72, 16, true, isMe)}
          </div>
          <div class="flex items-center gap-1.5 pb-1">
            ${isMe
              ? `<button id="prof-decorate" class="btn-vip px-3 py-1.5 text-xs">🛍️ Shop</button><button id="prof-edit" class="btn-ghost border b-strong px-3 py-1.5 text-xs">Edit</button>`
              : `<button id="prof-tip" class="btn-ghost border b-strong px-2.5 py-1.5 text-xs font-semibold" style="color:#fbbf24;">🪙 Gift Coins</button><button id="prof-dm" class="btn-accent px-3 py-1.5 text-xs font-semibold">Message</button>`}
          </div>
        </div>

        <div>
          <div class="flex items-center flex-wrap gap-1.5">
            <h3 class="text-lg font-bold t-1 ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</h3>
            ${isAdm ? `<span class="text-[10px] px-1.5 py-0.5 rounded font-bold" style="background:rgba(240,178,50,0.2);color:var(--warning);">ADMIN</span>` : ""}
            ${renderUserInlineBadges(u)}
          </div>
          <div class="text-xs t-3">@${escapeHtml(u.username || "")} • ${getStatusLabel(effSt)} • 🪙 ${Number(u.coins ?? 0).toLocaleString()}</div>
          ${u.customStatus ? `<div class="mt-1.5 text-xs t-2 bg-0/60 border b-hair rad-sm px-2.5 py-1.5">${escapeHtml(u.customStatus)}</div>` : ""}
        </div>

        ${u.bio ? `<div class="pt-2.5 border-t b-hair"><div class="text-[10px] font-bold uppercase tracking-wider t-3 mb-1">About Me</div><p class="text-xs t-2 leading-relaxed">${escapeHtml(u.bio)}</p></div>` : ""}

        ${Array.isArray(u.interests) && u.interests.length > 0 ? `
          <div class="flex flex-wrap gap-1.5">
            ${u.interests.map((tag) => `<span class="px-2 py-0.5 text-[10px] rad-sm bg-0/50 border b-hair t-2">${escapeHtml(tag)}</span>`).join("")}
          </div>
        ` : ""}

        <div class="grid grid-cols-3 gap-2 pt-2 border-t b-hair text-center">
          <div class="p-2 bg-0/50 border b-hair rad-sm"><div class="text-xs font-bold t-1">${u.stats?.messagesSent || 0}</div><div class="text-[10px] t-3">Messages</div></div>
          <div class="p-2 bg-0/50 border b-hair rad-sm"><div class="text-xs font-bold t-1">${(u.ownedCosmetics || []).length}</div><div class="text-[10px] t-3">Cosmetics</div></div>
          <div class="p-2 bg-0/50 border b-hair rad-sm"><div class="text-xs font-bold" style="color:${vip ? "#fde047" : "var(--text-1)"};">${vip ? "👑 VIP" : "Member"}</div><div class="text-[10px] t-3">Tier</div></div>
        </div>

        ${renderAchievementBadges(u.achievements)}
      </div>
    </div>
  `;
  root.classList.remove("hidden");
  document.getElementById("prof-close").onclick = closeModal;
  root.onclick = (e) => { if (e.target === root) closeModal(); };
  if (document.getElementById("prof-decorate")) document.getElementById("prof-decorate").onclick = () => { closeModal(); openShopModal(); };
  if (document.getElementById("prof-edit")) document.getElementById("prof-edit").onclick = () => { closeModal(); openSettingsModal("profile"); };
  if (document.getElementById("prof-dm")) document.getElementById("prof-dm").onclick = () => openOrCreateDm(uid);
  if (document.getElementById("prof-tip")) document.getElementById("prof-tip").onclick = () => openTipModal(uid);
}

function openTipModal(targetUid) {
  const target = state.usersMap[targetUid];
  if (!target || targetUid === state.user.uid) return;
  const vip = isUserVip(state.profile);
  const myCoins = Number(state.profile?.coins ?? 0);
  const maxGift = vip ? 50000 : 5000;
  const feePct = vip ? 0 : 5;

  openModal(`Gift OmniCoins to ${target.displayName || target.username}`, `
    <div class="space-y-3">
      <div class="p-3 rad-sm bg-2 border b-hair flex items-center justify-between text-xs">
        <span class="t-2">Your Balance</span>
        <span class="font-bold" style="color:#fbbf24;">🪙 ${myCoins.toLocaleString()}</span>
      </div>
      <div class="text-[11px] t-3">
        ${vip ? "👑 VIP Perk Active: 0% transfer fee & up to 50,000 🪙 per gift!" : `Standard limit: up to ${maxGift.toLocaleString()} 🪙 (${feePct}% fee — VIP pays 0% fee).`}
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Amount (OmniCoins)</label>
        <input id="tip-amt" type="number" min="50" max="${maxGift}" value="250" class="w-full input-field px-3 py-2 text-sm" />
        <div class="flex gap-1.5 mt-1.5">
          ${[100, 500, 1000, 2500].map((v) => `<button type="button" data-quick-tip="${v}" class="flex-1 btn-ghost border b-hair py-1 text-[11px]">${v.toLocaleString()} 🪙</button>`).join("")}
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Gift Note (Optional)</label>
        <input id="tip-note" type="text" maxlength="80" placeholder="Enjoy the coins!" class="w-full input-field px-3 py-2 text-xs" />
      </div>
      <button id="tip-send-btn" class="w-full btn-vip py-2 text-xs">Send OmniCoins Gift 🎁</button>
    </div>
  `, "max-w-sm");

  document.querySelectorAll("[data-quick-tip]").forEach((b) => {
    b.onclick = () => { document.getElementById("tip-amt").value = b.dataset.quickTip; };
  });

  document.getElementById("tip-send-btn").onclick = async () => {
    const amt = Math.floor(Number(document.getElementById("tip-amt").value) || 0);
    const note = document.getElementById("tip-note").value.trim();
    if (amt < 50 || amt > maxGift) return showToast(`Enter an amount between 50 and ${maxGift.toLocaleString()}`, "error");
    const totalDeduct = Math.ceil(amt * (1 + feePct / 100));
    if (myCoins < totalDeduct) return showToast(`Insufficient coins (need ${totalDeduct.toLocaleString()} 🪙)`, "error");
    try {
      await updateDoc(doc(db, "users", state.user.uid), { coins: increment(-totalDeduct) });
      await updateDoc(doc(db, "users", targetUid), {
        coins: increment(amt),
        lastGift: { fromUid: state.user.uid, fromName: state.profile.displayName || state.profile.username, amount: amt, note, at: Date.now() }
      });
      trackUserAction("giftsSent");
      closeModal();
      showToast(`🎁 Sent ${amt.toLocaleString()} OmniCoins to ${target.displayName}!`, "success");
    } catch (err) {
      showToast("Gift failed: " + err.message, "error");
    }
  };
}

/* -----------------------------------------------------------------------------
   13. SOCIAL FEED
----------------------------------------------------------------------------- */
function renderFeedView() {
  document.getElementById("main-header-icon").innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/></svg>`;
  document.getElementById("main-header-title").textContent = t("nav_feed");
  document.getElementById("main-header-subtitle").textContent = "";
  document.getElementById("main-header-actions").innerHTML = "";

  const mv = document.getElementById("main-view");
  mv.innerHTML = `
    <div class="flex-1 overflow-y-auto p-4">
      <div class="max-w-2xl mx-auto space-y-4">
        <div class="bg-1 border b-hair rad-md p-4 space-y-3">
          <div class="flex items-start gap-3">
            ${renderUserAvatarHtml(state.profile, 36, 9, false, true)}
            <textarea id="feed-text" rows="2" placeholder="What's happening?" class="flex-1 input-field px-3 py-2 text-sm resize-none"></textarea>
          </div>
          <div id="feed-media-preview" class="hidden flex items-center justify-between text-xs bg-3 border b-hair rad-sm px-3 py-1.5">
            <span id="feed-media-name" class="t-1 truncate"></span>
            <button id="feed-media-clear" class="btn-ghost p-0.5"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
          </div>
          <div class="flex items-center justify-between pt-2 border-t b-hair">
            <label class="btn-ghost px-2.5 py-1.5 text-xs font-medium flex items-center gap-1.5 cursor-pointer">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
              <span>Photo / Video</span>
              <input id="feed-file" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" class="hidden" />
            </label>
            <button id="feed-publish" class="btn-accent px-4 py-1.5 text-xs font-semibold">${escapeHtml(t("create_post"))}</button>
          </div>
        </div>
        <div id="feed-list" class="space-y-3"></div>
      </div>
    </div>
  `;

  let postMedia = null;
  document.getElementById("feed-file").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      postMedia = await uploadMedia(f);
      document.getElementById("feed-media-name").textContent = `Attached: ${f.name}`;
      document.getElementById("feed-media-preview").classList.remove("hidden");
    } catch (err) { showToast(err.message, "error"); }
    e.target.value = "";
  };
  document.getElementById("feed-media-clear").onclick = () => {
    postMedia = null;
    document.getElementById("feed-media-preview").classList.add("hidden");
  };
  document.getElementById("feed-publish").onclick = async () => {
    if (state.profile?.muted && !state.isAdmin) return showToast(t("muted_notice"), "error");
    const text = document.getElementById("feed-text").value.trim();
    if (!text && !postMedia) return;
    try {
      await addDoc(collection(db, "posts"), {
        authorId: state.user.uid,
        text,
        mediaUrl: postMedia ? postMedia.url : "",
        mediaType: postMedia ? postMedia.mediaType : "",
        likes: [],
        comments: [],
        createdAt: serverTimestamp()
      });
      document.getElementById("feed-text").value = "";
      postMedia = null;
      document.getElementById("feed-media-preview").classList.add("hidden");
      const coinGain = isUserVip(state.profile) ? 30 : 15;
      showToast(`Post published! (+${coinGain} 🪙)`, "success");
      trackUserAction("postsCreated", "dailyPosts");
      updateDoc(doc(db, "users", state.user.uid), { coins: increment(coinGain) }).catch(() => {});
    } catch (err) { showToast(err.message, "error"); }
  };

  if (!state.unsubs.posts) {
    state.unsubs.posts = onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc")), (snap) => {
      state.posts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.scope === "feed") renderFeedList();
    });
  } else {
    renderFeedList();
  }
}

function renderFeedList() {
  const wrap = document.getElementById("feed-list");
  if (!wrap) return;
  const friends = new Set(state.profile?.friends || []);
  const list = state.posts.filter((p) => {
    if (state.feedFilter === "friends") return p.authorId === state.user.uid || friends.has(p.authorId);
    if (state.feedFilter === "media") return Boolean(p.mediaUrl);
    return true;
  });

  if (list.length === 0) {
    wrap.innerHTML = `<div class="text-center text-xs t-3 py-12">No posts yet.</div>`;
    return;
  }

  wrap.innerHTML = "";
  list.forEach((post) => {
    const author = state.usersMap[post.authorId] || { displayName: "User", username: "user" };
    const liked = Array.isArray(post.likes) && post.likes.includes(state.user.uid);
    const comments = Array.isArray(post.comments) ? post.comments : [];
    const canDel = post.authorId === state.user.uid || state.isAdmin;
    const np = getNameplateAttrs(author);

    const card = document.createElement("article");
    card.className = "bg-1 border b-hair rad-md p-4 space-y-3 select-text";
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 cursor-pointer" data-prof="${post.authorId}">
          ${renderUserAvatarHtml(author, 36, 9, true, post.authorId === state.user.uid)}
          <div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-sm font-semibold t-1 ${np.cls}" style="${np.style}">${escapeHtml(author.displayName || author.username)}</span>
              ${renderUserInlineBadges(author)}
            </div>
            <div class="text-[11px] t-3">@${escapeHtml(author.username || "")} • ${formatTime(post.createdAt)}</div>
          </div>
        </div>
        <div class="flex items-center gap-1">
          ${post.authorId !== state.user.uid ? `<button data-tip class="btn-ghost px-2 py-1 text-[11px]" style="color:#fbbf24;" title="Tip Creator">🪙</button>` : ""}
          ${canDel ? `<button data-del class="btn-ghost p-1.5" style="color:var(--danger);" title="Delete"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/></svg></button>` : ""}
        </div>
      </div>
      ${post.text ? `<div class="text-sm t-1 leading-relaxed break-words">${renderMarkdown(post.text)}</div>` : ""}
      ${post.mediaUrl ? (post.mediaType === "video"
        ? `<video src="${escapeHtml(post.mediaUrl)}" controls playsinline class="w-full max-h-96 rad-sm bg-black border b-hair"></video>`
        : `<img src="${escapeHtml(post.mediaUrl)}" data-lb="${escapeHtml(post.mediaUrl)}" class="w-full max-h-96 object-cover rad-sm border b-hair cursor-pointer" />`) : ""}
      <div class="flex items-center gap-3 pt-2 border-t b-hair text-xs">
        <button data-like class="btn-ghost px-2.5 py-1 flex items-center gap-1.5 ${liked ? "font-semibold" : ""}" style="${liked ? "color:var(--danger);" : ""}">
          <span>${liked ? "❤️" : "🤍"}</span><span>${(post.likes || []).length}</span>
        </button>
        <button data-ctog class="btn-ghost px-2.5 py-1 flex items-center gap-1.5">
          <span>💬</span><span>${comments.length}</span>
        </button>
      </div>
      <div class="hidden space-y-2 pt-2 border-t b-hair" data-cbox>
        <div class="space-y-1.5 max-h-48 overflow-y-auto">
          ${comments.map((c) => {
            const ca = state.usersMap[c.authorId] || { displayName: "User" };
            return `<div class="text-xs bg-2 border b-hair rad-sm px-2.5 py-1.5"><span class="font-semibold t-1">${escapeHtml(ca.displayName)}</span> <span class="t-2">${escapeHtml(c.text)}</span></div>`;
          }).join("")}
        </div>
        <div class="flex gap-2">
          <input data-cinp type="text" placeholder="Write a comment..." class="flex-1 input-field px-2.5 py-1.5 text-xs" />
          <button data-csend class="btn-accent px-3 py-1.5 text-xs font-medium">Reply</button>
        </div>
      </div>
    `;

    card.querySelector("[data-prof]").onclick = () => openProfilePopover(post.authorId);
    if (card.querySelector("[data-tip]")) card.querySelector("[data-tip]").onclick = () => openTipModal(post.authorId);
    const lb = card.querySelector("[data-lb]");
    if (lb) lb.onclick = () => openLightbox(lb.dataset.lb);
    const dbBtn = card.querySelector("[data-del]");
    if (dbBtn) dbBtn.onclick = () => openConfirmModal({
      title: "Delete Post",
      message: "Permanently delete this post?",
      confirmLabel: "Delete",
      onConfirm: () => deleteDoc(doc(db, "posts", post.id))
    });
    card.querySelector("[data-like]").onclick = () => {
      if (!liked) trackUserAction("reactionsGiven", "dailyReacts");
      updateDoc(doc(db, "posts", post.id), { likes: liked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid) });
    };
    const cbox = card.querySelector("[data-cbox]");
    card.querySelector("[data-ctog]").onclick = () => cbox.classList.toggle("hidden");
    const sendC = async () => {
      const inp = card.querySelector("[data-cinp]");
      const txt = inp.value.trim(); if (!txt) return;
      inp.value = "";
      await updateDoc(doc(db, "posts", post.id), {
        comments: arrayUnion({ authorId: state.user.uid, text: txt, createdAt: Date.now() })
      });
    };
    card.querySelector("[data-csend]").onclick = sendC;
    card.querySelector("[data-cinp]").onkeydown = (e) => { if (e.key === "Enter") sendC(); };
    wrap.appendChild(card);
  });
}

/* -----------------------------------------------------------------------------
   14. WATCH HUB (YOUTUBE-STYLE VIDEO PLATFORM)
----------------------------------------------------------------------------- */
function renderWatchView() {
  document.getElementById("main-header-icon").innerHTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect width="20" height="14" x="2" y="5" rx="2"/><polygon points="10 9 15 12 10 15 10 9"/></svg>`;
  document.getElementById("main-header-title").textContent = t("nav_watch");
  document.getElementById("main-header-subtitle").textContent = "";
  document.getElementById("main-header-actions").innerHTML = `
    <input id="watch-search" type="text" value="${escapeHtml(state.watchSearch)}" placeholder="Search videos..." class="w-28 sm:w-44 input-field px-2.5 py-1 text-xs" />
    <button id="watch-upload-btn" class="btn-accent px-3 py-1.5 text-xs font-semibold">${escapeHtml(t("upload_video"))}</button>
  `;
  document.getElementById("watch-search").oninput = (e) => { state.watchSearch = e.target.value.trim().toLowerCase(); renderWatchContent(); };
  document.getElementById("watch-upload-btn").onclick = openUploadVideoModal;

  document.getElementById("main-view").innerHTML = `<div id="watch-stage" class="flex-1 overflow-y-auto p-4"></div>`;

  if (!state.unsubs.videos) {
    state.unsubs.videos = onSnapshot(query(collection(db, "videos"), orderBy("createdAt", "desc")), (snap) => {
      state.videos = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (state.scope === "watch") { renderWatchContent(); renderRightPanel(); }
    });
  } else {
    renderWatchContent();
    renderRightPanel();
  }
}

function renderWatchContent() {
  const stage = document.getElementById("watch-stage");
  if (!stage) return;

  if (state.activeVideoId) {
    const v = state.videos.find((x) => x.id === state.activeVideoId);
    if (!v || !canViewVideo(v, true)) {
      stage.innerHTML = `<div class="max-w-lg mx-auto my-16 p-6 bg-1 border b-hair rad-lg text-center space-y-3"><h3 class="text-sm font-bold t-1">Video Unavailable</h3><p class="text-xs t-3">This video is private or does not exist.</p><button id="v-back-err" class="btn-accent px-4 py-1.5 text-xs font-semibold">Back to Watch Hub</button></div>`;
      document.getElementById("v-back-err").onclick = () => { state.activeVideoId = null; history.replaceState(null, "", location.pathname); renderWatchContent(); renderRightPanel(); };
      return;
    }

    const author = state.usersMap[v.authorId] || { displayName: "Creator", username: "creator" };
    const liked = (v.likes || []).includes(state.user.uid);
    const disliked = (v.dislikes || []).includes(state.user.uid);
    const following = (state.profile?.following || []).includes(v.authorId);
    const comments = Array.isArray(v.comments) ? v.comments : [];
    const ytId = getYoutubeId(v.videoUrl || "");
    const canDel = v.authorId === state.user.uid || state.isAdmin;
    const visInfo = VIDEO_VISIBILITY[v.visibility || "public"] || VIDEO_VISIBILITY.public;

    stage.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-4 select-text">
        <div class="flex items-center justify-between gap-2">
          <button id="v-back" class="btn-ghost border b-hair px-3 py-1.5 text-xs font-medium flex items-center gap-1.5">← Back to Watch Hub</button>
          <span class="text-[11px] px-2 py-0.5 rad-sm bg-1 border b-hair t-2">${escapeHtml(visInfo.label)}</span>
        </div>

        <div class="w-full aspect-video bg-black rad-md overflow-hidden border b-hair">
          ${ytId
            ? `<iframe src="https://www.youtube.com/embed/${ytId}" class="w-full h-full" frameborder="0" allowfullscreen></iframe>`
            : `<video src="${escapeHtml(v.videoUrl)}" poster="${escapeHtml(v.thumbnailUrl || "")}" controls autoplay playsinline class="w-full h-full"></video>`}
        </div>

        <div class="space-y-3">
          <h1 class="text-lg font-bold t-1">${escapeHtml(v.title)}</h1>
          <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b b-hair">
            <div class="flex items-center gap-3">
              <div class="cursor-pointer" id="v-auth-av">${renderUserAvatarHtml(author, 40, 10, true, v.authorId === state.user.uid)}</div>
              <div>
                <div class="text-sm font-semibold t-1">${escapeHtml(author.displayName || author.username)}</div>
                <div class="text-xs t-3">${v.views || 0} views • ${escapeHtml(v.category || "Other")} • ${formatTime(v.createdAt)}</div>
              </div>
              ${v.authorId !== state.user.uid ? `<button id="v-follow" class="${following ? "btn-ghost border b-hair" : "btn-accent"} px-3 py-1.5 text-xs font-semibold ml-1">${following ? "Following" : "Follow"}</button>` : ""}
            </div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <button id="v-like" class="btn-ghost border b-hair px-3 py-1.5 text-xs ${liked ? "font-semibold" : ""}" style="${liked ? "border-color:var(--accent);color:var(--accent);" : ""}">👍 ${(v.likes || []).length}</button>
              <button id="v-dislike" class="btn-ghost border b-hair px-3 py-1.5 text-xs ${disliked ? "font-semibold" : ""}" style="${disliked ? "border-color:var(--danger);color:var(--danger);" : ""}">👎 ${(v.dislikes || []).length}</button>
              ${v.authorId !== state.user.uid ? `<button id="v-tip" class="btn-ghost border b-hair px-3 py-1.5 text-xs font-semibold" style="color:#fbbf24;">🪙 Tip</button>` : ""}
              <button id="v-share" class="btn-ghost border b-hair px-3 py-1.5 text-xs">Share Link</button>
              ${canDel ? `<button id="v-del" class="btn-danger px-3 py-1.5 text-xs">Delete</button>` : ""}
            </div>
          </div>
          ${v.description ? `<div class="p-3 rad-md bg-1 border b-hair text-xs t-2 leading-relaxed">${renderMarkdown(v.description)}</div>` : ""}
        </div>

        <div class="space-y-3 pt-2">
          <h3 class="text-sm font-semibold t-1">Comments (${comments.length})</h3>
          <div class="flex gap-2">
            <input id="v-cinp" type="text" placeholder="Add a comment..." class="flex-1 input-field px-3 py-2 text-xs" />
            <button id="v-csend" class="btn-accent px-4 py-2 text-xs font-semibold">Comment</button>
          </div>
          <div class="space-y-2">
            ${comments.map((c) => {
              const ca = state.usersMap[c.authorId] || { displayName: "User" };
              return `<div class="flex items-start gap-2.5 p-2.5 rad-sm bg-1 border b-hair"><img src="${getAvatar(ca)}" class="w-7 h-7 rounded-full object-cover shrink-0" /><div><div class="text-xs font-semibold t-1">${escapeHtml(ca.displayName)}</div><div class="text-xs t-2 mt-0.5">${escapeHtml(c.text)}</div></div></div>`;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    document.getElementById("v-back").onclick = () => { state.activeVideoId = null; history.replaceState(null, "", location.pathname); renderWatchContent(); renderRightPanel(); };
    document.getElementById("v-auth-av").onclick = () => openProfilePopover(v.authorId);
    if (document.getElementById("v-tip")) document.getElementById("v-tip").onclick = () => openTipModal(v.authorId);
    document.getElementById("v-share").onclick = () => {
      const shareUrl = `${location.origin}${location.pathname}#video-${v.id}`;
      copyText(shareUrl);
    };
    const folBtn = document.getElementById("v-follow");
    if (folBtn) folBtn.onclick = () => updateDoc(doc(db, "users", state.user.uid), { following: following ? arrayRemove(v.authorId) : arrayUnion(v.authorId) });
    document.getElementById("v-like").onclick = () => updateDoc(doc(db, "videos", v.id), {
      likes: liked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid),
      dislikes: arrayRemove(state.user.uid)
    });
    document.getElementById("v-dislike").onclick = () => updateDoc(doc(db, "videos", v.id), {
      dislikes: disliked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid),
      likes: arrayRemove(state.user.uid)
    });
    const delBtn = document.getElementById("v-del");
    if (delBtn) delBtn.onclick = () => openConfirmModal({
      title: "Delete Video",
      message: "Permanently delete this video?",
      confirmLabel: "Delete",
      onConfirm: async () => { await deleteDoc(doc(db, "videos", v.id)); state.activeVideoId = null; renderWatchContent(); renderRightPanel(); }
    });
    const postVc = async () => {
      const inp = document.getElementById("v-cinp");
      const txt = inp.value.trim(); if (!txt) return;
      inp.value = "";
      await updateDoc(doc(db, "videos", v.id), { comments: arrayUnion({ authorId: state.user.uid, text: txt, createdAt: Date.now() }) });
    };
    document.getElementById("v-csend").onclick = postVc;
    document.getElementById("v-cinp").onkeydown = (e) => { if (e.key === "Enter") postVc(); };
    return;
  }

  const list = state.videos.filter((v) => {
    if (!canViewVideo(v, false)) return false;
    if (state.watchCategory !== "All" && (v.category || "Other") !== state.watchCategory) return false;
    if (state.watchSearch && !(v.title || "").toLowerCase().includes(state.watchSearch)) return false;
    return true;
  });

  if (list.length === 0) {
    stage.innerHTML = `<div class="text-center py-20 space-y-2"><p class="text-sm font-medium t-1">No videos found</p><p class="text-xs t-3">Upload a video or paste a YouTube URL to get started.</p></div>`;
    return;
  }

  stage.innerHTML = `<div id="watch-grid" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-w-6xl mx-auto"></div>`;
  const grid = document.getElementById("watch-grid");
  list.forEach((v) => {
    const author = state.usersMap[v.authorId] || { displayName: "Creator" };
    const ytId = getYoutubeId(v.videoUrl || "");
    const thumb = v.thumbnailUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "");
    const card = document.createElement("div");
    card.className = "bg-1 border b-hair rad-md overflow-hidden cursor-pointer hover:border-[var(--border-strong)] transition-colors flex flex-col";
    card.innerHTML = `
      <div class="aspect-video bg-0 relative overflow-hidden">
        ${thumb ? `<img src="${escapeHtml(thumb)}" class="w-full h-full object-cover" />` : `<div class="w-full h-full flex items-center justify-center t-3 text-xs">Video</div>`}
        <span class="absolute bottom-2 right-2 px-1.5 py-0.5 text-[10px] font-medium bg-black/80 text-white rad-sm">${escapeHtml(v.category || "Other")}</span>
      </div>
      <div class="p-3 flex items-start gap-2.5">
        <img src="${getAvatar(author)}" class="w-8 h-8 rounded-full object-cover shrink-0 mt-0.5" />
        <div class="min-w-0 flex-1">
          <h3 class="text-sm font-semibold t-1 line-clamp-2 leading-snug">${escapeHtml(v.title)}</h3>
          <div class="text-xs t-3 mt-1 truncate">${escapeHtml(author.displayName || "Creator")} • ${v.views || 0} views</div>
        </div>
      </div>
    `;
    card.onclick = () => {
      state.activeVideoId = v.id;
      updateDoc(doc(db, "videos", v.id), { views: increment(1) }).catch(() => {});
      trackUserAction("videosWatched", "dailyWatched");
      renderWatchContent();
      renderRightPanel();
    };
    grid.appendChild(card);
  });
}

function openUploadVideoModal() {
  if (!state.platformSettings.allowVideoUploads && !state.isAdmin) {
    return showToast("Video uploads are currently paused by an administrator.", "error");
  }
  let uploadedUrl = "";
  let uploadedThumb = "";
  const allOtherUsers = Object.values(state.usersMap).filter((u) => u.uid !== state.user.uid);

  openModal(t("upload_video"), `
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Video File (MP4/WebM) or Paste URL / YouTube Link</label>
        <div class="flex gap-2">
          <label class="btn-ghost border b-hair px-3 py-2 text-xs font-medium cursor-pointer shrink-0">
            Choose Video
            <input id="uv-file" type="file" accept="video/mp4,video/webm,video/quicktime" class="hidden" />
          </label>
          <input id="uv-url" type="url" placeholder="https://youtube.com/watch?v=... or direct .mp4" class="flex-1 input-field px-3 py-2 text-xs" />
        </div>
        <div id="uv-prog" class="hidden mt-1.5 text-[11px] t-3"></div>
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Title *</label>
        <input id="uv-title" type="text" placeholder="My awesome video" class="w-full input-field px-3 py-2 text-sm" />
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium t-2 mb-1">Category</label>
          <select id="uv-cat" class="w-full input-field px-3 py-2 text-xs">
            ${WATCH_CATEGORIES.filter((c) => c !== "All").map((c) => `<option value="${c}">${c}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium t-2 mb-1">Visibility</label>
          <select id="uv-vis" class="w-full input-field px-3 py-2 text-xs">
            ${Object.entries(VIDEO_VISIBILITY).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}
          </select>
        </div>
      </div>
      <div id="uv-specific-wrap" class="hidden p-2.5 bg-2 border b-hair rad-sm space-y-1.5 max-h-36 overflow-y-auto">
        <div class="text-[11px] font-semibold t-2">Select allowed viewers:</div>
        ${allOtherUsers.map((u) => `<label class="flex items-center gap-2 text-xs t-1 cursor-pointer"><input type="checkbox" class="uv-allow-cb" value="${u.uid}" /> ${escapeHtml(u.displayName || u.username)}</label>`).join("")}
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Custom Thumbnail URL (Optional)</label>
        <input id="uv-thumb" type="url" placeholder="https://..." class="w-full input-field px-3 py-2 text-xs" />
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Description</label>
        <textarea id="uv-desc" rows="2" placeholder="Describe your video..." class="w-full input-field px-3 py-2 text-xs resize-none"></textarea>
      </div>
      <button id="uv-submit" class="w-full btn-accent py-2 text-xs font-semibold">Publish Video</button>
    </div>
  `);

  document.getElementById("uv-vis").onchange = (e) => {
    document.getElementById("uv-specific-wrap").classList.toggle("hidden", e.target.value !== "specific");
  };
  document.getElementById("uv-file").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const prog = document.getElementById("uv-prog");
    prog.classList.remove("hidden");
    try {
      const r = await uploadMedia(f, (pct) => { prog.textContent = `Uploading video... ${pct}%`; });
      uploadedUrl = r.url;
      uploadedThumb = r.thumbnailUrl || "";
      document.getElementById("uv-url").value = uploadedUrl;
      if (uploadedThumb) document.getElementById("uv-thumb").value = uploadedThumb;
      prog.textContent = "Upload complete!";
    } catch (err) {
      prog.textContent = err.message;
      showToast(err.message, "error");
    }
  };

  document.getElementById("uv-submit").onclick = async () => {
    const title = document.getElementById("uv-title").value.trim();
    const videoUrl = document.getElementById("uv-url").value.trim() || uploadedUrl;
    if (!title || !videoUrl) return showToast("Please provide a title and video URL or file", "error");
    const vis = document.getElementById("uv-vis").value;
    const allowedUsers = vis === "specific" ? Array.from(document.querySelectorAll(".uv-allow-cb:checked")).map((c) => c.value) : [];
    try {
      await addDoc(collection(db, "videos"), {
        authorId: state.user.uid,
        title,
        description: document.getElementById("uv-desc").value.trim(),
        category: document.getElementById("uv-cat").value,
        visibility: vis,
        allowedUsers,
        videoUrl,
        thumbnailUrl: document.getElementById("uv-thumb").value.trim() || uploadedThumb,
        views: 0,
        likes: [],
        dislikes: [],
        comments: [],
        createdAt: serverTimestamp()
      });
      const coinGain = isUserVip(state.profile) ? 60 : 30;
      closeModal();
      showToast(`Video published! (+${coinGain} 🪙)`, "success");
      trackUserAction("videosCreated");
      updateDoc(doc(db, "users", state.user.uid), { coins: increment(coinGain) }).catch(() => {});
    } catch (err) { showToast(err.message, "error"); }
  };
}

/* -----------------------------------------------------------------------------
   15. 56-ITEM RARE & EXPENSIVE COSMETICS SHOP (WITH LIVE PREVIEW)
----------------------------------------------------------------------------- */
function openShopModal(initialTab = "avatar") {
  let activeCat = initialTab;
  let rarityFilter = "all";
  let sortMode = "price_asc";

  const categories = [
    ["avatar", "Avatar Frames"],
    ["effect", "Banner Effects"],
    ["nameplate", "Nameplates"],
    ["card", "Card Themes"],
    ["badge", "Profile Badges"],
    ["flair", "Chat Flairs"]
  ];

  const renderShop = () => {
    const p = state.profile || {};
    const coins = Number(p.coins ?? 0);
    const vip = isUserVip(p);
    const owned = new Set(p.ownedCosmetics || []);
    const equipped = p.equippedCosmetics || {};
    const canClaimDaily = Date.now() - (Number(p.lastDailyClaim) || 0) >= 86400000;

    const eqCard = getEquippedCosmetic(p, "card");
    const eqEff = getEquippedCosmetic(p, "effect");
    const eqFlair = getMessageFlairClass(p);
    const np = getNameplateAttrs(p);

    let items = COSMETICS_CATALOG.filter((c) => c.category === activeCat);
    if (rarityFilter !== "all") items = items.filter((c) => c.rarity === rarityFilter);
    if (sortMode === "price_asc") items.sort((a, b) => a.price - b.price);
    else if (sortMode === "price_desc") items.sort((a, b) => b.price - a.price);
    else if (sortMode === "rarity") items.sort((a, b) => (RARITIES[b.rarity]?.rank || 0) - (RARITIES[a.rarity]?.rank || 0));

    openModal("OmniHub Rare Cosmetics & Decoration Shop", `
      <div class="space-y-4">
        <!-- Balance, Daily & VIP Banner -->
        <div class="p-3 bg-2 border b-strong rad-md flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="text-xl">🪙</span>
            <div>
              <div class="text-sm font-bold t-1">${coins.toLocaleString()} OmniCoins</div>
              <div class="text-[11px] t-3">${vip ? "👑 VIP Active: 2x earnings + Exclusive VIP items unlocked!" : "Earn coins from chats, posts, quests, spins — unlock VIP at 25,000 🪙"}</div>
            </div>
          </div>
          <div class="flex items-center gap-1.5">
            <button id="shop-daily-btn" type="button" class="${canClaimDaily ? "btn-accent" : "btn-ghost border b-hair opacity-60"} px-3 py-1.5 text-xs font-semibold">
              ${canClaimDaily ? `🎁 Daily (+${vip ? "500+" : "100+"} 🪙)` : "✓ Claimed"}
            </button>
            <button id="shop-vip-btn" type="button" class="btn-vip px-3 py-1.5 text-xs">
              👑 ${vip ? "VIP Club" : "Buy VIP (25k 🪙)"}
            </button>
          </div>
        </div>

        <!-- Live Profile & Chat Preview -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="border rad-md overflow-hidden" style="background:${eqCard ? eqCard.bg : "var(--bg-0)"}; border-color:${eqCard ? eqCard.border : "var(--border)"};">
            <div class="h-14 relative overflow-hidden" style="background:${escapeHtml(p.bannerColor || "#5865f2")};">
              ${p.bannerUrl ? `<img src="${escapeHtml(p.bannerUrl)}" class="w-full h-full object-cover" />` : ""}
              ${eqEff ? `<div class="absolute inset-0 ${eqEff.cssClass}"></div>` : ""}
              <span class="absolute top-1.5 right-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/55 text-white">Live Card</span>
            </div>
            <div class="px-3 pb-3 -mt-6 relative flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="p-0.5 rounded-full" style="background:${eqCard ? eqCard.bg : "var(--bg-0)"};">
                  ${renderUserAvatarHtml(p, 44, 11, true, true)}
                </div>
                <div class="pt-5 min-w-0">
                  <div class="flex items-center gap-1 flex-wrap">
                    <span class="text-xs font-bold truncate ${np.cls}" style="${np.style}">${escapeHtml(p.displayName || p.username)}</span>
                    ${renderUserInlineBadges(p)}
                  </div>
                  <div class="text-[10px] t-3 truncate">@${escapeHtml(p.username || "")}</div>
                </div>
              </div>
              <button id="shop-unequip-cat" type="button" class="mt-5 btn-ghost border b-hair px-2 py-1 text-[10px] shrink-0">Unequip Tab</button>
            </div>
          </div>

          <div class="bg-2 border b-hair rad-md p-3 flex flex-col justify-center">
            <div class="text-[10px] font-bold uppercase tracking-wider t-3 mb-1.5">Live Chat Row Preview</div>
            <div class="px-3 py-2 rad-sm ${eqFlair || "bg-1"} flex items-start gap-2.5">
              ${renderUserAvatarHtml(p, 32, 9, false, true)}
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-semibold ${np.cls}" style="${np.style}">${escapeHtml(p.displayName || p.username)}</span>
                  ${renderUserInlineBadges(p)}
                  <span class="text-[10px] t-3">Just now</span>
                </div>
                <div class="text-xs t-1 mt-0.5">Flexing my ultra-rare OmniHub setup! ✨</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Category Tabs -->
        <div class="flex items-center gap-1.5 border-b b-hair pb-2 overflow-x-auto">
          ${categories.map(([id, lbl]) => `
            <button type="button" data-shop-tab="${id}" class="px-3 py-1.5 text-xs font-medium whitespace-nowrap ${activeCat === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>

        <!-- Rarity Filter & Sort Bar -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1 flex-wrap">
            ${[["all", "All"], ...Object.entries(RARITIES).map(([k, v]) => [k, v.label])].map(([rk, rlbl]) => `
              <button type="button" data-rf="${rk}" class="px-2 py-0.5 text-[10px] font-semibold rad-sm border ${rarityFilter === rk ? "b-strong bg-3 t-1" : "b-hair btn-ghost"}">${rlbl}</button>
            `).join("")}
          </div>
          <select id="shop-sort" class="input-field px-2 py-1 text-[11px]">
            <option value="price_asc" ${sortMode === "price_asc" ? "selected" : ""}>Price: Low → High</option>
            <option value="price_desc" ${sortMode === "price_desc" ? "selected" : ""}>Price: High → Low</option>
            <option value="rarity" ${sortMode === "rarity" ? "selected" : ""}>Highest Rarity First</option>
          </select>
        </div>

        <!-- Items Grid -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
          ${items.length === 0 ? `<div class="col-span-full text-center py-8 text-xs t-3">No items match this rarity filter in this category.</div>` : items.map((item) => {
            const isOwned = owned.has(item.id);
            const isEq = equipped[item.category] === item.id;
            const rar = RARITIES[item.rarity] || RARITIES.common;
            const vipLocked = item.vipOnly && !vip;

            let previewBox = `<span class="text-xl">${item.icon}</span>`;
            if (item.category === "avatar") {
              previewBox = `<div class="av-deco-wrap w-10 h-10"><img src="${getAvatar(p)}" class="w-10 h-10 rounded-full object-cover" /><span class="av-deco-ring ${item.cssClass}"></span>${item.crest ? `<span class="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[10px] z-10">${item.crest}</span>` : ""}</div>`;
            } else if (item.category === "effect") {
              previewBox = `<div class="w-12 h-8 rad-sm relative overflow-hidden border b-hair" style="background:${escapeHtml(p.bannerColor || "#5865f2")};"><div class="absolute inset-0 ${item.cssClass}"></div></div>`;
            } else if (item.category === "nameplate") {
              previewBox = `<span class="text-xs ${item.cssClass}">Aa</span>`;
            } else if (item.category === "card") {
              previewBox = `<div class="w-10 h-8 rad-sm border-2" style="background:${item.bg};border-color:${item.border};"></div>`;
            } else if (item.category === "badge") {
              previewBox = `<span class="text-[9px] px-1.5 py-0.5 rounded font-bold" style="background:${item.badgeBg};color:${item.badgeColor};">${escapeHtml(item.badgeText)}</span>`;
            } else if (item.category === "flair") {
              previewBox = `<div class="w-12 h-7 rad-sm ${item.cssClass} flex items-center justify-center text-[10px] t-2">Msg</div>`;
            }

            return `
              <div class="p-3 bg-2 border rad-md flex flex-col justify-between gap-2.5 ${isEq ? "b-strong" : "b-hair"}" style="${isEq ? "border-color:var(--accent);" : ""}">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="shrink-0">${previewBox}</div>
                    <div class="min-w-0">
                      <div class="text-xs font-bold t-1 truncate">${escapeHtml(item.name)}</div>
                      <span class="inline-block mt-0.5 text-[9px] px-1.5 py-0.2 rad-sm border font-bold uppercase tracking-wider ${rar.cls}">${rar.label}</span>
                    </div>
                  </div>
                </div>
                <p class="text-[11px] t-3 leading-snug">${escapeHtml(item.desc)}</p>
                <div class="flex items-center justify-between pt-2 border-t b-hair">
                  <span class="text-xs font-bold" style="color:${isOwned ? "var(--success)" : "#fbbf24"};">${isOwned ? "✓ Owned" : `🪙 ${item.price.toLocaleString()}`}</span>
                  ${vipLocked
                    ? `<button type="button" data-need-vip class="btn-vip px-2.5 py-1 text-[10px]">👑 Requires VIP</button>`
                    : isEq
                      ? `<button type="button" data-unequip="${item.category}" class="btn-ghost border b-strong px-2.5 py-1 text-[11px]">Unequip</button>`
                      : isOwned
                        ? `<button type="button" data-equip="${item.id}" class="btn-accent px-3 py-1 text-[11px] font-semibold">Equip</button>`
                        : `<button type="button" data-buy="${item.id}" class="${coins >= item.price ? "btn-accent" : "btn-ghost border b-hair opacity-55"} px-3 py-1 text-[11px] font-semibold">Buy</button>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `, "max-w-4xl");

    document.getElementById("shop-daily-btn").onclick = async () => { if (await claimDailyBonus()) setTimeout(renderShop, 250); };
    document.getElementById("shop-vip-btn").onclick = () => openVipHubModal("overview");
    document.getElementById("shop-unequip-cat").onclick = async () => {
      await updateDoc(doc(db, "users", state.user.uid), { [`equippedCosmetics.${activeCat}`]: "" });
      showToast("Unequipped", "info");
      setTimeout(renderShop, 200);
    };
    document.querySelectorAll("[data-shop-tab]").forEach((b) => { b.onclick = () => { activeCat = b.dataset.shopTab; renderShop(); }; });
    document.querySelectorAll("[data-rf]").forEach((b) => { b.onclick = () => { rarityFilter = b.dataset.rf; renderShop(); }; });
    document.getElementById("shop-sort").onchange = (e) => { sortMode = e.target.value; renderShop(); };
    document.querySelectorAll("[data-need-vip]").forEach((b) => { b.onclick = () => openVipHubModal("overview"); });

    document.querySelectorAll("[data-buy]").forEach((b) => {
      b.onclick = async () => {
        const item = COSMETICS_CATALOG.find((c) => c.id === b.dataset.buy);
        if (!item) return;
        if (item.vipOnly && !isUserVip(state.profile)) return openVipHubModal("overview");
        if (Number(state.profile?.coins ?? 0) < item.price) {
          return showToast(`Need ${(item.price - Number(state.profile?.coins ?? 0)).toLocaleString()} more OmniCoins!`, "error");
        }
        try {
          await updateDoc(doc(db, "users", state.user.uid), {
            coins: increment(-item.price),
            ownedCosmetics: arrayUnion(item.id),
            [`equippedCosmetics.${item.category}`]: item.id
          });
          playSoundClip("coin");
          showToast(`✨ Unlocked & equipped ${item.name}!`, "success");
          const nextCount = (state.profile?.ownedCosmetics?.length || 0) + 1;
          await checkAndAwardAchievements({
            ownedCount: nextCount,
            mythicOwned: (item.rarity === "mythic" || item.rarity === "vip") ? 1 : undefined
          });
          setTimeout(renderShop, 250);
        } catch (err) { showToast(err.message, "error"); }
      };
    });

    document.querySelectorAll("[data-equip]").forEach((b) => {
      b.onclick = async () => {
        const item = COSMETICS_CATALOG.find((c) => c.id === b.dataset.equip);
        if (!item) return;
        await updateDoc(doc(db, "users", state.user.uid), { [`equippedCosmetics.${item.category}`]: item.id });
        showToast(`Equipped ${item.name}`, "success");
        setTimeout(renderShop, 200);
      };
    });

    document.querySelectorAll("[data-unequip]").forEach((b) => {
      b.onclick = async () => {
        await updateDoc(doc(db, "users", state.user.uid), { [`equippedCosmetics.${b.dataset.unequip}`]: "" });
        showToast("Unequipped");
        setTimeout(renderShop, 200);
      };
    });
  };
  renderShop();
}

/* -----------------------------------------------------------------------------
   16. VIP CLUB, MASSIVE-COIN VIP PURCHASE, VIP CUSTOMIZER, QUESTS & LUCKY SPIN
----------------------------------------------------------------------------- */
function openVipHubModal(initialTab = "overview") {
  let tab = initialTab;

  const renderVip = () => {
    const p = state.profile || {};
    const coins = Number(p.coins ?? 0);
    const vip = isUserVip(p);
    const isPermVip = p.isVip === true || state.isAdmin;
    const passDaysLeft = p.vipUntil > Date.now() ? Math.ceil((p.vipUntil - Date.now()) / 86400000) : 0;
    const progressPct = Math.min(100, Math.round((coins / VIP_PERMANENT_COST) * 100));
    const vc = p.vipConfig || { useCustomGradient: false, grad1: "#fde047", grad2: "#f59e0b", badgeLabel: "", badgeColor: "#fde047", chatGlow: true };
    const today = getTodayKey();
    const claimedToday = p.claimedQuests?.[today] || {};
    const lastSpin = Number(p.lastSpinAt) || 0;
    const spinCooldownMs = 43200000; // 12 hours
    const canSpin = Date.now() - lastSpin >= spinCooldownMs;
    const nextSpinHrs = Math.ceil((spinCooldownMs - (Date.now() - lastSpin)) / 3600000);
    const streak = Number(p.dailyStreak) || 0;
    const canClaimDaily = Date.now() - (Number(p.lastDailyClaim) || 0) >= 86400000;

    let body = "";
    if (tab === "overview") {
      body = `
        <div class="p-4 rad-md border space-y-3" style="background:linear-gradient(135deg, rgba(250,204,21,0.12), rgba(245,158,11,0.05)); border-color:rgba(250,204,21,0.45);">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="text-base font-extrabold" style="color:#fde047;">👑 OmniHub VIP Club</div>
              <div class="text-xs t-2 mt-0.5">${isPermVip ? "Permanent VIP Membership Active — All Perks Unlocked!" : passDaysLeft > 0 ? `7-Day VIP Pass Active (${passDaysLeft} day${passDaysLeft === 1 ? "" : "s"} remaining)` : "Unlock VIP with OmniCoins — zero real money required!"}</div>
            </div>
            <div class="px-3 py-1.5 rad-sm bg-0/70 border b-hair text-xs font-bold" style="color:#fbbf24;">🪙 ${coins.toLocaleString()}</div>
          </div>

          ${!isPermVip ? `
            <div class="space-y-1">
              <div class="flex justify-between text-[11px] t-2">
                <span>Progress to Permanent VIP (${VIP_PERMANENT_COST.toLocaleString()} 🪙)</span>
                <span class="font-bold" style="color:#fde047;">${progressPct}%</span>
              </div>
              <div class="h-2 w-full bg-0 rounded-full overflow-hidden border b-hair">
                <div class="h-full transition-all" style="width:${progressPct}%;background:linear-gradient(90deg,#f59e0b,#fde047);"></div>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div class="p-3 bg-0/65 border b-strong rad-md flex flex-col justify-between gap-2">
                <div>
                  <div class="text-xs font-bold t-1">⚡ 7-Day VIP Pass</div>
                  <div class="text-[11px] t-3 mt-0.5">Try all VIP perks, 2x coins, VIP themes & Soundboard for 7 days.</div>
                </div>
                <button id="buy-vip-7d" type="button" class="${coins >= VIP_PASS_7D_COST ? "btn-accent" : "btn-ghost border b-hair opacity-60"} w-full py-2 text-xs font-bold">
                  Unlock 7 Days — ${VIP_PASS_7D_COST.toLocaleString()} 🪙
                </button>
              </div>
              <div class="p-3 bg-0/65 border rad-md flex flex-col justify-between gap-2" style="border-color:rgba(250,204,21,0.6);">
                <div>
                  <div class="text-xs font-bold" style="color:#fde047;">👑 Permanent VIP Pass</div>
                  <div class="text-[11px] t-3 mt-0.5">Lifetime VIP status, exclusive Mythic/VIP Shop access & customizer forever.</div>
                </div>
                <button id="buy-vip-perm" type="button" class="${coins >= VIP_PERMANENT_COST ? "btn-vip" : "btn-ghost border b-hair opacity-60"} w-full py-2 text-xs font-bold">
                  Unlock Forever — ${VIP_PERMANENT_COST.toLocaleString()} 🪙
                </button>
              </div>
            </div>
          ` : ""}
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          ${[
            ["🪙 2x OmniCoin Multiplier", "Double coins on chats, posts, videos, achievements, quests & 500+ 🪙 daily bonus."],
            ["🎨 Custom Animated Gradient Name", "Design your own custom 2-color animated gradient display name."],
            ["🏷️ Custom VIP Chat Badge", "Create your own custom title badge (e.g. ⚡ FOUNDER) next to your name."],
            ["🏛️ 3 Exclusive VIP Themes", "Unlock Royal Gold, Cyber Velvet & Rose Luxe app-wide themes."],
            ["💎 VIP-Exclusive Cosmetics", "Access the rarest VIP Avatar Crowns, Diamond Dust, Sovereign Cards & Flairs."],
            ["⚡ Slowmode Bypass & Super Polls", "Bypass channel/global slowmode and create 8-option polls + /sparkle command."],
            ["🎛️ Voice Soundboard & VIP Harp", "Trigger live Web Audio Soundboard effects in Voice + exclusive VIP Harp alert."],
            ["🎁 0% Fee High-Limit Coin Gifting", "Gift up to 50,000 🪙 per transfer with zero transfer fee."]
          ].map(([h, d]) => `
            <div class="p-2.5 bg-2 border b-hair rad-sm">
              <div class="font-semibold t-1">${h}</div>
              <div class="text-[11px] t-3 mt-0.5">${d}</div>
            </div>
          `).join("")}
        </div>
      `;
    } else if (tab === "customizer") {
      body = !vip ? `
        <div class="p-6 text-center bg-2 border b-hair rad-md space-y-3">
          <div class="text-3xl">👑</div>
          <div class="text-sm font-bold t-1">VIP Customizer Locked</div>
          <p class="text-xs t-3 max-w-sm mx-auto">Unlock a 7-Day VIP Pass (6,000 🪙) or Permanent VIP (25,000 🪙) to customize your animated gradient name, custom badge, VIP theme, and chat spotlight.</p>
          <button id="vip-go-buy" class="btn-vip px-4 py-2 text-xs">View VIP Unlock Options</button>
        </div>
      ` : `
        <div class="space-y-4">
          <div class="p-3 bg-2 border b-strong rad-md space-y-2">
            <div class="text-[10px] font-bold uppercase tracking-wider t-3">Live VIP Identity Preview</div>
            <div id="vip-live-preview" class="px-3 py-2.5 rad-sm ${vc.chatGlow ? "flair-vip-royal" : "bg-1"} flex items-center gap-2.5">
              ${renderUserAvatarHtml(p, 36, 10, false, true)}
              <div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span id="vip-prev-name" class="text-sm font-extrabold ${vc.useCustomGradient ? "np-vip-custom" : ""}" style="${vc.useCustomGradient ? `background-image:linear-gradient(90deg,${escapeHtml(vc.grad1)},${escapeHtml(vc.grad2)},${escapeHtml(vc.grad1)});` : ""}">${escapeHtml(p.displayName || p.username)}</span>
                  <span id="vip-prev-badge" class="text-[9px] px-1.5 py-0.5 rounded font-extrabold border" style="background:rgba(250,204,21,0.16);border-color:${escapeHtml(vc.badgeColor || "#fde047")};color:${escapeHtml(vc.badgeColor || "#fde047")};">${escapeHtml(vc.badgeLabel || "👑 VIP")}</span>
                </div>
                <div class="text-xs t-2 mt-0.5">VIP perks looking clean across OmniHub!</div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3 bg-2 border b-hair rad-md space-y-2.5">
              <label class="flex items-center justify-between text-xs font-semibold t-1 cursor-pointer">
                <span>Custom Animated Gradient Name</span>
                <input id="vc-grad-on" type="checkbox" ${vc.useCustomGradient ? "checked" : ""} />
              </label>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block text-[10px] t-3 mb-1">Start Color</label>
                  <input id="vc-grad1" type="color" value="${escapeHtml(vc.grad1 || "#fde047")}" class="w-full h-8 bg-0 border b-hair rad-sm cursor-pointer" />
                </div>
                <div>
                  <label class="block text-[10px] t-3 mb-1">End Color</label>
                  <input id="vc-grad2" type="color" value="${escapeHtml(vc.grad2 || "#ec4899")}" class="w-full h-8 bg-0 border b-hair rad-sm cursor-pointer" />
                </div>
              </div>
            </div>

            <div class="p-3 bg-2 border b-hair rad-md space-y-2.5">
              <div class="text-xs font-semibold t-1">Custom VIP Chat Badge</div>
              <div class="flex gap-2">
                <input id="vc-badge-lbl" type="text" maxlength="14" value="${escapeHtml(vc.badgeLabel || "")}" placeholder="e.g. ⚡ ROYAL" class="flex-1 input-field px-2.5 py-1.5 text-xs" />
                <input id="vc-badge-col" type="color" value="${escapeHtml(vc.badgeColor || "#fde047")}" class="w-10 h-8 bg-0 border b-hair rad-sm cursor-pointer" />
              </div>
              <label class="flex items-center justify-between text-xs t-2 cursor-pointer pt-1">
                <span>Enable VIP Golden Chat Row Glow</span>
                <input id="vc-glow-on" type="checkbox" ${vc.chatGlow !== false ? "checked" : ""} />
              </label>
            </div>
          </div>

          <div class="p-3 bg-2 border b-hair rad-md space-y-2">
            <div class="text-xs font-semibold t-1">👑 Exclusive VIP App Themes</div>
            <div class="grid grid-cols-3 gap-2">
              ${THEMES.filter((x) => x.vipOnly).map((th) => {
                const active = (localStorage.getItem("omnihub_theme") || "obsidian") === th.id;
                return `<button type="button" data-vip-theme="${th.id}" class="p-2.5 rad-sm border text-xs font-semibold flex items-center gap-2 ${active ? "b-strong bg-3" : "b-hair bg-1"}"><span class="w-4 h-4 rounded-full border b-strong shrink-0" style="background:${th.bg};"></span><span class="truncate">${th.name}</span></button>`;
              }).join("")}
            </div>
          </div>

          <button id="vc-save-btn" class="w-full btn-vip py-2 text-xs">Save VIP Customization</button>
        </div>
      `;
    } else if (tab === "quests") {
      body = `
        <div class="space-y-4">
          <!-- Daily Streak & Lucky Vault Spin -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 bg-2 border b-hair rad-md space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold t-1">🔥 Daily Login Streak</span>
                <span class="text-[11px] font-bold" style="color:#fbbf24;">Day ${streak}/7</span>
              </div>
              <div class="grid grid-cols-7 gap-1">
                ${[1,2,3,4,5,6,7].map((d) => `<div class="py-1.5 text-center rad-sm text-[10px] font-bold border ${d <= streak ? "border-transparent text-black" : "b-hair bg-1 t-3"}" style="${d <= streak ? "background:#fbbf24;" : ""}">D${d}</div>`).join("")}
              </div>
              <button id="q-claim-daily" class="${canClaimDaily ? "btn-vip" : "btn-ghost border b-hair opacity-60"} w-full py-2 text-xs font-semibold">
                ${canClaimDaily ? `Claim Daily Bonus (+${vip ? 500 + streak * 100 : 100 + streak * 25} 🪙)` : "✓ Daily Bonus Claimed"}
              </button>
            </div>

            <div class="p-3.5 bg-2 border rad-md space-y-2.5" style="border-color:rgba(168,85,247,0.45);">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold t-1">🎰 Lucky Coin Vault</span>
                <span class="text-[10px] t-3">${vip ? "👑 2x VIP Payout!" : "Every 12 hours"}</span>
              </div>
              <div id="spin-result-box" class="py-2 px-3 bg-0 border b-hair rad-sm text-center text-xs font-bold" style="color:#fbbf24;">
                Win 150 🪙 up to 4,000 🪙${vip ? " (8,000 🪙 VIP!)" : ""}!
              </div>
              <button id="q-spin-btn" class="${canSpin ? "btn-accent" : "btn-ghost border b-hair opacity-60"} w-full py-2 text-xs font-semibold">
                ${canSpin ? "🎲 Spin Lucky Vault!" : `Cooldown: ~${nextSpinHrs}h left`}
              </button>
            </div>
          </div>

          <!-- Daily Bounties -->
          <div class="space-y-2">
            <div class="text-xs font-bold uppercase tracking-wider t-3">Daily Quests (${vip ? "👑 2x VIP Coin Rewards" : "Resets Daily"})</div>
            ${DAILY_QUESTS.map((q) => {
              const cur = getDailyProgress(q.stat);
              const done = cur >= q.target;
              const isClaimed = Boolean(claimedToday[q.id]);
              const rewardAmt = q.reward * (vip ? 2 : 1);
              return `
                <div class="p-3 bg-2 border b-hair rad-md flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="text-lg">${q.icon}</span>
                    <div class="min-w-0">
                      <div class="text-xs font-semibold t-1">${escapeHtml(q.title)}</div>
                      <div class="text-[11px] t-3">${escapeHtml(q.desc)} • <span class="font-semibold t-1">${Math.min(cur, q.target)}/${q.target}</span></div>
                    </div>
                  </div>
                  ${isClaimed
                    ? `<span class="text-[11px] font-semibold px-2.5 py-1 rad-sm bg-1 border b-hair" style="color:var(--success);">✓ Claimed</span>`
                    : `<button type="button" data-claim-q="${q.id}" class="${done ? "btn-vip" : "btn-ghost border b-hair opacity-55"} px-3 py-1.5 text-xs shrink-0">+${rewardAmt} 🪙</button>`}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
    }

    openModal("OmniHub VIP Club & Coin Vault", `
      <div class="space-y-4">
        <div class="flex items-center gap-1.5 border-b b-hair pb-2 overflow-x-auto">
          ${[["overview", "👑 VIP Pass & Perks"], ["customizer", "✨ VIP Customizer"], ["quests", "🎰 Quests & Lucky Spin"]].map(([id, lbl]) => `
            <button type="button" data-vtab="${id}" class="px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${tab === id ? "btn-vip" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>
        ${body}
      </div>
    `, "max-w-2xl");

    document.querySelectorAll("[data-vtab]").forEach((b) => { b.onclick = () => { tab = b.dataset.vtab; renderVip(); }; });
    if (document.getElementById("vip-go-buy")) document.getElementById("vip-go-buy").onclick = () => { tab = "overview"; renderVip(); };

    if (document.getElementById("buy-vip-7d")) {
      document.getElementById("buy-vip-7d").onclick = () => {
        if (coins < VIP_PASS_7D_COST) return showToast(`You need ${(VIP_PASS_7D_COST - coins).toLocaleString()} more OmniCoins!`, "error");
        openConfirmModal({
          title: "Unlock 7-Day VIP Pass",
          message: `Spend ${VIP_PASS_7D_COST.toLocaleString()} OmniCoins to activate OmniHub VIP for 7 days?`,
          confirmLabel: "Unlock VIP",
          onConfirm: async () => {
            const nextUntil = Math.max(Date.now(), Number(p.vipUntil) || 0) + 7 * 86400000;
            await updateDoc(doc(db, "users", state.user.uid), {
              coins: coins - VIP_PASS_7D_COST,
              vipUntil: nextUntil
            });
            playSoundClip("vip_harp");
            showToast("👑 7-Day OmniHub VIP Unlocked!", "success");
            await checkAndAwardAchievements({ vipUnlocked: 1 });
            setTimeout(renderVip, 250);
          }
        });
      };
    }

    if (document.getElementById("buy-vip-perm")) {
      document.getElementById("buy-vip-perm").onclick = () => {
        if (coins < VIP_PERMANENT_COST) return showToast(`You need ${(VIP_PERMANENT_COST - coins).toLocaleString()} more OmniCoins! Grind Quests & Lucky Spins!`, "error");
        openConfirmModal({
          title: "Unlock Permanent OmniHub VIP",
          message: `Spend ${VIP_PERMANENT_COST.toLocaleString()} OmniCoins to unlock Permanent VIP forever?`,
          confirmLabel: "Buy Permanent VIP",
          onConfirm: async () => {
            await updateDoc(doc(db, "users", state.user.uid), {
              coins: coins - VIP_PERMANENT_COST,
              isVip: true
            });
            playSoundClip("vip_harp");
            showToast("👑 Congratulations! Permanent OmniHub VIP Unlocked!", "success");
            await checkAndAwardAchievements({ vipUnlocked: 1 });
            setTimeout(renderVip, 250);
          }
        });
      };
    }

    if (document.getElementById("vc-save-btn")) {
      const updatePreview = () => {
        const gOn = document.getElementById("vc-grad-on").checked;
        const g1 = document.getElementById("vc-grad1").value;
        const g2 = document.getElementById("vc-grad2").value;
        const bLbl = document.getElementById("vc-badge-lbl").value.trim() || "👑 VIP";
        const bCol = document.getElementById("vc-badge-col").value;
        const glow = document.getElementById("vc-glow-on").checked;
        const pn = document.getElementById("vip-prev-name");
        const pb = document.getElementById("vip-prev-badge");
        const box = document.getElementById("vip-live-preview");
        pn.className = `text-sm font-extrabold ${gOn ? "np-vip-custom" : "t-1"}`;
        pn.setAttribute("style", gOn ? `background-image:linear-gradient(90deg,${g1},${g2},${g1});` : "");
        pb.textContent = bLbl;
        pb.style.borderColor = bCol;
        pb.style.color = bCol;
        box.className = `px-3 py-2.5 rad-sm ${glow ? "flair-vip-royal" : "bg-1"} flex items-center gap-2.5`;
      };
      ["vc-grad-on", "vc-grad1", "vc-grad2", "vc-badge-lbl", "vc-badge-col", "vc-glow-on"].forEach((id) => {
        document.getElementById(id).oninput = updatePreview;
        document.getElementById(id).onchange = updatePreview;
      });
      document.querySelectorAll("[data-vip-theme]").forEach((b) => {
        b.onclick = () => {
          localStorage.setItem("omnihub_theme", b.dataset.vipTheme);
          applyPreferences();
          renderVip();
          showToast("Applied VIP Theme!", "success");
        };
      });
      document.getElementById("vc-save-btn").onclick = async () => {
        const cfg = {
          useCustomGradient: document.getElementById("vc-grad-on").checked,
          grad1: document.getElementById("vc-grad1").value,
          grad2: document.getElementById("vc-grad2").value,
          badgeLabel: document.getElementById("vc-badge-lbl").value.trim().slice(0, 14),
          badgeColor: document.getElementById("vc-badge-col").value,
          chatGlow: document.getElementById("vc-glow-on").checked
        };
        await updateDoc(doc(db, "users", state.user.uid), { vipConfig: cfg });
        showToast("👑 VIP Identity saved!", "success");
      };
    }

    if (document.getElementById("q-claim-daily")) {
      document.getElementById("q-claim-daily").onclick = async () => {
        if (await claimDailyBonus()) setTimeout(renderVip, 250);
      };
    }

    if (document.getElementById("q-spin-btn")) {
      document.getElementById("q-spin-btn").onclick = async () => {
        if (!canSpin) return showToast(`Spin available again in ~${nextSpinHrs}h`, "info");
        const box = document.getElementById("spin-result-box");
        const btn = document.getElementById("q-spin-btn");
        btn.disabled = true;
        let ticks = 0;
        const anim = setInterval(() => {
          const r = SPIN_REWARDS[Math.floor(Math.random() * SPIN_REWARDS.length)];
          box.textContent = `🎰 Rolling... ${r.label}`;
          ticks++;
          if (ticks >= 12) {
            clearInterval(anim);
            const totalW = SPIN_REWARDS.reduce((s, x) => s + x.weight, 0);
            let roll = Math.random() * totalW;
            let prize = SPIN_REWARDS[0];
            for (const item of SPIN_REWARDS) {
              roll -= item.weight;
              if (roll <= 0) { prize = item; break; }
            }
            const payout = prize.coins * (vip ? 2 : 1);
            box.textContent = `🎉 Won +${payout.toLocaleString()} OmniCoins!`;
            playSoundClip("coin");
            updateDoc(doc(db, "users", state.user.uid), {
              coins: increment(payout),
              lastSpinAt: Date.now()
            }).then(() => {
              trackUserAction("spinsCount");
              showToast(`🎰 Lucky Vault Payout: +${payout.toLocaleString()} OmniCoins!`, "success");
              setTimeout(renderVip, 900);
            });
          }
        }, 70);
      };
    }

    document.querySelectorAll("[data-claim-q]").forEach((b) => {
      b.onclick = async () => {
        const q = DAILY_QUESTS.find((x) => x.id === b.dataset.claimQ);
        if (!q) return;
        const cur = getDailyProgress(q.stat);
        if (cur < q.target) return showToast(`Complete ${q.target - cur} more to claim!`, "info");
        const payout = q.reward * (vip ? 2 : 1);
        await updateDoc(doc(db, "users", state.user.uid), {
          coins: increment(payout),
          [`claimedQuests.${today}.${q.id}`]: true
        });
        playSoundClip("coin");
        showToast(`✅ Quest Complete! +${payout.toLocaleString()} OmniCoins!`, "success");
        setTimeout(renderVip, 250);
      };
    });
  };
  renderVip();
}

/* -----------------------------------------------------------------------------
   17. GLOBAL LEADERBOARD & SAVED BOOKMARKS
----------------------------------------------------------------------------- */
function openLeaderboardModal(initialTab = "coins") {
  let tab = initialTab;
  const renderLb = () => {
    const allUsers = Object.values(state.usersMap).filter((u) => !u.banned);
    let sorted = [...allUsers];
    if (tab === "coins") sorted.sort((a, b) => (Number(b.coins) || 0) - (Number(a.coins) || 0));
    else if (tab === "messages") sorted.sort((a, b) => (Number(b.stats?.messagesSent) || 0) - (Number(a.stats?.messagesSent) || 0));
    else if (tab === "achievements") sorted.sort((a, b) => (b.achievements?.length || 0) - (a.achievements?.length || 0));
    else if (tab === "vips") sorted = allUsers.filter((u) => isUserVip(u)).sort((a, b) => (Number(b.coins) || 0) - (Number(a.coins) || 0));

    openModal("OmniHub Global Leaderboard", `
      <div class="space-y-3">
        <div class="flex items-center gap-1.5 border-b b-hair pb-2 overflow-x-auto">
          ${[["coins", "🪙 Richest"], ["messages", "💬 Most Active"], ["achievements", "🏆 Achievements"], ["vips", "👑 VIP Hall"]].map(([id, lbl]) => `
            <button type="button" data-lbtab="${id}" class="px-3 py-1.5 text-xs font-medium whitespace-nowrap ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>
        <div class="space-y-1.5 max-h-[420px] overflow-y-auto">
          ${sorted.length === 0 ? `<div class="text-xs t-3 text-center py-10">No members ranked here yet.</div>` : sorted.slice(0, 25).map((u, idx) => {
            const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}`;
            const np = getNameplateAttrs(u);
            const metric = tab === "coins" ? `🪙 ${Number(u.coins ?? 0).toLocaleString()}`
              : tab === "messages" ? `${u.stats?.messagesSent || 0} msgs`
              : tab === "achievements" ? `🏆 ${(u.achievements || []).length}/${ACHIEVEMENTS.length}`
              : `👑 🪙 ${Number(u.coins ?? 0).toLocaleString()}`;
            return `
              <button type="button" data-lb-uid="${u.uid}" class="w-full flex items-center justify-between gap-2 p-2.5 bg-2 border b-hair rad-sm btn-ghost text-left">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-7 text-center text-xs font-extrabold t-2 shrink-0">${medal}</span>
                  ${renderUserAvatarHtml(u, 32, 9, true, u.uid === state.user.uid)}
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="text-xs font-semibold truncate ${np.cls}" style="${np.style}">${escapeHtml(u.displayName || u.username)}</span>
                      ${renderUserInlineBadges(u)}
                    </div>
                    <div class="text-[10px] t-3">@${escapeHtml(u.username || "")}</div>
                  </div>
                </div>
                <span class="text-xs font-bold shrink-0" style="color:${tab === "coins" || tab === "vips" ? "#fbbf24" : "var(--text-1)"};">${metric}</span>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `, "max-w-lg");

    document.querySelectorAll("[data-lbtab]").forEach((b) => { b.onclick = () => { tab = b.dataset.lbtab; renderLb(); }; });
    document.querySelectorAll("[data-lb-uid]").forEach((b) => { b.onclick = () => openProfilePopover(b.dataset.lbUid); });
  };
  renderLb();
}

function openBookmarksModal() {
  const bms = Array.isArray(state.profile?.bookmarks) ? state.profile.bookmarks : [];
  openModal(`Saved Bookmarks (${bms.length})`, `
    <div class="space-y-2 max-h-[420px] overflow-y-auto">
      ${bms.length === 0 ? `<div class="text-xs t-3 text-center py-10">No saved messages yet. Hover any message in chat and click the bookmark icon!</div>` : bms.map((b) => `
        <div class="p-3 bg-2 border b-hair rad-sm space-y-1">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-semibold t-1">${escapeHtml(b.authorName)} <span class="t-3 font-normal">in ${escapeHtml(b.context || "Chat")}</span></span>
            <button type="button" data-rm-bm="${escapeHtml(b.id)}" class="btn-ghost px-1.5 py-0.5 text-[10px]" style="color:var(--danger);">Remove</button>
          </div>
          <div class="text-xs t-2 break-words">${renderMarkdown(b.text || "")}</div>
        </div>
      `).join("")}
    </div>
  `);
  document.querySelectorAll("[data-rm-bm]").forEach((btn) => {
    btn.onclick = async () => {
      const next = bms.filter((x) => x.id !== btn.dataset.rmBm);
      await updateDoc(doc(db, "users", state.user.uid), { bookmarks: next });
      showToast("Bookmark removed");
      setTimeout(openBookmarksModal, 200);
    };
  });
}
/* -----------------------------------------------------------------------------
   18. SETTINGS MODAL (PROFILE, CROSS-OS NOTIFICATIONS, APPEARANCE, MEDIA)
----------------------------------------------------------------------------- */
function openSettingsModal(initialTab = "account") {
  let tab = initialTab;

  const renderSettings = () => {
    const p = state.profile || {};
    const vip = isUserVip(p);
    const info = detectPlatformInfo();
    const prefs = getNotifPrefs();
    const perm = info.hasNotificationApi ? Notification.permission : "unsupported";
    const swReady = Boolean(state.swRegistration || (navigator.serviceWorker && navigator.serviceWorker.controller));

    let body = "";
    if (tab === "account") {
      body = `
        <div class="space-y-4">
          <div class="p-3.5 bg-2 border b-hair rad-md flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              ${renderUserAvatarHtml(p, 48, 12, true, true)}
              <div class="min-w-0">
                <div class="text-sm font-bold t-1 truncate">${escapeHtml(p.displayName || p.username)}</div>
                <div class="text-xs t-3 truncate">@${escapeHtml(p.username || "")} • ${escapeHtml(p.email || "")}</div>
                <div class="text-[11px] font-semibold mt-0.5" style="color:${vip ? "#fde047" : "var(--text-3)"};">
                  ${vip ? "👑 OmniHub VIP Active" : `Standard Member • 🪙 ${Number(p.coins ?? 0).toLocaleString()} / 25,000 for VIP`}
                </div>
              </div>
            </div>
            <button id="set-go-vip" class="btn-vip px-3 py-1.5 text-xs shrink-0">👑 VIP Club</button>
          </div>
          <div class="p-3.5 bg-2 border b-hair rad-md flex items-center justify-between gap-2">
            <div>
              <div class="text-xs font-semibold t-1">Sign Out</div>
              <div class="text-[11px] t-3">Log out of OmniHub on this device.</div>
            </div>
            <button id="set-signout" class="btn-danger px-3.5 py-1.5 text-xs font-semibold">${escapeHtml(t("sign_out"))}</button>
          </div>
        </div>
      `;
    } else if (tab === "profile") {
      body = `
        <div class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium t-2 mb-1">Display Name</label>
              <input id="sp-dn" type="text" value="${escapeHtml(p.displayName || "")}" class="w-full input-field px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-medium t-2 mb-1">Username</label>
              <input id="sp-un" type="text" value="${escapeHtml(p.username || "")}" class="w-full input-field px-3 py-2 text-sm" />
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium t-2 mb-1">Avatar URL or Upload</label>
              <div class="flex gap-1.5">
                <input id="sp-av" type="url" value="${escapeHtml(p.avatarUrl || "")}" placeholder="https://..." class="flex-1 input-field px-2.5 py-1.5 text-xs" />
                <label class="btn-ghost border b-hair px-2.5 py-1.5 text-xs cursor-pointer shrink-0">Up<input id="sp-av-file" type="file" accept="image/*" class="hidden" /></label>
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium t-2 mb-1">Banner URL or Upload</label>
              <div class="flex gap-1.5">
                <input id="sp-bn" type="url" value="${escapeHtml(p.bannerUrl || "")}" placeholder="https://..." class="flex-1 input-field px-2.5 py-1.5 text-xs" />
                <label class="btn-ghost border b-hair px-2.5 py-1.5 text-xs cursor-pointer shrink-0">Up<input id="sp-bn-file" type="file" accept="image/*" class="hidden" /></label>
              </div>
            </div>
          </div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Banner Color</label>
            <input id="sp-bc" type="color" value="${escapeHtml(p.bannerColor || "#5865f2")}" class="w-16 h-8 bg-0 border b-hair rad-sm cursor-pointer" />
          </div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Custom Status</label>
            <input id="sp-cs" type="text" value="${escapeHtml(p.customStatus || "")}" placeholder="What are you up to?" class="w-full input-field px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Bio</label>
            <textarea id="sp-bio" rows="3" class="w-full input-field px-3 py-2 text-xs resize-none">${escapeHtml(p.bio || "")}</textarea>
          </div>
          <button id="sp-save" class="w-full btn-accent py-2 text-xs font-semibold">${escapeHtml(t("save_changes"))}</button>
        </div>
      `;
    } else if (tab === "notifications") {
      body = `
        <div class="space-y-4">
          <!-- Cross-OS Live Diagnostics -->
          <div class="p-3.5 bg-2 border b-strong rad-md space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div class="text-xs font-bold t-1">🔔 Cross-OS Background Notification Status</div>
              <span class="text-[10px] px-2 py-0.5 rad-sm font-bold" style="background:${perm === "granted" ? "rgba(35,165,90,0.2)" : "rgba(240,178,50,0.2)"};color:${perm === "granted" ? "var(--success)" : "var(--warning)"};">
                ${escapeHtml(info.osName)} • ${perm.toUpperCase()}
              </span>
            </div>
            <div class="grid grid-cols-3 gap-2 text-[11px]">
              <div class="p-2 bg-1 border b-hair rad-sm"><div class="t-3">Service Worker</div><div class="font-semibold ${swReady ? "" : "t-3"}" style="${swReady ? "color:var(--success);" : ""}">${swReady ? "Active" : "Fallback"}</div></div>
              <div class="p-2 bg-1 border b-hair rad-sm"><div class="t-3">PWA App Mode</div><div class="font-semibold t-1">${info.isStandalone ? "Installed" : "Browser Tab"}</div></div>
              <div class="p-2 bg-1 border b-hair rad-sm"><div class="t-3">OS Dock Badge</div><div class="font-semibold t-1">${info.hasBadge ? "Supported" : "Tab Title"}</div></div>
            </div>
            ${info.isIOS && !info.isStandalone ? `
              <div class="p-2.5 rad-sm text-xs border" style="background:rgba(240,178,50,0.12);border-color:rgba(240,178,50,0.45);color:var(--text-1);">
                <strong>iOS / iPadOS Setup:</strong> Safari requires installing OmniHub as a Home Screen App for native OS background alerts. Tap the <strong>Share</strong> icon → <strong>Add to Home Screen</strong>, open OmniHub from your Home Screen, then tap <strong>Enable OS Notifications</strong> below.
              </div>
            ` : info.isMac ? `
              <div class="text-[11px] t-3">macOS tip: Ensure notifications are enabled for your browser in <strong>System Settings → Notifications</strong> and Focus/DND is off.</div>
            ` : info.isWin ? `
              <div class="text-[11px] t-3">Windows tip: Ensure your browser is allowed in <strong>Settings → System → Notifications</strong> and Focus Assist is off.</div>
            ` : ""}
            <div class="flex flex-wrap gap-2 pt-1">
              <button id="notif-req-btn" type="button" class="btn-accent px-3.5 py-1.5 text-xs font-semibold">
                ${perm === "granted" ? "✓ Permission Granted" : "Enable OS Notifications"}
              </button>
              <button id="notif-test-btn" type="button" class="btn-ghost border b-strong px-3.5 py-1.5 text-xs font-semibold">
                Send Test Notification
              </button>
            </div>
          </div>

          <!-- Category Toggles & Sound Preset -->
          <div class="p-3.5 bg-2 border b-hair rad-md space-y-2.5 text-xs">
            <div class="font-semibold t-1">Notification Triggers</div>
            ${[
              ["dms", "Direct Messages (DMs)"],
              ["channels", "Server Channel Messages"],
              ["friends", "Incoming Friend Requests"],
              ["gifts", "OmniCoin Gifts Received"],
              ["alwaysShow", "Show OS banner even when OmniHub tab is focused"]
            ].map(([k, lbl]) => `
              <label class="flex items-center justify-between py-1 cursor-pointer">
                <span class="t-2">${lbl}</span>
                <input type="checkbox" data-npref="${k}" ${prefs[k] ? "checked" : ""} />
              </label>
            `).join("")}

            <div class="pt-2 border-t b-hair flex items-center justify-between gap-2">
              <span class="t-2 font-medium">Alert Sound Chime</span>
              <div class="flex items-center gap-1.5">
                <select id="notif-sound-sel" class="input-field px-2.5 py-1 text-xs">
                  <option value="chime" ${prefs.sound === "chime" ? "selected" : ""}>Default Chime</option>
                  <option value="crystal" ${prefs.sound === "crystal" ? "selected" : ""}>Crystal Bell</option>
                  <option value="retro" ${prefs.sound === "retro" ? "selected" : ""}>Retro Ping</option>
                  <option value="vip_harp" ${prefs.sound === "vip_harp" ? "selected" : ""} ${!vip ? "disabled" : ""}>👑 VIP Celestial Harp ${vip ? "" : "(VIP)"}</option>
                  <option value="silent" ${prefs.sound === "silent" ? "selected" : ""}>Silent</option>
                </select>
                <button id="notif-sound-test" type="button" class="btn-ghost border b-hair px-2 py-1 text-xs">▶</button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "achievements") {
      const earned = new Set(p.achievements || []);
      body = `
        <div class="space-y-2 max-h-[420px] overflow-y-auto">
          ${ACHIEVEMENTS.map((a) => {
            const done = earned.has(a.id);
            const cur = getUserStatValue(p, a.stat);
            return `
              <div class="p-3 bg-2 border rad-md flex items-center justify-between gap-3 ${done ? "b-strong" : "b-hair opacity-75"}">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="text-xl">${a.icon}</span>
                  <div class="min-w-0">
                    <div class="text-xs font-bold t-1">${escapeHtml(a.title)}</div>
                    <div class="text-[11px] t-3">${escapeHtml(a.desc)} (${Math.min(cur, a.target)}/${a.target})</div>
                  </div>
                </div>
                <span class="text-xs font-bold shrink-0" style="color:${done ? "var(--success)" : "#fbbf24"};">
                  ${done ? "✓ Unlocked" : `+${a.reward * (vip ? 2 : 1)} 🪙`}
                </span>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else if (tab === "appearance") {
      const curTh = localStorage.getItem("omnihub_theme") || "obsidian";
      const curAc = localStorage.getItem("omnihub_accent") || "#5865f2";
      const curDen = localStorage.getItem("omnihub_density") || "cozy";
      const curRad = localStorage.getItem("omnihub_radius") || "standard";
      const curFs = localStorage.getItem("omnihub_fontsize") || "14.5px";
      body = `
        <div class="space-y-4">
          <div>
            <div class="text-xs font-semibold t-1 mb-2">${escapeHtml(t("theme"))}</div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              ${THEMES.map((th) => {
                const locked = th.vipOnly && !vip;
                return `
                  <button type="button" data-ap-th="${th.id}" class="p-2.5 rad-sm border text-xs font-medium flex items-center gap-2 ${curTh === th.id ? "b-strong bg-3" : "b-hair bg-2"} ${locked ? "opacity-60" : ""}">
                    <span class="w-4 h-4 rounded-full border b-strong shrink-0" style="background:${th.bg};"></span>
                    <span class="truncate">${th.vipOnly ? "👑 " : ""}${escapeHtml(th.name)}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
          <div>
            <div class="text-xs font-semibold t-1 mb-2">${escapeHtml(t("accent_color"))}</div>
            <div class="flex items-center gap-2 flex-wrap">
              ${ACCENT_PRESETS.map((c) => `<button type="button" data-ap-ac="${c}" class="w-7 h-7 rounded-full border-2" style="background:${c};border-color:${curAc === c ? "#fff" : "transparent"};"></button>`).join("")}
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium t-2 mb-1">${escapeHtml(t("density"))}</label>
              <select id="ap-den" class="w-full input-field px-2.5 py-1.5 text-xs">
                <option value="cozy" ${curDen === "cozy" ? "selected" : ""}>${escapeHtml(t("cozy"))}</option>
                <option value="compact" ${curDen === "compact" ? "selected" : ""}>${escapeHtml(t("compact"))}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium t-2 mb-1">${escapeHtml(t("radius"))}</label>
              <select id="ap-rad" class="w-full input-field px-2.5 py-1.5 text-xs">
                <option value="sharp" ${curRad === "sharp" ? "selected" : ""}>${escapeHtml(t("sharp"))}</option>
                <option value="standard" ${curRad === "standard" ? "selected" : ""}>${escapeHtml(t("standard"))}</option>
                <option value="rounded" ${curRad === "rounded" ? "selected" : ""}>${escapeHtml(t("rounded"))}</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-medium t-2 mb-1">${escapeHtml(t("font_size"))}</label>
              <select id="ap-fs" class="w-full input-field px-2.5 py-1.5 text-xs">
                <option value="13px" ${curFs === "13px" ? "selected" : ""}>Small (13px)</option>
                <option value="14.5px" ${curFs === "14.5px" ? "selected" : ""}>Default (14.5px)</option>
                <option value="16px" ${curFs === "16px" ? "selected" : ""}>Large (16px)</option>
              </select>
            </div>
          </div>
        </div>
      `;
    } else if (tab === "language") {
      body = `
        <div class="space-y-3">
          <label class="block text-xs font-medium t-2">${escapeHtml(t("language"))}</label>
          <select id="set-lang-sel" class="w-full input-field px-3 py-2 text-sm">
            ${[["en","English"],["zh-TW","繁體中文"],["zh-CN","简体中文"],["ja","日本語"],["ko","한국어"],["es","Español"]].map(([k,l]) => `<option value="${k}" ${currentLang === k ? "selected" : ""}>${l}</option>`).join("")}
          </select>
        </div>
      `;
    } else if (tab === "media") {
      body = `
        <div class="space-y-3">
          <p class="text-xs t-3">Optional: Configure your own Cloudinary Unsigned Preset to enable large video file uploads directly from this browser. Images work automatically even without Cloudinary.</p>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Cloudinary Cloud Name</label>
            <input id="sm-cn" type="text" value="${escapeHtml(localStorage.getItem("omnihub_cloud_name") || "")}" placeholder="e.g. demo" class="w-full input-field px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Unsigned Upload Preset</label>
            <input id="sm-pr" type="text" value="${escapeHtml(localStorage.getItem("omnihub_upload_preset") || "")}" placeholder="e.g. omnihub_unsigned" class="w-full input-field px-3 py-2 text-xs" />
          </div>
          <button id="sm-save" class="btn-accent px-4 py-2 text-xs font-semibold">Save Media Config</button>
        </div>
      `;
    }

    openModal(t("settings"), `
      <div class="space-y-4">
        <div class="flex items-center gap-1.5 border-b b-hair pb-2 overflow-x-auto">
          ${[
            ["account", "Account"],
            ["profile", "Profile"],
            ["notifications", "🔔 Notifications"],
            ["achievements", "🏆 Achievements"],
            ["appearance", "Appearance"],
            ["language", "Language"],
            ["media", "Media"]
          ].map(([id, lbl]) => `
            <button type="button" data-stab="${id}" class="px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>
        ${body}
      </div>
    `, "max-w-2xl");

    document.querySelectorAll("[data-stab]").forEach((b) => { b.onclick = () => { tab = b.dataset.stab; renderSettings(); }; });
    if (document.getElementById("set-go-vip")) document.getElementById("set-go-vip").onclick = () => openVipHubModal("overview");
    if (document.getElementById("set-signout")) document.getElementById("set-signout").onclick = () => { closeModal(); signOut(auth); };

    if (tab === "profile") {
      document.getElementById("sp-av-file").onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { const r = await uploadMedia(f); document.getElementById("sp-av").value = r.url; showToast("Avatar ready — click Save", "success"); }
        catch (err) { showToast(err.message, "error"); }
      };
      document.getElementById("sp-bn-file").onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        try { const r = await uploadMedia(f); document.getElementById("sp-bn").value = r.url; showToast("Banner ready — click Save", "success"); }
        catch (err) { showToast(err.message, "error"); }
      };
      document.getElementById("sp-save").onclick = async () => {
        const dn = document.getElementById("sp-dn").value.trim() || p.displayName;
        const un = (document.getElementById("sp-un").value.trim() || p.username).toLowerCase().replace(/[^a-z0-9_]/g, "");
        await updateDoc(doc(db, "users", state.user.uid), {
          displayName: dn,
          username: un || "user",
          avatarUrl: document.getElementById("sp-av").value.trim(),
          bannerUrl: document.getElementById("sp-bn").value.trim(),
          bannerColor: document.getElementById("sp-bc").value,
          customStatus: document.getElementById("sp-cs").value.trim(),
          bio: document.getElementById("sp-bio").value.trim()
        });
        showToast("Profile updated!", "success");
      };
    } else if (tab === "notifications") {
      document.getElementById("notif-req-btn").onclick = async () => {
        const res = await requestCrossOsNotificationPermission();
        if (res === "granted") showToast(`Background notifications active on ${info.osName}!`, "success");
        renderSettings();
      };
      document.getElementById("notif-test-btn").onclick = async () => {
        await triggerBackgroundNotification({
          title: `OmniHub Test (${info.osName})`,
          body: "Cross-OS Service Worker notification & alert chime verified!",
          force: true
        });
        showToast("Test notification dispatched!", "success");
      };
      document.querySelectorAll("[data-npref]").forEach((cb) => {
        cb.onchange = () => { saveNotifPrefs({ [cb.dataset.npref]: cb.checked }); showToast("Notification preference saved"); };
      });
      document.getElementById("notif-sound-sel").onchange = (e) => {
        saveNotifPrefs({ sound: e.target.value });
        playSoundClip(e.target.value);
      };
      document.getElementById("notif-sound-test").onclick = () => playSoundClip(document.getElementById("notif-sound-sel").value);
    } else if (tab === "appearance") {
      document.querySelectorAll("[data-ap-th]").forEach((b) => {
        b.onclick = () => {
          const th = THEMES.find((x) => x.id === b.dataset.apTh);
          if (th?.vipOnly && !vip) return openVipHubModal("overview");
          localStorage.setItem("omnihub_theme", b.dataset.apTh);
          applyPreferences();
          renderSettings();
        };
      });
      document.querySelectorAll("[data-ap-ac]").forEach((b) => {
        b.onclick = () => { localStorage.setItem("omnihub_accent", b.dataset.apAc); applyPreferences(); renderSettings(); };
      });
      document.getElementById("ap-den").onchange = (e) => { localStorage.setItem("omnihub_density", e.target.value); applyPreferences(); };
      document.getElementById("ap-rad").onchange = (e) => { localStorage.setItem("omnihub_radius", e.target.value); applyPreferences(); };
      document.getElementById("ap-fs").onchange = (e) => { localStorage.setItem("omnihub_fontsize", e.target.value); applyPreferences(); };
    } else if (tab === "language") {
      document.getElementById("set-lang-sel").onchange = (e) => {
        currentLang = e.target.value;
        localStorage.setItem("omnihub_lang", currentLang);
        applyTranslations();
        renderSidebar();
        showToast("Language updated", "success");
      };
    } else if (tab === "media") {
      document.getElementById("sm-save").onclick = () => {
        localStorage.setItem("omnihub_cloud_name", document.getElementById("sm-cn").value.trim());
        localStorage.setItem("omnihub_upload_preset", document.getElementById("sm-pr").value.trim());
        showToast("Media configuration saved", "success");
      };
    }
  };
  renderSettings();
}

/* -----------------------------------------------------------------------------
   19. DEVELOPER ADMIN PANEL
----------------------------------------------------------------------------- */
function openAdminModal() {
  if (!state.isAdmin) return showToast("Admin access required", "error");
  let userSearch = "";

  const renderAdmin = () => {
    const allUsers = Object.values(state.usersMap);
    const filteredUsers = userSearch
      ? allUsers.filter((u) => (u.displayName || "").toLowerCase().includes(userSearch) || (u.username || "").toLowerCase().includes(userSearch) || (u.email || "").toLowerCase().includes(userSearch))
      : allUsers;

    let body = "";
    if (state.adminTab === "overview") {
      const ps = state.platformSettings;
      body = `
        <div class="space-y-4">
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div class="p-3 bg-2 border b-hair rad-sm"><div class="text-base font-bold t-1">${allUsers.length}</div><div class="text-[10px] t-3">Users</div></div>
            <div class="p-3 bg-2 border b-hair rad-sm"><div class="text-base font-bold" style="color:#fde047;">${allUsers.filter((u) => isUserVip(u)).length}</div><div class="text-[10px] t-3">VIPs</div></div>
            <div class="p-3 bg-2 border b-hair rad-sm"><div class="text-base font-bold t-1">${state.servers.length}</div><div class="text-[10px] t-3">My Servers</div></div>
            <div class="p-3 bg-2 border b-hair rad-sm"><div class="text-base font-bold t-1">${state.posts.length + state.videos.length}</div><div class="text-[10px] t-3">Posts/Videos</div></div>
          </div>

          <div class="p-3.5 bg-2 border b-hair rad-md space-y-2.5">
            <div class="text-xs font-bold t-1">Global Announcement Banner</div>
            <div class="flex gap-2">
              <input id="adm-ann-inp" type="text" value="${escapeHtml(state.announcement)}" placeholder="Broadcast a message to all users..." class="flex-1 input-field px-3 py-1.5 text-xs" />
              <button id="adm-ann-save" class="btn-accent px-3 py-1.5 text-xs font-semibold">Broadcast</button>
              <button id="adm-ann-clr" class="btn-ghost border b-hair px-2.5 py-1.5 text-xs">Clear</button>
            </div>
          </div>

          <div class="p-3.5 bg-2 border b-hair rad-md space-y-2.5 text-xs">
            <div class="font-bold t-1">Platform Governance</div>
            <label class="flex items-center justify-between cursor-pointer"><span class="t-2">Maintenance Mode (locks non-admins)</span><input id="adm-maint" type="checkbox" ${ps.maintenanceMode ? "checked" : ""} /></label>
            <label class="flex items-center justify-between cursor-pointer"><span class="t-2">Allow New Registrations</span><input id="adm-reg" type="checkbox" ${ps.allowRegistrations ? "checked" : ""} /></label>
            <label class="flex items-center justify-between cursor-pointer"><span class="t-2">Allow Video Uploads</span><input id="adm-vid" type="checkbox" ${ps.allowVideoUploads ? "checked" : ""} /></label>
            <div class="flex items-center justify-between gap-2 pt-1">
              <span class="t-2">Global Slowmode (seconds, VIP bypasses)</span>
              <input id="adm-slow" type="number" min="0" max="120" value="${ps.slowmodeSeconds || 0}" class="w-20 input-field px-2 py-1 text-xs" />
            </div>
            <button id="adm-gov-save" class="btn-accent px-4 py-1.5 text-xs font-semibold">Save Platform Settings</button>
          </div>
        </div>
      `;
    } else if (state.adminTab === "users") {
      body = `
        <div class="space-y-3">
          <input id="adm-user-search" type="text" value="${escapeHtml(userSearch)}" placeholder="Search users by name, @username, or email..." class="w-full input-field px-3 py-2 text-xs" />
          <div class="space-y-2 max-h-[380px] overflow-y-auto">
            ${filteredUsers.map((u) => `
              <div class="p-3 bg-2 border b-hair rad-md flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <img src="${getAvatar(u)}" class="w-8 h-8 rounded-full object-cover shrink-0" />
                  <div class="min-w-0">
                    <div class="text-xs font-bold t-1 truncate">${escapeHtml(u.displayName || u.username)} ${u.isVip ? "👑" : ""} ${u.banned ? "🚫" : ""} ${u.muted ? "🔇" : ""}</div>
                    <div class="text-[10px] t-3 truncate">${escapeHtml(u.email || "")} • 🪙 ${Number(u.coins ?? 0).toLocaleString()}</div>
                  </div>
                </div>
                <div class="flex items-center flex-wrap gap-1">
                  <button data-adm-coins="${u.uid}:1000" class="btn-ghost border b-hair px-2 py-1 text-[10px]" style="color:#fbbf24;">+1k 🪙</button>
                  <button data-adm-coins="${u.uid}:10000" class="btn-ghost border b-hair px-2 py-1 text-[10px]" style="color:#fbbf24;">+10k 🪙</button>
                  <button data-adm-coins="${u.uid}:25000" class="btn-ghost border b-hair px-2 py-1 text-[10px]" style="color:#fde047;">+25k 🪙</button>
                  <button data-adm-vip="${u.uid}" class="btn-ghost border b-hair px-2 py-1 text-[10px]" style="color:#fde047;">${u.isVip ? "Revoke VIP" : "Grant VIP"}</button>
                  <button data-adm-mute="${u.uid}" class="btn-ghost border b-hair px-2 py-1 text-[10px]">${u.muted ? "Unmute" : "Mute"}</button>
                  <button data-adm-ban="${u.uid}" class="btn-ghost border b-hair px-2 py-1 text-[10px]" style="color:var(--danger);">${u.banned ? "Unban" : "Ban"}</button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    } else if (state.adminTab === "media") {
      body = `
        <div class="space-y-3">
          <div class="text-xs t-3">Global Cloudinary credentials stored in Firestore (<code>settings/media</code>) for all users.</div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Global Cloud Name</label>
            <input id="adm-cn" type="text" value="${escapeHtml(state.mediaSettings.cloudName || "")}" class="w-full input-field px-3 py-2 text-xs" />
          </div>
          <div>
            <label class="block text-xs font-medium t-2 mb-1">Global Unsigned Preset</label>
            <input id="adm-pr" type="text" value="${escapeHtml(state.mediaSettings.uploadPreset || "")}" class="w-full input-field px-3 py-2 text-xs" />
          </div>
          <button id="adm-media-save" class="btn-accent px-4 py-2 text-xs font-semibold">Save Global Cloudinary</button>
        </div>
      `;
    }

    openModal("🛡️ Developer Admin Panel", `
      <div class="space-y-4">
        <div class="flex items-center gap-1.5 border-b b-hair pb-2">
          ${[["overview", "Overview & Governance"], ["users", "Users & Coins/VIP"], ["media", "Global Media"]].map(([id, lbl]) => `
            <button type="button" data-atab="${id}" class="px-3 py-1.5 text-xs font-medium ${state.adminTab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>
          `).join("")}
        </div>
        ${body}
      </div>
    `, "max-w-3xl");

    document.querySelectorAll("[data-atab]").forEach((b) => { b.onclick = () => { state.adminTab = b.dataset.atab; renderAdmin(); }; });

    if (state.adminTab === "overview") {
      document.getElementById("adm-ann-save").onclick = async () => {
        await setDoc(doc(db, "settings", "announcement"), { text: document.getElementById("adm-ann-inp").value.trim(), updatedAt: serverTimestamp() });
        showToast("Announcement broadcast!", "success");
      };
      document.getElementById("adm-ann-clr").onclick = async () => {
        await setDoc(doc(db, "settings", "announcement"), { text: "", updatedAt: serverTimestamp() });
        showToast("Announcement cleared");
      };
      document.getElementById("adm-gov-save").onclick = async () => {
        await setDoc(doc(db, "settings", "platform"), {
          maintenanceMode: document.getElementById("adm-maint").checked,
          allowRegistrations: document.getElementById("adm-reg").checked,
          allowVideoUploads: document.getElementById("adm-vid").checked,
          slowmodeSeconds: Math.max(0, Number(document.getElementById("adm-slow").value) || 0)
        }, { merge: true });
        showToast("Platform settings saved!", "success");
      };
    } else if (state.adminTab === "users") {
      document.getElementById("adm-user-search").oninput = (e) => { userSearch = e.target.value.trim().toLowerCase(); renderAdmin(); };
      document.querySelectorAll("[data-adm-coins]").forEach((b) => {
        b.onclick = async () => {
          const [uid, amtStr] = b.dataset.admCoins.split(":");
          const amt = Number(amtStr);
          await updateDoc(doc(db, "users", uid), { coins: increment(amt) });
          showToast(`Granted +${amt.toLocaleString()} OmniCoins!`, "success");
          setTimeout(renderAdmin, 250);
        };
      });
      document.querySelectorAll("[data-adm-vip]").forEach((b) => {
        b.onclick = async () => {
          const u = state.usersMap[b.dataset.admVip];
          if (!u) return;
          await updateDoc(doc(db, "users", u.uid), { isVip: !u.isVip });
          showToast(`${u.displayName} VIP ${!u.isVip ? "granted" : "revoked"}`, "success");
          setTimeout(renderAdmin, 250);
        };
      });
      document.querySelectorAll("[data-adm-mute]").forEach((b) => {
        b.onclick = async () => {
          const u = state.usersMap[b.dataset.admMute];
          if (!u) return;
          await updateDoc(doc(db, "users", u.uid), { muted: !u.muted });
          setTimeout(renderAdmin, 250);
        };
      });
      document.querySelectorAll("[data-adm-ban]").forEach((b) => {
        b.onclick = async () => {
          const u = state.usersMap[b.dataset.admBan];
          if (!u) return;
          await updateDoc(doc(db, "users", u.uid), { banned: !u.banned });
          setTimeout(renderAdmin, 250);
        };
      });
    } else if (state.adminTab === "media") {
      document.getElementById("adm-media-save").onclick = async () => {
        await setDoc(doc(db, "settings", "media"), {
          cloudName: document.getElementById("adm-cn").value.trim(),
          uploadPreset: document.getElementById("adm-pr").value.trim()
        });
        showToast("Global media config saved!", "success");
      };
    }
  };
  renderAdmin();
}

/* -----------------------------------------------------------------------------
   20. SERVER TOOLS, VOICE (+ VIP SOUNDBOARD), FORUMS, QUICK SWITCHER & BINDINGS
----------------------------------------------------------------------------- */
async function logServerAudit(serverId, action) {
  try {
    await updateDoc(doc(db, "servers", serverId), {
      auditLog: arrayUnion({
        actorName: state.profile?.displayName || "Member",
        action,
        at: Date.now()
      })
    });
  } catch {}
}

function openQuickSwitcherModal() {
  openModal("Quick Switcher (Ctrl+K)", `
    <div class="space-y-3">
      <input id="qs-input" type="text" placeholder="Jump to a DM, friend, server, or channel..." class="w-full input-field px-3 py-2 text-sm" autofocus />
      <div id="qs-list" class="space-y-1 max-h-72 overflow-y-auto"></div>
    </div>
  `);
  const inp = document.getElementById("qs-input");
  const draw = (q = "") => {
    const ql = q.trim().toLowerCase();
    const items = [];
    state.servers.forEach((s) => {
      if (!ql || (s.name || "").toLowerCase().includes(ql)) items.push({ type: "server", id: s.id, label: s.name, sub: "Server" });
    });
    Object.values(state.usersMap).forEach((u) => {
      if (u.uid !== state.user.uid && (!ql || (u.displayName || "").toLowerCase().includes(ql) || (u.username || "").toLowerCase().includes(ql))) {
        items.push({ type: "user", id: u.uid, label: u.displayName || u.username, sub: `@${u.username} • DM` });
      }
    });
    const list = document.getElementById("qs-list");
    list.innerHTML = items.slice(0, 15).map((it, i) => `
      <button type="button" data-qsi="${i}" class="w-full flex items-center justify-between px-3 py-2 rad-sm btn-ghost text-left text-xs">
        <span class="font-semibold t-1">${escapeHtml(it.label)}</span>
        <span class="t-3">${escapeHtml(it.sub)}</span>
      </button>
    `).join("") || `<div class="text-xs t-3 text-center py-6">No results.</div>`;
    list.querySelectorAll("[data-qsi]").forEach((b) => {
      b.onclick = () => {
        const it = items[Number(b.dataset.qsi)];
        closeModal();
        if (it.type === "server") openServer(it.id);
        else openOrCreateDm(it.id);
      };
    });
  };
  inp.oninput = (e) => draw(e.target.value);
  draw("");
  setTimeout(() => inp.focus(), 50);
}

function openCreateOrJoinServerModal() {
  openModal("Create or Join a Server", `
    <div class="space-y-5">
      <div class="space-y-2.5">
        <div class="text-xs font-bold uppercase tracking-wider t-3">Create New Server</div>
        <input id="cs-name" type="text" placeholder="Server Name (e.g. OmniHub Gamers)" class="w-full input-field px-3 py-2 text-sm" />
        <input id="cs-desc" type="text" placeholder="Short description (optional)" class="w-full input-field px-3 py-2 text-xs" />
        <label class="flex items-center gap-2 text-xs t-2 cursor-pointer">
          <input id="cs-pub" type="checkbox" checked />
          <span>Public Server (discoverable)</span>
        </label>
        <button id="cs-create-btn" class="w-full btn-accent py-2 text-xs font-semibold">${escapeHtml(t("create_server"))}</button>
      </div>
      <div class="border-t b-hair pt-4 space-y-2.5">
        <div class="text-xs font-bold uppercase tracking-wider t-3">Join via Invite Code</div>
        <div class="flex gap-2">
          <input id="js-code" type="text" placeholder="Enter 6-char invite code..." class="flex-1 input-field px-3 py-2 text-xs uppercase" />
          <button id="js-join-btn" class="btn-accent px-4 py-2 text-xs font-semibold">${escapeHtml(t("join_server"))}</button>
        </div>
      </div>
    </div>
  `);

  document.getElementById("cs-create-btn").onclick = async () => {
    const name = document.getElementById("cs-name").value.trim();
    if (!name) return showToast("Enter a server name", "error");
    const color = ACCENT_PRESETS[Math.floor(Math.random() * ACCENT_PRESETS.length)];
    const ref = await addDoc(collection(db, "servers"), {
      name,
      description: document.getElementById("cs-desc").value.trim(),
      isPublic: document.getElementById("cs-pub").checked,
      ownerId: state.user.uid,
      members: [state.user.uid],
      inviteCode: genInviteCode(),
      color,
      bannerColor: color,
      roles: [{ id: "r_mod", name: "Moderator", color: "#38bdf8", hoist: true }],
      memberRoles: {},
      events: [],
      voiceStates: {},
      auditLog: [],
      createdAt: serverTimestamp()
    });
    const chCol = collection(db, "servers", ref.id, "channels");
    await addDoc(chCol, { name: "general", type: "text", category: "Text Channels", topic: "General chat", createdAt: serverTimestamp() });
    await addDoc(chCol, { name: "announcements", type: "announcement", category: "Text Channels", topic: "Server news", createdAt: serverTimestamp() });
    await addDoc(chCol, { name: "forum-ideas", type: "forum", category: "Text Channels", topic: "Discussion threads", createdAt: serverTimestamp() });
    await addDoc(chCol, { name: "General Voice", type: "voice", category: "Voice Channels", topic: "Hang out", createdAt: serverTimestamp() });
    closeModal();
    trackUserAction("serversCreated");
    showToast(`Server "${name}" created!`, "success");
    openServer(ref.id);
  };

  document.getElementById("js-join-btn").onclick = () => {
    const code = document.getElementById("js-code").value.trim().toUpperCase();
    if (code) joinServerByCode(code);
  };
}

async function joinServerByCode(code) {
  try {
    const q = query(collection(db, "servers"), where("inviteCode", "==", code));
    const snap = await getDocs(q);
    if (snap.empty) return showToast("Invalid invite code", "error");
    const srvDoc = snap.docs[0];
    await updateDoc(doc(db, "servers", srvDoc.id), { members: arrayUnion(state.user.uid) });
    closeModal();
    showToast(`Joined ${srvDoc.data().name}!`, "success");
    openServer(srvDoc.id);
  } catch (err) {
    showToast("Could not join server: " + err.message, "error");
  }
}

function openInviteModal(srv) {
  const link = `${location.origin}${location.pathname}#invite-${srv.inviteCode}`;
  openModal(`Invite to ${srv.name}`, `
    <div class="space-y-3">
      <div class="p-3 bg-2 border b-hair rad-sm text-center">
        <div class="text-[11px] t-3">Invite Code</div>
        <div class="text-xl font-extrabold tracking-widest t-1 mt-0.5">${escapeHtml(srv.inviteCode || "")}</div>
      </div>
      <div class="flex gap-2">
        <input type="text" readonly value="${escapeHtml(link)}" class="flex-1 input-field px-3 py-2 text-xs" />
        <button id="inv-copy" class="btn-accent px-3.5 py-2 text-xs font-semibold">Copy Link</button>
      </div>
    </div>
  `, "max-w-md");
  document.getElementById("inv-copy").onclick = () => copyText(link);
}

function openServerMenuModal(srv, isOwnerOrAdmin) {
  openModal(srv.name, `
    <div class="space-y-1.5">
      <button id="sm-inv" class="w-full btn-ghost border b-hair px-3 py-2 text-xs text-left font-medium">🔗 Invite People</button>
      <button id="sm-ev" class="w-full btn-ghost border b-hair px-3 py-2 text-xs text-left font-medium">📅 Server Events</button>
      ${isOwnerOrAdmin ? `
        <button id="sm-addch" class="w-full btn-ghost border b-hair px-3 py-2 text-xs text-left font-medium">➕ Create Channel</button>
        <button id="sm-set" class="w-full btn-ghost border b-hair px-3 py-2 text-xs text-left font-medium">⚙️ Server Settings</button>
      ` : `
        <button id="sm-leave" class="w-full btn-danger px-3 py-2 text-xs text-left font-semibold">Leave Server</button>
      `}
    </div>
  `, "max-w-xs");
  document.getElementById("sm-inv").onclick = () => openInviteModal(srv);
  document.getElementById("sm-ev").onclick = () => openServerEventsModal(srv, isOwnerOrAdmin);
  if (document.getElementById("sm-addch")) document.getElementById("sm-addch").onclick = () => openCreateChannelModal(srv.id, "Text Channels");
  if (document.getElementById("sm-set")) document.getElementById("sm-set").onclick = () => openServerSettingsModal(srv);
  if (document.getElementById("sm-leave")) {
    document.getElementById("sm-leave").onclick = () => openConfirmModal({
      title: "Leave Server",
      message: `Leave ${srv.name}?`,
      confirmLabel: "Leave",
      onConfirm: async () => {
        await updateDoc(doc(db, "servers", srv.id), { members: arrayRemove(state.user.uid) });
        closeModal();
        navigate("home", "friends");
      }
    });
  }
}

function openServerEventsModal(srv, isOwnerOrAdmin) {
  const events = Array.isArray(srv.events) ? srv.events : [];
  openModal(`${srv.name} — Events`, `
    <div class="space-y-3">
      ${isOwnerOrAdmin ? `
        <div class="p-3 bg-2 border b-hair rad-sm space-y-2">
          <input id="ev-title" type="text" placeholder="Event title (e.g. Friday Tournament)" class="w-full input-field px-2.5 py-1.5 text-xs" />
          <div class="flex gap-2">
            <input id="ev-when" type="text" placeholder="When? (e.g. Fri 8:00 PM)" class="flex-1 input-field px-2.5 py-1.5 text-xs" />
            <button id="ev-add" class="btn-accent px-3 py-1.5 text-xs font-semibold">Schedule</button>
          </div>
        </div>
      ` : ""}
      <div class="space-y-2 max-h-72 overflow-y-auto">
        ${events.length === 0 ? `<div class="text-xs t-3 text-center py-6">No scheduled events yet.</div>` : events.map((ev, idx) => `
          <div class="p-3 bg-2 border b-hair rad-sm flex items-center justify-between gap-2">
            <div>
              <div class="text-xs font-bold t-1">${escapeHtml(ev.title)}</div>
              <div class="text-[11px] t-3">🗓️ ${escapeHtml(ev.when)} • ${(ev.rsvps || []).length} interested</div>
            </div>
            <button data-rsvp="${idx}" class="btn-accent px-2.5 py-1 text-[11px]">${(ev.rsvps || []).includes(state.user.uid) ? "✓ Going" : "Interested"}</button>
          </div>
        `).join("")}
      </div>
    </div>
  `);
  if (document.getElementById("ev-add")) {
    document.getElementById("ev-add").onclick = async () => {
      const title = document.getElementById("ev-title").value.trim();
      const when = document.getElementById("ev-when").value.trim() || "TBD";
      if (!title) return;
      await updateDoc(doc(db, "servers", srv.id), { events: arrayUnion({ title, when, rsvps: [state.user.uid] }) });
      closeModal();
      showToast("Event scheduled!", "success");
    };
  }
  document.querySelectorAll("[data-rsvp]").forEach((b) => {
    b.onclick = async () => {
      const idx = Number(b.dataset.rsvp);
      const copy = events.map((e) => ({ ...e, rsvps: [...(e.rsvps || [])] }));
      const arr = copy[idx].rsvps;
      const pos = arr.indexOf(state.user.uid);
      if (pos >= 0) arr.splice(pos, 1); else arr.push(state.user.uid);
      await updateDoc(doc(db, "servers", srv.id), { events: copy });
      closeModal();
    };
  });
}

function openCreateChannelModal(serverId, defaultCategory = "Text Channels") {
  openModal("Create Channel", `
    <div class="space-y-3">
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Channel Name *</label>
        <input id="cc-name" type="text" placeholder="e.g. memes" class="w-full input-field px-3 py-2 text-sm" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-medium t-2 mb-1">Type</label>
          <select id="cc-type" class="w-full input-field px-3 py-2 text-xs">
            <option value="text"># Text Channel</option>
            <option value="voice">🔊 Voice Channel</option>
            <option value="announcement">📢 Announcement</option>
            <option value="forum">💬 Forum Channel</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium t-2 mb-1">Category</label>
          <input id="cc-cat" type="text" value="${escapeHtml(defaultCategory)}" class="w-full input-field px-3 py-2 text-xs" />
        </div>
      </div>
      <div>
        <label class="block text-xs font-medium t-2 mb-1">Topic</label>
        <input id="cc-topic" type="text" placeholder="Optional channel description..." class="w-full input-field px-3 py-2 text-xs" />
      </div>
      <button id="cc-save" class="w-full btn-accent py-2 text-xs font-semibold">Create Channel</button>
    </div>
  `);
  document.getElementById("cc-save").onclick = async () => {
    const rawName = document.getElementById("cc-name").value.trim();
    if (!rawName) return showToast("Enter a channel name", "error");
    const type = document.getElementById("cc-type").value;
    const name = type === "voice" ? rawName : rawName.toLowerCase().replace(/\s+/g, "-");
    await addDoc(collection(db, "servers", serverId, "channels"), {
      name,
      type,
      category: document.getElementById("cc-cat").value.trim() || (type === "voice" ? "Voice Channels" : "Text Channels"),
      topic: document.getElementById("cc-topic").value.trim(),
      locked: false,
      slowmode: 0,
      createdAt: serverTimestamp()
    });
    logServerAudit(serverId, `Created channel #${name}`);
    closeModal();
    showToast("Channel created!", "success");
  };
}

function openEditChannelModal(serverId, ch) {
  openModal(`Edit #${ch.name}`, `
    <div class="space-y-3">
      <input id="ec-name" type="text" value="${escapeHtml(ch.name)}" class="w-full input-field px-3 py-2 text-sm" />
      <input id="ec-cat" type="text" value="${escapeHtml(ch.category || "Text Channels")}" class="w-full input-field px-3 py-2 text-xs" />
      <input id="ec-topic" type="text" value="${escapeHtml(ch.topic || "")}" placeholder="Channel topic..." class="w-full input-field px-3 py-2 text-xs" />
      <div class="flex items-center justify-between text-xs">
        <label class="flex items-center gap-2 cursor-pointer"><input id="ec-lock" type="checkbox" ${ch.locked ? "checked" : ""} /><span>Lock Channel</span></label>
        <div class="flex items-center gap-1.5"><span>Slowmode (s):</span><input id="ec-slow" type="number" min="0" max="120" value="${ch.slowmode || 0}" class="w-16 input-field px-2 py-1 text-xs" /></div>
      </div>
      <div class="flex justify-between gap-2 pt-2">
        <button id="ec-del" class="btn-danger px-3 py-1.5 text-xs font-semibold">Delete Channel</button>
        <button id="ec-save" class="btn-accent px-4 py-1.5 text-xs font-semibold">Save Changes</button>
      </div>
    </div>
  `);
  document.getElementById("ec-save").onclick = async () => {
    await updateDoc(doc(db, "servers", serverId, "channels", ch.id), {
      name: document.getElementById("ec-name").value.trim() || ch.name,
      category: document.getElementById("ec-cat").value.trim() || "Text Channels",
      topic: document.getElementById("ec-topic").value.trim(),
      locked: document.getElementById("ec-lock").checked,
      slowmode: Math.max(0, Number(document.getElementById("ec-slow").value) || 0)
    });
    closeModal();
    showToast("Channel updated!", "success");
  };
  document.getElementById("ec-del").onclick = () => openConfirmModal({
    title: "Delete Channel",
    message: `Permanently delete #${ch.name}?`,
    confirmLabel: "Delete",
    onConfirm: async () => {
      await deleteDoc(doc(db, "servers", serverId, "channels", ch.id));
      closeModal();
      showToast("Channel deleted");
    }
  });
}

function openServerSettingsModal(srv) {
  let tab = state.serverSettingsTab || "overview";
  const renderSS = () => {
    const roles = Array.isArray(srv.roles) ? srv.roles : [];
    const logs = Array.isArray(srv.auditLog) ? [...srv.auditLog].reverse() : [];
    let body = "";
    if (tab === "overview") {
      body = `
        <div class="space-y-3">
          <input id="ss-name" type="text" value="${escapeHtml(srv.name)}" class="w-full input-field px-3 py-2 text-sm" />
          <input id="ss-desc" type="text" value="${escapeHtml(srv.description || "")}" placeholder="Server description" class="w-full input-field px-3 py-2 text-xs" />
          <input id="ss-icon" type="url" value="${escapeHtml(srv.iconUrl || "")}" placeholder="Server Icon URL" class="w-full input-field px-3 py-2 text-xs" />
          <input id="ss-banner" type="url" value="${escapeHtml(srv.bannerUrl || "")}" placeholder="Server Banner URL" class="w-full input-field px-3 py-2 text-xs" />
          <div class="flex justify-between pt-2">
            <button id="ss-delete" class="btn-danger px-3 py-1.5 text-xs font-semibold">Delete Server</button>
            <button id="ss-save" class="btn-accent px-4 py-1.5 text-xs font-semibold">Save</button>
          </div>
        </div>
      `;
    } else if (tab === "roles") {
      body = `
        <div class="space-y-3">
          <div class="flex gap-2">
            <input id="sr-name" type="text" placeholder="Role name (e.g. Legend)" class="flex-1 input-field px-2.5 py-1.5 text-xs" />
            <input id="sr-col" type="color" value="#38bdf8" class="w-10 h-8 bg-0 border b-hair rad-sm" />
            <button id="sr-add" class="btn-accent px-3 py-1.5 text-xs font-semibold">Add</button>
          </div>
          <div class="space-y-1.5">
            ${roles.map((r) => `<div class="p-2 bg-2 border b-hair rad-sm flex items-center justify-between text-xs"><span class="role-pill"><span class="role-dot" style="background:${escapeHtml(r.color)};"></span>${escapeHtml(r.name)}</span><button data-del-role="${r.id}" class="btn-ghost px-2 py-0.5 text-[11px]" style="color:var(--danger);">Delete</button></div>`).join("")}
          </div>
        </div>
      `;
    } else if (tab === "audit") {
      body = `<div class="space-y-1.5 max-h-64 overflow-y-auto">${logs.length === 0 ? `<div class="text-xs t-3 text-center py-6">No audit entries yet.</div>` : logs.slice(0, 30).map((l) => `<div class="p-2 bg-2 border b-hair rad-sm text-xs"><span class="font-semibold t-1">${escapeHtml(l.actorName)}</span> <span class="t-2">${escapeHtml(l.action)}</span></div>`).join("")}</div>`;
    }

    openModal(`Server Settings — ${srv.name}`, `
      <div class="space-y-4">
        <div class="flex gap-1.5 border-b b-hair pb-2">
          ${[["overview", "Overview"], ["roles", "Roles"], ["audit", "Audit Log"]].map(([id, lbl]) => `<button type="button" data-sstab="${id}" class="px-3 py-1.5 text-xs font-medium ${tab === id ? "btn-accent" : "btn-ghost"}">${lbl}</button>`).join("")}
        </div>
        ${body}
      </div>
    `);
    document.querySelectorAll("[data-sstab]").forEach((b) => { b.onclick = () => { tab = b.dataset.sstab; state.serverSettingsTab = tab; renderSS(); }; });
    if (document.getElementById("ss-save")) {
      document.getElementById("ss-save").onclick = async () => {
        await updateDoc(doc(db, "servers", srv.id), {
          name: document.getElementById("ss-name").value.trim() || srv.name,
          description: document.getElementById("ss-desc").value.trim(),
          iconUrl: document.getElementById("ss-icon").value.trim(),
          bannerUrl: document.getElementById("ss-banner").value.trim()
        });
        closeModal();
        showToast("Server updated!", "success");
      };
      document.getElementById("ss-delete").onclick = () => openConfirmModal({
        title: "Delete Server",
        message: `Permanently delete "${srv.name}"?`,
        confirmLabel: "Delete",
        onConfirm: async () => { await deleteDoc(doc(db, "servers", srv.id)); closeModal(); navigate("home", "friends"); }
      });
    }
    if (document.getElementById("sr-add")) {
      document.getElementById("sr-add").onclick = async () => {
        const nm = document.getElementById("sr-name").value.trim(); if (!nm) return;
        const next = [...roles, { id: "r_" + Date.now(), name: nm, color: document.getElementById("sr-col").value, hoist: true }];
        await updateDoc(doc(db, "servers", srv.id), { roles: next });
        srv.roles = next;
        renderSS();
      };
      document.querySelectorAll("[data-del-role]").forEach((b) => {
        b.onclick = async () => {
          const next = roles.filter((r) => r.id !== b.dataset.delRole);
          await updateDoc(doc(db, "servers", srv.id), { roles: next });
          srv.roles = next;
          renderSS();
        };
      });
    }
  };
  renderSS();
}

/* ---- VOICE CHANNEL ENGINE (+ VIP SOUNDBOARD) ---- */
async function joinVoiceChannel(serverId, ch) {
  if (state.activeVoice && state.activeVoice.channelId === ch.id) return;
  await leaveVoiceChannel();
  state.activeVoice = { serverId, channelId: ch.id, channelName: ch.name, muted: false, deafened: false, screenOn: false };

  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      state.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        state.audioCtx = new AudioCtx();
        const src = state.audioCtx.createMediaStreamSource(state.localStream);
        const analyser = state.audioCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        state.speakingTimer = setInterval(() => {
          if (!state.activeVoice || state.activeVoice.muted) return;
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((s, x) => s + x, 0) / data.length;
          const nowSpeak = avg > 22;
          if (nowSpeak !== state.isSpeaking) {
            state.isSpeaking = nowSpeak;
            updateDoc(doc(db, "servers", serverId), { [`voiceStates.${state.user.uid}.speaking`]: nowSpeak }).catch(() => {});
          }
        }, 350);
      }
    }
  } catch {
    showToast("Joined voice in listen-only mode (microphone unavailable)", "info");
  }

  await updateDoc(doc(db, "servers", serverId), {
    [`voiceStates.${state.user.uid}`]: {
      channelId: ch.id,
      displayName: state.profile?.displayName || "User",
      avatarUrl: state.profile?.avatarUrl || "",
      muted: false,
      screenOn: false,
      speaking: false
    }
  }).catch(() => {});
  trackUserAction("voiceJoins");
  renderVoiceDock();
}

async function leaveVoiceChannel() {
  if (!state.activeVoice) return;
  const { serverId } = state.activeVoice;
  state.activeVoice = null;
  if (state.speakingTimer) { clearInterval(state.speakingTimer); state.speakingTimer = null; }
  if (state.localStream) { state.localStream.getTracks().forEach((tr) => tr.stop()); state.localStream = null; }
  if (state.audioCtx) { state.audioCtx.close().catch(() => {}); state.audioCtx = null; }
  await updateDoc(doc(db, "servers", serverId), { [`voiceStates.${state.user.uid}`]: null }).catch(() => {});
  renderVoiceDock();
}

function renderVoiceDock() {
  const dock = document.getElementById("voice-dock");
  if (!dock) return;
  if (!state.activeVoice) { dock.classList.add("hidden"); dock.innerHTML = ""; return; }
  const av = state.activeVoice;
  dock.classList.remove("hidden");
  dock.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-[11px] font-bold" style="color:var(--success);">Voice Connected</div>
        <div class="text-xs t-2 truncate">🔊 ${escapeHtml(av.channelName)}</div>
      </div>
      <div class="flex items-center gap-1">
        <button id="vd-mute" class="btn-ghost p-1.5 text-xs" title="Toggle Mute">${av.muted ? "🔇" : "🎙️"}</button>
        <button id="vd-leave" class="btn-danger px-2 py-1 text-[10px] font-semibold">Leave</button>
      </div>
    </div>
  `;
  document.getElementById("vd-mute").onclick = () => {
    av.muted = !av.muted;
    if (state.localStream) state.localStream.getAudioTracks().forEach((tr) => { tr.enabled = !av.muted; });
    updateDoc(doc(db, "servers", av.serverId), { [`voiceStates.${state.user.uid}.muted`]: av.muted }).catch(() => {});
    renderVoiceDock();
  };
  document.getElementById("vd-leave").onclick = leaveVoiceChannel;
}

function renderVoiceStageView(ch) {
  stopChatListeners();
  const srv = state.servers.find((s) => s.id === state.activeServerId);
  const voiceMembers = Object.entries(srv?.voiceStates || {}).filter(([, vs]) => vs && vs.channelId === ch.id);
  const vip = isUserVip(state.profile);

  document.getElementById("main-header-icon").innerHTML = getChannelIconSvg("voice");
  document.getElementById("main-header-title").textContent = ch.name;
  document.getElementById("main-header-subtitle").textContent = `| ${voiceMembers.length} in voice`;
  document.getElementById("main-header-actions").innerHTML = "";

  const mv = document.getElementById("main-view");
  mv.innerHTML = `
    <div class="flex-1 flex flex-col justify-between p-6 overflow-y-auto">
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 max-w-4xl mx-auto w-full my-auto">
        ${voiceMembers.map(([uid, vs]) => {
          const u = state.usersMap[uid] || { displayName: vs.displayName, avatarUrl: vs.avatarUrl };
          return `
            <div class="p-5 bg-1 border b-hair rad-lg flex flex-col items-center gap-3 ${vs.speaking && !vs.muted ? "voice-speaking" : ""}">
              ${renderUserAvatarHtml(u, 64, 14, true, uid === state.user.uid)}
              <div class="text-xs font-semibold t-1 truncate max-w-full">${escapeHtml(u.displayName || "User")}</div>
              <div class="text-[10px] t-3">${vs.muted ? "🔇 Muted" : vs.speaking ? "🟢 Speaking" : "🎙️ Listening"}</div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- Soundboard + Controls -->
      <div class="max-w-2xl mx-auto w-full mt-6 space-y-3">
        <div class="p-3 bg-1 border b-hair rad-md space-y-2">
          <div class="flex items-center justify-between text-xs">
            <span class="font-bold t-1">🎛️ Voice Soundboard</span>
            <span class="text-[10px] t-3">${vip ? "👑 All VIP Sounds Unlocked" : "Unlock VIP for full Soundboard"}</span>
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            ${SOUNDBOARD_CLIPS.map((clip) => {
              const locked = clip.vipOnly && !vip;
              return `<button type="button" data-sb="${clip.id}" class="py-1.5 px-2 rad-sm text-[11px] font-medium border ${locked ? "b-hair bg-2 opacity-55" : "b-strong bg-3 hover:bg-[var(--bg-hover)]"}">${clip.label}${locked ? " 🔒" : ""}</button>`;
            }).join("")}
          </div>
        </div>
        <div class="flex justify-center gap-2">
          <button id="vs-leave" class="btn-danger px-5 py-2 text-xs font-semibold">Disconnect from Voice</button>
        </div>
      </div>
    </div>
  `;
  mv.querySelectorAll("[data-sb]").forEach((b) => {
    b.onclick = () => {
      const clip = SOUNDBOARD_CLIPS.find((c) => c.id === b.dataset.sb);
      if (clip?.vipOnly && !vip) return openVipHubModal("overview");
      playSoundClip(clip.id);
      showToast(`Played ${clip.label}`);
    };
  });
  document.getElementById("vs-leave").onclick = async () => {
    await leaveVoiceChannel();
    const firstText = state.channels.find((c) => (c.type || "text") !== "voice");
    if (firstText) selectChannel(firstText.id);
  };
}

/* ---- FORUM CHANNEL ENGINE ---- */
function renderForumChannelView(ch) {
  stopChatListeners();
  document.getElementById("main-header-icon").innerHTML = getChannelIconSvg("forum");
  document.getElementById("main-header-title").textContent = ch.name;
  document.getElementById("main-header-subtitle").textContent = ch.topic ? `| ${ch.topic}` : "| Forum";
  document.getElementById("main-header-actions").innerHTML = `<button id="forum-new-btn" class="btn-accent px-3 py-1.5 text-xs font-semibold">New Thread</button>`;

  const msgCol = collection(db, "servers", state.activeServerId, "channels", ch.id, "messages");
  const mv = document.getElementById("main-view");
  mv.innerHTML = `<div id="forum-body" class="flex-1 overflow-y-auto p-4 max-w-3xl w-full mx-auto space-y-3"></div>`;

  document.getElementById("forum-new-btn").onclick = () => {
    openModal(`New Forum Thread in #${ch.name}`, `
      <div class="space-y-3">
        <input id="ft-title" type="text" placeholder="Thread title..." class="w-full input-field px-3 py-2 text-sm" />
        <textarea id="ft-body" rows="4" placeholder="Write your discussion post..." class="w-full input-field px-3 py-2 text-xs resize-none"></textarea>
        <button id="ft-post" class="w-full btn-accent py-2 text-xs font-semibold">Post Thread</button>
      </div>
    `);
    document.getElementById("ft-post").onclick = async () => {
      const title = document.getElementById("ft-title").value.trim();
      const text = document.getElementById("ft-body").value.trim();
      if (!title) return showToast("Enter a thread title", "error");
      await addDoc(msgCol, { authorId: state.user.uid, title, text, replies: [], createdAt: serverTimestamp() });
      closeModal();
      showToast("Thread created!", "success");
    };
  };

  state.unsubs.messages = onSnapshot(query(msgCol, orderBy("createdAt", "desc")), (snap) => {
    const threads = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const body = document.getElementById("forum-body");
    if (!body) return;
    body.innerHTML = threads.length === 0
      ? `<div class="text-xs t-3 text-center py-12">No forum threads yet. Click "New Thread" to start a discussion!</div>`
      : threads.map((th) => {
          const a = state.usersMap[th.authorId] || { displayName: "Member" };
          const reps = Array.isArray(th.replies) ? th.replies : [];
          return `
            <div class="p-4 bg-1 border b-hair rad-md space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-bold t-1">${escapeHtml(th.title || "Discussion")}</h3>
                <span class="text-[11px] t-3">${escapeHtml(a.displayName)} • ${formatTime(th.createdAt)}</span>
              </div>
              <div class="text-xs t-2 leading-relaxed">${renderMarkdown(th.text || "")}</div>
              <div class="pt-2 border-t b-hair space-y-1.5">
                ${reps.map((r) => `<div class="text-xs bg-2 border b-hair rad-sm px-2.5 py-1.5"><span class="font-semibold t-1">${escapeHtml(r.authorName)}:</span> <span class="t-2">${escapeHtml(r.text)}</span></div>`).join("")}
                <div class="flex gap-2">
                  <input data-frep-inp="${th.id}" type="text" placeholder="Reply to thread..." class="flex-1 input-field px-2.5 py-1 text-xs" />
                  <button data-frep-btn="${th.id}" class="btn-accent px-3 py-1 text-xs font-medium">Reply</button>
                </div>
              </div>
            </div>
          `;
        }).join("");

    body.querySelectorAll("[data-frep-btn]").forEach((btn) => {
      btn.onclick = async () => {
        const id = btn.dataset.frepBtn;
        const inp = body.querySelector(`[data-frep-inp="${id}"]`);
        const val = inp.value.trim(); if (!val) return;
        inp.value = "";
        await updateDoc(doc(msgCol, id), {
          replies: arrayUnion({ authorName: state.profile?.displayName || "User", text: val, at: Date.now() })
        });
      };
    });
  });
}

/* ---- GLOBAL RAIL, HEADER, MOBILE & KEYBOARD BINDINGS ---- */
document.getElementById("rail-home-btn").onclick = () => navigate("home", "friends");
document.getElementById("rail-feed-btn").onclick = () => navigate("feed");
document.getElementById("rail-watch-btn").onclick = () => navigate("watch");
document.getElementById("rail-shop-btn").onclick = () => openShopModal("avatar");
document.getElementById("rail-vip-btn").onclick = () => openVipHubModal("overview");
document.getElementById("rail-lb-btn").onclick = () => openLeaderboardModal("coins");
document.getElementById("rail-bookmarks-btn").onclick = openBookmarksModal;
document.getElementById("rail-add-server-btn").onclick = openCreateOrJoinServerModal;

document.getElementById("user-bar-profile").onclick = toggleStatusSwitcherPopover;
document.getElementById("open-shop-mini-btn").onclick = () => openShopModal("avatar");
document.getElementById("open-admin-btn").onclick = openAdminModal;
document.getElementById("header-admin-btn").onclick = openAdminModal;
document.getElementById("header-vip-btn").onclick = () => openVipHubModal("overview");
document.getElementById("open-settings-btn").onclick = () => openSettingsModal("account");

document.getElementById("mobile-menu-btn").onclick = openMobileDrawer;
document.getElementById("mobile-drawer-backdrop").onclick = closeMobileDrawer;
document.getElementById("mob-servers-btn").onclick = openMobileDrawer;
document.getElementById("mob-vip-btn").onclick = () => openVipHubModal("overview");
document.getElementById("mob-profile-btn").onclick = () => openSettingsModal("profile");
document.querySelectorAll(".mob-nav-btn").forEach((b) => {
  b.onclick = () => {
    const dest = b.dataset.mobNav;
    if (dest === "friends") navigate("home", "friends");
    else navigate(dest);
  };
});

document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (state.user) openQuickSwitcherModal();
  } else if (e.key === "Escape") {
    closeModal();
    const pop = document.getElementById("status-switcher-popover");
    if (pop) pop.classList.add("hidden");
  }
});


// ============================================================================
// OMNIHUB CONFIGURATION, RARITY TIERS, 44+ COSMETICS, VIP PERKS & I18N
// ============================================================================

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDxgmQiCZumFQp74Lg0jdOm-sWyfhTHG1k",
  authDomain: "omnihubentertament.firebaseapp.com",
  projectId: "omnihubentertament",
  storageBucket: "omnihubentertament.firebasestorage.app",
  messagingSenderId: "921287277718",
  appId: "1:921287277718:web:9db9f557aefe99951796b7",
  measurementId: "G-1MCH7TNHQF"
};

export const ADMIN_EMAILS = ["leolam6367@gmail.com", "ianyfeature@gmail.com"];

// Massive coin price for permanent VIP unlock (enforced in firestore.rules)
export const VIP_PRICE = 50000;

export const THEMES = [
  { id: "obsidian", name: "Obsidian", bg: "#0b0c0e", vip: false },
  { id: "ash", name: "Discord Ash", bg: "#2b2d31", vip: false },
  { id: "oled", name: "Midnight OLED", bg: "#000000", vip: false },
  { id: "nord", name: "Nord Frost", bg: "#2e3440", vip: false },
  { id: "daylight", name: "Daylight", bg: "#f3f4f6", vip: false },
  // VIP-Exclusive Themes
  { id: "royal-gold", name: "Royal Gold", bg: "#14110a", vip: true },
  { id: "cyber-amethyst", name: "Cyber Amethyst", bg: "#120c1d", vip: true },
  { id: "crimson-empire", name: "Crimson Empire", bg: "#170b0e", vip: true }
];

export const ACCENT_PRESETS = [
  "#5865f2", "#3b82f6", "#10b981", "#f59e0b",
  "#e5484d", "#ec4899", "#8b5cf6", "#14b8a6",
  "#eab308", "#06b6d4"
];

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "🔥", "😮", "🎉"];
export const VIP_EXTRA_REACTIONS = ["👑", "💎", "⚡", "🌌", "🏆", "🚀"];
export const WATCH_CATEGORIES = ["All", "Gaming", "Music", "Tech", "Vlogs", "Clips", "Other"];
export const INTEREST_TAGS = ["Gaming", "Music", "Coding", "Design", "Movies", "Anime", "Sports", "Tech", "Art", "Podcasts"];

export const VIDEO_VISIBILITY = {
  public: { label: "Public", desc: "Anyone on OmniHub can discover and watch" },
  unlisted: { label: "People with Link", desc: "Hidden from Watch Hub, viewable via direct link" },
  specific: { label: "Specific Users", desc: "Only users you select can view this video" },
  private: { label: "Private", desc: "Only you can view this video" }
};

export const RARITIES = {
  common: { id: "common", label: "Common", color: "#94a3b8", bg: "rgba(148,163,184,0.14)", border: "#475569", order: 1 },
  rare: { id: "rare", label: "Rare", color: "#38bdf8", bg: "rgba(56,189,248,0.14)", border: "#0284c7", order: 2 },
  epic: { id: "epic", label: "Epic", color: "#c084fc", bg: "rgba(192,132,252,0.15)", border: "#9333ea", order: 3 },
  legendary: { id: "legendary", label: "Legendary", color: "#fbbf24", bg: "rgba(251,191,36,0.16)", border: "#d97706", order: 4 },
  mythic: { id: "mythic", label: "Mythic", color: "#fb7185", bg: "rgba(251,113,133,0.17)", border: "#e11d48", order: 5 },
  celestial: { id: "celestial", label: "Celestial", color: "#67e8f9", bg: "rgba(103,232,249,0.18)", border: "#06b6d4", order: 6 }
};

export const VIP_PERKS = [
  { icon: "🏛️", title: "Exclusive VIP Lounge", desc: "Private global real-time VIP chatroom only accessible to VIPs and Staff." },
  { icon: "🪙", title: "2.5× OmniCoin Earnings", desc: "Earn 350 daily coins, +5/msg, +35/post, +75/video, and +150/achievement." },
  { icon: "🎁", title: "OmniCoin Gifting", desc: "Send OmniCoins directly to friends or creators from the VIP Club or profiles." },
  { icon: "🎨", title: "3 VIP-Only App Themes", desc: "Unlock Royal Gold, Cyber Amethyst, and Crimson Empire full-app themes." },
  { icon: "👑", title: "Custom VIP Title Flair", desc: "Display a custom emoji & prestige tag next to your name across OmniHub." },
  { icon: "⚡", title: "Zero Slowmode & Extra Reactions", desc: "Bypass global & channel chat slowmodes + unlock 6 exclusive VIP reactions." },
  { icon: "🔔", title: "VIP Notification Chimes", desc: "Unlock Crystal Cascade, Royal Fanfare, and Cyber Arcade notification audio." },
  { icon: "🎛️", title: "VIP Soundboard & Rare Vault", desc: "Access the synthesized FX soundboard and VIP-only Mythic/Celestial items." }
];

export const SOUNDBOARD_FX = [
  { id: "fanfare", name: "Royal Fanfare", icon: "🎺", vip: true },
  { id: "laser", name: "Cyber Zap", icon: "⚡", vip: true },
  { id: "coin", name: "Jackpot Coins", icon: "🪙", vip: true },
  { id: "levelup", name: "Level Up", icon: "🚀", vip: true },
  { id: "chime", name: "Celestial Bell", icon: "✨", vip: true },
  { id: "airhorn", name: "Hype Horn", icon: "📢", vip: true }
];

export const ACHIEVEMENTS = [
  { id: "first_chat", title: "First Words", desc: "Send your first message", icon: "💬", stat: "messagesSent", target: 1 },
  { id: "chatterbox", title: "Chatterbox", desc: "Send 25 messages", icon: "🗣️", stat: "messagesSent", target: 25 },
  { id: "chat_legend", title: "Chat Legend", desc: "Send 100 messages", icon: "⚡", stat: "messagesSent", target: 100 },
  { id: "chat_titan", title: "Chat Titan", desc: "Send 500 messages", icon: "🔥", stat: "messagesSent", target: 500 },
  { id: "first_video", title: "Director's Debut", desc: "Publish your first video", icon: "🎬", stat: "videosCreated", target: 1 },
  { id: "video_creator", title: "Content Creator", desc: "Publish 5 videos", icon: "🎥", stat: "videosCreated", target: 5 },
  { id: "video_watcher", title: "Avid Viewer", desc: "Watch 5 videos", icon: "🍿", stat: "videosWatched", target: 5 },
  { id: "first_post", title: "Town Crier", desc: "Publish your first feed post", icon: "📝", stat: "postsCreated", target: 1 },
  { id: "social_butterfly", title: "Social Butterfly", desc: "Add your first friend", icon: "🤝", stat: "friendsCount", target: 1 },
  { id: "community_builder", title: "Community Builder", desc: "Create a server", icon: "🏗️", stat: "serversCreated", target: 1 },
  { id: "collector_3", title: "Style Collector", desc: "Own 3 decorations", icon: "🛍️", stat: "ownedCount", target: 3 },
  { id: "collector_10", title: "Vault Curator", desc: "Own 10 rare decorations", icon: "🏛️", stat: "ownedCount", target: 10 },
  { id: "high_roller", title: "High Roller", desc: "Hold 25,000 OmniCoins", icon: "💰", stat: "coinsCount", target: 25000 },
  { id: "vip_ascended", title: "VIP Ascended", desc: "Unlock VIP Membership", icon: "👑", stat: "isVipFlag", target: 1 }
];

// ============================================================================
// 44 RARE & PRESTIGE DECORATIONS (5 Categories × 6 Rarity Tiers)
// ============================================================================
export const COSMETICS_CATALOG = [
  // -------------------- AVATAR FRAMES (14) --------------------
  { id: "deco_cyber", category: "avatar", rarity: "common", name: "Cyber Halo", price: 1200, cssClass: "deco-cyber-halo", icon: "💠", desc: "Crisp cyan hologram ring around your avatar." },
  { id: "deco_sakura", category: "avatar", rarity: "common", name: "Sakura Bloom", price: 1800, cssClass: "deco-sakura-bloom", icon: "🌸", desc: "Soft pulsing cherry blossom frame." },
  { id: "deco_emerald", category: "avatar", rarity: "rare", name: "Emerald Circuit", price: 3200, cssClass: "deco-emerald-circuit", icon: "🔋", desc: "Dual-lined matrix emerald telemetry border." },
  { id: "deco_frost", category: "avatar", rarity: "rare", name: "Frost Crystal", price: 4000, cssClass: "deco-frost-crystal", icon: "❄️", desc: "Glacial ice ring with shimmering crystal edge." },
  { id: "deco_solar", category: "avatar", rarity: "epic", name: "Solar Flare", price: 7500, cssClass: "deco-solar-flare", icon: "☀️", desc: "Rotating amber corona ring forged from plasma." },
  { id: "deco_void", category: "avatar", rarity: "epic", name: "Void Eclipse", price: 9500, cssClass: "deco-void-eclipse", icon: "🔮", desc: "Pulsing amethyst twilight aura from the rift." },
  { id: "deco_neon_pulse", category: "avatar", rarity: "epic", name: "Neon Overdrive", price: 12000, cssClass: "deco-neon-pulse", icon: "⚡", desc: "Electric magenta-cyan cybernetic pulse frame." },
  { id: "deco_dragonfire", category: "avatar", rarity: "legendary", name: "Dragonfire Ring", price: 22000, cssClass: "deco-dragonfire", icon: "🐉", desc: "Blazing crimson-amber vortex spinning around your avatar." },
  { id: "deco_crown", category: "avatar", rarity: "legendary", name: "Royal Sovereign", price: 28000, cssClass: "deco-royal-crown", icon: "👑", desc: "Gilded champion ring crowned with a floating golden crest." },
  { id: "deco_prism", category: "avatar", rarity: "legendary", name: "Prism Spectrum", price: 36000, cssClass: "deco-prism-aura", icon: "🌈", desc: "Full-spectrum rotating chromatic diamond ring." },
  { id: "deco_obsidian_phoenix", category: "avatar", rarity: "mythic", vipOnly: true, name: "Obsidian Phoenix", price: 65000, cssClass: "deco-obsidian-phoenix", icon: "🔥", desc: "VIP Mythic: Molten gold & obsidian embers with rising crest." },
  { id: "deco_quantum_orbit", category: "avatar", rarity: "mythic", name: "Quantum Orbit", price: 85000, cssClass: "deco-quantum-orbit", icon: "⚛️", desc: "Double-ring counter-rotating atomic energy barrier." },
  { id: "deco_celestial_halo", category: "avatar", rarity: "celestial", vipOnly: true, name: "Celestial Seraph", price: 150000, cssClass: "deco-celestial-halo", icon: "🌟", desc: "VIP Celestial: Radiant diamond-aurora halo of supreme prestige." },
  { id: "deco_infinity_sovereign", category: "avatar", rarity: "celestial", vipOnly: true, name: "Infinity Crown", price: 250000, cssClass: "deco-infinity-sovereign", icon: "💫", desc: "The rarest artifact on OmniHub — prismatic crown & cosmic flare." },

  // -------------------- BANNER EFFECTS (8) --------------------
  { id: "eff_starfield", category: "effect", rarity: "common", name: "Starfield Drift", price: 1600, cssClass: "pe-starfield", icon: "✨", desc: "Floating starlight particles across your profile banner." },
  { id: "eff_grid", category: "effect", rarity: "rare", name: "Cyber Grid", price: 3500, cssClass: "pe-grid", icon: "🌐", desc: "Architectural neon blueprint grid overlay." },
  { id: "eff_confetti", category: "effect", rarity: "rare", name: "Festival Sparks", price: 4800, cssClass: "pe-confetti", icon: "🎉", desc: "Celebratory floating sparks drifting across your card." },
  { id: "eff_aurora", category: "effect", rarity: "epic", name: "Northern Aurora", price: 11000, cssClass: "pe-aurora", icon: "🌌", desc: "Drifting arctic aurora borealis banner luminescence." },
  { id: "eff_sakura_rain", category: "effect", rarity: "epic", name: "Sakura Petals", price: 14500, cssClass: "pe-sakura-rain", icon: "🌺", desc: "Gentle cascading pink blossoms over your profile." },
  { id: "eff_golden_embers", category: "effect", rarity: "legendary", name: "Golden Embers", price: 26000, cssClass: "pe-golden-embers", icon: "🎇", desc: "Rising 24K molten sparks illuminating your banner." },
  { id: "eff_plasma_storm", category: "effect", rarity: "mythic", vipOnly: true, name: "Plasma Storm", price: 58000, cssClass: "pe-plasma-storm", icon: "⛈️", desc: "VIP Mythic: Electric violet-cyan hyperdrive waves." },
  { id: "eff_cosmic_eclipse", category: "effect", rarity: "celestial", vipOnly: true, name: "Cosmic Eclipse", price: 135000, cssClass: "pe-cosmic-eclipse", icon: "🪐", desc: "VIP Celestial: Deep-space corona & prismatic starlight veil." },

  // -------------------- NAMEPLATES (9) --------------------
  { id: "np_cyber", category: "nameplate", rarity: "common", name: "Cyber Cyan Name", price: 1500, cssClass: "np-cyber", icon: "💎", desc: "Vibrant cyan display name across chat & members." },
  { id: "np_emerald", category: "nameplate", rarity: "common", name: "Emerald Mint Name", price: 1500, cssClass: "np-emerald", icon: "🌿", desc: "Crisp emerald display name highlight." },
  { id: "np_rose", category: "nameplate", rarity: "rare", name: "Sakura Rose Name", price: 3200, cssClass: "np-rose", icon: "🌹", desc: "Warm rose pink display name accent." },
  { id: "np_amethyst", category: "nameplate", rarity: "rare", name: "Amethyst Royal Name", price: 4200, cssClass: "np-amethyst", icon: "🍇", desc: "Regal violet nameplate tint." },
  { id: "np_crimson", category: "nameplate", rarity: "epic", name: "Crimson Flame Name", price: 8500, cssClass: "np-crimson", icon: "🔥", desc: "Bold crimson display name styling." },
  { id: "np_gold", category: "nameplate", rarity: "legendary", name: "24K Gold Foil Name", price: 24000, cssClass: "np-gold", icon: "🏆", desc: "Shimmering liquid-gold gradient nameplate across OmniHub." },
  { id: "np_diamond", category: "nameplate", rarity: "legendary", name: "Diamond Frost Name", price: 30000, cssClass: "np-diamond", icon: "💠", desc: "Glacial white-to-ice-blue crystalline animated text." },
  { id: "np_mythic_blaze", category: "nameplate", rarity: "mythic", vipOnly: true, name: "Mythic Solar Blaze", price: 68000, cssClass: "np-mythic-blaze", icon: "☄️", desc: "VIP Mythic: Animated crimson-orange-gold flame gradient." },
  { id: "np_celestial_prism", category: "nameplate", rarity: "celestial", vipOnly: true, name: "Celestial Prismatic", price: 140000, cssClass: "np-celestial-prism", icon: "🌠", desc: "VIP Celestial: Flowing holographic rainbow-starlight name." },

  // -------------------- PROFILE CARD THEMES (7) --------------------
  { id: "card_forest", category: "card", rarity: "common", name: "Deep Pine Card", price: 2200, bg: "#0f1c18", border: "#1f6f54", icon: "🌲", desc: "Rich evergreen profile card backdrop." },
  { id: "card_velvet", category: "card", rarity: "rare", name: "Midnight Velvet Card", price: 4500, bg: "#141224", border: "#4c3f91", icon: "🌌", desc: "Deep indigo profile card surface & border." },
  { id: "card_crimson", category: "card", rarity: "epic", name: "Imperial Crimson Card", price: 10500, bg: "#1c1014", border: "#be123c", icon: "🩸", desc: "Rich burgundy-slate profile card finish." },
  { id: "card_neon_tokyo", category: "card", rarity: "epic", name: "Neon Tokyo Card", price: 15000, bg: "#120c1f", border: "#ec4899", icon: "🗼", desc: "Cyberpunk ultraviolet card trimmed in electric magenta." },
  { id: "card_obsidian_gold", category: "card", rarity: "legendary", name: "Obsidian & Gold Card", price: 32000, bg: "#14120e", border: "#d99b26", icon: "⚜️", desc: "Luxury dark slate card trimmed in polished 24K gold." },
  { id: "card_astral_void", category: "card", rarity: "mythic", vipOnly: true, name: "Astral Void Card", price: 72000, bg: "#090b1a", border: "#38bdf8", icon: "🕳️", desc: "VIP Mythic: Deep-space obsidian card with starlight trim." },
  { id: "card_celestial_vault", category: "card", rarity: "celestial", vipOnly: true, name: "Celestial Sovereign Card", price: 160000, bg: "#13111c", border: "#67e8f9", icon: "👑", desc: "VIP Celestial: Radiant iridescent palace frame for your profile." },

  // -------------------- COLLECTIBLE FLAIR BADGES (6) --------------------
  { id: "badge_spark", category: "badge", rarity: "common", name: "Early Spark", price: 1500, badgeIcon: "⚡", icon: "⚡", desc: "Displays an electric spark crest beside your username." },
  { id: "badge_katana", category: "badge", rarity: "rare", name: "Ronin Crest", price: 5000, badgeIcon: "⚔️", icon: "⚔️", desc: "Displays crossed blades beside your name in chat." },
  { id: "badge_gem", category: "badge", rarity: "epic", name: "Sapphire Gem", price: 14000, badgeIcon: "💎", icon: "💎", desc: "Faceted sapphire jewel beside your display name." },
  { id: "badge_dragon", category: "badge", rarity: "legendary", name: "Golden Dragon", price: 35000, badgeIcon: "🐉", icon: "🐉", desc: "Legendary dragon emblem visible across OmniHub." },
  { id: "badge_phoenix", category: "badge", rarity: "mythic", vipOnly: true, name: "Immortal Phoenix", price: 75000, badgeIcon: "🦅", icon: "🦅", desc: "VIP Mythic emblem of eternal prestige." },
  { id: "badge_galaxy", category: "badge", rarity: "celestial", vipOnly: true, name: "Galactic Singularity", price: 180000, badgeIcon: "🌌", icon: "🌌", desc: "VIP Celestial cosmic emblem reserved for top legends." }
];

// ============================================================================
// 6-LANGUAGE I18N DICTIONARY
// ============================================================================
export const I18N = {
  en: {
    auth_subtitle: "Servers, messaging, VIP club, social feed, and video.",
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
    auth_subtitle: "伺服器、即時通訊、VIP 俱樂部、動態牆與影音中心。",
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
    auth_subtitle: "服务器、即时通讯、VIP 俱乐部、动态与视频中心。",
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
    auth_subtitle: "サーバー、チャット、VIPクラブ、フィード、動画をひとつに。",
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
    auth_subtitle: "서버, 메시징, VIP 클럽, 소셜 피드, 비디오를 한 곳에서.",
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
    auth_subtitle: "Servidores, mensajería, club VIP, feed social y videos.",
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

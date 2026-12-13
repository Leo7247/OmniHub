// ============================================================================
// OMNIHUB RESTORED WATCH HUB & SOCIAL FEED MODULE
// Full-featured scrollable Watch Page, Visibility Controls, Comments & Feed
// ============================================================================

import { WATCH_CATEGORIES, VIDEO_VISIBILITY, INTEREST_TAGS } from "./config.js";
import { isUserVip, getNameplateClass, renderBadgeFlairHtml } from "./vip-shop.js";

function parseVideoSource(rawUrl = "") {
  const url = String(rawUrl || "").trim();
  // YouTube watch, youtu.be, shorts, or embed
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (yt) {
    return {
      type: "iframe",
      ytId: yt[1],
      src: `https://www.youtube.com/embed/${yt[1]}?rel=0`,
      autoThumb: `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg`
    };
  }
  // Vimeo
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) {
    return { type: "iframe", src: `https://player.vimeo.com/video/${vm[1]}`, autoThumb: "" };
  }
  return { type: "video", src: url, autoThumb: "" };
}

function relativeTime(ts) {
  if (!ts) return "Just now";
  const diff = Math.max(0, Date.now() - Number(ts));
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(Number(ts)).toLocaleDateString();
}

export function createFeedAndWatchController(ctx) {
  const { db, state, fs, ui } = ctx;
  const {
    doc, getDoc, updateDoc, deleteDoc, addDoc,
    collection, query, orderBy, limit, onSnapshot,
    increment, arrayUnion, arrayRemove
  } = fs;
  const {
    escapeHtml, t, isAdmin, showToast, closeModal,
    renderUserAvatarHtml, openUserProfileModal, startOrOpenDm,
    awardCoins, checkAndAwardAchievements, clearChatListeners
  } = ui;

  // Local Feed & Watch UI state
  const uiState = {
    feedFilter: "all",       // all | friends | trending | mine
    feedTag: "All",
    feedSearch: "",
    expandedPostComments: new Set(),
    watchSearch: "",
    watchSort: "latest",     // latest | views | likes
    watchMineOnly: false,
    activeVideoId: null,
    theaterMode: false,
    allVideos: [],
    allPosts: []
  };

  function canViewVideo(v, directLink = false) {
    if (!v) return false;
    const vis = v.visibility || "public";
    if (v.authorId === state.user.uid || isAdmin()) return true;
    if (vis === "public") return true;
    if (vis === "unlisted") return directLink;
    if (vis === "specific") return (v.allowedUsers || []).includes(state.user.uid);
    return false;
  }

  function visibilityBadge(vis = "public") {
    const map = {
      public: ["🌐", "Public", "rgba(35,165,90,0.16)", "#4ade80"],
      unlisted: ["🔗", "Unlisted", "rgba(56,189,248,0.16)", "#38bdf8"],
      specific: ["👥", "Specific", "rgba(192,132,252,0.18)", "#c084fc"],
      private: ["🔒", "Private", "rgba(244,63,94,0.16)", "#fb7185"]
    };
    const [ic, lbl, bg, col] = map[vis] || map.public;
    return `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rad-sm text-[10px] font-bold" style="background:${bg};color:${col};">${ic} ${lbl}</span>`;
  }

  function openImageLightbox(url) {
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="relative max-w-5xl w-full my-auto flex flex-col items-center gap-3">
        <button id="lb-close" class="self-end px-3 py-1.5 bg-1 border b-strong rad-sm text-xs font-semibold t-1">✕ Close</button>
        <img src="${escapeHtml(url)}" class="max-h-[82dvh] max-w-full object-contain rad-md shadow-2xl border b-strong bg-0" />
      </div>
    `;
    root.classList.remove("hidden");
    document.getElementById("lb-close").onclick = closeModal;
    root.onclick = (e) => { if (e.target === root) closeModal(); };
  }

  // ==========================================================================
  // RESTORED SOCIAL FEED (Inline Composer, Filters, Tags, Likes & Comments)
  // ==========================================================================
  function renderFeedView() {
    clearChatListeners();
    document.getElementById("main-header-icon").textContent = "📰";
    document.getElementById("main-header-title").textContent = t("nav_feed");
    const sub = document.getElementById("main-header-sub");
    sub.textContent = "Community updates, highlights, and discussions";
    sub.classList.remove("hidden");

    document.getElementById("main-header-actions").innerHTML = `
      <input id="feed-search-inp" type="text" value="${escapeHtml(uiState.feedSearch)}" placeholder="Search posts..." class="hidden sm:block input-field px-2.5 py-1 text-xs w-40" />
      <button id="btn-new-post" class="btn-accent px-3 py-1.5 text-xs">+ ${t("create_post")}</button>
    `;
    document.getElementById("btn-new-post").onclick = openCreatePostModal;
    document.getElementById("feed-search-inp").oninput = (e) => {
      uiState.feedSearch = e.target.value.trim().toLowerCase();
      paintFeedList();
    };

    const ws = document.getElementById("workspace-body");
    ws.innerHTML = `
      <div id="feed-scroll" class="flex-1 min-h-0 scroll-y">
        <div class="max-w-2xl w-full mx-auto px-3 sm:px-5 py-4 space-y-4 pb-16">
          <!-- Inline Quick Post Composer -->
          <div class="bg-1 border b-hair rad-md p-4 space-y-3 shadow-sm">
            <div class="flex items-start gap-3">
              ${renderUserAvatarHtml(state.profile, 38, 10, false, true)}
              <form id="inline-post-form" class="flex-1 min-w-0 space-y-2.5">
                <textarea id="ip-text" rows="2" placeholder="Share an update, screenshot, or thought with OmniHub..." class="w-full input-field p-2.5 text-xs resize-y min-h-[60px]"></textarea>
                <div id="ip-img-wrap" class="hidden space-y-2">
                  <input id="ip-img" type="url" placeholder="Paste image URL (https://...)" class="w-full input-field px-3 py-1.5 text-xs" />
                  <img id="ip-img-prev" class="hidden max-h-52 rad-sm border b-hair object-cover" />
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button id="ip-toggle-img" type="button" class="btn-ghost border b-hair px-2.5 py-1 text-[11px] font-medium">🖼️ Image</button>
                    <select id="ip-tag" class="input-field px-2 py-1 text-[11px]">
                      <option value=""># Tag (optional)</option>
                      ${INTEREST_TAGS.map((tg) => `<option value="${tg}">#${tg}</option>`).join("")}
                    </select>
                  </div>
                  <button type="submit" class="btn-accent px-4 py-1.5 text-xs">Post (+${isUserVip(state.profile) ? 35 : 15} 🪙)</button>
                </div>
              </form>
            </div>
          </div>

          <!-- Feed Filter Tabs & Tag Chips -->
          <div class="space-y-2">
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              ${[["all", "🔥 For You"], ["friends", "👥 Friends"], ["trending", "📈 Most Liked"], ["mine", "📝 My Posts"]].map(([id, lbl]) => `
                <button data-ffilt="${id}" class="px-3 py-1.5 rad-sm text-xs font-semibold whitespace-nowrap ${uiState.feedFilter === id ? "btn-accent" : "bg-1 border b-hair t-2 hover:t-1"}">${lbl}</button>
              `).join("")}
            </div>
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              ${["All", ...INTEREST_TAGS].map((tg) => `
                <button data-ftag="${tg}" class="px-2.5 py-1 rad-sm text-[11px] font-semibold whitespace-nowrap border ${uiState.feedTag === tg ? "border-[var(--accent)]" : "b-hair bg-1 t-3"}" style="${uiState.feedTag === tg ? "background:var(--accent-subtle);color:var(--text-1);" : ""}">${tg === "All" ? "All Tags" : "#" + tg}</button>
              `).join("")}
            </div>
          </div>

          <!-- Posts Container -->
          <div id="feed-list" class="space-y-3"></div>
        </div>
      </div>
    `;

    // Wire inline composer
    const imgWrap = document.getElementById("ip-img-wrap");
    const imgInp = document.getElementById("ip-img");
    const imgPrev = document.getElementById("ip-img-prev");
    document.getElementById("ip-toggle-img").onclick = () => {
      imgWrap.classList.toggle("hidden");
      if (!imgWrap.classList.contains("hidden")) imgInp.focus();
    };
    imgInp.oninput = () => {
      const val = imgInp.value.trim();
      if (/^https?:\/\//i.test(val)) {
        imgPrev.src = val;
        imgPrev.classList.remove("hidden");
      } else imgPrev.classList.add("hidden");
    };
    document.getElementById("inline-post-form").onsubmit = async (e) => {
      e.preventDefault();
      if (state.profile?.muted) return showToast(t("muted_notice"), "error");
      const text = document.getElementById("ip-text").value.trim();
      const imageUrl = imgInp.value.trim();
      const tag = document.getElementById("ip-tag").value;
      if (!text && !imageUrl) return showToast("Write something or attach an image.", "error");
      await publishPost({ text, imageUrl, tag });
      document.getElementById("ip-text").value = "";
      imgInp.value = "";
      imgPrev.classList.add("hidden");
      imgWrap.classList.add("hidden");
    };

    ws.querySelectorAll("[data-ffilt]").forEach((b) => {
      b.onclick = () => { uiState.feedFilter = b.dataset.ffilt; renderFeedView(); };
    });
    ws.querySelectorAll("[data-ftag]").forEach((b) => {
      b.onclick = () => { uiState.feedTag = b.dataset.ftag; renderFeedView(); };
    });

    state.unsubs.chat.push(onSnapshot(query(collection(db, "posts"), orderBy("createdAt", "desc"), limit(80)), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      uiState.allPosts = list;
      paintFeedList();
    }));
  }

  async function publishPost({ text, imageUrl = "", tag = "" }) {
    try {
      await addDoc(collection(db, "posts"), {
        text,
        imageUrl,
        tag,
        authorId: state.user.uid,
        authorName: state.profile?.displayName || state.profile?.username || "User",
        likes: [],
        comments: [],
        createdAt: Date.now()
      });
      const nextPosts = Number(state.profile?.stats?.postsCreated || 0) + 1;
      await updateDoc(doc(db, "users", state.user.uid), { "stats.postsCreated": increment(1) });
      awardCoins(14);
      checkAndAwardAchievements({ postsCreated: nextPosts });
      showToast("Post published!", "success");
    } catch (err) {
      showToast("Post failed: " + err.message, "error");
    }
  }

  function paintFeedList() {
    const box = document.getElementById("feed-list");
    if (!box) return;
    const friendsSet = new Set(state.profile?.friends || []);
    let list = [...uiState.allPosts];

    if (uiState.feedFilter === "friends") list = list.filter((p) => friendsSet.has(p.authorId) || p.authorId === state.user.uid);
    else if (uiState.feedFilter === "mine") list = list.filter((p) => p.authorId === state.user.uid);
    else if (uiState.feedFilter === "trending") list.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));

    if (uiState.feedTag !== "All") list = list.filter((p) => p.tag === uiState.feedTag);
    if (uiState.feedSearch) {
      list = list.filter((p) =>
        (p.text || "").toLowerCase().includes(uiState.feedSearch) ||
        (p.authorName || "").toLowerCase().includes(uiState.feedSearch) ||
        (p.tag || "").toLowerCase().includes(uiState.feedSearch)
      );
    }

    if (!list.length) {
      box.innerHTML = `<div class="p-10 bg-1 border b-hair rad-md text-center text-xs t-3">No posts match this filter yet. Be the first to post!</div>`;
      return;
    }

    box.innerHTML = list.map((post) => {
      const author = state.usersMap[post.authorId] || { displayName: post.authorName || "User" };
      const likes = post.likes || [];
      const liked = likes.includes(state.user.uid);
      const comments = post.comments || [];
      const showComments = uiState.expandedPostComments.has(post.id);
      const canMod = post.authorId === state.user.uid || isAdmin();

      return `
        <article class="bg-1 border b-hair rad-md p-4 space-y-3 shadow-sm">
          <div class="flex items-start justify-between gap-2">
            <button data-uprof="${post.authorId}" class="flex items-center gap-2.5 text-left min-w-0">
              ${renderUserAvatarHtml(author, 38, 10, true, true)}
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-xs font-bold t-1 hover:underline ${getNameplateClass(author)}">${escapeHtml(author.displayName || author.username)}</span>
                  ${isAdmin(author) ? `<span class="admin-pill">ADMIN</span>` : ""}
                  ${renderBadgeFlairHtml(author, escapeHtml)}
                </div>
                <div class="text-[11px] t-3 flex items-center gap-1.5">
                  <span>@${escapeHtml(author.username || "user")}</span>
                  <span>•</span>
                  <span>${relativeTime(post.createdAt)}</span>
                  ${post.tag ? `<span class="px-1.5 py-0.2 rad-sm text-[10px] font-semibold" style="background:var(--accent-subtle);color:var(--accent);">#${escapeHtml(post.tag)}</span>` : ""}
                </div>
              </div>
            </button>
            ${canMod ? `<button data-pdel="${post.id}" title="Delete Post" class="btn-ghost px-2 py-1 text-xs text-rose-400">🗑</button>` : ""}
          </div>

          ${post.text ? `<p class="text-[13px] t-2 whitespace-pre-wrap break-words leading-relaxed">${escapeHtml(post.text)}</p>` : ""}
          ${post.imageUrl ? `<img data-lightbox="${escapeHtml(post.imageUrl)}" src="${escapeHtml(post.imageUrl)}" class="w-full max-h-[420px] object-cover rad-md border b-hair cursor-zoom-in bg-0" />` : ""}

          <div class="pt-2 border-t b-hair flex items-center gap-2 flex-wrap">
            <button data-plike="${post.id}" class="px-2.5 py-1 rad-sm text-xs font-semibold flex items-center gap-1.5 transition-colors ${liked ? "bg-rose-500/15 text-rose-400" : "btn-ghost"}">
              <span>${liked ? "❤️" : "🤍"}</span><span>${likes.length}</span>
            </button>
            <button data-pcomm-toggle="${post.id}" class="btn-ghost px-2.5 py-1 text-xs font-semibold flex items-center gap-1.5">
              <span>💬</span><span>${comments.length} ${comments.length === 1 ? "Comment" : "Comments"}</span>
            </button>
          </div>

          ${showComments ? `
            <div class="pt-2 border-t b-hair space-y-2.5">
              <div class="space-y-2 max-h-60 scroll-y pr-1">
                ${comments.length === 0 ? `<div class="text-[11px] t-3">No comments yet. Start the thread!</div>` : comments.map((c) => {
                  const cu = state.usersMap[c.authorId] || { displayName: c.authorName || "User" };
                  return `
                    <div class="flex items-start gap-2 bg-2/70 p-2 rad-sm border b-hair">
                      ${renderUserAvatarHtml(cu, 24, 7, false, true)}
                      <div class="min-w-0 flex-1 text-xs">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-bold t-1 ${getNameplateClass(cu)}">${escapeHtml(cu.displayName || c.authorName)}</span>
                          <span class="text-[10px] t-3">${relativeTime(c.createdAt)}</span>
                        </div>
                        <div class="t-2 break-words mt-0.5">${escapeHtml(c.text)}</div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
              <form data-pcomm-form="${post.id}" class="flex gap-2">
                <input name="comment" required placeholder="Write a comment..." class="flex-1 input-field px-3 py-1.5 text-xs" />
                <button type="submit" class="btn-accent px-3 py-1.5 text-xs">Reply</button>
              </form>
            </div>
          ` : ""}
        </article>
      `;
    }).join("");

    box.querySelectorAll("[data-uprof]").forEach((b) => { b.onclick = () => openUserProfileModal(b.dataset.uprof); });
    box.querySelectorAll("[data-lightbox]").forEach((img) => { img.onclick = () => openImageLightbox(img.dataset.lightbox); });
    box.querySelectorAll("[data-pdel]").forEach((b) => {
      b.onclick = async () => {
        if (!confirm("Delete this post?")) return;
        await deleteDoc(doc(db, "posts", b.dataset.pdel));
        showToast("Post deleted");
      };
    });
    box.querySelectorAll("[data-plike]").forEach((b) => {
      b.onclick = async () => {
        const post = uiState.allPosts.find((x) => x.id === b.dataset.plike);
        if (!post) return;
        const liked = (post.likes || []).includes(state.user.uid);
        await updateDoc(doc(db, "posts", post.id), { likes: liked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid) });
      };
    });
    box.querySelectorAll("[data-pcomm-toggle]").forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.pcommToggle;
        if (uiState.expandedPostComments.has(id)) uiState.expandedPostComments.delete(id);
        else uiState.expandedPostComments.add(id);
        paintFeedList();
      };
    });
    box.querySelectorAll("[data-pcomm-form]").forEach((form) => {
      form.onsubmit = async (e) => {
        e.preventDefault();
        if (state.profile?.muted) return showToast(t("muted_notice"), "error");
        const postId = form.dataset.pcommForm;
        const txt = form.elements.comment.value.trim();
        if (!txt) return;
        form.elements.comment.value = "";
        const commentObj = {
          id: "c_" + Date.now() + "_" + Math.floor(Math.random() * 999),
          authorId: state.user.uid,
          authorName: state.profile?.displayName || "User",
          text: txt,
          createdAt: Date.now()
        };
        await updateDoc(doc(db, "posts", postId), { comments: arrayUnion(commentObj) });
        awardCoins(2);
      };
    });
  }

  function openCreatePostModal() {
    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="w-full max-w-md my-auto bg-1 border b-strong rad-lg p-5 space-y-3 shadow-2xl">
        <div class="flex items-center justify-between"><h3 class="text-sm font-bold t-1">${t("create_post")}</h3><button id="m-x" class="btn-ghost px-1.5">✕</button></div>
        <form id="post-modal-form" class="space-y-3 text-xs">
          <textarea id="pf-text" rows="4" required placeholder="What's happening on OmniHub?" class="w-full input-field p-3"></textarea>
          <input id="pf-img" type="url" placeholder="Optional image URL (https://...)" class="w-full input-field px-3 py-2" />
          <select id="pf-tag" class="w-full input-field px-3 py-2">
            <option value="">No Tag</option>
            ${INTEREST_TAGS.map((tg) => `<option value="${tg}">#${tg}</option>`).join("")}
          </select>
          <button type="submit" class="w-full btn-accent py-2 font-semibold">Publish (+${isUserVip(state.profile) ? 35 : 15} 🪙)</button>
        </form>
      </div>
    `;
    root.classList.remove("hidden");
    document.getElementById("m-x").onclick = closeModal;
    root.onclick = (e) => { if (e.target === root) closeModal(); };
    document.getElementById("post-modal-form").onsubmit = async (e) => {
      e.preventDefault();
      await publishPost({
        text: document.getElementById("pf-text").value.trim(),
        imageUrl: document.getElementById("pf-img").value.trim(),
        tag: document.getElementById("pf-tag").value
      });
      closeModal();
    };
  }

  // ==========================================================================
  // RESTORED WATCH HUB (Full Scrollable Grid + Full YouTube-Style Watch Page)
  // ==========================================================================
  function renderWatchView(forceVideoId = null) {
    clearChatListeners();
    if (forceVideoId) uiState.activeVideoId = forceVideoId;

    document.getElementById("main-header-icon").textContent = "🎬";
    document.getElementById("main-header-title").textContent = t("nav_watch");
    const sub = document.getElementById("main-header-sub");
    sub.textContent = uiState.activeVideoId ? "Now Watching" : "Stream videos, clips, and creator uploads";
    sub.classList.remove("hidden");

    document.getElementById("main-header-actions").innerHTML = `
      ${uiState.activeVideoId ? `<button id="wh-back-btn" class="btn-ghost border b-hair px-2.5 py-1 text-xs font-semibold">← All Videos</button>` : ""}
      <button id="btn-new-vid" class="btn-accent px-3 py-1.5 text-xs">+ ${t("upload_video")}</button>
    `;
    document.getElementById("btn-new-vid").onclick = () => openUploadVideoModal(null);
    if (document.getElementById("wh-back-btn")) {
      document.getElementById("wh-back-btn").onclick = () => {
        uiState.activeVideoId = null;
        window.history.replaceState({}, "", location.pathname);
        renderWatchView();
      };
    }

    const ws = document.getElementById("workspace-body");
    ws.innerHTML = `<div id="watch-root" class="flex-1 min-h-0 flex flex-col overflow-hidden"></div>`;

    state.unsubs.chat.push(onSnapshot(query(collection(db, "videos"), orderBy("createdAt", "desc"), limit(100)), (snap) => {
      const list = [];
      snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
      uiState.allVideos = list;
      if (uiState.activeVideoId) paintWatchPlayerPage();
      else paintWatchBrowsePage();
    }));
  }

  function paintWatchBrowsePage() {
    const root = document.getElementById("watch-root");
    if (!root) return;

    let visible = uiState.allVideos.filter((v) => canViewVideo(v, false));
    if (uiState.watchMineOnly) visible = visible.filter((v) => v.authorId === state.user.uid);
    if (state.watchCategory !== "All") visible = visible.filter((v) => v.category === state.watchCategory);
    if (uiState.watchSearch) {
      visible = visible.filter((v) =>
        (v.title || "").toLowerCase().includes(uiState.watchSearch) ||
        (v.description || "").toLowerCase().includes(uiState.watchSearch) ||
        (v.authorName || "").toLowerCase().includes(uiState.watchSearch)
      );
    }
    if (uiState.watchSort === "views") visible.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    else if (uiState.watchSort === "likes") visible.sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0));

    root.innerHTML = `
      <!-- WatchHub Sticky Controls -->
      <div class="px-4 py-2.5 border-b b-hair bg-1/60 space-y-2 shrink-0">
        <div class="flex flex-wrap items-center gap-2">
          <input id="wh-search" type="text" value="${escapeHtml(uiState.watchSearch)}" placeholder="Search Watch Hub videos or creators..." class="flex-1 min-w-[180px] input-field px-3 py-1.5 text-xs" />
          <select id="wh-sort" class="input-field px-2.5 py-1.5 text-xs">
            <option value="latest" ${uiState.watchSort === "latest" ? "selected" : ""}>Newest</option>
            <option value="views" ${uiState.watchSort === "views" ? "selected" : ""}>Most Viewed</option>
            <option value="likes" ${uiState.watchSort === "likes" ? "selected" : ""}>Most Liked</option>
          </select>
          <button id="wh-mine" class="px-3 py-1.5 rad-sm text-xs font-semibold border ${uiState.watchMineOnly ? "btn-accent border-transparent" : "btn-ghost b-hair"}">My Studio</button>
        </div>
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${WATCH_CATEGORIES.map((c) => `
            <button data-wcat="${c}" class="px-3 py-1 rad-sm text-xs font-semibold whitespace-nowrap ${state.watchCategory === c ? "btn-accent" : "bg-2 hover:bg-3 t-2"}">${c}</button>
          `).join("")}
        </div>
      </div>

      <!-- Fully Scrollable Video Grid -->
      <div id="watch-scroll" class="flex-1 min-h-0 scroll-y p-4 pb-16">
        ${!visible.length
          ? `<div class="py-16 text-center space-y-2">
               <div class="text-4xl">🎬</div>
               <div class="text-sm font-bold t-1">No videos found</div>
               <div class="text-xs t-3">Upload a YouTube link or direct MP4 to start Watch Hub!</div>
             </div>`
          : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              ${visible.map((v) => {
                const author = state.usersMap[v.authorId] || { displayName: v.authorName || "Creator" };
                const media = parseVideoSource(v.videoUrl);
                const thumb = v.thumbnailUrl || media.autoThumb;
                const vis = v.visibility || "public";
                return `
                  <div data-open-vid="${v.id}" class="watch-card cursor-pointer flex flex-col">
                    <div class="aspect-video bg-0 relative overflow-hidden flex items-center justify-center">
                      ${thumb
                        ? `<img src="${escapeHtml(thumb)}" class="w-full h-full object-cover" loading="lazy" />`
                        : `<div class="w-full h-full flex items-center justify-center text-4xl" style="background:linear-gradient(135deg,#1e1f22,#2b2d31);">🎬</div>`}
                      <div class="watch-play-overlay absolute inset-0 flex items-center justify-center">
                        <div class="w-12 h-12 rounded-full bg-black/75 border border-white/30 flex items-center justify-center text-white text-lg pl-0.5">▶</div>
                      </div>
                      <span class="absolute bottom-2 right-2 px-1.5 py-0.5 rad-sm bg-black/80 text-[10px] text-white font-semibold">${escapeHtml(v.category || "Video")}</span>
                      ${vis !== "public" ? `<div class="absolute top-2 left-2">${visibilityBadge(vis)}</div>` : ""}
                    </div>
                    <div class="p-3 flex items-start gap-2.5 flex-1">
                      ${renderUserAvatarHtml(author, 32, 8, false, true)}
                      <div class="min-w-0 flex-1">
                        <div class="text-[13px] font-bold t-1 line-clamp-2 leading-snug">${escapeHtml(v.title)}</div>
                        <div class="text-[11px] t-3 mt-1 flex items-center gap-1 truncate">
                          <span class="${getNameplateClass(author)}">${escapeHtml(author.displayName || author.username)}</span>
                          ${isUserVip(author) ? `<span>👑</span>` : ""}
                        </div>
                        <div class="text-[11px] t-3 mt-0.5 flex items-center gap-2">
                          <span>👁 ${Number(v.views || 0).toLocaleString()}</span>
                          <span>•</span>
                          <span>❤️ ${(v.likes || []).length}</span>
                          <span>•</span>
                          <span>${relativeTime(v.createdAt)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>`}
      </div>
    `;

    document.getElementById("wh-search").oninput = (e) => {
      uiState.watchSearch = e.target.value.trim().toLowerCase();
      paintWatchBrowsePage();
    };
    document.getElementById("wh-sort").onchange = (e) => {
      uiState.watchSort = e.target.value;
      paintWatchBrowsePage();
    };
    document.getElementById("wh-mine").onclick = () => {
      uiState.watchMineOnly = !uiState.watchMineOnly;
      paintWatchBrowsePage();
    };
    root.querySelectorAll("[data-wcat]").forEach((b) => {
      b.onclick = () => { state.watchCategory = b.dataset.wcat; paintWatchBrowsePage(); };
    });
    root.querySelectorAll("[data-open-vid]").forEach((card) => {
      card.onclick = () => openVideoPage(card.dataset.openVid);
    });
  }

  async function openVideoPage(videoId) {
    uiState.activeVideoId = videoId;
    // Update URL so share links work on GitHub Pages
    try {
      const u = new URL(location.href);
      u.searchParams.set("video", videoId);
      window.history.replaceState({}, "", u.toString());
    } catch {}

    updateDoc(doc(db, "videos", videoId), { views: increment(1) }).catch(() => {});
    const nextW = Number(state.profile?.stats?.videosWatched || 0) + 1;
    updateDoc(doc(db, "users", state.user.uid), { "stats.videosWatched": increment(1) }).catch(() => {});
    checkAndAwardAchievements({ videosWatched: nextW });
    renderWatchView(videoId);
  }

  async function openVideoById(videoId) {
    state.view = "watch";
    const snap = await getDoc(doc(db, "videos", videoId));
    if (!snap.exists()) {
      showToast("Video not found.", "error");
      return renderWatchView();
    }
    const v = { id: snap.id, ...snap.data() };
    if (!canViewVideo(v, true)) {
      showToast("This video is private or restricted.", "error");
      return renderWatchView();
    }
    openVideoPage(videoId);
  }

  function paintWatchPlayerPage() {
    const root = document.getElementById("watch-root");
    if (!root) return;
    const v = uiState.allVideos.find((x) => x.id === uiState.activeVideoId);
    if (!v || !canViewVideo(v, true)) {
      root.innerHTML = `<div class="p-10 text-center text-xs t-3">Video unavailable or removed.</div>`;
      return;
    }

    const media = parseVideoSource(v.videoUrl);
    const author = state.usersMap[v.authorId] || { displayName: v.authorName || "Creator" };
    const likes = v.likes || [];
    const liked = likes.includes(state.user.uid);
    const comments = v.comments || [];
    const canEdit = v.authorId === state.user.uid || isAdmin();
    const upNext = uiState.allVideos.filter((x) => x.id !== v.id && canViewVideo(x, false)).slice(0, 10);

    root.innerHTML = `
      <div id="watch-player-scroll" class="flex-1 min-h-0 scroll-y">
        <div class="${uiState.theaterMode ? "max-w-7xl" : "max-w-6xl"} mx-auto p-3 sm:p-5 pb-16 flex flex-col ${uiState.theaterMode ? "" : "lg:flex-row"} gap-5">
          <!-- Left / Main Video Column -->
          <div class="flex-1 min-w-0 space-y-4">
            <!-- Player Box -->
            <div class="w-full aspect-video bg-black rad-md overflow-hidden border b-strong shadow-2xl">
              ${media.type === "iframe"
                ? `<iframe src="${escapeHtml(media.src)}" class="w-full h-full" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
                : `<video src="${escapeHtml(media.src)}" controls playsinline class="w-full h-full bg-black"></video>`}
            </div>

            <!-- Title & Actions -->
            <div class="space-y-3">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="space-y-1 min-w-0">
                  <h1 class="text-base sm:text-lg font-extrabold t-1 leading-snug">${escapeHtml(v.title)}</h1>
                  <div class="text-xs t-3 flex flex-wrap items-center gap-2">
                    <span>👁 ${Number(v.views || 0).toLocaleString()} views</span>
                    <span>•</span>
                    <span>${relativeTime(v.createdAt)}</span>
                    <span>•</span>
                    <span class="px-1.5 py-0.5 rad-sm bg-1 border b-hair t-2 text-[11px]">${escapeHtml(v.category || "Video")}</span>
                    ${visibilityBadge(v.visibility || "public")}
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  <button id="wp-like" class="px-3 py-1.5 rad-sm text-xs font-semibold border ${liked ? "bg-rose-500/15 border-rose-500/50 text-rose-400" : "bg-1 b-hair t-1 hover:bg-3"}">
                    ${liked ? "❤️" : "🤍"} ${likes.length}
                  </button>
                  <button id="wp-share" class="px-3 py-1.5 rad-sm text-xs font-semibold bg-1 border b-hair t-1 hover:bg-3">🔗 Share Link</button>
                  <button id="wp-theater" class="hidden lg:inline-flex px-3 py-1.5 rad-sm text-xs font-semibold bg-1 border b-hair t-1 hover:bg-3">${uiState.theaterMode ? "◧ Standard" : "▬ Theater"}</button>
                  ${canEdit ? `<button id="wp-edit" class="px-3 py-1.5 rad-sm text-xs font-semibold bg-1 border b-hair t-1 hover:bg-3">✏️ Edit</button>` : ""}
                  ${canEdit ? `<button id="wp-del" class="px-3 py-1.5 rad-sm text-xs font-semibold bg-1 border b-hair text-rose-400 hover:bg-3">🗑</button>` : ""}
                </div>
              </div>

              <!-- Creator Bar -->
              <div class="p-3 bg-1 border b-hair rad-md flex flex-wrap items-center justify-between gap-3">
                <button id="wp-creator" class="flex items-center gap-2.5 text-left min-w-0">
                  ${renderUserAvatarHtml(author, 40, 10, true, true)}
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-sm font-bold t-1 hover:underline ${getNameplateClass(author)}">${escapeHtml(author.displayName || author.username)}</span>
                      ${renderBadgeFlairHtml(author, escapeHtml)}
                    </div>
                    <div class="text-[11px] t-3">@${escapeHtml(author.username || "creator")}</div>
                  </div>
                </button>
                ${v.authorId !== state.user.uid ? `<button id="wp-dm" class="btn-accent px-3.5 py-1.5 text-xs">💬 Message Creator</button>` : ""}
              </div>

              <!-- Description -->
              ${v.description ? `
                <div class="p-3.5 bg-1 border b-hair rad-md text-xs t-2 whitespace-pre-wrap leading-relaxed">${escapeHtml(v.description)}</div>
              ` : ""}
            </div>

            <!-- Comments Section -->
            <div class="bg-1 border b-hair rad-md p-4 space-y-3">
              <div class="text-xs font-bold t-1">💬 Comments (${comments.length})</div>
              <form id="wp-comm-form" class="flex gap-2">
                <input id="wp-comm-inp" required placeholder="Add a public comment..." class="flex-1 input-field px-3 py-2 text-xs" />
                <button type="submit" class="btn-accent px-4 py-2 text-xs">Comment</button>
              </form>
              <div class="space-y-2.5 pt-1">
                ${comments.length === 0 ? `<div class="text-xs t-3 py-2">No comments yet. Be the first!</div>` : comments.slice().reverse().map((c) => {
                  const cu = state.usersMap[c.authorId] || { displayName: c.authorName || "User" };
                  return `
                    <div class="flex items-start gap-2.5 p-2.5 bg-2/70 rad-sm border b-hair">
                      ${renderUserAvatarHtml(cu, 28, 8, false, true)}
                      <div class="min-w-0 flex-1 text-xs">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-bold t-1 ${getNameplateClass(cu)}">${escapeHtml(cu.displayName || c.authorName)}</span>
                          <span class="text-[10px] t-3">${relativeTime(c.createdAt)}</span>
                        </div>
                        <div class="t-2 mt-0.5 break-words">${escapeHtml(c.text)}</div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          </div>

          <!-- Right / Up Next Recommendations Column -->
          <div class="${uiState.theaterMode ? "w-full" : "lg:w-80"} shrink-0 space-y-3">
            <div class="text-xs font-bold uppercase tracking-wider t-3">Up Next on Watch Hub</div>
            <div class="${uiState.theaterMode ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" : "space-y-2.5"}">
              ${!upNext.length ? `<div class="text-xs t-3">No other videos yet.</div>` : upNext.map((uv) => {
                const um = parseVideoSource(uv.videoUrl);
                const ut = uv.thumbnailUrl || um.autoThumb;
                const ua = state.usersMap[uv.authorId] || { displayName: uv.authorName || "Creator" };
                return `
                  <button data-upnext="${uv.id}" class="w-full p-2 bg-1 hover:bg-3 border b-hair rad-md flex gap-2.5 text-left transition-colors">
                    <div class="w-32 aspect-video bg-0 rad-sm overflow-hidden shrink-0 flex items-center justify-center">
                      ${ut ? `<img src="${escapeHtml(ut)}" class="w-full h-full object-cover" />` : `<span class="text-xl">🎬</span>`}
                    </div>
                    <div class="min-w-0 flex-1 space-y-0.5">
                      <div class="text-xs font-bold t-1 line-clamp-2 leading-snug">${escapeHtml(uv.title)}</div>
                      <div class="text-[11px] t-3 truncate">${escapeHtml(ua.displayName)}</div>
                      <div class="text-[10px] t-3">👁 ${Number(uv.views || 0)} • ${relativeTime(uv.createdAt)}</div>
                    </div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("wp-creator").onclick = () => openUserProfileModal(v.authorId);
    if (document.getElementById("wp-dm")) document.getElementById("wp-dm").onclick = () => startOrOpenDm(v.authorId);
    document.getElementById("wp-like").onclick = async () => {
      await updateDoc(doc(db, "videos", v.id), { likes: liked ? arrayRemove(state.user.uid) : arrayUnion(state.user.uid) });
    };
    document.getElementById("wp-share").onclick = () => {
      const shareUrl = `${location.origin}${location.pathname}?video=${v.id}`;
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      showToast("Direct Watch Hub link copied!", "success");
    };
    const thBtn = document.getElementById("wp-theater");
    if (thBtn) thBtn.onclick = () => { uiState.theaterMode = !uiState.theaterMode; paintWatchPlayerPage(); };
    if (document.getElementById("wp-edit")) document.getElementById("wp-edit").onclick = () => openUploadVideoModal(v);
    if (document.getElementById("wp-del")) {
      document.getElementById("wp-del").onclick = async () => {
        if (!confirm("Delete this video permanently?")) return;
        await deleteDoc(doc(db, "videos", v.id));
        uiState.activeVideoId = null;
        showToast("Video deleted");
        renderWatchView();
      };
    }
    document.getElementById("wp-comm-form").onsubmit = async (e) => {
      e.preventDefault();
      if (state.profile?.muted) return showToast(t("muted_notice"), "error");
      const txt = document.getElementById("wp-comm-inp").value.trim();
      if (!txt) return;
      document.getElementById("wp-comm-inp").value = "";
      await updateDoc(doc(db, "videos", v.id), {
        comments: arrayUnion({
          id: "vc_" + Date.now(),
          authorId: state.user.uid,
          authorName: state.profile?.displayName || "User",
          text: txt,
          createdAt: Date.now()
        })
      });
      awardCoins(2);
    };
    root.querySelectorAll("[data-upnext]").forEach((b) => {
      b.onclick = () => openVideoPage(b.dataset.upnext);
    });
  }

  // ==========================================================================
  // UPLOAD / EDIT VIDEO MODAL (With Specific-Users Visibility Picker)
  // ==========================================================================
  function openUploadVideoModal(editVideo = null) {
    const isEdit = Boolean(editVideo);
    const selectedUsers = new Set(editVideo?.allowedUsers || []);
    const allOtherUsers = Object.values(state.usersMap).filter((u) => u.uid !== state.user.uid);

    const root = document.getElementById("modal-root");
    root.innerHTML = `
      <div class="w-full max-w-lg max-h-[90dvh] my-auto bg-1 border b-strong rad-lg shadow-2xl overflow-hidden flex flex-col">
        <div class="px-5 py-3.5 border-b b-hair bg-0 flex items-center justify-between shrink-0">
          <h3 class="text-sm font-bold t-1">${isEdit ? "✏️ Edit Video" : `🎬 ${t("upload_video")}`}</h3>
          <button id="m-x" class="btn-ghost px-1.5">✕</button>
        </div>
        <form id="vid-form" class="flex-1 min-h-0 scroll-y p-5 space-y-3 text-xs">
          <div>
            <label class="block font-semibold t-2 mb-1">Title</label>
            <input id="vf-title" required value="${escapeHtml(editVideo?.title || "")}" placeholder="Awesome Gameplay Highlights" class="w-full input-field px-3 py-2" />
          </div>
          <div>
            <label class="block font-semibold t-2 mb-1">Video URL (YouTube, Shorts, Vimeo, or MP4)</label>
            <input id="vf-url" type="url" required value="${escapeHtml(editVideo?.videoUrl || "")}" placeholder="https://www.youtube.com/watch?v=..." class="w-full input-field px-3 py-2" />
          </div>
          <div>
            <label class="block font-semibold t-2 mb-1">Thumbnail URL <span class="t-3 font-normal">(auto-filled for YouTube if blank)</span></label>
            <input id="vf-thumb" type="url" value="${escapeHtml(editVideo?.thumbnailUrl || "")}" placeholder="https://..." class="w-full input-field px-3 py-2" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold t-2 mb-1">Category</label>
              <select id="vf-cat" class="w-full input-field px-2.5 py-2">
                ${WATCH_CATEGORIES.filter((c) => c !== "All").map((c) => `<option ${editVideo?.category === c ? "selected" : ""}>${c}</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block font-semibold t-2 mb-1">Visibility</label>
              <select id="vf-vis" class="w-full input-field px-2.5 py-2">
                ${Object.entries(VIDEO_VISIBILITY).map(([k, info]) => `<option value="${k}" ${(editVideo?.visibility || "public") === k ? "selected" : ""}>${info.label}</option>`).join("")}
              </select>
            </div>
          </div>
          <p id="vf-vis-desc" class="text-[11px] t-3">${VIDEO_VISIBILITY[editVideo?.visibility || "public"].desc}</p>

          <!-- Specific Users Multi-Select -->
          <div id="vf-spec-box" class="${(editVideo?.visibility || "public") === "specific" ? "" : "hidden"} p-3 bg-2 border b-hair rad-sm space-y-2">
            <div class="font-semibold t-1">Select Allowed Viewers</div>
            <div class="max-h-36 scroll-y space-y-1">
              ${!allOtherUsers.length ? `<div class="t-3">No other users registered yet.</div>` : allOtherUsers.map((u) => `
                <label class="flex items-center gap-2 p-1.5 rad-sm hover:bg-3 cursor-pointer">
                  <input type="checkbox" class="vf-ucheck" value="${u.uid}" ${selectedUsers.has(u.uid) ? "checked" : ""} />
                  <span class="t-1 font-medium">${escapeHtml(u.displayName || u.username)}</span>
                  <span class="t-3">@${escapeHtml(u.username || "")}</span>
                </label>
              `).join("")}
            </div>
          </div>

          <div>
            <label class="block font-semibold t-2 mb-1">Description</label>
            <textarea id="vf-desc" rows="3" placeholder="Tell viewers about your video..." class="w-full input-field p-2.5">${escapeHtml(editVideo?.description || "")}</textarea>
          </div>

          <button type="submit" class="w-full btn-accent py-2.5 font-semibold">
            ${isEdit ? "Save Video Changes" : `Publish Video (+${isUserVip(state.profile) ? 75 : 30} 🪙)`}
          </button>
        </form>
      </div>
    `;
    root.classList.remove("hidden");
    document.getElementById("m-x").onclick = closeModal;
    root.onclick = (e) => { if (e.target === root) closeModal(); };

    const visSel = document.getElementById("vf-vis");
    visSel.onchange = () => {
      const val = visSel.value;
      document.getElementById("vf-vis-desc").textContent = VIDEO_VISIBILITY[val]?.desc || "";
      document.getElementById("vf-spec-box").classList.toggle("hidden", val !== "specific");
    };

    document.getElementById("vid-form").onsubmit = async (e) => {
      e.preventDefault();
      const videoUrl = document.getElementById("vf-url").value.trim();
      const parsed = parseVideoSource(videoUrl);
      const thumbnailUrl = document.getElementById("vf-thumb").value.trim() || parsed.autoThumb || "";
      const visibility = visSel.value;
      const allowedUsers = visibility === "specific"
        ? [...root.querySelectorAll(".vf-ucheck:checked")].map((c) => c.value)
        : [];

      const payload = {
        title: document.getElementById("vf-title").value.trim(),
        videoUrl,
        thumbnailUrl,
        category: document.getElementById("vf-cat").value,
        visibility,
        allowedUsers,
        description: document.getElementById("vf-desc").value.trim()
      };

      try {
        if (isEdit) {
          await updateDoc(doc(db, "videos", editVideo.id), payload);
          showToast("Video updated!", "success");
        } else {
          await addDoc(collection(db, "videos"), {
            ...payload,
            authorId: state.user.uid,
            authorName: state.profile?.displayName || "Creator",
            views: 0,
            likes: [],
            comments: [],
            createdAt: Date.now()
          });
          const nextV = Number(state.profile?.stats?.videosCreated || 0) + 1;
          await updateDoc(doc(db, "users", state.user.uid), { "stats.videosCreated": increment(1) });
          awardCoins(30);
          checkAndAwardAchievements({ videosCreated: nextV });
          showToast("Video published to Watch Hub!", "success");
        }
        closeModal();
      } catch (err) {
        showToast("Failed to save video: " + err.message, "error");
      }
    };
  }

  return {
    renderFeedView,
    renderWatchView,
    openVideoById,
    openCreatePostModal,
    openUploadVideoModal
  };
}

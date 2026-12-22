/**
 * Telegram Mini App SDK wrapper + Vercel/Supabase API client for $WIENER DOGE RUNNER v8.4.
 * Gracefully degrades to local browser mode when opened outside Telegram.
 */
(() => {
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  const isTelegram = Boolean(tg && tg.initData && tg.initData.length > 0);

  let serverProfile = null;
  let shareAppUrl = "";

  function applySafeAreaVars() {
    if (!tg) return;
    const root = document.documentElement;
    const sa = tg.safeAreaInset || {};
    const csa = tg.contentSafeAreaInset || {};
    const top = (sa.top || 0) + (csa.top || 0);
    const bottom = (sa.bottom || 0) + (csa.bottom || 0);
    const left = (sa.left || 0) + (csa.left || 0);
    const right = (sa.right || 0) + (csa.right || 0);
    root.style.setProperty("--tg-top-inset", `${top}px`);
    root.style.setProperty("--tg-bottom-inset", `${bottom}px`);
    root.style.setProperty("--tg-left-inset", `${left}px`);
    root.style.setProperty("--tg-right-inset", `${right}px`);
  }

  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
      if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#140D24");
      if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#140D24");
      if (typeof tg.requestFullscreen === "function" && window.innerWidth <= 960) {
        try {
          tg.requestFullscreen();
        } catch {}
      }
      applySafeAreaVars();
      if (typeof tg.onEvent === "function") {
        tg.onEvent("safeAreaChanged", applySafeAreaVars);
        tg.onEvent("contentSafeAreaChanged", applySafeAreaVars);
        tg.onEvent("viewportChanged", applySafeAreaVars);
      }
    } catch {}
  }

  const haptics = {
    jump() {
      try { tg?.HapticFeedback?.impactOccurred("light"); } catch {}
    },
    hotdog() {
      try { tg?.HapticFeedback?.selectionChanged(); } catch {}
    },
    newBest() {
      try { tg?.HapticFeedback?.notificationOccurred("success"); } catch {}
    },
    bonk() {
      try { tg?.HapticFeedback?.notificationOccurred("error"); } catch {}
    },
    tap() {
      try { tg?.HapticFeedback?.impactOccurred("soft"); } catch {}
    }
  };

  function getLocalUserPreview() {
    const u = tg?.initDataUnsafe?.user;
    if (u) {
      return {
        telegram_id: u.id,
        username: u.username || null,
        first_name: u.first_name || "Runner",
        photo_url: u.photo_url || null
      };
    }
    return {
      telegram_id: null,
      username: null,
      first_name: "Guest Runner",
      photo_url: null
    };
  }

  function getDisplayName(userObj) {
    if (!userObj) return "Guest Runner";
    if (userObj.username) return `@${userObj.username}`;
    return userObj.first_name || "Runner";
  }

  async function apiFetch(path, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };
    if (isTelegram && tg.initData) {
      headers["x-telegram-init-data"] = tg.initData;
    }
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }

  async function syncAuth() {
    if (!isTelegram) {
      return { ok: false, offline: true, reason: "browser_mode", player: null };
    }
    try {
      const data = await apiFetch("/api/auth", { method: "POST", body: JSON.stringify({}) });
      serverProfile = data.player || null;
      shareAppUrl = data.appUrl || "";
      return { ok: true, player: serverProfile };
    } catch (err) {
      return { ok: false, offline: true, reason: err.message, player: null };
    }
  }

  async function submitScore({ score, hotdogs, durationMs }) {
    if (!isTelegram) {
      return { ok: false, offline: true, reason: "Open in Telegram to save scores to the global leaderboard." };
    }
    try {
      const data = await apiFetch("/api/score", {
        method: "POST",
        body: JSON.stringify({
          score: Math.floor(score),
          hotdogs: Math.floor(hotdogs),
          smashes: 0,
          durationMs: Math.floor(durationMs)
        })
      });
      serverProfile = data.player || serverProfile;
      return { ok: true, isNewBest: Boolean(data.isNewBest), player: serverProfile };
    } catch (err) {
      return { ok: false, offline: true, reason: err.message };
    }
  }

  async function fetchLeaderboard(scope = "all_time") {
    const preview = serverProfile || getLocalUserPreview();
    const q = new URLSearchParams({ scope, limit: "50" });
    if (preview?.telegram_id) q.set("telegramId", String(preview.telegram_id));
    return apiFetch(`/api/leaderboard?${q.toString()}`, { method: "GET" });
  }

  function shareScore(score, hotdogs) {
    const text = `I scored ${Math.floor(score).toLocaleString()} points and collected ${hotdogs} hotdogs in $WIENER DOGE RUNNER on Solana. Beat my run!`;
    const url = shareAppUrl || window.location.origin;
    const shareLink = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;

    if (tg && typeof tg.openTelegramLink === "function") {
      tg.openTelegramLink(shareLink);
    } else if (navigator.share) {
      navigator.share({ title: "$WIENER DOGE RUNNER", text, url }).catch(() => {});
    } else {
      window.open(shareLink, "_blank", "noopener");
    }
  }

  initTelegram();

  window.WienerTG = {
    isTelegram,
    haptics,
    getLocalUserPreview,
    getDisplayName,
    getProfile: () => serverProfile,
    syncAuth,
    submitScore,
    fetchLeaderboard,
    shareScore
  };
})();

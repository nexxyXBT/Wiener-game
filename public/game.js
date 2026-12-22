(() => {
  const TG = window.WienerTG;
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Skin Catalog (Classic default + 5 custom Wiener Doge skins with aligned movement sprites)
  const SKINS = [
    {
      id: "classic",
      name: "Classic Wiener",
      shortName: "Classic",
      cost: 0,
      desc: "Original black-and-tan dachshund in galaxy shades and gold heart collar.",
      thumb: "assets/run_1.png",
      runKeys: ["run_1", "run_2", "run_3", "run_4", "run_5"],
      jumpKey: "jump",
      duckKey: "duck",
      bonkedKey: "bonked",
      scaleFactor: 0.285
    },
    {
      id: "hotdog",
      name: "Hotdog Wiener",
      shortName: "Hotdog",
      cost: 150,
      desc: "Toasted sesame bun, mustard zigzag ribbon, and white chef toque.",
      thumb: "assets/skins/hotdog/run_1.png",
      runKeys: ["skin_hotdog_run_1", "skin_hotdog_run_2"],
      jumpKey: "skin_hotdog_jump",
      duckKey: null,
      bonkedKey: null,
      scaleFactor: 0.331
    },
    {
      id: "cyber",
      name: "Cyber Wiener",
      shortName: "Cyber",
      cost: 200,
      desc: "Royal-purple and bullion-gold exo-armor with twin back thrusters.",
      thumb: "assets/skins/cyber/run_1.png",
      runKeys: ["skin_cyber_run_1", "skin_cyber_run_2"],
      jumpKey: "skin_cyber_jump",
      duckKey: null,
      bonkedKey: null,
      scaleFactor: 0.331
    },
    {
      id: "astro",
      name: "Astro Wiener",
      shortName: "Astro",
      cost: 250,
      desc: "Pearl-white spacesuit, open glass helmet dome, and rocket pack.",
      thumb: "assets/skins/astro/run_1.png",
      runKeys: ["skin_astro_run_1", "skin_astro_run_2"],
      jumpKey: "skin_astro_jump",
      duckKey: null,
      bonkedKey: null,
      scaleFactor: 0.331
    },
    {
      id: "ninja",
      name: "Ninja Wiener",
      shortName: "Ninja",
      cost: 300,
      desc: "Midnight shinobi wrap, crimson headband and scarf, and back scroll.",
      thumb: "assets/skins/ninja/run_1.png",
      runKeys: ["skin_ninja_run_1", "skin_ninja_run_2"],
      jumpKey: "skin_ninja_jump",
      duckKey: null,
      bonkedKey: null,
      scaleFactor: 0.331
    },
    {
      id: "king",
      name: "Royal King Wiener",
      shortName: "Royal King",
      cost: 350,
      desc: "Ermine-trimmed purple velvet cape and jeweled bullion crown.",
      thumb: "assets/skins/king/run_1.png",
      runKeys: ["skin_king_run_1", "skin_king_run_2"],
      jumpKey: "skin_king_jump",
      duckKey: null,
      bonkedKey: null,
      scaleFactor: 0.331
    }
  ];

  function getSkinById(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  // Dynamic fullscreen viewport metrics
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let groundY = vh * 0.855;
  let unitScale = 0.6;

  function computeGroundY() {
    const img = sprites.background;
    if (img && img.naturalHeight > 0) {
      const scale = Math.max(vh / img.naturalHeight, vw / img.naturalWidth);
      const tileH = img.naturalHeight * scale;
      const yOffset = vh - tileH;
      return Math.max(vh * 0.72, Math.min(vh * 0.90, yOffset + tileH * 0.855));
    }
    return vh * 0.855;
  }

  function resizeCanvas() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isPortrait = vh > vw;
    groundY = computeGroundY();

    unitScale = isPortrait
      ? Math.max(0.40, Math.min(0.56, vw / 820))
      : Math.max(0.54, Math.min(0.84, Math.min(vh / 860, vw / 1380)));

    player.x = isPortrait ? Math.max(66, vw * 0.19) : Math.min(210, vw * 0.18);
    if (player.onGround) {
      player.y = groundY;
    }
  }

  const RUN_BOB_5 = [-3.5, -1.5, 1.0, 0.0, -2.5];
  const RUN_BOB_2 = [-4.0, 0.5];

  const ASSET_SPECS = [
    { key: "run_1", label: "Classic Gallop 1", path: "assets/run_1.png" },
    { key: "run_2", label: "Classic Gallop 2", path: "assets/run_2.png" },
    { key: "run_3", label: "Classic Gallop 3", path: "assets/run_3.png" },
    { key: "run_4", label: "Classic Gallop 4", path: "assets/run_4.png" },
    { key: "run_5", label: "Classic Gallop 5", path: "assets/run_5.png" },
    { key: "jump", label: "Classic Jump", path: "assets/jump.png" },
    { key: "duck", label: "Classic Belly-Slide", path: "assets/duck.png" },
    { key: "bonked", label: "Classic Bonked", path: "assets/bonked.png" },
    { key: "hotdog", label: "Hotdog Coin", path: "assets/hotdog.png" },
    { key: "obstacle_candle", label: "Red Crash Candle", path: "assets/obstacle_candle.png" },
    { key: "obstacle_hydrant", label: "Cyber Fire Hydrant", path: "assets/obstacle_hydrant.png" },
    { key: "obstacle_card", label: "Crimson Flying Card", path: "assets/obstacle_card.png" },
    { key: "background", label: "Royal Boulevard Scenery", path: "assets/background.jpg" }
  ];

  // Add all 15 custom skin movement sprites to preload list
  const SKIN_ASSET_SPECS = [];
  for (const s of SKINS) {
    if (s.id === "classic") continue;
    SKIN_ASSET_SPECS.push(
      { key: `skin_${s.id}_run_1`, path: `assets/skins/${s.id}/run_1.png` },
      { key: `skin_${s.id}_run_2`, path: `assets/skins/${s.id}/run_2.png` },
      { key: `skin_${s.id}_jump`, path: `assets/skins/${s.id}/jump.png` }
    );
  }

  const sprites = {};

  // Web Audio Synth SFX (including cartoon bonk + "awhu awhu awhu" puppy whine)
  let audioCtx = null;
  let muted = localStorage.getItem("wiener_doge_muted") === "1";

  // Chill looping background music (respects mute toggle + autoplay unlock)
  const bgm = new Audio("assets/bgm.mp3?v=8.4");
  bgm.loop = true;
  bgm.preload = "auto";
  bgm.volume = 0.10;
  bgm.muted = muted;

  function tryPlayBgm() {
    if (muted) return;
    const p = bgm.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  function syncBgmState() {
    bgm.muted = muted;
    if (muted) {
      bgm.pause();
    } else {
      tryPlayBgm();
    }
  }

  function ensureAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  }

  function tone(freq, endFreq, dur, type = "triangle", gainVal = 0.11) {
    if (muted) return;
    try {
      ensureAudio();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur);
    } catch {}
  }

  // Cartoon crash BONK impact + 3 cascading dog whines ("awhu, awhu, awhu")
  function playBonkWhine() {
    if (muted) return;
    try {
      ensureAudio();
      const now = audioCtx.currentTime;

      // 1. Hollow cartoon BONK impact thump
      const bonkOsc = audioCtx.createOscillator();
      const bonkGain = audioCtx.createGain();
      bonkOsc.type = "triangle";
      bonkOsc.frequency.setValueAtTime(240, now);
      bonkOsc.frequency.exponentialRampToValueAtTime(64, now + 0.12);
      bonkGain.gain.setValueAtTime(0.24, now);
      bonkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      bonkOsc.connect(bonkGain);
      bonkGain.connect(audioCtx.destination);
      bonkOsc.start(now);
      bonkOsc.stop(now + 0.14);

      // Woody knock overtone
      const knockOsc = audioCtx.createOscillator();
      const knockGain = audioCtx.createGain();
      knockOsc.type = "sine";
      knockOsc.frequency.setValueAtTime(520, now);
      knockOsc.frequency.exponentialRampToValueAtTime(140, now + 0.055);
      knockGain.gain.setValueAtTime(0.14, now);
      knockGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      knockOsc.connect(knockGain);
      knockGain.connect(audioCtx.destination);
      knockOsc.start(now);
      knockOsc.stop(now + 0.065);

      // 2. Three cascading "awhu, awhu, awhu" puppy whimpers with vowel formant sweep + soft vibrato
      const whines = [
        { offset: 0.11, startF: 520, peakF: 710, endF: 400, dur: 0.22, vol: 0.15 },
        { offset: 0.36, startF: 475, peakF: 640, endF: 355, dur: 0.22, vol: 0.13 },
        { offset: 0.61, startF: 430, peakF: 555, endF: 290, dur: 0.30, vol: 0.11 }
      ];

      whines.forEach((w) => {
        const t0 = now + w.offset;
        const tPeak = t0 + w.dur * 0.32;
        const tEnd = t0 + w.dur;

        // Main vocal cord blend (triangle fundamental + soft sawtooth nasal harmonic)
        const osc1 = audioCtx.createOscillator();
        const osc2 = audioCtx.createOscillator();
        osc1.type = "triangle";
        osc2.type = "sawtooth";

        osc1.frequency.setValueAtTime(w.startF, t0);
        osc1.frequency.exponentialRampToValueAtTime(w.peakF, tPeak);
        osc1.frequency.exponentialRampToValueAtTime(w.endF, tEnd);

        osc2.frequency.setValueAtTime(w.startF * 1.005, t0);
        osc2.frequency.exponentialRampToValueAtTime(w.peakF * 1.005, tPeak);
        osc2.frequency.exponentialRampToValueAtTime(w.endF * 1.005, tEnd);

        // Gentle puppy tremble vibrato
        const vib = audioCtx.createOscillator();
        const vibGain = audioCtx.createGain();
        vib.frequency.setValueAtTime(11.5, t0);
        vibGain.gain.setValueAtTime(14, t0);
        vib.connect(vibGain);
        vibGain.connect(osc1.frequency);
        vibGain.connect(osc2.frequency);

        // Vowel formant filter: opens on "aw-" and rounds/closes into "-hu"
        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.setValueAtTime(3.2, t0);
        filter.frequency.setValueAtTime(980, t0);
        filter.frequency.exponentialRampToValueAtTime(1480, tPeak);
        filter.frequency.exponentialRampToValueAtTime(620, tEnd);

        const mix2 = audioCtx.createGain();
        mix2.gain.setValueAtTime(0.32, t0);

        const env = audioCtx.createGain();
        env.gain.setValueAtTime(0.001, t0);
        env.gain.linearRampToValueAtTime(w.vol, t0 + 0.032);
        env.gain.setValueAtTime(w.vol * 0.9, tPeak);
        env.gain.exponentialRampToValueAtTime(0.001, tEnd);

        osc1.connect(filter);
        osc2.connect(mix2);
        mix2.connect(filter);
        filter.connect(env);
        env.connect(audioCtx.destination);

        osc1.start(t0);
        osc2.start(t0);
        vib.start(t0);
        osc1.stop(tEnd + 0.02);
        osc2.stop(tEnd + 0.02);
        vib.stop(tEnd + 0.02);
      });
    } catch {}
  }

  function playUnlockChime() {
    if (muted) return;
    tone(523, 659, 0.09, "triangle", 0.12);
    setTimeout(() => tone(659, 784, 0.09, "triangle", 0.12), 75);
    setTimeout(() => tone(784, 1046, 0.16, "sine", 0.13), 150);
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function preloadAssets() {
    await Promise.all([
      ...ASSET_SPECS.map(async (spec) => {
        const img = await loadImage(spec.path);
        if (img) sprites[spec.key] = img;
      }),
      ...SKIN_ASSET_SPECS.map(async (spec) => {
        const img = await loadImage(spec.path);
        if (img) sprites[spec.key] = img;
      })
    ]);
    resizeCanvas();
    if (!shopModal.classList.contains("hidden")) {
      renderShopGrid();
    }
  }

  // DOM References
  const scoreEl = document.getElementById("score");
  const highScoreEl = document.getElementById("highScore");
  const hotdogsEl = document.getElementById("hotdogs");
  const hudHotdogBtn = document.getElementById("hudHotdogBtn");
  const playerAvatarEl = document.getElementById("playerAvatar");
  const playerNameEl = document.getElementById("playerName");
  const playerRankEl = document.getElementById("playerRank");
  const muteBtn = document.getElementById("muteBtn");
  const muteIcon = document.getElementById("muteIcon");
  const profileBtn = document.getElementById("profileBtn");
  const tapGuide = document.getElementById("tapGuide");

  // Lobby & Dock elements
  const lobbyLayer = document.getElementById("lobbyLayer");
  const titleBanner = document.getElementById("titleBanner");
  const resultsPlacard = document.getElementById("resultsPlacard");
  const resultsHeading = document.getElementById("resultsHeading");
  const finalScoreEl = document.getElementById("finalScore");
  const finalHotdogsEl = document.getElementById("finalHotdogs");
  const finalBestEl = document.getElementById("finalBest");
  const syncStatusEl = document.getElementById("syncStatus");

  const playBtn = document.getElementById("playBtn");
  const playBtnIcon = document.getElementById("playBtnIcon");
  const playBtnLabel = document.getElementById("playBtnLabel");
  const dockRanksBtn = document.getElementById("dockRanksBtn");
  const dockShopBtn = document.getElementById("dockShopBtn");
  const dockProfileBtn = document.getElementById("dockProfileBtn");
  const dockShareBtn = document.getElementById("dockShareBtn");

  // Shop Modal elements
  const shopModal = document.getElementById("shopModal");
  const closeShopBtn = document.getElementById("closeShopBtn");
  const shopBalanceEl = document.getElementById("shopBalance");
  const shopPreviewCanvas = document.getElementById("shopPreviewCanvas");
  const shopPreviewCtx = shopPreviewCanvas.getContext("2d");
  const previewPoseBtn = document.getElementById("previewPoseBtn");
  const previewSkinName = document.getElementById("previewSkinName");
  const previewSkinDesc = document.getElementById("previewSkinDesc");
  const shopActionBtn = document.getElementById("shopActionBtn");
  const shopGrid = document.getElementById("shopGrid");

  // Leaderboard Modal elements
  const leaderboardModal = document.getElementById("leaderboardModal");
  const closeLbBtn = document.getElementById("closeLbBtn");
  const lbBody = document.getElementById("lbBody");
  const lbFooterMe = document.getElementById("lbFooterMe");
  const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));

  // Profile Modal elements
  const profileModal = document.getElementById("profileModal");
  const closeProfileBtn = document.getElementById("closeProfileBtn");
  const profileBigAvatar = document.getElementById("profileBigAvatar");
  const profileDisplayName = document.getElementById("profileDisplayName");
  const profileModeTag = document.getElementById("profileModeTag");
  const pBestScore = document.getElementById("pBestScore");
  const pGlobalRank = document.getElementById("pGlobalRank");
  const pTotalHotdogs = document.getElementById("pTotalHotdogs");
  const pTotalRuns = document.getElementById("pTotalRuns");
  const pStreak = document.getElementById("pStreak");
  const pSkinsOwned = document.getElementById("pSkinsOwned");
  const profileShareBtn = document.getElementById("profileShareBtn");

  function syncMuteIcon() {
    muteIcon.src = muted ? "assets/icon_sound_off.png" : "assets/icon_sound.png";
    muteIcon.alt = muted ? "Sound muted" : "Sound on";
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
  }
  syncMuteIcon();

  function anyModalOpen() {
    return (
      !shopModal.classList.contains("hidden") ||
      !leaderboardModal.classList.contains("hidden") ||
      !profileModal.classList.contains("hidden")
    );
  }

  function renderAvatar(el, userObj, size = 36) {
    if (userObj?.photo_url) {
      el.innerHTML = `<img src="${userObj.photo_url}" width="${size}" height="${size}" alt="" />`;
    } else {
      el.innerHTML = `<img src="assets/icon_profile.png" width="${size}" height="${size}" alt="" />`;
    }
  }

  // Local Stats & Shop Wallet Persistence
  const localStats = JSON.parse(
    localStorage.getItem("wiener_doge_local_v9") ||
      localStorage.getItem("wiener_doge_local_v9") ||
      localStorage.getItem("wiener_doge_local_v9") ||
      "{}"
  );
  let highScore = Number(
    localStats.best_score || localStorage.getItem("wiener_doge_best_v9") || 0
  );
  let cloudProfile = null;

  const shopState = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wiener_doge_shop_v9") || "{}");
      const owned = Array.isArray(saved.owned) ? Array.from(new Set(["classic", ...saved.owned])) : ["classic"];
      const equipped = owned.includes(saved.equipped) ? saved.equipped : "classic";
      const spent = Math.max(0, Number(saved.spent || 0));
      return { owned, equipped, spent };
    } catch {
      return { owned: ["classic"], equipped: "classic", spent: 0 };
    }
  })();

  function saveShopState() {
    localStorage.setItem("wiener_doge_shop_v9", JSON.stringify(shopState));
  }

  function getActiveSkin() {
    return getSkinById(shopState.equipped);
  }

  function getLifetimeHotdogs() {
    return Math.max(
      Number(localStats.total_hotdogs || 0),
      Number(cloudProfile?.total_hotdogs || 0)
    );
  }

  function getSpendableHotdogs() {
    return Math.max(0, getLifetimeHotdogs() - Number(shopState.spent || 0));
  }

  function persistLocalStats(runScore, runHotdogs) {
    localStats.best_score = Math.max(Number(localStats.best_score || 0), Math.floor(runScore));
    localStats.best_hotdogs = Math.max(Number(localStats.best_hotdogs || 0), Math.floor(runHotdogs));
    localStats.total_hotdogs = Number(localStats.total_hotdogs || 0) + Math.floor(runHotdogs);
    localStats.total_runs = Number(localStats.total_runs || 0) + 1;
    localStorage.setItem("wiener_doge_local_v9", JSON.stringify(localStats));
  }

  function updatePlayerChrome() {
    const activeUser = cloudProfile || TG.getLocalUserPreview();
    renderAvatar(playerAvatarEl, activeUser, 36);
    renderAvatar(profileBigAvatar, activeUser, 56);

    const displayName = TG.getDisplayName(activeUser);
    playerNameEl.textContent = displayName;
    profileDisplayName.textContent = displayName;

    if (cloudProfile) {
      highScore = Math.max(highScore, Number(cloudProfile.best_score || 0));
      playerRankEl.textContent = cloudProfile.all_time_rank ? `Rank #${cloudProfile.all_time_rank}` : "Verified";
      profileModeTag.textContent = `Telegram verified, ${cloudProfile.total_players || 1} runners`;
      pBestScore.textContent = Number(cloudProfile.best_score || 0).toLocaleString();
      pGlobalRank.textContent = cloudProfile.all_time_rank ? `#${cloudProfile.all_time_rank}` : "Unranked";
      pTotalHotdogs.textContent = Number(cloudProfile.total_hotdogs || 0).toLocaleString();
      pTotalRuns.textContent = Number(cloudProfile.total_runs || 0).toLocaleString();
      pStreak.textContent = `${Number(cloudProfile.current_streak || 0)}d`;
    } else {
      playerRankEl.textContent = TG.isTelegram ? "Syncing..." : "Local run";
      profileModeTag.textContent = TG.isTelegram
        ? "Offline — check Vercel and Supabase env vars"
        : "Open inside Telegram to save to the global leaderboard";
      pBestScore.textContent = Math.floor(highScore).toLocaleString();
      pGlobalRank.textContent = "—";
      pTotalHotdogs.textContent = Number(localStats.total_hotdogs || 0).toLocaleString();
      pTotalRuns.textContent = Number(localStats.total_runs || 0).toLocaleString();
      pStreak.textContent = "—";
    }
    pSkinsOwned.textContent = `${shopState.owned.length} / ${SKINS.length}`;
    highScoreEl.textContent = String(Math.floor(highScore)).padStart(5, "0");
    shopBalanceEl.textContent = getSpendableHotdogs().toLocaleString();
    if (state !== "running") {
      hotdogsEl.textContent = getSpendableHotdogs().toLocaleString();
    }
  }

  async function bootCloudAuth() {
    updatePlayerChrome();
    const res = await TG.syncAuth();
    if (res.ok && res.player) cloudProfile = res.player;
    updatePlayerChrome();
  }

  // Shop Modal & Live Animated Preview Logic
  let selectedShopSkinId = shopState.equipped;
  let previewMode = "run"; // run | jump
  let previewAnimTimer = 0;
  let previewFrameIdx = 0;

  function renderShopPanel() {
    const skin = getSkinById(selectedShopSkinId);
    const balance = getSpendableHotdogs();
    const isOwned = shopState.owned.includes(skin.id);
    const isEquipped = shopState.equipped === skin.id;

    shopBalanceEl.textContent = balance.toLocaleString();
    previewSkinName.textContent = skin.name;
    previewSkinDesc.textContent = skin.desc;
    previewPoseBtn.textContent = previewMode === "run" ? "Test Jump" : "Test Run";

    shopActionBtn.classList.remove("is-locked", "is-equipped");
    shopActionBtn.disabled = false;

    if (isEquipped) {
      shopActionBtn.textContent = "Equipped";
      shopActionBtn.classList.add("is-equipped");
      shopActionBtn.disabled = true;
    } else if (isOwned) {
      shopActionBtn.textContent = "Equip Skin";
    } else if (balance >= skin.cost) {
      shopActionBtn.textContent = `Buy for ${skin.cost}`;
    } else {
      const missing = skin.cost - balance;
      shopActionBtn.textContent = `Need ${missing} more`;
      shopActionBtn.classList.add("is-locked");
      shopActionBtn.disabled = true;
    }

    renderShopGrid();
  }

  function renderShopGrid() {
    shopGrid.innerHTML = "";
    SKINS.forEach((skin) => {
      const isOwned = shopState.owned.includes(skin.id);
      const isEquipped = shopState.equipped === skin.id;
      const isSelected = selectedShopSkinId === skin.id;

      const card = document.createElement("button");
      card.type = "button";
      card.role = "option";
      card.setAttribute("aria-selected", isSelected ? "true" : "false");
      card.className = "skin-card" + (isSelected ? " is-selected" : "");

      const tagHtml = isEquipped
        ? `<span class="skin-card-tag tag-equipped">Equipped</span>`
        : isOwned
          ? `<span class="skin-card-tag tag-owned">Owned</span>`
          : `<span class="skin-card-tag"><img src="assets/hotdog.png" width="16" height="16" alt="" />${skin.cost}</span>`;

      card.innerHTML = `
        <span class="skin-thumb"><img src="${skin.thumb}" width="96" height="52" alt="${skin.name}" /></span>
        <span class="skin-card-name">${skin.shortName}</span>
        ${tagHtml}
      `;

      card.addEventListener("click", () => {
        TG.haptics.tap();
        selectedShopSkinId = skin.id;
        previewFrameIdx = 0;
        previewAnimTimer = 0;
        renderShopPanel();
      });

      shopGrid.appendChild(card);
    });
  }

  function renderShopPreview(dt) {
    if (shopModal.classList.contains("hidden")) return;

    const skin = getSkinById(selectedShopSkinId);
    const frameCount = skin.runKeys.length;
    const frameDur = frameCount > 2 ? 0.095 : 0.16;

    previewAnimTimer += dt;
    if (previewAnimTimer >= frameDur) {
      previewAnimTimer -= frameDur;
      previewFrameIdx = (previewFrameIdx + 1) % frameCount;
    }

    const w = shopPreviewCanvas.width;
    const h = shopPreviewCanvas.height;
    shopPreviewCtx.clearRect(0, 0, w, h);

    // Subtle royal-plum stage backdrop + cobblestone platform strip
    shopPreviewCtx.fillStyle = "#1B1231";
    shopPreviewCtx.fillRect(0, 0, w, h);

    const floorY = h - 26;
    shopPreviewCtx.fillStyle = "#2F2152";
    shopPreviewCtx.fillRect(0, floorY, w, h - floorY);
    shopPreviewCtx.fillStyle = "#F2C14E";
    shopPreviewCtx.fillRect(0, floorY, w, 3);

    // Contact shadow
    const isJump = previewMode === "jump";
    const jumpBob = isJump && !prefersReducedMotion ? Math.sin(performance.now() * 0.006) * 8 : 0;
    const shadowScale = isJump ? 0.72 : 1.0;

    shopPreviewCtx.fillStyle = "rgba(18, 11, 33, 0.55)";
    shopPreviewCtx.beginPath();
    shopPreviewCtx.ellipse(w / 2, floorY + 7, 74 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
    shopPreviewCtx.fill();

    // Draw selected skin sprite centered and generously framed
    const key = isJump ? skin.jumpKey : skin.runKeys[previewFrameIdx % frameCount];
    const img = sprites[key] || sprites[skin.runKeys[0]] || sprites.run_1;
    if (img) {
      const maxDrawW = w * 0.68;
      const maxDrawH = h * 0.76;
      const fit = Math.min(maxDrawW / img.naturalWidth, maxDrawH / img.naturalHeight);
      const dw = img.naturalWidth * fit;
      const dh = img.naturalHeight * fit;
      const runBob = !isJump && !prefersReducedMotion
        ? (frameCount > 2 ? RUN_BOB_5[previewFrameIdx % 5] : RUN_BOB_2[previewFrameIdx % 2])
        : 0;
      const liftY = isJump ? -16 + jumpBob : runBob;
      shopPreviewCtx.drawImage(img, (w - dw) / 2, floorY + 6 - dh + liftY, dw, dh);
    }
  }

  function openShop() {
    TG.haptics.tap();
    selectedShopSkinId = shopState.equipped;
    previewMode = "run";
    previewFrameIdx = 0;
    previewAnimTimer = 0;
    renderShopPanel();
    shopModal.classList.remove("hidden");
  }

  shopActionBtn.addEventListener("click", () => {
    const skin = getSkinById(selectedShopSkinId);
    const isOwned = shopState.owned.includes(skin.id);
    const balance = getSpendableHotdogs();

    if (isOwned) {
      shopState.equipped = skin.id;
      saveShopState();
      runFrameIdx = 0;
      TG.haptics.hotdog();
      playUnlockChime();
      updatePlayerChrome();
      renderShopPanel();
      return;
    }

    if (balance >= skin.cost) {
      shopState.spent += skin.cost;
      shopState.owned.push(skin.id);
      shopState.equipped = skin.id;
      saveShopState();
      runFrameIdx = 0;
      TG.haptics.newBest();
      playUnlockChime();
      updatePlayerChrome();
      renderShopPanel();
    }
  });

  previewPoseBtn.addEventListener("click", () => {
    TG.haptics.tap();
    previewMode = previewMode === "run" ? "jump" : "run";
    renderShopPanel();
  });

  // Leaderboard rendering
  let currentScope = "all_time";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderLeaderboardRow(row, scope, isMeRow = false) {
    const rankNum = row.rank;
    const rankLabel = rankNum ? `#${rankNum}` : "—";
    const rankClass = rankNum <= 3 ? `r${rankNum}` : "";
    const name = escapeHtml(TG.getDisplayName(row));
    const avatarHtml = row.photo_url
      ? `<img src="${escapeHtml(row.photo_url)}" width="36" height="36" alt="" />`
      : `<img src="assets/icon_profile.png" width="36" height="36" alt="" />`;
    const primaryLabel = scope === "hotdogs" ? "hotdogs" : "pts";
    const secondaryText =
      scope === "hotdogs"
        ? `Best ${Number(row.secondary_value || 0).toLocaleString()} pts`
        : `${Number(row.secondary_value || 0).toLocaleString()} hotdogs`;

    return `
      <div class="lb-row ${isMeRow ? "is-me" : ""}">
        <div class="lb-rank ${rankClass}">${rankLabel}</div>
        <div class="lb-av">${avatarHtml}</div>
        <div class="lb-info">
          <div class="lb-name">${name}${isMeRow ? " (You)" : ""}</div>
          <div class="lb-sub">${secondaryText}</div>
        </div>
        <div class="lb-val">
          <strong>${Number(row.primary_value || 0).toLocaleString()}</strong>
          <small>${primaryLabel}</small>
        </div>
      </div>
    `;
  }

  async function loadLeaderboard(scope = currentScope) {
    currentScope = scope;
    tabButtons.forEach((b) => {
      const active = b.dataset.scope === scope;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    lbBody.innerHTML = `<div class="lb-state">Loading rankings...</div>`;
    lbFooterMe.classList.add("hidden");

    try {
      const data = await TG.fetchLeaderboard(scope);
      const entries = data.entries || [];
      const meId = (cloudProfile || TG.getLocalUserPreview())?.telegram_id;
      if (entries.length === 0) {
        lbBody.innerHTML = `<div class="lb-state">No verified runs yet. Start a run to claim #1.</div>`;
      } else {
        lbBody.innerHTML = entries
          .map((row) => renderLeaderboardRow(row, scope, Boolean(meId && row.telegram_id === meId)))
          .join("");
      }
      const inTopList = Boolean(meId && entries.some((row) => row.telegram_id === meId));
      if (data.me && !inTopList) {
        lbFooterMe.innerHTML = renderLeaderboardRow(data.me, scope, true);
        lbFooterMe.classList.remove("hidden");
      }
    } catch (err) {
      lbBody.innerHTML = `<div class="lb-state">Leaderboard offline in local preview.<br/><small>${escapeHtml(err.message)}</small></div>`;
    }
  }

  // One-shot tap guide
  let tapGuideActive = false;
  let tapGuideAutoTimer = 0;
  let tapGuideHideTimer = null;

  function showTapGuide() {
    if (tapGuideHideTimer) {
      clearTimeout(tapGuideHideTimer);
      tapGuideHideTimer = null;
    }
    tapGuideActive = true;
    tapGuideAutoTimer = 1.6;
    tapGuide.classList.remove("hidden", "fade-out");
  }

  function dismissTapGuide(immediate = false) {
    if (!tapGuideActive && tapGuide.classList.contains("hidden")) return;
    tapGuideActive = false;
    tapGuideAutoTimer = 0;
    if (tapGuideHideTimer) {
      clearTimeout(tapGuideHideTimer);
      tapGuideHideTimer = null;
    }
    if (immediate) {
      tapGuide.classList.add("hidden");
      tapGuide.classList.remove("fade-out");
      return;
    }
    tapGuide.classList.add("fade-out");
    tapGuideHideTimer = setTimeout(() => {
      tapGuide.classList.add("hidden");
      tapGuide.classList.remove("fade-out");
      tapGuideHideTimer = null;
    }, 210);
  }

  // Game state
  let state = "idle"; // idle | running | gameover
  let score = 0;
  let hotdogCount = 0;
  let runStartMs = 0;
  let gameOverTimestamp = 0;
  let bgScroll = 0;
  let runAnimTimer = 0;
  let runFrameIdx = 0;
  let spawnObsTimer = 1.0;
  let spawnCoinTimer = 0.55;
  let shakeTimer = 0;

  const player = {
    x: 120,
    y: groundY,
    vy: 0,
    ducking: false,
    onGround: true,
    jumpsLeft: 2,
    maxJumps: 2,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    squashX: 1,
    squashY: 1,
    pitch: 0
  };

  let obstacles = [];
  let coins = [];
  let particles = [];
  let popups = [];

  const activeSlidePointers = new Set();

  function spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (65 + Math.random() * 200) * unitScale;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45 * unitScale,
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.56,
        size: Math.max(1.8, (2.4 + Math.random() * 3.4) * unitScale),
        color
      });
    }
  }

  function spawnDust(x, y) {
    if (prefersReducedMotion) return;
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 14 * unitScale,
        y: y - 2,
        vx: -(65 + Math.random() * 75) * unitScale,
        vy: -(14 + Math.random() * 28) * unitScale,
        life: 0.22 + Math.random() * 0.14,
        maxLife: 0.36,
        size: Math.max(1.5, (2.0 + Math.random() * 2.2) * unitScale),
        color: "rgba(242, 193, 78, 0.72)"
      });
    }
  }

  function spawnPopup(x, y, text, color = "#F2C14E") {
    popups.push({ x, y, text, color, life: 0.62, maxLife: 0.62 });
  }

  function resetGame() {
    TG.haptics.tap();
    tryPlayBgm();
    score = 0;
    hotdogCount = 0;
    runStartMs = performance.now();
    obstacles = [];
    coins = [];
    particles = [];
    popups = [];
    activeSlidePointers.clear();

    player.y = groundY;
    player.vy = 0;
    player.ducking = false;
    player.onGround = true;
    player.jumpsLeft = player.maxJumps;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.squashX = 1;
    player.squashY = 1;
    player.pitch = 0;

    runFrameIdx = 0;
    runAnimTimer = 0;
    spawnObsTimer = 1.05;
    spawnCoinTimer = 0.5;
    state = "running";

    lobbyLayer.classList.add("hidden");
    resultsPlacard.classList.add("hidden");
    syncStatusEl.classList.add("hidden");
    showTapGuide();
    updateHud();
  }

  function updateHud() {
    scoreEl.textContent = String(Math.floor(score)).padStart(5, "0");
    highScoreEl.textContent = String(Math.floor(highScore)).padStart(5, "0");
    hotdogsEl.textContent =
      state === "running"
        ? String(hotdogCount)
        : getSpendableHotdogs().toLocaleString();
  }

  function executeJump(isDouble = false) {
    const force = (isDouble ? -820 : -940) * Math.max(0.76, unitScale * 1.15);
    player.vy = force;
    player.onGround = false;
    player.ducking = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.jumpsLeft = Math.max(0, player.jumpsLeft - 1);

    if (!prefersReducedMotion) {
      player.squashX = 0.92;
      player.squashY = 1.09;
    }

    if (isDouble) {
      tone(520, 940, 0.13, "sine", 0.12);
      TG.haptics.hotdog();
      spawnParticles(player.x, player.y - 10 * unitScale, "#F2C14E", 10);
    } else {
      tone(330, 680, 0.11, "triangle", 0.12);
      TG.haptics.jump();
      spawnParticles(player.x - 8 * unitScale, groundY - 6 * unitScale, "#E3C8FF", 7);
    }
  }

  function requestJump() {
    if (anyModalOpen()) return;
    if (state !== "running") {
      if (state === "gameover" && performance.now() - gameOverTimestamp < 420) return;
      resetGame();
      return;
    }

    dismissTapGuide();

    if (player.onGround || player.coyoteTimer > 0) {
      player.jumpsLeft = player.maxJumps;
      executeJump(false);
    } else if (player.jumpsLeft > 0) {
      executeJump(true);
    } else {
      player.jumpBufferTimer = 0.12;
    }
  }

  function releaseJump() {
    if (player.vy < -360 * Math.max(0.76, unitScale * 1.15)) {
      player.vy *= 0.65;
    }
  }

  function setDuck(active) {
    if (state !== "running") return;
    if (active) dismissTapGuide();
    const wasDucking = player.ducking;
    player.ducking = active;
    if (active && !wasDucking && player.onGround && !prefersReducedMotion) {
      player.squashX = 1.07;
      player.squashY = 0.92;
    }
    if (active && !player.onGround && player.vy < 620 * Math.max(0.76, unitScale * 1.15)) {
      player.vy = 840 * Math.max(0.76, unitScale * 1.15);
    }
  }

  function spawnObstacle() {
    const roll = Math.random();
    if (roll < 0.36) {
      obstacles.push({
        type: "obstacle_candle",
        x: vw + 90,
        y: groundY,
        h: 122 * unitScale,
        w: 70 * unitScale,
        flying: false
      });
    } else if (roll < 0.70) {
      obstacles.push({
        type: "obstacle_hydrant",
        x: vw + 90,
        y: groundY,
        h: 102 * unitScale,
        w: 62 * unitScale,
        flying: false
      });
      if (score > 450 && Math.random() < 0.26) {
        obstacles.push({
          type: "obstacle_hydrant",
          x: vw + 90 + 66 * unitScale,
          y: groundY,
          h: 88 * unitScale,
          w: 54 * unitScale,
          flying: false
        });
      }
    } else {
      const highLane = Math.random() < 0.62;
      obstacles.push({
        type: "obstacle_card",
        x: vw + 100,
        y: groundY - (highLane ? 88 : 148) * unitScale,
        h: 72 * unitScale,
        w: 100 * unitScale,
        flying: true,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function spawnHotdogArc() {
    const count = 2 + Math.floor(Math.random() * 3);
    const highArc = Math.random() < 0.56;
    const arcLift = (highArc ? 150 : 36) * unitScale;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const lift = highArc ? Math.sin(t * Math.PI) * arcLift : 22 * unitScale;
      coins.push({
        x: vw + 75 + i * 70 * unitScale,
        y: groundY - 46 * unitScale - lift,
        phase: i * 0.65
      });
    }
  }

  function getPlayerHitbox() {
    if (player.ducking && player.onGround) {
      return {
        x: player.x - 74 * unitScale,
        y: player.y - 52 * unitScale,
        w: 148 * unitScale,
        h: 44 * unitScale
      };
    }
    return {
      x: player.x - 62 * unitScale,
      y: player.y - 80 * unitScale,
      w: 124 * unitScale,
      h: 70 * unitScale
    };
  }

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  async function triggerGameOver() {
    state = "gameover";
    gameOverTimestamp = performance.now();
    activeSlidePointers.clear();
    dismissTapGuide(true);

    const durationMs = Math.max(1000, Math.floor(gameOverTimestamp - runStartMs));
    const finalScore = Math.floor(score);
    const finalHotdogs = hotdogCount;

    shakeTimer = prefersReducedMotion ? 0 : 0.30;
    playBonkWhine();
    TG.haptics.bonk();
    spawnParticles(player.x + 20 * unitScale, player.y - 54 * unitScale, "#F0485A", 20);

    const localBeat = finalScore > highScore;
    if (localBeat) highScore = finalScore;
    persistLocalStats(finalScore, finalHotdogs);
    updateHud();
    updatePlayerChrome();

    titleBanner.classList.add("hidden");
    resultsPlacard.classList.remove("hidden");
    resultsHeading.textContent = localBeat ? "New Personal Best!" : "Bonked!";
    finalScoreEl.textContent = finalScore.toLocaleString();
    finalHotdogsEl.textContent = finalHotdogs.toLocaleString();
    finalBestEl.textContent = Math.floor(highScore).toLocaleString();

    playBtnIcon.src = "assets/icon_replay.png";
    playBtnLabel.textContent = "Play Again";
    lobbyLayer.classList.remove("hidden");

    syncStatusEl.classList.remove("hidden", "ok");
    syncStatusEl.textContent = TG.isTelegram
      ? "Saving run to leaderboard..."
      : "Local browser run — open in Telegram to rank globally.";

    if (!TG.isTelegram) return;

    const res = await TG.submitScore({
      score: finalScore,
      hotdogs: finalHotdogs,
      durationMs
    });

    if (res.ok && res.player) {
      cloudProfile = res.player;
      highScore = Math.max(highScore, Number(cloudProfile.best_score || 0));
      finalBestEl.textContent = Math.floor(highScore).toLocaleString();
      if (res.isNewBest) TG.haptics.newBest();
      syncStatusEl.classList.add("ok");
      syncStatusEl.textContent = res.isNewBest
        ? `New best saved. Global rank #${cloudProfile.all_time_rank || "—"}.`
        : `Saved to leaderboard. Global rank #${cloudProfile.all_time_rank || "—"}.`;
      updatePlayerChrome();
    } else {
      syncStatusEl.textContent = `Saved locally (${res.reason || "offline"}).`;
    }
  }

  function getBgTileWidth() {
    const img = sprites.background;
    if (!img) return vw;
    const scale = Math.max(vh / img.naturalHeight, vw / img.naturalWidth);
    return img.naturalWidth * scale;
  }

  function update(dt) {
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    const tileW = getBgTileWidth();
    const skin = getActiveSkin();
    const runCount = skin.runKeys.length;

    // Lively idle gallop along the royal boulevard in the equipped skin
    if (state === "idle") {
      bgScroll = (bgScroll + 95 * dt) % (tileW * 2);
      const idleDur = runCount > 2 ? 0.095 : 0.165;
      runAnimTimer += dt;
      if (runAnimTimer >= idleDur) {
        runAnimTimer = 0;
        runFrameIdx = (runFrameIdx + 1) % runCount;
      }
      return;
    }

    if (tapGuideActive && tapGuideAutoTimer > 0) {
      tapGuideAutoTimer -= dt;
      if (tapGuideAutoTimer <= 0) dismissTapGuide();
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 420 * unitScale * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 54 * unitScale * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    const relax = Math.min(1, dt * 15);
    player.squashX += (1 - player.squashX) * relax;
    player.squashY += (1 - player.squashY) * relax;

    if (state !== "running") return;

    const basePx = 430 * Math.max(0.68, unitScale * 1.18);
    const speedPx = (430 + Math.min(440, score * 0.24)) * Math.max(0.68, unitScale * 1.18);
    bgScroll = (bgScroll + speedPx * 0.54 * dt) % (tileW * 2);
    score += dt * 15;

    const speedRatio = speedPx / basePx;
    const baseFrameDur = runCount > 2 ? 0.082 : 0.145;
    const minFrameDur = runCount > 2 ? 0.054 : 0.092;
    const frameDur = Math.max(minFrameDur, Math.min(baseFrameDur, baseFrameDur / speedRatio));
    runAnimTimer += dt;
    if (runAnimTimer >= frameDur) {
      runAnimTimer -= frameDur;
      runFrameIdx = (runFrameIdx + 1) % runCount;
      const footstrike = runCount > 2 ? (runFrameIdx === 2 || runFrameIdx === 4) : runFrameIdx === 1;
      if (player.onGround && !player.ducking && footstrike) {
        spawnDust(player.x - 16 * unitScale, groundY);
      }
    }

    if (player.onGround) {
      player.coyoteTimer = 0.085;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }
    if (player.jumpBufferTimer > 0) {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    const gravity = 2600 * Math.max(0.76, unitScale * 1.15);
    const wasInAir = !player.onGround;
    player.vy += gravity * dt;
    player.y += player.vy * dt;

    if (player.y >= groundY) {
      player.y = groundY;
      player.vy = 0;
      player.onGround = true;
      player.jumpsLeft = player.maxJumps;
      if (wasInAir && !prefersReducedMotion) {
        player.squashX = 1.09;
        player.squashY = 0.91;
        spawnDust(player.x, groundY);
      }
      if (player.jumpBufferTimer > 0) executeJump(false);
    }

    const targetPitch =
      prefersReducedMotion || player.onGround
        ? 0
        : Math.max(-0.18, Math.min(0.14, player.vy / (4200 * Math.max(0.76, unitScale))));
    player.pitch += (targetPitch - player.pitch) * Math.min(1, dt * 14);

    spawnObsTimer -= dt;
    if (spawnObsTimer <= 0) {
      spawnObstacle();
      const pace = Math.max(0.74, 1.52 - score / 3000);
      spawnObsTimer = pace + Math.random() * 0.62;
    }
    spawnCoinTimer -= dt;
    if (spawnCoinTimer <= 0) {
      spawnHotdogArc();
      spawnCoinTimer = 1.35 + Math.random() * 1.0;
    }

    const pBox = getPlayerHitbox();

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.x -= speedPx * dt;
      c.phase += dt * 5.2;
      const bobY = c.y + Math.sin(c.phase) * 7 * unitScale;
      const r = 28 * unitScale;
      const cBox = { x: c.x - r, y: bobY - r, w: r * 2, h: r * 2 };
      if (boxesOverlap(pBox, cBox)) {
        hotdogCount += 1;
        score += 25;
        tone(680, 1140, 0.085, "sine", 0.12);
        TG.haptics.hotdog();
        spawnParticles(c.x, bobY, "#F2C14E", 9);
        spawnPopup(c.x, bobY - 18 * unitScale, "+25", "#F2C14E");
        coins.splice(i, 1);
      } else if (c.x < -110) {
        coins.splice(i, 1);
      }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.x -= speedPx * (o.flying ? 1.15 : 1.0) * dt;
      if (o.flying) o.phase += dt * 5.6;
      const drawY = o.flying ? o.y + Math.sin(o.phase) * 8 * unitScale : o.y;

      const oBox = o.flying
        ? { x: o.x - o.w * 0.34, y: drawY - o.h * 0.76, w: o.w * 0.68, h: o.h * 0.62 }
        : { x: o.x - o.w * 0.33, y: drawY - o.h * 0.80, w: o.w * 0.66, h: o.h * 0.76 };

      if (boxesOverlap(pBox, oBox)) {
        triggerGameOver();
        return;
      }
      if (o.x < -160) obstacles.splice(i, 1);
    }

    updateHud();
  }

  function drawBackground() {
    const img = sprites.background;
    if (!img) {
      ctx.fillStyle = "#140D24";
      ctx.fillRect(0, 0, vw, vh);
      return;
    }

    const scale = Math.max(vh / img.naturalHeight, vw / img.naturalWidth);
    const tileW = img.naturalWidth * scale;
    const tileH = img.naturalHeight * scale;
    const yOffset = vh - tileH;
    const offset = bgScroll % (tileW * 2);

    const startIdx = Math.floor(-offset / tileW) - 1;
    const endIdx = Math.ceil((vw + offset) / tileW) + 1;

    for (let i = startIdx; i <= endIdx; i++) {
      const drawX = i * tileW - offset;
      if (drawX + tileW < 0 || drawX > vw) continue;
      const flip = Math.abs(i) % 2 === 1;
      ctx.save();
      if (flip) {
        ctx.translate(drawX + tileW, yOffset);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, tileW, tileH);
      } else {
        ctx.drawImage(img, drawX, yOffset, tileW, tileH);
      }
      ctx.restore();
    }
  }

  function drawSpriteFitHeight(img, cx, bottomY, targetH, glowColor = null) {
    if (!img) return;
    const scale = targetH / img.naturalHeight;
    const drawW = img.naturalWidth * scale;
    const drawH = targetH;
    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 14;
    }
    ctx.drawImage(img, cx - drawW / 2, bottomY - drawH, drawW, drawH);
    ctx.restore();
  }

  function drawDizzyStars(cx, topY) {
    const t = performance.now() * 0.0055;
    for (let i = 0; i < 3; i++) {
      const ang = t + (i * Math.PI * 2) / 3;
      const sx = cx + Math.cos(ang) * 32 * unitScale;
      const sy = topY + Math.sin(ang) * 10 * unitScale;
      const r = (5.5 + Math.sin(ang) * 1.4) * unitScale;
      ctx.save();
      ctx.fillStyle = i % 2 === 0 ? "#F2C14E" : "#CEC4E8";
      ctx.strokeStyle = "#180F2B";
      ctx.lineWidth = Math.max(1.2, 1.8 * unitScale);
      ctx.beginPath();
      for (let p = 0; p < 5; p++) {
        const a1 = (p * 4 * Math.PI) / 5 - Math.PI / 2;
        const px = sx + Math.cos(a1) * r;
        const py = sy + Math.sin(a1) * r;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEquippedDog(cx, bottomY) {
    const skin = getActiveSkin();
    const runCount = skin.runKeys.length;
    const isCustom = skin.id !== "classic";

    let poseKey = skin.runKeys[runFrameIdx % runCount];
    let extraScaleX = 1;
    let extraScaleY = 1;
    let extraRot = 0;
    let drawStars = false;

    if (state === "gameover") {
      if (skin.bonkedKey && sprites[skin.bonkedKey]) {
        poseKey = skin.bonkedKey;
      } else {
        poseKey = skin.runKeys[1] || skin.runKeys[0];
        extraRot = -0.20;
        drawStars = true;
      }
    } else if (!player.onGround) {
      poseKey = skin.jumpKey;
    } else if (player.ducking) {
      if (skin.duckKey && sprites[skin.duckKey]) {
        poseKey = skin.duckKey;
      } else {
        poseKey = skin.runKeys[0];
        extraScaleX = 1.12;
        extraScaleY = 0.72;
      }
    }

    const img = sprites[poseKey] || sprites[skin.runKeys[0]] || sprites.run_1;
    if (!img) return;

    const dogScale = (isCustom ? skin.scaleFactor : 0.285) * unitScale;
    const drawW = img.naturalWidth * dogScale;
    const drawH = img.naturalHeight * dogScale;

    ctx.save();
    ctx.translate(cx, bottomY);
    if (player.pitch !== 0 || extraRot !== 0) ctx.rotate(player.pitch + extraRot);
    ctx.scale(player.squashX * extraScaleX, player.squashY * extraScaleY);
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();

    if (drawStars) {
      drawDizzyStars(cx + drawW * 0.24, bottomY - drawH * 0.92);
    }
  }

  function render() {
    ctx.save();
    if (shakeTimer > 0) {
      const mag = shakeTimer * 18;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawBackground();

    // Hotdog coins
    for (const c of coins) {
      const bobY = c.y + Math.sin(c.phase) * 7 * unitScale;
      drawSpriteFitHeight(sprites.hotdog, c.x, bobY + 30 * unitScale, 62 * unitScale, "rgba(242, 193, 78, 0.55)");
    }

    // Obstacles
    for (const o of obstacles) {
      const drawY = o.flying ? o.y + Math.sin(o.phase) * 8 * unitScale : o.y;
      const img = sprites[o.type];
      if (!img) continue;
      if (!o.flying) {
        ctx.save();
        ctx.fillStyle = "rgba(20, 13, 36, 0.52)";
        ctx.beginPath();
        ctx.ellipse(o.x, groundY + 3, o.w * 0.52, 7 * unitScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const glow =
        o.type === "obstacle_candle" || o.type === "obstacle_card"
          ? "rgba(240, 72, 90, 0.52)"
          : "rgba(176, 136, 255, 0.35)";
      drawSpriteFitHeight(img, o.x, drawY + 5, o.h + 8 * unitScale, glow);
    }

    // Ground contact shadow under Wiener Doge
    const airRatio = Math.max(0.26, 1 - (groundY - player.y) / (300 * unitScale));
    ctx.save();
    ctx.fillStyle = "rgba(20, 13, 36, 0.55)";
    ctx.beginPath();
    ctx.ellipse(player.x, groundY + 4, 74 * unitScale * airRatio, 10 * unitScale * airRatio, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const skin = getActiveSkin();
    const bobList = skin.runKeys.length > 2 ? RUN_BOB_5 : RUN_BOB_2;
    const runBob =
      (state === "running" || state === "idle") && player.onGround && !player.ducking && !prefersReducedMotion
        ? bobList[runFrameIdx % bobList.length] * unitScale
        : 0;
    drawEquippedDog(player.x, player.y + 7 * unitScale + runBob);

    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = `700 ${Math.max(14, Math.round(19 * unitScale))}px "Fredoka", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = pop.color;
      ctx.shadowColor = "rgba(20, 13, 36, 0.85)";
      ctx.shadowBlur = 6;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    renderShopPreview(dt);
    requestAnimationFrame(loop);
  }

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "KeyW"].includes(e.code)) {
      e.preventDefault();
      if (!e.repeat) requestJump();
    } else if (["ArrowDown", "KeyS"].includes(e.code)) {
      e.preventDefault();
      setDuck(true);
    } else if (e.code === "Escape") {
      shopModal.classList.add("hidden");
      leaderboardModal.classList.add("hidden");
      profileModal.classList.add("hidden");
    }
  });

  window.addEventListener("keyup", (e) => {
    if (["Space", "ArrowUp", "KeyW"].includes(e.code)) releaseJump();
    else if (["ArrowDown", "KeyS"].includes(e.code)) setDuck(false);
  });

  // Fullscreen split-screen touch controls: Hold LEFT -> Slide | Tap RIGHT -> Jump
  canvas.addEventListener("pointerdown", (e) => {
    if (anyModalOpen() || state !== "running") return;
    e.preventDefault();
    if (e.clientX < vw / 2) {
      activeSlidePointers.add(e.pointerId);
      setDuck(true);
    } else {
      requestJump();
    }
  });

  function handlePointerEnd(e) {
    if (activeSlidePointers.has(e.pointerId)) {
      activeSlidePointers.delete(e.pointerId);
      if (activeSlidePointers.size === 0) setDuck(false);
    } else {
      releaseJump();
    }
  }
  window.addEventListener("pointerup", handlePointerEnd);
  window.addEventListener("pointercancel", handlePointerEnd);

  // Lobby, Shop & Modal Actions
  playBtn.addEventListener("click", () => resetGame());

  dockShopBtn.addEventListener("click", openShop);
  hudHotdogBtn.addEventListener("click", () => {
    if (state !== "running") openShop();
  });
  closeShopBtn.addEventListener("click", () => shopModal.classList.add("hidden"));
  shopModal.addEventListener("click", (e) => {
    if (e.target === shopModal) shopModal.classList.add("hidden");
  });

  function openLeaderboard(scope = currentScope) {
    TG.haptics.tap();
    leaderboardModal.classList.remove("hidden");
    loadLeaderboard(scope);
  }

  dockRanksBtn.addEventListener("click", () => openLeaderboard("all_time"));
  closeLbBtn.addEventListener("click", () => leaderboardModal.classList.add("hidden"));
  leaderboardModal.addEventListener("click", (e) => {
    if (e.target === leaderboardModal) leaderboardModal.classList.add("hidden");
  });

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      TG.haptics.tap();
      loadLeaderboard(btn.dataset.scope);
    });
  });

  function openProfile() {
    TG.haptics.tap();
    updatePlayerChrome();
    profileModal.classList.remove("hidden");
  }

  profileBtn.addEventListener("click", openProfile);
  dockProfileBtn.addEventListener("click", openProfile);
  closeProfileBtn.addEventListener("click", () => profileModal.classList.add("hidden"));
  profileModal.addEventListener("click", (e) => {
    if (e.target === profileModal) profileModal.classList.add("hidden");
  });

  function triggerShare() {
    TG.haptics.tap();
    const shareScoreVal = state === "gameover" ? score : (cloudProfile ? cloudProfile.best_score : highScore);
    const shareDogsVal = state === "gameover" ? hotdogCount : (cloudProfile ? cloudProfile.total_hotdogs : Number(localStats.total_hotdogs || 0));
    TG.shareScore(shareScoreVal, shareDogsVal);
  }

  dockShareBtn.addEventListener("click", triggerShare);
  profileShareBtn.addEventListener("click", triggerShare);

  muteBtn.addEventListener("click", () => {
    TG.haptics.tap();
    muted = !muted;
    localStorage.setItem("wiener_doge_muted", muted ? "1" : "0");
    syncMuteIcon();
    syncBgmState();
  });

  // Unlock music on first pointer/key interaction on the lobby too
  window.addEventListener("pointerdown", tryPlayBgm, { once: true, passive: true });
  window.addEventListener("keydown", tryPlayBgm, { once: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      bgm.pause();
    } else if (!muted) {
      tryPlayBgm();
    }
  });

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();
  preloadAssets();
  bootCloudAuth();
  requestAnimationFrame(loop);
})();

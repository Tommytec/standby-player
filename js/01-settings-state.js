    "use strict";
    /* StandBy Player Web — standalone now-playing page for a TV browser.
       Talks to the Spotify Web API directly with the owner's personal
       Development Mode app (OAuth PKCE, tokens in this browser only) and
       to LRCLIB for synced lyrics. No audio is streamed here: playback
       stays on Spotify Connect devices (Sonos). */

    var $ = function (id) { return document.getElementById(id); };
    /* One live MediaQueryList instead of building a new one in frame loops.
       Its matches value stays current, so every decision is unchanged. */
    var coarsePointerQuery = window.matchMedia("(pointer: coarse)");
    /* DOM writes only on a real change: assigning the same text, attribute
       or class still invalidates style/layout in some engines. */
    function setTextIfChanged(el, text) { if (el && el.textContent !== text) el.textContent = text; }
    function setAttrIfChanged(el, name, value) { if (el && el.getAttribute(name) !== value) el.setAttribute(name, value); }
    function toggleClassIfChanged(el, name, on) {
      on = !!on;
      if (el && el.classList.contains(name) !== on) el.classList.toggle(name, on);
    }
    function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
    function formatMs(ms) {
      var total = Math.max(0, Math.round(ms / 1000));
      return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
    }
    var clockFmt = new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" });
    var dateFmt = new Intl.DateTimeFormat("it-IT", { weekday: "long", day: "numeric", month: "long" });
    var wallClockEls = null, wallClockDate = "";
    function updateWallClock() {
      var now = new Date();
      var t = clockFmt.format(now), d = dateFmt.format(now);
      if (!wallClockEls) wallClockEls = {
        times: document.querySelectorAll("[data-clock-time]"),
        dates: document.querySelectorAll("[data-clock-date]")
      };
      wallClockEls.times.forEach(function (el) {
        /* rewritten only when the minute changes, so the blink never restarts */
        if (el.dataset.v === t) return;
        el.dataset.v = t;
        el.innerHTML = t.replace(":", '<span class="colon">:</span>');
      });
      if (d !== wallClockDate) {
        wallClockDate = d;
        wallClockEls.dates.forEach(function (el) { el.textContent = d; });
      }
    }
    updateWallClock();
    /* The visible value changes once a minute (the colon blink is CSS):
       wake on the minute boundary instead of formatting dates twice a
       second for the whole session. Returning to the tab refreshes at once. */
    (function scheduleWallClock() {
      var now = new Date();
      var delay = 60050 - (now.getSeconds() * 1000 + now.getMilliseconds());
      setTimeout(function () { updateWallClock(); scheduleWallClock(); }, delay);
    })();
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) updateWallClock();
    });

    /* ---------------- persisted settings & credentials ---------------- */
    var LS = {
      clientId: "standby.clientId",
      tokens: "standby.tokens",
      settings: "standby.settings"
    };
    function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
    function lsSet(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
    function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }

    /* Neutral default: trust the reported position exactly. The slider
       (±10s) is only for a fixed residual skew chosen by the user. */
    var DEFAULT_SYNC_OFFSET_MS = 0;
    var SYNC_LIMIT_MS = 10000;
    var settings = { layout: "duo", blurBackground: true, showClock: false, coverAutoMotion: true, coverMotionIntensity: 1, showPlayerLyrics: true, ambientMotion: false, ambientMode: "orbit", lyricsHideControls: true, stageCover: false, stageBar: false, stageControls: false, stageNext: false, stageEmoji: true, stageStyle: "auto", stageIntensity: 1, stageReactive: true, stageChorus: true, stageArc: true, stageBeat: false, emojiModel: 1, stageRegie: true, stageWorlds: true, stageBlink: true, skyMode: "off", syncOffsetMs: DEFAULT_SYNC_OFFSET_MS, syncModel: 2 };
    try {
      var savedSettings = JSON.parse(lsGet(LS.settings) || "null");
      if (savedSettings) {
        if (["duo", "lyrics", "clock", "devices", "stage"].indexOf(savedSettings.layout) >= 0) settings.layout = savedSettings.layout;
        settings.blurBackground = savedSettings.blurBackground !== false;
        settings.showClock = savedSettings.showClock === true;
        settings.coverAutoMotion = savedSettings.coverAutoMotion !== false;
        settings.coverMotionIntensity = clamp(isFinite(Number(savedSettings.coverMotionIntensity)) && savedSettings.coverMotionIntensity != null ? Number(savedSettings.coverMotionIntensity) : 1, 0.1, 1);
        settings.showPlayerLyrics = savedSettings.showPlayerLyrics !== false;
        settings.ambientMotion = savedSettings.ambientMotion === true;
        settings.ambientMode = ["swap","zoom","orbit","wave","cascade"].includes(savedSettings.ambientMode) ? savedSettings.ambientMode : "orbit";
        settings.lyricsHideControls = savedSettings.lyricsHideControls !== false;
        settings.stageCover = savedSettings.stageCover === true;
        settings.stageBar = savedSettings.stageBar === true;
        settings.stageControls = savedSettings.stageControls === true;
        settings.stageNext = savedSettings.stageNext === true;
        settings.stageEmoji = !savedSettings.emojiModel || savedSettings.stageEmoji !== false;
        settings.stageStyle = ["auto","calma","concerto","cinema"].includes(savedSettings.stageStyle) ? savedSettings.stageStyle : "auto";
        settings.stageIntensity = clamp(isFinite(Number(savedSettings.stageIntensity)) && savedSettings.stageIntensity != null ? Number(savedSettings.stageIntensity) : 1, 0.1, 1);
        settings.stageReactive = savedSettings.stageReactive !== false;
        settings.stageChorus = savedSettings.stageChorus !== false;
        settings.stageArc = savedSettings.stageArc !== false;
        settings.stageBeat = savedSettings.stageBeat === true;
        ["stageRegie", "stageBlink"].forEach(function (k) { settings[k] = savedSettings[k] !== false; });
        settings.stageWorlds = savedSettings.stageWorlds !== false;
        settings.skyMode = ["off","nastri","stelle","bolle","aurora"].includes(savedSettings.skyMode) ? savedSettings.skyMode : "off";
        if (savedSettings.syncModel >= 2) {
          settings.syncOffsetMs = clamp(Number(savedSettings.syncOffsetMs) || 0, -SYNC_LIMIT_MS, SYNC_LIMIT_MS);
        } else {
          /* One-time reset: an offset saved under the old anchoring was
             compensating its double-counted timestamp age (often pinned
             at the old -3s limit); keeping it would now put the lyrics
             seconds behind the voice. */
          settings.syncOffsetMs = DEFAULT_SYNC_OFFSET_MS;
          lsSet(LS.settings, JSON.stringify(settings));
        }
      }
    } catch (e) {}
    function saveSettings() { lsSet(LS.settings, JSON.stringify(settings)); }

    var clientId = (lsGet(LS.clientId) || "").trim();
    var tokens = null;
    try { tokens = JSON.parse(lsGet(LS.tokens) || "null"); } catch (e) { tokens = null; }
    function saveTokens() {
      if (tokens) lsSet(LS.tokens, JSON.stringify(tokens));
      else lsDel(LS.tokens);
    }

    /* The exact address of this page is the OAuth redirect URI: whatever
       link the page was opened from is what must be registered in the
       Spotify app settings. Query and fragment are dropped so the value
       is stable across the login round trip. */
    function redirectUri() {
      return location.origin + location.pathname;
    }

    /* Spotify only accepts HTTPS redirect URIs, plus plain HTTP on a
       loopback IP literal (127.0.0.1 / [::1]). "localhost", a LAN address
       over HTTP and a page opened from disk (file://, whose origin is the
       string "null") are all rejected by Spotify's consent page with its
       generic "Ops, qualcosa è andato storto" error after the user presses
       Accept. Detect those cases here instead of sending the user into
       that dead end. */
    function isLoopbackHost(host) {
      return host === "127.0.0.1" || host === "[::1]" || host === "::1";
    }
    function originProblem() {
      if (location.protocol === "file:" || location.origin === "null") return "file";
      if (location.protocol === "http:" && !isLoopbackHost(location.hostname)) return "http";
      if (!window.isSecureContext || !crypto.subtle) return "insecure";
      return null;
    }
    function suggestedLocalUri() {
      var file = location.pathname.split("/").pop() || "standby-player-web-2.html";
      try { file = decodeURIComponent(file); } catch (e) {}
      return "http://127.0.0.1:8000/" + file;
    }
    /* localhost is refused as a redirect URI, 127.0.0.1 is the accepted
       spelling of the same machine: move the page there first, so the
       Client ID, PKCE verifier and tokens all live on the origin Spotify
       will redirect back to. */
    if (location.hostname === "localhost") {
      location.replace("http://127.0.0.1" + (location.port ? ":" + location.port : "") +
        location.pathname + location.search + location.hash);
    }

    /* ---------------- app state ---------------- */
    var S = {
      started: false,
      playback: null,          // normalized confirmed snapshot
      queue: [],
      devices: [],
      devicesAt: 0,
      devicesInFlight: null,
      queueInFlight: null,
      pollInFlightPromise: null,
      devicesError: null,
      devicesErrorDetail: null,
      devicesSignature: "",
      deviceResults: {},       // deviceId -> {ok, text, atMs}
      deviceAttemptId: null,
      override: {},            // optimistic control state
      awaiting: null,          // { fromUri, dir, atMs } skip in flight
      pendingDir: 1,
      lastTimestamp: 0,        // newest Spotify sample timestamp accepted
      pollSeq: 0,
      appliedSeq: 0,
      pollTimer: 0,
      pollGeneration: 0,
      staleCandidateUri: null,
      staleCandidateCount: 0,
      staleCandidateAt: 0,
      pollInFlight: false,
      rateLimitedUntil: 0,
      errorStreak: 0,
      contextName: null,
      contextUri: null,
      lyrics: { trackUri: null, status: "idle", lines: [], instrumental: false },
      lyricIndex: -2,
      duoLyricKey: "",
      accent: "#1ed760",
      coverUrl: null,
      scrubMs: null,
      volumeDrag: null,
      chromeTimer: 0,
      cinema: false,
      noticeTimer: 0,
      endRefreshFor: null,
      clockOffsetMs: 0,        // device clock skew vs Spotify epoch
      bestRtt: Infinity
    };
    var lyricsCache = new Map();   // trackUri -> {lines, instrumental, missing}
    var lyricsInFlight = new Map();
    /* Last known Connect devices paint instantly on reopen; a background
       refresh replaces them without ever blanking the list first. */
    try {
      var cachedDevices = JSON.parse(lsGet("standby.devicesCache") || "null");
      if (cachedDevices && Array.isArray(cachedDevices.devices) &&
          Date.now() - (cachedDevices.at || 0) < 86400000) {
        S.devices = cachedDevices.devices;
        S.devicesAt = cachedDevices.at || 0;
      }
    } catch (e) {}
    var contextCache = new Map();  // context uri -> name

    var appEl = $("app");

    /* Panels fade via opacity/visibility (polish layer), then leave the
       layout entirely once the fade lands, so a closed panel is never an
       invisible-but-present control. */
    function fadeShow(el) {
      el.style.removeProperty("display");
      void el.offsetWidth;
      el.classList.remove("hidden");
    }
    function fadeHide(el, delayMs) {
      el.classList.add("hidden");
      setTimeout(function () {
        if (el.classList.contains("hidden")) {
          el.style.setProperty("display", "none", "important");
        }
      }, delayMs || 500);
    }

    function showNotice(text, durationMs) {
      if (!text) return;
      var el = $("notice");
      el.textContent = text;
      fadeShow(el);
      clearTimeout(S.noticeTimer);
      S.noticeTimer = setTimeout(function () { fadeHide(el); }, durationMs || 4200);
    }


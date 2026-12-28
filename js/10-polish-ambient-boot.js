"use strict";
    /* ---------------- polish: motion & interaction helpers ---------------- */

    /* Run a layout change as a morph. With the View Transitions API the
       named elements (cover, title, artist, bar, controls, volume) glide
       from their old box to their new one and the lyrics panel slides in;
       `kind` tells the CSS which choreography to use. Browsers without the
       API get a soft blur-rise of the whole stage instead of a hard cut. */
    var vtCounter = 0;
    function morph(update, kind) {
      var root = document.documentElement;
      if (reducedMotionQuery.matches) { update(); return; }
      if (!document.startViewTransition) {
        update();
        var main = $("main");
        if (main.animate) {
          main.animate(
            [{ opacity: 0, filter: "blur(12px)", transform: "translateY(10px)" },
             { opacity: 1, filter: "blur(0)", transform: "none" }],
            { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        }
        return;
      }
      var id = ++vtCounter;
      root.classList.add("vt-run");
      root.dataset.vt = kind || "other";
      var finish = function () {
        if (id !== vtCounter) return;
        root.classList.remove("vt-run");
        delete root.dataset.vt;
        /* Nothing is re-measured or re-placed here: the update callback
           already landed the final layout, and touching it again at this
           point is exactly the settling jump between screens. */
      };
      try {
        var transition = document.startViewTransition(function () {
          update();
          /* the new layout is measured inside the callback, so the lyric
             lines are already in place when the new state is captured */
          measureLyrics(true);
          updateLyricPosition(true);
        });
        transition.finished.then(finish, finish);
      } catch (e) {
        root.classList.remove("vt-run");
        delete root.dataset.vt;
        update();
      }
    }

    /* One white pill slides under the active segment. */
    var segEl = document.querySelector(".segmented");
    var segPill = document.createElement("span");
    segPill.className = "seg-pill";
    segPill.setAttribute("aria-hidden", "true");
    segEl.insertBefore(segPill, segEl.firstChild);
    var segPlaced = false;
    function positionSegPill(instant) {
      var active = segEl.querySelector("button.active");
      if (!active || !active.offsetWidth) return;
      var snap = instant || !segPlaced;
      if (snap) segPill.style.transition = "none";
      segPill.style.width = active.offsetWidth + "px";
      segPill.style.transform = "translateX(" + active.offsetLeft + "px)";
      if (snap) {
        void segPill.offsetWidth;
        segPill.style.transition = "";
        segPlaced = true;
      }
    }
    positionSegPill(true);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { positionSegPill(true); });
    window.addEventListener("resize", function () { positionSegPill(true); });

    /* Touch ripple on every round control. */
    document.addEventListener("pointerdown", function (event) {
      var host = event.target.closest(".ghost-btn, #playBtn, .icon-btn, .segmented button, .device-btn, .primary-pill, .vol-btn, .device-card, #devicesRefreshBtn");
      if (!host || host.disabled || reducedMotionQuery.matches) return;
      var rect = host.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 2.2;
      var ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.cssText = "width:" + size + "px;height:" + size + "px;left:" +
        (event.clientX - rect.left - size / 2) + "px;top:" + (event.clientY - rect.top - size / 2) + "px";
      host.appendChild(ripple);
      setTimeout(function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); }, 800);
    }, { passive: true });

    /* Small springy feedback on press: skip buttons nudge toward their
       direction, toggles bump. Uses the individual scale/translate
       properties, so it never fights the transform-based press effect. */
    function replayClass(el, cls) {
      el.classList.remove("bump", "nudge-l", "nudge-r");
      void el.offsetWidth;
      el.classList.add(cls);
    }
    $("prevBtn").addEventListener("click", function () { replayClass($("prevBtn"), "nudge-l"); });
    $("nextBtn").addEventListener("click", function () { replayClass($("nextBtn"), "nudge-r"); });
    $("playBtn").addEventListener("click", function () { replayClass($("playBtn"), "bump"); });
    ["shuffleBtn", "repeatBtn"].forEach(function (id) {
      $(id).addEventListener("click", function () { replayClass($(id), "bump"); });
    });

    /* Cover tilt: follows the pointer, glides back on leave. Optional
       automatic motion: a slow, smooth 3D drift (same tilt language as
       the hover) that eases in/out and yields to the pointer. */
    var coverHover = false;
    var coverAutoRaf = 0;
    var coverAutoAmount = 0;
    var coverCur = { x: 0, y: 0 }, coverLast = 0;
    function coverAutoFrame(now) {
      coverAutoRaf = 0;
      var box = $("coverBox"), halo = $("coverHalo");
      var target = (settings.coverAutoMotion || (ambientOn() && settings.ambientMode === "swap")) && !coverHover &&
        !document.hidden && !reducedMotionQuery.matches &&
        settings.layout !== "devices" && !appEl.classList.contains("is-idle") ? 1 : 0;
      var dt = coverLast ? Math.min((now - coverLast) / 1000, 0.1) : 1 / 60;
      coverLast = now;
      coverAutoAmount += (target - coverAutoAmount) * (1 - Math.exp(-dt * 2.1));
      if (Math.abs(target - coverAutoAmount) < 0.002) coverAutoAmount = target;
      if (coverAutoAmount > 0.001 && !coverHover) {
        var t = now / 1000;
        var x = Math.sin(t * 0.42) * 0.55 + Math.sin(t * 0.17 + 1.3) * 0.25;
        var y = Math.cos(t * 0.34 + 0.6) * 0.5 + Math.sin(t * 0.21) * 0.22;
        box.classList.add("auto-motion");
        halo.classList.add("auto-motion");
        var intensity = 0.3 + Math.pow(settings.coverMotionIntensity, 1.15) * 2.0;
        var follow = 1 - Math.exp(-dt * 4);
        coverCur.x += (x * 4.2 * intensity * coverAutoAmount - coverCur.x) * follow;
        coverCur.y += (-y * 4.2 * intensity * coverAutoAmount - coverCur.y) * follow;
        box.style.setProperty("--ry", coverCur.x.toFixed(2) + "deg");
        box.style.setProperty("--rx", coverCur.y.toFixed(2) + "deg");
        halo.style.translate = ambientOn() ? "0px 0px" :
          (x * -8 * intensity * coverAutoAmount).toFixed(1) + "px " +
          (y * -8 * intensity * coverAutoAmount).toFixed(1) + "px";
      }
      if (target === 1 || coverAutoAmount > 0.001) {
        coverAutoRaf = requestAnimationFrame(coverAutoFrame);
      } else {
        coverLast = 0;
        box.classList.remove("auto-motion");
        halo.classList.remove("auto-motion");
        if (!coverHover) {
          coverCur.x = coverCur.y = 0;
          box.style.setProperty("--ry", "0deg");
          box.style.setProperty("--rx", "0deg");
          halo.style.translate = "0 0";
        }
      }
    }
    function updateCoverAutoMotion() {
      if (!coverAutoRaf) coverAutoRaf = requestAnimationFrame(coverAutoFrame);
    }
    (function () {
      var wrap = $("coverWrap"), box = $("coverBox"), halo = $("coverHalo");
      wrap.addEventListener("pointermove", function (event) {
        if (event.pointerType === "touch" || reducedMotionQuery.matches) return;
        coverHover = true;
        var rect = box.getBoundingClientRect();
        var x = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.6, 0.6);
        var y = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.6, 0.6);
        box.classList.remove("auto-motion");
        halo.classList.remove("auto-motion");
        box.classList.add("tracking");
        coverCur.x = x * 7; coverCur.y = -y * 7;
        box.style.setProperty("--ry", coverCur.x.toFixed(2) + "deg");
        box.style.setProperty("--rx", coverCur.y.toFixed(2) + "deg");
        halo.style.translate = (x * -10).toFixed(1) + "px " + (y * -10).toFixed(1) + "px";
      });
      wrap.addEventListener("pointerleave", function () {
        coverHover = false;
        box.classList.remove("tracking");
        if (!settings.coverAutoMotion && !ambientOn()) {
          box.style.setProperty("--ry", "0deg");
          box.style.setProperty("--rx", "0deg");
          halo.style.translate = "0 0";
        }
        updateCoverAutoMotion();
      });
      document.addEventListener("visibilitychange", updateCoverAutoMotion);
    })();

    /* Ambient motion driver: one slow shared drift, eased in/out. */
    var ambientRaf = 0;
    var ambientAmount = 0;
    var ambientLast = 0;
    function ambientFrame(now) {
      ambientRaf = 0;
      var target = ambientOn() && !document.hidden &&
        !reducedMotionQuery.matches ? 1 : 0;
      if (liveActive) ambientAmount = 0; /* another mode owns the stage */
      var dt = ambientLast ? Math.min((now - ambientLast) / 1000, 0.1) : 1 / 60;
      ambientLast = now;
      ambientAmount += (target - ambientAmount) * (1 - Math.exp(-dt * 1.8));
      if (Math.abs(target - ambientAmount) < 0.002) ambientAmount = target;
      var t = now / 1000;
      var x = (Math.sin(t * 0.31) * 7 + Math.sin(t * 0.13 + 1.7) * 4) * ambientAmount;
      var y = (Math.cos(t * 0.26 + 0.8) * 5.5 + Math.sin(t * 0.17) * 3) * ambientAmount;
      var ry = (Math.sin(t * 0.23 + 0.4) * 1.9) * ambientAmount;
      var rx = (Math.cos(t * 0.19 + 1.1) * 1.4) * ambientAmount;
      appEl.style.setProperty("--amb-x", x.toFixed(2) + "px");
      appEl.style.setProperty("--amb-y", y.toFixed(2) + "px");
      appEl.style.setProperty("--amb-ry", ry.toFixed(2) + "deg");
      appEl.style.setProperty("--amb-rx", rx.toFixed(2) + "deg");
      var sc = (Math.sin(t * 0.21 + 2.2) * 0.038) * ambientAmount;
      var bounce = (Math.abs(Math.sin(t * 0.85)) * -7 + Math.sin(t * 0.37) * 3) * ambientAmount;
      appEl.style.setProperty("--amb-s", sc.toFixed(4));
      appEl.style.setProperty("--amb-bounce", bounce.toFixed(2) + "px");
      var cycle = Math.floor(t / 28);
      function cycleParam(c, salt) {
        var v = Math.sin(c * 127.1 + salt * 311.7) * 43758.5453;
        return v - Math.floor(v);
      }
      var blendRaw = Math.min(1, (t - cycle * 28) / 5);
      var blend = blendRaw * blendRaw * (3 - 2 * blendRaw);
      function dyn(salt, lo, hi) {
        var a = lo + cycleParam(cycle - 1, salt) * (hi - lo);
        var b = lo + cycleParam(cycle, salt) * (hi - lo);
        return a + (b - a) * blend;
      }
      var dist = dyn(1, 41, 44.5);
      var arcAmp = dyn(2, 30, 72);
      var swapRaw = (Math.sin(t * (Math.PI * 2 / 28) - Math.PI / 2) + 1) / 2;
      var swap = swapRaw * swapRaw * (3 - 2 * swapRaw) * ambientAmount;
      var arc = Math.sin(swapRaw * Math.PI) * arcAmp * ambientAmount;
      appEl.style.setProperty("--amb-swap", swap.toFixed(4));
      appEl.style.setProperty("--amb-arc", arc.toFixed(2) + "px");
      appEl.style.setProperty("--amb-dist", dist.toFixed(2));
      appEl.style.setProperty("--amb-orbit-x", (Math.sin(t * 0.24) * 120 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-orbit-y", (Math.cos(t * 0.24) * 58 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-wave1", (Math.sin(t * 0.7) * 22 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-wave2", (Math.sin(t * 0.7 + 1.1) * 22 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-wave3", (Math.sin(t * 0.7 + 2.2) * 22 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-depth", (Math.cos(t * 0.24) * ambientAmount).toFixed(3));
      appEl.style.setProperty("--amb-wave-x", (Math.sin(t * 0.35 + 0.6) * 34 * ambientAmount).toFixed(1) + "px");
      appEl.style.setProperty("--amb-wave-rot", (Math.cos(t * 0.7) * 1.6 * ambientAmount).toFixed(2) + "deg");
      if (target === 1 || ambientAmount > 0.001 || liveActive) {
        ambientRaf = requestAnimationFrame(ambientFrame);
      } else ambientLast = 0;
    }
    /* ---------------- ambient: spring engine ----------------
       Drives Focus, Parallasse, Respiro and Regia. Each mode only says where
       every object would like to be; a critically damped spring per value
       takes it there (no overshoot, no corners, frame-rate independent).
       Switching mode or layout just changes the targets, so it glides. */
    var LIVE_IDS = ["coverWrap", "infoBlock", "lyricsPanel", "progressBlock", "controls",
      "volumeRow", "upcoming", "clockBig", "idleView", "main", "topbar", "footer"];
    var LIVE_REST = { x: 0, y: 0, s: 1, rx: 0, ry: 0, o: 1 };
    var LIVE_OMEGA = 1.7;
    var liveSprings = {};
    var liveActive = false, liveRaf = 0, liveLast = 0, liveTime = 0;

    function liveMode() {
      return ambientOn() && settings.ambientMode !== "swap" &&
        !reducedMotionQuery.matches;
    }
    function liveSpring(id) {
      if (liveSprings[id]) return liveSprings[id];
      /* Start from wherever the element is now (e.g. coming from Scambio). */
      var start = Object.assign({}, LIVE_REST);
      var css = getComputedStyle($(id)).transform;
      if (css && css !== "none" && window.DOMMatrix) {
        var m = new DOMMatrix(css);
        start.x = m.m41; start.y = m.m42; start.s = Math.hypot(m.m11, m.m12, m.m13) || 1;
      }
      var spring = liveSprings[id] = { p: start, v: {} };
      for (var k in LIVE_REST) spring.v[k] = 0;
      return spring;
    }

    /* A soft, never-repeating-looking drift in the range -1..1. */
    function drift(t, period, phase) {
      var w = Math.PI * 2 / period;
      return Math.sin(t * w + phase) * 0.75 + Math.sin(t * w * 0.53 + phase * 2.1) * 0.25;
    }

    function liveTargets(t) {
      var out = {};
      function set(id, values) { out[id] = Object.assign({}, LIVE_REST, values); }
      LIVE_IDS.forEach(function (id) { set(id, {}); });
      if (!liveMode() || settings.layout === "devices") return out;

      var mode = settings.ambientMode;
      var unit = Math.min(window.innerWidth, window.innerHeight * 1.6) / 100;
      var stacked = window.innerWidth < 1024 && !(window.innerWidth >= 700 && window.innerHeight <= 620);
      var idle = appEl.classList.contains("is-idle");

      /* Clock and idle: one single object, moved as a whole. */
      if (idle || settings.layout === "clock") {
        set(idle ? "idleView" : "main", {
          x: drift(t, 47, 0) * unit * (mode === "cascade" ? 2.2 : 1.1),
          y: drift(t, 37, 1.3) * unit * 0.8,
          s: 1 + drift(t, mode === "wave" ? 11 : 29, 0.4) * (mode === "wave" ? 0.028 : 0.018),
          ry: mode === "orbit" ? drift(t, 31, 0) * 3 : 0,
          rx: mode === "orbit" ? drift(t, 41, 2) * 2 : 0
        });
        return out;
      }

      var lyrics = appEl.classList.contains("layout-lyrics");
      var split = lyrics && !appEl.classList.contains("no-lyrics");
      var cover = $("coverWrap"), info = $("infoBlock");
      var side = stacked ? 0 : 1; /* no sideways pushing when stacked */

      /* Moves the "hero" (cover, plus title block in the lyrics layout,
         scaled around a shared centre so they never collide) against the
         "content" (info in the player, the text panel in lyrics). */
      function compose(hero, content) {
        var cy = 0;
        if (lyrics) cy = (cover.offsetTop + info.offsetTop + info.offsetHeight) / 2;
        function heroPart(id, el) {
          var dy = lyrics ? (hero.s - 1) * (el.offsetTop + el.offsetHeight / 2 - cy) : 0;
          set(id, Object.assign({}, hero, { y: (hero.y || 0) + dy }));
        }
        heroPart("coverWrap", cover);
        if (lyrics) {
          heroPart("infoBlock", info);
          if (split) set("lyricsPanel", content);
        } else {
          set("infoBlock", content);
        }
      }

      if (mode === "zoom") {
        /* Focus: a slow rack focus. Rest, cover steps forward, rest,
           words step forward. */
        var step = Math.floor(t / 11) % 4;
        if (step === 1) {
          compose({ s: 1.09, x: side * unit * 1.6 },
                  { s: 0.94, x: side * unit * 2.2, y: stacked ? unit * 3 : 0, o: 0.55 });
        } else if (step === 3) {
          compose({ s: 0.91, x: -side * unit, o: 0.7 },
                  { s: 1.035, x: -side * unit * 1.4 });
        }
        out.coverWrap.y += drift(t, 19, 0) * unit * 0.35;
      } else if (mode === "orbit") {
        /* Parallasse: a virtual camera swaying; near things move more,
           the cover tilts like an Apple TV poster. */
        var cx = drift(t, 26, 0), cy2 = drift(t, 19, 1.7);
        compose({ x: cx * unit * 1.5, y: cy2 * unit, ry: cx * 9, rx: -cy2 * 7, s: 1.02 },
                { x: -cx * unit * 0.55, y: -cy2 * unit * 0.4, ry: cx * 2.2, rx: -cy2 * 1.4 });
        if (!lyrics) {
          set("progressBlock", { x: cx * unit * 0.25 });
          set("controls", { x: cx * unit * 0.5, y: cy2 * unit * 0.2 });
        }
        set("topbar", { x: -cx * unit * 0.25 });
        set("footer", { x: -cx * unit * 0.25 });
      } else if (mode === "wave") {
        /* Respiro: an 11 s breath. The words follow a moment later. */
        var w = Math.PI * 2 / 11;
        var a = Math.sin(t * w), b = Math.sin(t * w - 0.9);
        compose({ s: 1.012 + a * 0.042, y: -a * unit * 0.55 },
                { s: 1 + b * 0.012, y: -b * unit * 0.45, o: 0.93 + b * 0.07 });
      } else {
        /* Regia: like a director reframing, one new shot every 14 s,
           with a barely perceptible push-in during the shot. */
        var shot = Math.floor(t / 14) % 4;
        var push = (t % 14) / 14 * 0.018;
        var shots = [
          [{ s: 1.0 + push }, { }],
          [{ s: 1.05 + push, x: side * unit, ry: 7 }, { s: 0.96, x: side * unit * 1.6, ry: -4, o: 0.82 }],
          [{ s: 0.94 + push, y: -unit * 0.8 }, { s: 1.015, y: unit * 0.8 }],
          [{ s: 1.02 + push, x: -side * unit, ry: -7 }, { x: -side * unit * 0.4, ry: 3 }]
        ];
        compose(shots[shot][0], shots[shot][1]);
      }
      return out;
    }

    /* Hand the elements back to CSS. */
    function liveRelease() {
      LIVE_IDS.forEach(function (id) { $(id).style.transform = ""; $(id).style.opacity = ""; });
      liveSprings = {};
      liveActive = false;
      liveLast = 0;
      appEl.classList.remove("amb-live");
    }

    function liveFrame(now) {
      liveRaf = 0;
      if (appEl.classList.contains("layout-stage")) { liveRelease(); return; }
      var dt = liveLast ? Math.min((now - liveLast) / 1000, 1 / 20) : 1 / 60;
      liveLast = now;
      var wanted = liveMode();
      if (wanted) liveTime += dt;
      var targets = liveTargets(liveTime);
      var decay = Math.exp(-LIVE_OMEGA * dt);
      var moving = false;
      LIVE_IDS.forEach(function (id) {
        var el = $(id), spring = liveSpring(id);
        for (var k in LIVE_REST) {
          var goal = targets[id][k];
          var d = spring.p[k] - goal;
          var j = (spring.v[k] + LIVE_OMEGA * d) * dt;
          spring.v[k] = (spring.v[k] - LIVE_OMEGA * j) * decay;
          spring.p[k] = goal + (d + j) * decay;
          var eps = k === "s" || k === "o" ? 0.0005 : 0.05;
          if (Math.abs(spring.p[k] - goal) > eps || Math.abs(spring.v[k]) > eps) moving = true;
        }
        var p = spring.p;
        el.style.transform = "translate3d(" + p.x.toFixed(2) + "px," + p.y.toFixed(2) + "px,0) rotateX(" +
          p.rx.toFixed(3) + "deg) rotateY(" + p.ry.toFixed(3) + "deg) scale(" + p.s.toFixed(4) + ")";
        /* Opacity only where nothing else owns it. */
        if (id === "coverWrap" || id === "infoBlock" || id === "lyricsPanel") {
          var hiddenPanel = id === "lyricsPanel" && appEl.classList.contains("no-lyrics");
          el.style.opacity = hiddenPanel || p.o > 0.999 ? "" : p.o.toFixed(3);
        }
      });
      if (wanted || moving) {
        liveRaf = requestAnimationFrame(liveFrame);
        return;
      }
      liveRelease();
      updateAmbientMotion();
    }

    function updateLiveMotion() {
      /* entering Scena: let go at once, no glide (it would move the backgrounds) */
      if (appEl.classList.contains("layout-stage")) {
        if (liveRaf) cancelAnimationFrame(liveRaf);
        liveRaf = 0;
        if (liveActive) liveRelease();
        ambientAmount = 0;
        return;
      }
      if (liveMode()) {
        liveActive = true;
        appEl.classList.add("amb-live");
      }
      if (liveActive && !liveRaf) liveRaf = requestAnimationFrame(liveFrame);
    }

    function updateAmbientMotion() {
      updateLiveMotion();
      if (!ambientRaf) ambientRaf = requestAnimationFrame(ambientFrame);
    }
    document.addEventListener("visibilitychange", updateAmbientMotion);


    /* ---------------- boot ---------------- */
    function boot() {
      renderLayout();
      updateCoverAutoMotion();
      updateAmbientMotion();
      renderFullscreenBtn();
      wakeChrome();
      /* Fullscreen by default: ask now, and if the browser wants a
         gesture first, the armed listeners enter on the first
         interaction instead (see tryAutoFullscreen). */
      tryAutoFullscreen(null);
      var params = new URLSearchParams(location.search);
      var code = params.get("code");
      var authError = params.get("error");
      var state = params.get("state");

      if (authError) {
        history.replaceState(null, "", location.pathname + location.hash);
        showSetup(authError === "access_denied"
          ? "Accesso annullato su Spotify. Quando vuoi, premi Accedi e autorizza la tua app."
          : "Spotify ha risposto con un errore (" + authError + "). Controlla Redirect URI e Client ID, poi riprova.");
        return;
      }
      if (code) {
        var verifier = null, expectedState = null;
        try {
          verifier = sessionStorage.getItem("standby.pkceVerifier");
          expectedState = sessionStorage.getItem("standby.pkceState");
          sessionStorage.removeItem("standby.pkceVerifier");
          sessionStorage.removeItem("standby.pkceState");
        } catch (e) {}
        if (!verifier) verifier = lsGet("standby.pkceVerifier");
        if (!expectedState) expectedState = lsGet("standby.pkceState");
        lsDel("standby.pkceVerifier");
        lsDel("standby.pkceState");
        history.replaceState(null, "", location.pathname + location.hash);
        if (!verifier || (expectedState && state !== expectedState)) {
          showSetup("La sessione di accesso è scaduta o non corrisponde: premi Accedi e riprova.");
          return;
        }
        if (!clientId) {
          showSetup("Manca il Client ID: incollalo e accedi di nuovo.");
          return;
        }
        $("loadingText").textContent = "Collego Spotify…";
        tokenRequest({
          grant_type: "authorization_code",
          code: code,
          redirect_uri: redirectUri(),
          client_id: clientId,
          code_verifier: verifier
        }).then(function (data) {
          storeTokenResponse(data, null);
          startPlayer();
        }).catch(function (err) {
          var detail = err && err.message ? " (" + err.message + ")" : "";
          var hint = err && err.code === "invalid_grant"
            ? "Codice di accesso non valido o scaduto: premi Accedi e riprova." + detail
            : "Collegamento a Spotify non riuscito" + detail + ". Controlla che il Redirect URI nella dashboard sia identico a quello qui sotto e che in Settings → Users Management ci sia l'email del tuo account Spotify, poi riprova.";
          showSetup(hint);
        });
        return;
      }
      if (clientId && tokens && (tokens.accessToken || tokens.refreshToken)) {
        startPlayer();
        return;
      }
      showSetup(scopeResetNotice);
    }
    boot();


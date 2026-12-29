"use strict";
    /* ---------------- fullscreen & chrome ---------------- */
    function isElementFullscreen() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function isBrowserFullscreen() {
      var displayModeFullscreen = window.matchMedia &&
        window.matchMedia("(display-mode: fullscreen)").matches;
      var fillsScreen = window.innerWidth >= window.screen.width &&
        window.innerHeight >= window.screen.height;
      return !!(displayModeFullscreen || fillsScreen);
    }
    function isFullscreen() {
      return isElementFullscreen() || isBrowserFullscreen();
    }
    function setCinema(on) {
      S.cinema = on;
      appEl.classList.toggle("cinema", on);
      if (!on) fadeHide($("fsHint"));
      renderFullscreenBtn();
    }
    function renderFullscreenBtn() {
      var active = isFullscreen() || S.cinema;
      $("fsIconMax").classList.toggle("hidden", active);
      $("fsIconMin").classList.toggle("hidden", !active);
      var btn = $("fullscreenBtn");
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.setAttribute("aria-label", active ? "Esci da schermo intero (tasto F)" : "Schermo intero (tasto F)");
      btn.title = active ? "Esci da schermo intero (F)" : "Schermo intero (F)";
    }
    /* Fullscreen is on by default. Browsers only grant it with a user
       gesture, so: try once at boot (Chrome app mode on the TV may
       allow it straight away), and if that is refused stay armed and
       enter on the first real interaction instead. The arming ends
       for good once fullscreen is reached, once the user toggles it
       by hand, or once a genuine click/keypress is refused too
       (embedded somewhere that forbids it): exiting fullscreen must
       never make the next click throw the user back in. */
    var autoFsArmed = document.documentElement.dataset.hatchView !== "widget" && document.documentElement.dataset.device !== "phone";
    var autoFsInFlight = false;
    var autoFsRetry = false;
    var autoFsEnteredAt = 0;
    function disarmAutoFullscreen() {
      if (!autoFsArmed) return;
      autoFsArmed = false;
      document.removeEventListener("pointerdown", tryAutoFullscreen, true);
      document.removeEventListener("click", tryAutoFullscreen, true);
      document.removeEventListener("keydown", tryAutoFullscreen, true);
    }
    function enterFullscreen(auto, definitive) {
      var el = document.documentElement;
      var request = el.requestFullscreen || el.webkitRequestFullscreen;
      if (!request) {
        if (auto) { disarmAutoFullscreen(); return; }
        setCinema(true);
        showFsHint();
        return;
      }
      if (auto) autoFsInFlight = true;
      var refused = function () {
        if (!auto) {
          /* Embedded somewhere that refuses true fullscreen: fill the
             available space instead and explain F11. In a plain browser
             tab on the TV the real fullscreen above just works. */
          setCinema(true);
          showFsHint();
          return;
        }
        autoFsInFlight = false;
        if (autoFsRetry) {
          /* A click landed while the pointerdown attempt was still
             pending: that click is a fresh gesture, try once with it. */
          autoFsRetry = false;
          enterFullscreen(true, true);
        } else if (definitive) {
          /* A real click/keypress was refused: this embedding forbids
             fullscreen, stop asking on every interaction. */
          disarmAutoFullscreen();
        }
        /* Otherwise it was the boot attempt: stay armed for the
           first interaction. */
      };
      try {
        var result = request.call(el);
        if (result && result.then) {
          result.then(function () {
            autoFsInFlight = false;
            autoFsEnteredAt = Date.now();
            disarmAutoFullscreen();
          }, refused);
        } else if (auto) {
          /* Older WebKit: no promise, fullscreenchange confirms. If a
             genuine gesture still has not landed shortly after, the
             request was refused silently: stop asking. */
          setTimeout(function () {
            autoFsInFlight = false;
            if (isFullscreen()) { autoFsEnteredAt = Date.now(); disarmAutoFullscreen(); }
            else if (definitive) disarmAutoFullscreen();
          }, 800);
        }
      } catch (e) {
        refused();
      }
      wakeChrome();
    }
    function tryAutoFullscreen(event) {
      if (!autoFsArmed) return;
      if (isFullscreen()) { autoFsEnteredAt = Date.now(); disarmAutoFullscreen(); return; }
      if (S.cinema) { disarmAutoFullscreen(); return; }
      if (event) {
        /* The fullscreen button and the F key toggle by hand: let
           them, instead of entering here and exiting there. */
        if (event.target && event.target.closest &&
            event.target.closest("#fullscreenBtn")) return;
        if (event.type === "keydown" &&
            (event.key === "f" || event.key === "F" || event.key === "Escape")) return;
        if (autoFsInFlight) {
          if (event.type === "click" || event.type === "keydown") autoFsRetry = true;
          return;
        }
        enterFullscreen(true, event.type === "click" || event.type === "keydown");
      } else {
        enterFullscreen(true, false);
      }
    }
    document.addEventListener("pointerdown", tryAutoFullscreen, true);
    document.addEventListener("click", tryAutoFullscreen, true);
    document.addEventListener("keydown", tryAutoFullscreen, true);
    function toggleFullscreen() {
      disarmAutoFullscreen();
      if (isElementFullscreen()) {
        if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        setCinema(false);
        return;
      }
      if (S.cinema) { setCinema(false); return; }
      enterFullscreen(false, true);
    }
    var fsHintTimer = 0;
    function showFsHint() {
      fadeShow($("fsHint"));
      clearTimeout(fsHintTimer);
      fsHintTimer = setTimeout(function () { fadeHide($("fsHint")); }, 14000);
    }
    function chromeShouldStayVisible() {
      var panel = $("settings");
      return !!(panel && !panel.classList.contains("hidden"));
    }
    function scheduleChromeHide() {
      clearTimeout(S.chromeTimer);
      S.chromeTimer = setTimeout(function () {
        if (chromeShouldStayVisible()) {
          scheduleChromeHide();
          return;
        }
        appEl.classList.add("chrome-hidden");
      }, 3200);
    }
    function wakeChrome() {
      appEl.classList.remove("chrome-hidden");
      scheduleChromeHide();
    }
    document.addEventListener("fullscreenchange", function () {
      if (isFullscreen()) {
        autoFsEnteredAt = Date.now();
        disarmAutoFullscreen();
        setCinema(false);
      }
      renderFullscreenBtn();
      wakeChrome();
      setTimeout(function () { measureLyrics(false); updateLyricPosition(true); }, 350);
    });
    document.addEventListener("webkitfullscreenchange", function () {
      if (isFullscreen()) { autoFsEnteredAt = Date.now(); disarmAutoFullscreen(); }
      renderFullscreenBtn();
      wakeChrome();
    });
    appEl.addEventListener("mousemove", wakeChrome);
    appEl.addEventListener("touchstart", wakeChrome, { passive: true });
    window.addEventListener("focus", wakeChrome);
    window.addEventListener("blur", scheduleChromeHide);
    window.addEventListener("resize", renderFullscreenBtn);
    if (window.matchMedia) {
      var fullscreenModeQuery = window.matchMedia("(display-mode: fullscreen)");
      if (fullscreenModeQuery.addEventListener) {
        fullscreenModeQuery.addEventListener("change", renderFullscreenBtn);
      } else if (fullscreenModeQuery.addListener) {
        fullscreenModeQuery.addListener(renderFullscreenBtn);
      }
    }
    appEl.addEventListener("dblclick", function (event) {
      /* The double click whose first press already triggered the
         automatic fullscreen must not toggle it straight back off. */
      if (Date.now() - autoFsEnteredAt < 700) return;
      if (!event.target.closest("button, input, a, #settings")) toggleFullscreen();
    });
    $("fsHintClose").addEventListener("click", function () { fadeHide($("fsHint")); });

    /* ---------------- keyboard / spatial navigation ---------------- */
    document.addEventListener("keydown", function (event) {
      wakeChrome();
      var target = event.target;
      var typing = target && (target.tagName === "TEXTAREA" ||
        (target.tagName === "INPUT" && target.type === "text"));
      if (typing) return;
      if (event.key === "Escape") {
        if (!$("settings").classList.contains("hidden")) { toggleSettings(false); return; }
        if (S.cinema) { setCinema(false); return; }
        if (settings.layout !== "duo" && !isFullscreen()) openLayout("duo");
        return;
      }
      if ((event.key === "f" || event.key === "F") && !event.metaKey && !event.ctrlKey && !event.altKey) {
        toggleFullscreen();
        return;
      }
      if (event.key === " " && S.started &&
          !(target && (target.tagName === "BUTTON" || target.tagName === "INPUT"))) {
        event.preventDefault();
        sendPlayPause();
        return;
      }
      var directions = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
      };
      var dir = directions[event.key];
      if (!dir || !S.started) return;
      var active = document.activeElement;
      if (active && active.tagName === "INPUT" &&
          (event.key === "ArrowLeft" || event.key === "ArrowRight")) return;
      var settingsOpen = !$("settings").classList.contains("hidden");
      var candidates = Array.prototype.slice.call(
        document.querySelectorAll((settingsOpen ? "#settings " : "") + "[data-nav]:not([disabled])")
      ).filter(function (el) {
        return el.offsetParent !== null &&
          getComputedStyle(el).visibility !== "hidden";
      });
      if (!candidates.length) return;
      event.preventDefault();
      if (!active || candidates.indexOf(active) < 0) {
        var primary = settingsOpen
          ? document.querySelector('#settings [data-tab][aria-selected="true"]') || candidates[0]
          : document.querySelector("[data-primary]") || candidates[0];
        primary.focus();
        return;
      }
      var from = active.getBoundingClientRect();
      var cx = from.left + from.width / 2, cy = from.top + from.height / 2;
      var best = null, bestScore = Infinity;
      candidates.forEach(function (el) {
        if (el === active) return;
        var rect = el.getBoundingClientRect();
        var dx = rect.left + rect.width / 2 - cx;
        var dy = rect.top + rect.height / 2 - cy;
        var along = dx * dir[0] + dy * dir[1];
        if (along <= 4) return;
        var across = Math.abs(dx * dir[1] - dy * dir[0]);
        var score = along + across * 2.2;
        if (score < bestScore) { bestScore = score; best = el; }
      });
      if (best) best.focus();
    });

    /* ---------------- UI wiring ---------------- */
    function toggleSettings(force) {
      var panel = $("settings");
      var show = force != null ? force : panel.classList.contains("hidden");
      if (show) {
        fadeShow(panel);
        renderLayout(); /* slider fills get their real visible width */
        var activeTab = document.querySelector('#settings [data-tab][aria-selected="true"]');
        if (activeTab) activeTab.focus({ preventScroll: true });
      } else {
        var focusInside = panel.contains(document.activeElement);
        fadeHide(panel);
        if (focusInside) $("settingsBtn").focus({ preventScroll: true });
      }
      $("settingsBtn").setAttribute("aria-expanded", show ? "true" : "false");
      if (show) wakeChrome();
      else scheduleChromeHide();
    }
    function openLayout(layout) {
      if (layout === settings.layout) {
        if (layout === "devices" && S.started) refreshDevices();
        wakeChrome();
        return;
      }
      var kind = layout === "lyrics" ? "to-lyrics"
        : settings.layout === "lyrics" ? "from-lyrics"
        : layout === "devices" ? "to-devices"
        : settings.layout === "devices" ? "from-devices" : "other";
      morph(function () {
        settings.layout = layout;
        saveSettings();
        renderLayout();
      }, kind);
      wakeChrome();
      /* Refresh straight away: the render is signature-guarded and rows no
         longer re-animate, so fresh data lands without a second refresh
         once the morph ends. */
      if (layout === "devices" && S.started) refreshDevices();
    }
    document.querySelectorAll("[data-layout-btn]").forEach(function (btn) {
      btn.addEventListener("click", function () { openLayout(btn.dataset.layoutBtn); });
    });
    $("deviceLabel").addEventListener("click", function () { openLayout("devices"); });
    $("devicesRefreshBtn").addEventListener("click", function () { refreshDevices(true); });
    $("refreshBtn").addEventListener("click", function () {
      if (settings.layout === "devices") refreshDevices(true);
      else pollNow(true);
    });
    $("fullscreenBtn").addEventListener("click", toggleFullscreen);
    $("settingsBtn").addEventListener("click", function () { toggleSettings(); });
    /* Inside the panel nothing closes it: toggles, tabs, sliders and
       drags stop here. A drag that starts inside and releases outside
       also must not become an outside click. Only a genuine outside
       click or the settings button itself closes the page. */
    var settingsPointerInside = false, suppressSettingsCloseUntil = 0;
    $("settings").addEventListener("pointerdown", function (event) {
      settingsPointerInside = true;
      event.stopPropagation();
    });
    $("settings").addEventListener("click", function (event) {
      settingsPointerInside = false;
      event.stopPropagation();
    });
    document.addEventListener("pointerup", function (event) {
      if (settingsPointerInside &&
          !(event.target.closest && event.target.closest("#settings")))
        suppressSettingsCloseUntil = Date.now() + 700;
      settingsPointerInside = false;
    }, true);
    document.addEventListener("pointercancel", function () { settingsPointerInside = false; }, true);
    document.addEventListener("click", function (event) {
      var panel = $("settings");
      var path = event.composedPath ? event.composedPath() : [];
      var inside = path.indexOf(panel) >= 0 || path.indexOf($("settingsBtn")) >= 0 ||
        (event.target.closest && event.target.closest("#settings, #settingsBtn"));
      if (!panel.classList.contains("hidden") && !inside &&
          Date.now() > suppressSettingsCloseUntil) toggleSettings(false);
    });
    [["toggleStageCover", "stageCover"], ["toggleStageBar", "stageBar"], ["toggleStageControls", "stageControls"]].forEach(function (o) {
      $(o[0]).addEventListener("click", function () {
        settings[o[1]] = !settings[o[1]];
        saveSettings(); renderLayout();
      });
    });
    $("toggleStageNext").addEventListener("click", function () {
      settings.stageNext = !settings.stageNext;
      saveSettings(); renderLayout();
    });
    document.querySelectorAll("[data-stage-style]").forEach(function (b) {
      b.addEventListener("click", function () {
        settings.stageStyle = b.dataset.stageStyle; stage.key = "";
        saveSettings(); renderLayout();
      });
    });
    $("stageIntensity").addEventListener("input", function (event) {
      settings.stageIntensity = clamp((Number(event.target.value) || 60) / 100, 0.1, 1);
      paintRange(event.target, settings.stageIntensity);
      setTextIfChanged($("stageIntensityVal"), Math.round(settings.stageIntensity * 100) + "%");
      scheduleSaveAndRender();
    });
    $("toggleStageReactive").addEventListener("click", function () {
      settings.stageReactive = !settings.stageReactive; saveSettings(); renderLayout();
    });
    $("toggleStageArc").addEventListener("click", function () {
      settings.stageArc = !settings.stageArc; saveSettings(); renderLayout();
    });
    $("toggleStageBeat").addEventListener("click", function () {
      settings.stageBeat = !settings.stageBeat; saveSettings(); renderLayout();
    });
    $("toggleStageChorus").addEventListener("click", function () {
      settings.stageChorus = !settings.stageChorus; stage.chorusFx = {}; saveSettings(); renderLayout();
    });
    $("toggleStageEmoji").addEventListener("click", function () {
      settings.stageEmoji = !settings.stageEmoji;
      stage.key = ""; stage.parts = [];
      saveSettings(); renderLayout();
    });
    $("toggleBlur").addEventListener("click", function () {
      settings.blurBackground = !settings.blurBackground;
      saveSettings(); renderLayout();
    });
    $("toggleClock").addEventListener("click", function () {
      morph(function () {
        settings.showClock = !settings.showClock;
        saveSettings(); renderLayout();
      }, "other");
    });
    $("toggleCoverAuto").addEventListener("click", function () {
      settings.coverAutoMotion = !settings.coverAutoMotion;
      saveSettings(); renderLayout();
      updateCoverAutoMotion();
    });
    $("coverMotionIntensity").addEventListener("input", function (event) {
      settings.coverMotionIntensity = clamp((Number(event.target.value) || 50) / 100, 0.1, 1);
      paintRange(event.target, settings.coverMotionIntensity);
      setTextIfChanged($("coverMotionIntensityVal"), Math.round(settings.coverMotionIntensity * 100) + "%");
      scheduleSaveAndRender(); updateCoverAutoMotion();
    });
    document.querySelectorAll("[data-ambient-mode]").forEach(function (b) {
      b.addEventListener("click", function () {
        settings.ambientMode = b.dataset.ambientMode;
        if (!settings.ambientMotion) settings.ambientMotion = true;
        saveSettings(); renderLayout(); updateAmbientMotion(); updateCoverAutoMotion();
      });
    });
    $("toggleAmbient").addEventListener("click", function () {
      settings.ambientMotion = !settings.ambientMotion;
      saveSettings(); renderLayout(); updateAmbientMotion(); updateCoverAutoMotion();
    });
    $("togglePlayerLyrics").addEventListener("click", function () {
      morph(function () {
        settings.showPlayerLyrics = !settings.showPlayerLyrics;
        saveSettings(); renderLayout(); updateLyricPosition(true);
      }, "other");
    });
    $("toggleLyricsMinimal").addEventListener("click", function () {
      morph(function () {
        settings.lyricsHideControls = !settings.lyricsHideControls;
        saveSettings(); renderLayout();
      }, "other");
    });
    var applySyncDelta = function (delta) {
      /* Shift the one displayed position immediately, playing or
         paused, so the effect on lyrics and bar is visible while
         adjusting. */
      if (!delta || !clock.trackUri) return;
      clock.displayMs = Math.max(0, clock.displayMs + delta);
      if (clock.hasDesired) clock.desiredBaseMs += delta;
      updateLyricPosition(true);
    };
    $("syncOffset").addEventListener("input", function (event) {
      var next = clamp(Number(event.target.value) || 0, -SYNC_LIMIT_MS, SYNC_LIMIT_MS);
      var delta = next - settings.syncOffsetMs;
      settings.syncOffsetMs = next;
      paintRange(event.target, (next + SYNC_LIMIT_MS) / (2 * SYNC_LIMIT_MS));
      setTextIfChanged($("syncOffsetVal"),
        (next > 0 ? "+" : "") + (next / 1000).toFixed(1).replace(".", ",") + " s");
      applySyncDelta(delta);
      scheduleSaveAndRender();
    });
    $("syncReset").addEventListener("click", function () {
      var delta = -settings.syncOffsetMs;
      settings.syncOffsetMs = 0;
      saveSettings();
      applySyncDelta(delta);
      renderLayout();
    });

    $("disconnectBtn").addEventListener("click", function () {
      tokens = null;
      saveTokens();
      clearDeviceDiscovery();
      toggleSettings(false);
      showSetup(null);
    });
    $("changeClientBtn").addEventListener("click", function () {
      clearDeviceDiscovery();
      toggleSettings(false);
      showSetup(null, true);
    });

    $("playBtn").addEventListener("click", sendPlayPause);
    $("nextBtn").addEventListener("click", function () { sendSkip(1); });
    $("prevBtn").addEventListener("click", function () { sendSkip(-1); });
    $("shuffleBtn").addEventListener("click", sendShuffle);
    $("repeatBtn").addEventListener("click", sendRepeat);
    $("volDownBtn").addEventListener("click", function () {
      var shown = S.volumeDrag != null ? S.volumeDrag
        : S.override.volume != null ? S.override.volume
        : (S.playback && S.playback.volumePercent) || 0;
      sendVolume(shown - 5);
    });
    $("volUpBtn").addEventListener("click", function () {
      var shown = S.volumeDrag != null ? S.volumeDrag
        : S.override.volume != null ? S.override.volume
        : (S.playback && S.playback.volumePercent) || 0;
      sendVolume(shown + 5);
    });
    var seekBar = $("seekBar");
    seekBar.addEventListener("input", function () { S.scrubMs = Number(seekBar.value); });
    seekBar.addEventListener("change", function () {
      if (S.scrubMs != null) sendSeek(S.scrubMs);
      S.scrubMs = null;
    });
    seekBar.addEventListener("keyup", function (event) {
      if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && S.scrubMs != null) {
        sendSeek(S.scrubMs);
        S.scrubMs = null;
      }
    });
    var volumeSlider = $("volumeSlider");
    volumeSlider.addEventListener("input", function () {
      S.volumeDrag = Number(volumeSlider.value);
      renderVolume();
    });
    volumeSlider.addEventListener("change", function () {
      if (S.volumeDrag != null) sendVolume(S.volumeDrag);
      S.volumeDrag = null;
    });

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        measureLyrics(false);
        updateLyricPosition(true);
      }, 160);
    });
    function returnSync() {
      if (!document.hidden && S.started && Date.now() - (S.lastSyncAt || 0) > 8000)
        initialSync("return");
    }
    document.addEventListener("visibilitychange", returnSync);
    window.addEventListener("pageshow", returnSync);
    window.addEventListener("focus", returnSync);

    /* ---------------- setup flow ---------------- */
    function showSetupError(text) {
      var el = $("setupError");
      if (!text) { el.classList.add("hidden"); el.textContent = ""; return; }
      el.textContent = text;
      el.classList.remove("hidden");
    }
    function showSetup(errorText, focusClientId) {
      S.started = false;
      clearTimeout(S.pollTimer);
      fadeHide($("loadingOverlay"), 750);
      var problem = originProblem();
      $("redirectUri").textContent = problem === "file" ? suggestedLocalUri() : redirectUri();
      var warn = $("originWarning");
      if (problem === "file") {
        warn.innerHTML = "Hai aperto il file da disco: Spotify rifiuta questo indirizzo ed è l'errore <strong>«Ops, qualcosa è andato storto»</strong> dopo aver premuto Accetta. Avvia un server locale nella cartella del file (<code>python -m http.server 8000</code>), poi apri <code>" + suggestedLocalUri() + "</code> e usa quell'indirizzo come Redirect URI.";
        warn.classList.remove("hidden");
      } else if (problem === "http" || problem === "insecure") {
        warn.innerHTML = "Questa pagina è aperta da un indirizzo HTTP non locale: Spotify lo rifiuta come Redirect URI (errore <strong>«Ops, qualcosa è andato storto»</strong> dopo Accetta). Aprila sullo stesso computer da <code>http://127.0.0.1</code> con la stessa porta, oppure da un indirizzo HTTPS, e registra quell'indirizzo esatto nella dashboard.";
        warn.classList.remove("hidden");
      } else {
        warn.classList.add("hidden");
        warn.textContent = "";
      }
      $("connectBtn").disabled = !!problem;
      $("clientIdInput").value = clientId || "";
      showSetupError(errorText || null);
      fadeShow($("setupOverlay"));
      if (focusClientId) setTimeout(function () { $("clientIdInput").focus(); }, 60);
      else if (document.documentElement.dataset.hatchTarget === "tv" || document.documentElement.dataset.device === "tv") {
        setTimeout(function () { $("connectBtn").focus({ preventScroll: true }); }, 60);
      }
    }
    function hideLoading() {
      fadeHide($("loadingOverlay"), 750);
    }
    function startPlayer() {
      fadeHide($("setupOverlay"), 750);
      S.started = true;
      renderLayout();
      $("loadingText").textContent = "Sincronizzo con Spotify…";
      fadeShow($("loadingOverlay"));
      initialSync("start");
      if (settings.layout === "devices") setTimeout(refreshDevices, 350);
      wakeChrome();
      if (document.documentElement.dataset.hatchTarget === "tv" || document.documentElement.dataset.device === "tv" || window.innerWidth >= 1024) {
        setTimeout(function () {
          var primary = document.querySelector("[data-primary]");
          if (primary) primary.focus({ preventScroll: true });
        }, 600);
      }
    }
    $("connectBtn").addEventListener("click", function () {
      var value = $("clientIdInput").value.replace(/\s+/g, "");
      if (!value) {
        showSetupError("Incolla il Client ID della tua app Spotify (passo 3) e riprova.");
        $("clientIdInput").focus();
        return;
      }
      if (!/^[0-9a-fA-F]{32}$/.test(value)) {
        showSetupError("Questo non sembra un Client ID: sono 32 caratteri esadecimali, lo trovi nella dashboard della tua app. Controlla di non aver copiato il Client Secret.");
        $("clientIdInput").focus();
        return;
      }
      if (value !== clientId) {
        /* A different app means the old tokens no longer apply. */
        tokens = null;
        saveTokens();
      }
      if (originProblem()) {
        showSetupError("Prima apri la pagina da http://127.0.0.1 (server locale) o da HTTPS: da questo indirizzo Spotify rifiuta l'accesso.");
        return;
      }
      clientId = value.trim(); /* pasted IDs often carry a stray space */
      lsSet(LS.clientId, clientId);
      showSetupError(null);
      if (tokens && tokens.refreshToken) {
        startPlayer();
        return;
      }
      $("connectBtn").disabled = true;
      startLogin();
    });
    $("clientIdInput").addEventListener("keydown", function (event) {
      if (event.key === "Enter") $("connectBtn").click();
    });



    var reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    document.addEventListener("animationend", function (event) {
      var el = event.target;
      if (!el || !el.classList) return;
      if (event.animationName === "cover-in" || event.animationName === "shell-in" ||
          event.animationName === "row-in") {
        el.style.animation = "none";
      } else if (event.animationName === "rise-in") {
        el.classList.remove("anim-rise-in");
      } else if (event.animationName === "lyric-in") {
        el.classList.remove("anim-lyric-in");
      } else if (event.animationName === "slide-in") {
        el.classList.remove("anim-slide-in");
        el.style.animationDelay = "";
      }
    });


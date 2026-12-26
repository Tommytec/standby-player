"use strict";
    /* ---------------- rendering ---------------- */
    function effectivePlaying() {
      if (S.override.status) return S.override.status === "playing";
      return !!(S.playback && S.playback.isPlaying);
    }
    function renderLayout() {
      appEl.classList.remove("layout-duo", "layout-lyrics", "layout-clock", "layout-devices", "layout-stage");
      appEl.classList.add("layout-" + settings.layout);
      appEl.classList.toggle("clock-on", settings.showClock);
      $("toggleStageEmoji").setAttribute("aria-checked", settings.stageEmoji ? "true" : "false");
      $("toggleStageNext").setAttribute("aria-checked", settings.stageNext !== false ? "true" : "false");
      appEl.classList.toggle("stage-nonext", settings.stageNext === false);
      appEl.classList.toggle("stage-cinema", settings.stageStyle === "cinema");
      document.querySelectorAll("[data-stage-style]").forEach(function (b) {
        var on = b.dataset.stageStyle === settings.stageStyle;
        b.style.background = on ? "#fff" : ""; b.style.color = on ? "#000" : "";
      });
      $("toggleStageReactive").setAttribute("aria-checked", settings.stageReactive ? "true" : "false");
      $("toggleStageChorus").setAttribute("aria-checked", settings.stageChorus ? "true" : "false");
      $("toggleStageArc").setAttribute("aria-checked", settings.stageArc ? "true" : "false");
      $("toggleStageBeat").setAttribute("aria-checked", settings.stageBeat ? "true" : "false");
      var stageSlider = $("stageIntensity");
      stageSlider.value = Math.round(settings.stageIntensity * 100);
      paintRange(stageSlider, settings.stageIntensity);
      $("stageIntensityVal").textContent = Math.round(settings.stageIntensity * 100) + "%";
      [["stageCover", "stage-cover", "toggleStageCover"], ["stageBar", "stage-bar", "toggleStageBar"],
       ["stageControls", "stage-controls", "toggleStageControls"]].forEach(function (o) {
        appEl.classList.toggle(o[1], settings[o[0]]);
        $(o[2]).setAttribute("aria-checked", settings[o[0]] ? "true" : "false");
      });
      appEl.classList.toggle("lyrics-minimal", settings.lyricsHideControls);
      appEl.classList.toggle("duo-no-text", !settings.showPlayerLyrics);
      document.querySelectorAll("[data-ambient-mode]").forEach(function (b) {
        var on = b.dataset.ambientMode === settings.ambientMode;
        b.style.background = on ? "#fff" : "";
        b.style.color = on ? "#000" : "";
      });
      document.querySelectorAll("[data-layout-btn]").forEach(function (btn) {
        var active = btn.dataset.layoutBtn === settings.layout;
        btn.classList.toggle("active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });
      $("backdrop").classList.toggle("no-blur", !settings.blurBackground);
      $("toggleBlur").setAttribute("aria-checked", settings.blurBackground ? "true" : "false");
      $("toggleClock").setAttribute("aria-checked", settings.showClock ? "true" : "false");
      $("toggleCoverAuto").setAttribute("aria-checked", settings.coverAutoMotion ? "true" : "false");
      $("toggleLyricsMinimal").setAttribute("aria-checked", settings.lyricsHideControls ? "true" : "false");
      $("togglePlayerLyrics").setAttribute("aria-checked", settings.showPlayerLyrics ? "true" : "false");
      $("toggleAmbient").setAttribute("aria-checked", settings.ambientMotion ? "true" : "false");
      var intensitySlider = $("coverMotionIntensity");
      intensitySlider.value = Math.round(settings.coverMotionIntensity * 100);
      paintRange(intensitySlider, settings.coverMotionIntensity);
      $("coverMotionIntensityVal").textContent = Math.round(settings.coverMotionIntensity * 100) + "%";
      var slider = $("syncOffset");
      slider.value = settings.syncOffsetMs;
      paintRange(slider, (settings.syncOffsetMs + SYNC_LIMIT_MS) / (2 * SYNC_LIMIT_MS));
      $("syncOffsetVal").textContent =
        (settings.syncOffsetMs > 0 ? "+" : "") +
        (settings.syncOffsetMs / 1000).toFixed(1).replace(".", ",") + " s";
      updateNoLyricsClass();
      if (settings.layout === "devices") renderDevices();
      /* Inside a morph the pill must already be in its final spot when the
         new state is captured, or it snaps into place as the morph ends. */
      if (typeof segPill !== "undefined" && segPill) {
        positionSegPill(document.documentElement.classList.contains("vt-run"));
      }
      if (settings.layout === "lyrics" &&
          !document.documentElement.classList.contains("vt-run")) {
        requestAnimationFrame(function () { measureLyrics(true); });
      }
    }
    function updateNoLyricsClass() {
      var noLyrics = S.lyrics.status === "ready" && S.lyrics.lines.length === 0;
      appEl.classList.toggle("no-lyrics", noLyrics);
      /* Scena without any lyrics looks exactly like Testi without lyrics. */
      if (settings.layout === "stage") {
        appEl.classList.toggle("layout-stage", !noLyrics);
        appEl.classList.toggle("layout-lyrics", noLyrics);
      }
      appEl.classList.toggle("instrumental", !!(noLyrics && S.lyrics.instrumental));
      applyAmbientClasses();
    }
    /* In Scena the ambient motion does not exist: any transform on #main
       would drag the full screen (fixed) backgrounds along with it. */
    function ambientOn() { return settings.ambientMotion && !appEl.classList.contains("layout-stage"); }
    function applyAmbientClasses() {
      var on = ambientOn(), was = appEl.classList.contains("ambient");
      appEl.classList.toggle("ambient", on);
      ["swap","zoom","orbit","wave","cascade"].forEach(function (m) {
        appEl.classList.toggle("amb-" + m, on && settings.ambientMode === m);
      });
      if (was !== on && typeof updateAmbientMotion === "function") { updateAmbientMotion(); updateCoverAutoMotion(); }
    }
    function paintRange(input, ratio) {
      var r = clamp(ratio, 0, 1);
      /* Sync fill to the thumb centre: the thumb travels inset by its
         radius, so a plain percentage fill drifts away from the dot
         near the ends. With the cap radius equal to the bar half-height
         the fill reaches exactly both rounded edges. */
      var thumb = 14;
      var width = input.clientWidth || 0;
      var pct = width > thumb ? ((thumb / 2 + r * (width - thumb)) / width) * 100 : r * 100;
      if (input.id === "seekBar") {
        var fill = document.getElementById("seekFill");
        if (fill) {
          var fillPct = width > thumb ? ((thumb + r * (width - thumb)) / width) * 100 : r * 100;
          fill.style.width = fillPct + "%";
        }
        input.style.background = "transparent";
        return;
      }
      input.style.background =
        "radial-gradient(circle at " + pct + "% 50%, var(--accent) 0, var(--accent) calc(var(--range-h, 5px) / 2), transparent calc(var(--range-h, 5px) / 2 + 0.5px)), " +
        "linear-gradient(90deg, var(--accent) " + pct + "%, rgba(255,255,255,0.22) " + pct + "%)";
      input.style.backgroundRepeat = "no-repeat";
      input.style.backgroundSize = "100% var(--range-h, 5px), 100% var(--range-h, 5px)";
      input.style.backgroundPosition = "center, center";
    }

    function renderTrack() {
      var state = S.playback;
      if (!state) return;
      var idle = state.status === "idle" || !state.trackUri;
      appEl.classList.toggle("is-idle", idle);
      appEl.classList.toggle("paused", !effectivePlaying());
      var titleEl = $("trackTitle");
      titleEl.textContent = state.trackName || "—";
      if (state.isExplicit) {
        var badge = document.createElement("span");
        badge.className = "explicit-badge";
        badge.textContent = "E";
        titleEl.appendChild(badge);
      }
      $("artistName").textContent = state.artists.join(", ");
      setCover(state.coverUrl, state.trackName);
      renderContextChip();
      renderControls();
      renderVolume();
      renderFooter();
      if (idle || settings.layout === "devices") renderDevices();
    }
    function renderContextChip() {
      var chip = $("contextChip");
      if (S.contextName) {
        $("contextName").textContent = S.contextName;
        chip.classList.remove("hidden");
      } else {
        chip.classList.add("hidden");
      }
    }
    function resolveContextName(state) {
      S.contextName = null;
      S.contextUri = state.contextUri;
      if (!state.contextUri) { renderContextChip(); return; }
      if (contextCache.has(state.contextUri)) {
        S.contextName = contextCache.get(state.contextUri);
        renderContextChip();
        return;
      }
      if (state.contextType === "album" && state.albumName) {
        S.contextName = state.albumName;
        contextCache.set(state.contextUri, state.albumName);
        renderContextChip();
        return;
      }
      if (state.contextType === "artist" && state.artists.length) {
        S.contextName = state.artists[0];
        contextCache.set(state.contextUri, S.contextName);
        renderContextChip();
        return;
      }
      var id = state.contextUri.split(":").pop();
      var path = state.contextType === "playlist"
        ? "/playlists/" + id + "?fields=name"
        : state.contextType === "album"
          ? "/albums/" + id + "?fields=name"
          : null;
      if (!path) { renderContextChip(); return; }
      api(path).then(function (data) {
        var name = data && data.name ? data.name : null;
        contextCache.set(state.contextUri, name);
        if (S.contextUri === state.contextUri) {
          S.contextName = name;
          renderContextChip();
        }
      }).catch(function () {
        contextCache.set(state.contextUri, null);
      });
      renderContextChip();
    }

    function renderControls() {
      var state = S.playback || {};
      var playing = effectivePlaying();
      $("playIcon").classList.toggle("hidden", playing);
      $("pauseIcon").classList.toggle("hidden", !playing);
      $("playBtn").setAttribute("aria-label", playing ? "Pausa" : "Riproduci");
      appEl.classList.toggle("paused", !playing);

      var shuffle = S.override.shuffle != null ? S.override.shuffle : !!state.shuffle;
      var shuffleBtn = $("shuffleBtn");
      shuffleBtn.classList.toggle("active", shuffle);
      shuffleBtn.setAttribute("aria-pressed", shuffle ? "true" : "false");
      shuffleBtn.setAttribute("aria-label", shuffle ? "Disattiva riproduzione casuale" : "Attiva riproduzione casuale");

      var repeatMode = S.override.repeatMode || state.repeatMode || "off";
      var repeatBtn = $("repeatBtn");
      repeatBtn.classList.toggle("active", repeatMode !== "off");
      repeatBtn.setAttribute("aria-pressed", repeatMode !== "off" ? "true" : "false");
      repeatBtn.setAttribute("aria-label",
        repeatMode === "off" ? "Attiva ripetizione" :
        repeatMode === "all" ? "Ripeti questo brano" : "Disattiva ripetizione");
      $("repeatIcon").classList.toggle("hidden", repeatMode === "one");
      $("repeat1Icon").classList.toggle("hidden", repeatMode !== "one");

      $("prevBtn").classList.toggle("awaiting", !!(S.awaiting && S.awaiting.dir === -1));
      $("nextBtn").classList.toggle("awaiting", !!(S.awaiting && S.awaiting.dir === 1));
    }
    function renderVolume() {
      var state = S.playback;
      var volume = S.override.volume != null ? S.override.volume : (state ? state.volumePercent : null);
      var row = $("volumeRow");
      if (volume == null || (state && state.deviceId && !state.supportsVolume)) {
        row.classList.add("hidden");
        return;
      }
      row.classList.remove("hidden");
      var shown = S.volumeDrag != null ? S.volumeDrag : volume;
      var slider = $("volumeSlider");
      slider.value = shown;
      paintRange(slider, shown / 100);
      slider.setAttribute("aria-label", "Volume" + (state.deviceName ? " " + state.deviceName : ""));
      $("volumePct").textContent = shown + "%";
      $("volIconLow").classList.toggle("hidden", shown === 0);
      $("volIconMute").classList.toggle("hidden", shown !== 0);
      $("volumeDeviceName").textContent = state.deviceName || "";
    }
    function renderFooter() {
      var state = S.playback;
      var playing = effectivePlaying();
      $("eqIcon").classList.toggle("hidden", !playing);
      $("idleDot").classList.toggle("hidden", playing);
      $("deviceName").textContent = state && state.deviceName
        ? "In riproduzione su " + state.deviceName
        : "Spotify Connect";
      $("deviceName").title = state && state.deviceName ? state.deviceName : "";
    }
    function renderUpcoming() {
      var wrap = $("upcoming");
      var list = $("upcomingList");
      if (!S.queue.length) { list.textContent = ""; list.dataset.key = ""; wrap.classList.add("hidden"); return; }
      wrap.classList.remove("hidden");
      /* Rebuild only when the queue really changed (it is refreshed every
         few seconds and used to be re-created, and flicker, each time). */
      var queueKey = S.queue.slice(0, 3).map(function (q) { return q.uri || q.name; }).join("|");
      if (list.dataset.key === queueKey && list.children.length) return;
      list.dataset.key = queueKey;
      list.textContent = "";
      S.queue.slice(0, 3).forEach(function (item, i) {
        var li = document.createElement("li");
        li.style.opacity = String(0.95 - i * 0.2);
        li.style.animation = "row-in 0.7s var(--ease-out) " + (i * 80) + "ms backwards";
        var num = document.createElement("span");
        num.className = "up-num tnum";
        num.textContent = i + 1;
        var name = document.createElement("span");
        name.className = "up-name";
        name.textContent = item.name;
        var artists = document.createElement("span");
        artists.className = "up-artists";
        artists.textContent = item.artists.join(", ");
        li.appendChild(num); li.appendChild(name); li.appendChild(artists);
        list.appendChild(li);
      });
    }
    /* ---------------- devices page ----------------
       Reachable at any time (top bar "Dispositivi", or the device name
       in the footer), even while something is playing. One tap on a
       device row starts or moves playback there; the visible outcome
       is one short line, with Spotify's exact HTTP answer kept in the
       tooltip for when it is needed. */
    function deviceTypeLabel(type) {
      var labels = {
        Computer: "Computer", Smartphone: "Telefono", Tablet: "Tablet",
        Speaker: "Altoparlante", TV: "TV", AVR: "Ricevitore AV",
        STB: "Decoder", AudioDongle: "Dongle audio",
        GameConsole: "Console", CastAudio: "Cast audio",
        CastVideo: "Cast video", Automobile: "Auto", Unknown: "Tipo sconosciuto"
      };
      return labels[type] || type || "Tipo sconosciuto";
    }
    function deviceIconSvg(type) {
      if (type === "TV" || type === "CastVideo") {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-4"/><path d="M12 16v4"/><path d="M8 20h8"/><path d="m9 8 5 3-5 3Z"/></svg>';
      }
      if (type === "Computer") {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="12" x="3" y="4" rx="2"/><path d="M12 16v4"/><path d="M8 20h8"/></svg>';
      }
      if (type === "Smartphone" || type === "Tablet") {
        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>';
      }
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><path d="M12 6h.01"/><circle cx="12" cy="14" r="4"/><path d="M12 18h.01"/></svg>';
    }
    /* A device row animates in only the first time it appears on screen.
       Rebuilds (volume drift, a poll, returning to this screen) must be
       invisible: re-running the rise on every rebuild was the settling
       refresh between screens. Rows built while hidden or mid-morph are
       marked seen without animating; the panel morph is their entrance. */
    var seenDeviceIds = new Set();
    function deviceRowAnimation(device, visible, index) {
      if (!device.id) return "";
      var isNew = !seenDeviceIds.has(device.id);
      seenDeviceIds.add(device.id);
      var morphing = document.documentElement.classList.contains("vt-run");
      return isNew && visible && !morphing && !reducedMotionQuery.matches
        ? "row-in 0.55s var(--ease-out) " + (index * 60) + "ms backwards" : "";
    }
    function sortedDevices() {
      return S.devices.slice().sort(function (a, b) {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        if (a.isRestricted !== b.isRestricted) return a.isRestricted ? 1 : -1;
        return a.name.localeCompare(b.name, "it");
      });
    }
    function devicesNowPlayingText() {
      var state = S.playback;
      if (state && state.trackUri && state.trackName) {
        return (state.isPlaying ? "" : "In pausa · ") + state.trackName +
          (state.artists.length ? " — " + state.artists.join(", ") : "");
      }
      return "Niente in riproduzione";
    }
    function renderDevices(force) {
      var nowEl = $("devicesNowPlaying");
      if (nowEl) {
        nowEl.textContent = devicesNowPlayingText();
        nowEl.title = nowEl.textContent;
      }
      var signature = JSON.stringify([
        S.devices.map(function (d) {
          return [d.id, d.name, d.type, d.isActive, d.isRestricted, d.supportsVolume];
        }),
        S.devicesError, S.devicesErrorDetail, S.deviceAttemptId,
        effectivePlaying(), S.playback ? S.playback.trackUri : null,
        Object.keys(S.deviceResults).sort().map(function (id) {
          return [id, S.deviceResults[id].ok, S.deviceResults[id].text, S.deviceResults[id].detail];
        })
      ]);
      if (!force && signature === S.devicesSignature) {
        S.devices.forEach(function (device) {
          if (!device.id) return;
          var card = document.querySelector(
            '#deviceList [data-device-start="' + device.id + '"] .device-meta');
          if (card) {
            card.textContent = deviceTypeLabel(device.type) +
              (device.volumePercent != null ? " · " + device.volumePercent + "%" : "");
          }
        });
        return;
      }
      S.devicesSignature = signature;

      /* Rebuilding the lists must not drop D-pad / keyboard focus. */
      var activeEl = document.activeElement;
      var focusStartId = activeEl && activeEl.dataset ? activeEl.dataset.deviceStart : null;
      var focusInList = !!(activeEl && activeEl.closest && activeEl.closest("#deviceList"));

      renderIdleDeviceButtons();
      renderDeviceList();

      if (focusStartId) {
        var selector = (focusInList ? "#deviceList" : "#deviceButtons") +
          ' [data-device-start="' + focusStartId + '"]';
        var next = document.querySelector(selector);
        if (next && !next.disabled) next.focus({ preventScroll: true });
      }
    }
    function renderIdleDeviceButtons() {
      var wrap = $("deviceButtons");
      wrap.textContent = "";
      var startable = sortedDevices().filter(function (d) { return !!d.id; });
      if (!startable.length) {
        var search = document.createElement("button");
        search.type = "button";
        search.className = "primary-pill pressable";
        search.dataset.nav = "";
        search.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>Cerca dispositivi';
        search.addEventListener("click", function () {
          search.classList.add("spinning");
          search.disabled = true;
          refreshDevices();
        });
        wrap.appendChild(search);
        return;
      }
      var idleVisible = appEl.classList.contains("is-idle") && settings.layout !== "devices";
      startable.forEach(function (device, i) {
        var btn = document.createElement("button");
        btn.style.animation = deviceRowAnimation(device, idleVisible, i);
        btn.type = "button";
        btn.className = "device-btn pressable";
        btn.dataset.nav = "";
        btn.dataset.deviceStart = device.id;
        btn.disabled = S.deviceAttemptId === device.id;
        btn.setAttribute("aria-label", "Avvia la riproduzione su " + device.name +
          (device.isActive ? ", dispositivo attivo" : ""));
        btn.innerHTML = deviceIconSvg(device.type) + "<span></span>" +
          (device.isActive ? '<span class="mini-badge is-active">attivo</span>' : "") +
          '<svg class="play-mini" viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
        btn.querySelector("span").textContent =
          S.deviceAttemptId === device.id ? "Provo…" : device.name;
        btn.addEventListener("click", function () { startOnDevice(device, btn); });
        wrap.appendChild(btn);
      });
    }
    function renderDeviceList() {
      var list = $("deviceList");
      list.textContent = "";
      if (S.devicesError) {
        var error = document.createElement("div");
        error.className = "device-error";
        error.textContent = S.devicesError;
        if (S.devicesErrorDetail) error.title = S.devicesErrorDetail;
        list.appendChild(error);
      }
      var devices = sortedDevices();
      if (!devices.length) {
        var empty = document.createElement("div");
        empty.className = "device-empty";
        var title = document.createElement("h3");
        title.textContent = "Nessun dispositivo";
        var text = document.createElement("p");
        text.textContent = "Apri Spotify o Sonos sulla stessa rete.";
        var search = document.createElement("button");
        search.type = "button";
        search.className = "primary-pill pressable";
        search.dataset.nav = "";
        search.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>Cerca';
        search.addEventListener("click", function () {
          search.classList.add("spinning");
          search.disabled = true;
          refreshDevices();
        });
        empty.appendChild(title);
        empty.appendChild(text);
        empty.appendChild(search);
        list.appendChild(empty);
        return;
      }
      var visible = settings.layout === "devices";
      devices.forEach(function (device, i) {
        var trying = !!device.id && S.deviceAttemptId === device.id;
        var card = document.createElement("button");
        card.type = "button";
        card.className = "device-card pressable" +
          (device.isActive ? " is-active" : "") + (trying ? " is-trying" : "");
        card.dataset.nav = "";
        if (device.id) card.dataset.deviceStart = device.id;
        card.disabled = !device.id || !!S.deviceAttemptId;
        card.style.animation = deviceRowAnimation(device, visible, i);
        card.setAttribute("aria-label", device.id
          ? "Avvia la riproduzione su " + device.name + (device.isActive ? ", dispositivo attivo" : "")
          : device.name + ", non avviabile da qui");
        if (device.isRestricted) {
          card.title = "Spotify marca questo dispositivo restricted: l'avvio da qui può essere rifiutato.";
        }

        var icon = document.createElement("span");
        icon.className = "device-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = deviceIconSvg(device.type);

        var main = document.createElement("span");
        main.className = "device-main";
        var nameRow = document.createElement("span");
        nameRow.className = "device-name-row";
        var name = document.createElement("span");
        name.className = "device-name";
        name.textContent = device.name;
        nameRow.appendChild(name);
        if (device.isActive) {
          var activeBadge = document.createElement("span");
          activeBadge.className = "device-badge is-active";
          activeBadge.textContent = "Attivo";
          nameRow.appendChild(activeBadge);
        }
        if (device.isRestricted) {
          var restrictedBadge = document.createElement("span");
          restrictedBadge.className = "device-badge is-restricted";
          restrictedBadge.textContent = "Restricted";
          nameRow.appendChild(restrictedBadge);
        }
        main.appendChild(nameRow);

        var metaParts = [deviceTypeLabel(device.type)];
        if (device.volumePercent != null) metaParts.push(device.volumePercent + "%");
        if (!device.id) metaParts.push("Non avviabile da qui");
        var meta = document.createElement("span");
        meta.className = "device-meta";
        meta.textContent = metaParts.join(" · ");
        main.appendChild(meta);

        var result = device.id ? S.deviceResults[device.id] : null;
        if (result) {
          var resultEl = document.createElement("span");
          resultEl.className = "device-card-result " + (result.ok ? "ok" : "fail");
          resultEl.textContent = result.text;
          if (result.detail) resultEl.title = result.detail;
          main.appendChild(resultEl);
        }

        var play = document.createElement("span");
        play.className = "device-play" + (trying ? " spinning" : "");
        play.setAttribute("aria-hidden", "true");
        if (trying) {
          play.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.2-8.56"/></svg>';
        } else if (device.isActive && effectivePlaying()) {
          play.innerHTML = '<span class="eq"><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span></span>';
        } else {
          play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
        }

        card.appendChild(icon);
        card.appendChild(main);
        card.appendChild(play);
        if (device.id) {
          card.addEventListener("click", function () { startOnDevice(device, card); });
        }
        list.appendChild(card);
      });
    }
    function refreshDevices() {
      var btn = $("devicesRefreshBtn");
      if (btn) { btn.classList.add("spinning"); btn.disabled = true; }
      return Promise.all([fetchDevices(), pollNow(false)]).then(function () {
        renderDevices();
      }).then(function () {
        if (btn) { btn.classList.remove("spinning"); btn.disabled = false; }
      }, function () {
        if (btn) { btn.classList.remove("spinning"); btn.disabled = false; }
      });
    }

    /* ---------------- lyrics rendering ----------------
       Apple Music behaviour, as in player_web_animaz.html (minus the
       jumping word, removed in paintKaraoke above):
       - every line has its own spring; when the active line changes, the
         lines after it start moving a little later each, so the block
         ripples upward instead of sliding rigidly;
       - the active line is full size, the others slightly smaller;
       - empty LRC lines (and a long intro) become breathing dots;
       - tapping a line seeks to it. */
    var lyricLineEls = [];
    var lyricWordSpans = [];
    var lyricDots = [];
    var lyricOffsets = [], lyricHeights = [];
    var lineSprings = [];
    var lyricsRaf = 0, lyricsLastTs = 0;
    var LYRIC_OMEGA = 8;       /* spring stiffness: critically damped, no overshoot */
    var LYRIC_STAGGER_MS = 42; /* extra delay per line below the active one */

    function onLyricClick(event) {
      var wrap = event.target.closest(".lyric-line");
      if (!wrap) return;
      var line = S.lyrics.lines[lyricLineEls.indexOf(wrap)];
      if (!line || line.t == null || !S.playback || !S.playback.trackUri) return;
      sendSeek(Math.max(0, Math.round(line.t * 1000 - settings.syncOffsetMs + 60)));
    }

    function renderLyrics(animateIn) {
      updateNoLyricsClass();
      var inner = $("lyricsInner");
      inner.textContent = "";
      cancelAnimationFrame(lyricsRaf);
      lyricsRaf = 0;
      lyricLineEls = [];
      lyricWordSpans = [];
      lyricDots = [];
      lyricOffsets = [];
      lyricHeights = [];
      lineSprings = [];
      S.lyricIndex = -2;
      S.duoLyricKey = "";
      var lines = S.lyrics.lines;
      var synced = lines.some(function (line) { return line.t != null; });
      if (S.lyrics.instrumental) {
        var inst = document.createElement("p");
        inst.id = "lyricsInstrumental";
        inst.textContent = "Brano strumentale";
        inner.appendChild(inst);
      } else if (lines.length && !synced) {
        var plain = document.createElement("div");
        plain.id = "lyricsPlain";
        plain.className = "lyrics-mask";
        lines.forEach(function (line) {
          var p = document.createElement("p");
          p.textContent = line.text || "♪";
          plain.appendChild(p);
        });
        inner.appendChild(plain);
      } else if (lines.length) {
        var mask = document.createElement("div");
        mask.className = "lyrics-mask";
        var stack = document.createElement("div");
        stack.id = "lyricsStack";
        lines.forEach(function (line) {
          var wrap = document.createElement("div");
          wrap.className = "lyric-line";
          var p = document.createElement("p");
          var spans = [], dots = null;
          if (line.text) {
            spans = buildKaraokeSpans(p, line.text);
          } else {
            p.className = "gap";
            var holder = document.createElement("span");
            holder.className = "dots";
            holder.innerHTML = "<i></i><i></i><i></i>";
            p.appendChild(holder);
            dots = holder.children;
          }
          wrap.appendChild(p);
          stack.appendChild(wrap);
          lyricLineEls.push(wrap);
          lyricWordSpans.push(spans);
          lyricDots.push(dots);
        });
        stack.addEventListener("click", onLyricClick);
        mask.appendChild(stack);
        inner.appendChild(mask);
      }
      if (animateIn && lines.length && !document.documentElement.classList.contains("vt-run")) {
        /* Lyrics arriving for the track already on screen dissolve in
           with blur instead of appearing outright. */
        inner.classList.remove("anim-lyric-in");
        void inner.offsetWidth;
        inner.classList.add("anim-lyric-in");
      }
      requestAnimationFrame(function () {
        measureLyrics(true);
        updateLyricPosition(true);
      });
      /* Line heights rewrap while the panel morphs; re-measure once the
         morph lands so the spring target is exact again. */
      setTimeout(function () { measureLyrics(false); updateLyricPosition(false); }, 1000);
    }
    function measureLyrics(place) {
      var stack = $("lyricsStack");
      if (!stack || !lyricLineEls.length) { lyricOffsets = []; lyricHeights = []; return; }
      lyricOffsets = [];
      lyricHeights = [];
      lyricLineEls.forEach(function (el) {
        lyricOffsets.push(el.offsetTop);
        lyricHeights.push(el.offsetHeight);
      });
      /* place: put every line at its resting spot instantly. Otherwise
         the lines glide to the corrected spot (after a resize, say). */
      setLyricTargets(Math.max(currentLyricIndex(displayProgressMs()), 0), !place);
    }
    function setLyricTargets(active, animate) {
      if (!lyricLineEls.length || lyricOffsets.length !== lyricLineEls.length) return;
      var target = -((lyricOffsets[active] || 0) + (lyricHeights[active] || 0) / 2);
      var now = performance.now();
      var snap = !animate || reducedMotionQuery.matches;
      var moving = false;
      for (var i = 0; i < lyricLineEls.length; i++) {
        var spring = lineSprings[i];
        if (!spring) {
          /* first placement of a line is always instant */
          spring = lineSprings[i] = { pos: target, vel: 0, target: target, startAt: 0, settled: true };
          lyricLineEls[i].style.translate = "0 " + target + "px";
          continue;
        }
        if (snap || Math.abs(i - active) > 10) {
          /* far from the screen (or no animation wanted): nobody sees it */
          spring.pos = spring.target = target; spring.vel = 0; spring.settled = true;
          lyricLineEls[i].style.translate = "0 " + target + "px";
          continue;
        }
        if (spring.target !== target) {
          spring.target = target;
          spring.settled = false;
          spring.startAt = now + (i > active ? Math.min(i - active, 7) * LYRIC_STAGGER_MS : 0);
          moving = true;
        }
      }
      if (moving && !lyricsRaf) {
        lyricsLastTs = performance.now();
        lyricsRaf = requestAnimationFrame(lyricsTick);
      }
    }
    function lyricsTick(now) {
      var dt = Math.min((now - lyricsLastTs) / 1000, 1 / 30);
      lyricsLastTs = now;
      var moving = false;
      for (var i = 0; i < lineSprings.length; i++) {
        var spring = lineSprings[i];
        if (!spring || spring.settled || !lyricLineEls[i]) continue;
        if (now < spring.startAt) { moving = true; continue; }
        var accel = LYRIC_OMEGA * LYRIC_OMEGA * (spring.target - spring.pos) - 2 * LYRIC_OMEGA * spring.vel;
        spring.vel += accel * dt;
        spring.pos += spring.vel * dt;
        if (Math.abs(spring.target - spring.pos) < 0.05 && Math.abs(spring.vel) < 0.5) {
          spring.pos = spring.target; spring.vel = 0; spring.settled = true;
        } else {
          moving = true;
        }
        lyricLineEls[i].style.translate = "0 " + spring.pos.toFixed(2) + "px";
      }
      lyricsRaf = moving ? requestAnimationFrame(lyricsTick) : 0;
    }
    function updateLyricPosition(force) {
      var progressMs = displayProgressMs();
      var index = currentLyricIndex(progressMs);
      var ratio = lineProgressRatio(progressMs);
      stageUpdate(progressMs, index);

      /* Player layout: current line + a preview of the next. On every line
         change the previous line floats up and away (a ghost copy) while
         the new one rises in. */
      var duoLine = index >= 0 ? S.lyrics.lines[index] : null;
      appEl.classList.toggle("duo-no-line", !(duoLine && duoLine.text));
      var duoKey = (S.lyrics.trackUri || "") + "|" + index + "|" + S.lyrics.lines.length;
      if (duoKey !== S.duoLyricKey) {
        S.duoLyricKey = duoKey;
        var inner = $("duoLyricInner");
        var line = index >= 0 ? S.lyrics.lines[index] : null;
        var next = S.lyrics.lines[index + 1];
        var duoHolder = $("duoLyrics");
        var previous = $("duoCurrent");
        if (!inner.classList.contains("hidden") && previous._spans && duoHolder.offsetParent !== null &&
            !reducedMotionQuery.matches &&
            !document.documentElement.classList.contains("vt-run")) {
          var ghost = previous.cloneNode(true);
          ghost.removeAttribute("id");
          ghost.className = "duo-ghost";
          duoHolder.appendChild(ghost);
          setTimeout(function () { if (ghost.parentNode) ghost.parentNode.removeChild(ghost); }, 700);
        }
        if (line && line.text) {
          inner.classList.remove("hidden");
          var current = $("duoCurrent");
          current._spans = buildKaraokeSpans(current, line.text);
          current._textLength = line.text.length;
          var nextEl = $("duoNext");
          nextEl.textContent = next && next.text ? next.text : "";
          nextEl.classList.toggle("hidden", !(next && next.text));
          inner.classList.remove("anim-lyric-in");
          if (!document.documentElement.classList.contains("vt-run")) {
            void inner.offsetWidth;
            inner.classList.add("anim-lyric-in");
          }
        } else {
          inner.classList.add("hidden");
        }
      }
      var duoCurrent = $("duoCurrent");
      if (duoCurrent._spans && !$("duoLyricInner").classList.contains("hidden")) {
        paintKaraoke(duoCurrent._spans, duoCurrent._textLength, ratio, 0.55);
      }

      if (!lyricLineEls.length) return;
      if (index !== S.lyricIndex || force) {
        S.lyricIndex = index;
        var isTv = document.documentElement.dataset.hatchTarget === "tv";
        var active = Math.max(index, 0);
        lyricLineEls.forEach(function (wrap, i) {
          var distance = i - index;
          var abs = Math.abs(distance);
          var isCurrent = i === index;
          var p = wrap.firstChild;
          /* Lines below the active one react a beat later, each a bit
             later than the previous: the cascade. Lines above, and the
             active one, react at once. */
          var cascade = distance > 0 ? Math.min(distance, 7) * LYRIC_STAGGER_MS : 0;
          wrap.style.visibility = isTv && abs > 1 ? "hidden" : "visible";
          wrap.classList.toggle("is-current", isCurrent);
          wrap.classList.toggle("near", abs <= 9);
          wrap.style.setProperty("--sd", cascade + "ms");
          p.style.opacity = isCurrent ? "1"
            : abs === 1 ? (distance < 0 ? "0.58" : "0.95")
            : String(Math.max(0.14, (distance < 0 ? 0.5 : 0.56) - abs * 0.09));
          /* Only the registered properties change: the CSS transition
             eases blur and halo (radius + strength) gradually, so the
             light behind the active line fades in while it travels
             instead of snapping on when it stops. */
          p.style.setProperty("--lyric-blur", (isCurrent ? 0 : Math.min(abs, 4) * 1.15) + "px");
          p.style.setProperty("--lyric-halo", isCurrent ? "1" : "0");
          p.style.transitionDelay = cascade + "ms";
          if (abs <= 1) paintLine(i, isCurrent ? ratio : distance < 0 ? 1 : 0);
        });
        setLyricTargets(active, true);
      } else if (index >= 0) {
        paintLine(index, ratio);
      }
    }


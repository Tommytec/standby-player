"use strict";
    /* ---------------- applying confirmed snapshots ----------------
       What the screen shows is always the confirmed state. A skip paints
       nothing early: cover, title, lyrics and duration of the current
       track stay together until Spotify confirms the next track, and
       then every element changes in the same moment with one staggered
       directional animation. Stale samples (an older Spotify timestamp
       naming a different track, or a late response) are dropped, never
       shown, so the previous track can never flash back. */
    function applySnapshot(state, seq) {
      if (seq && seq < S.appliedSeq) return false;
      var current = S.playback;
      var currentUri = current ? current.trackUri : null;

      if (S.awaiting) {
        var restarted = state.trackUri === S.awaiting.fromUri &&
          state.progressMs != null && state.progressMs < 3000 &&
          state.timestamp > S.awaiting.atMs - 5000 &&
          Date.now() - S.awaiting.atMs > 600;
        if (state.trackUri === S.awaiting.fromUri && !restarted) {
          /* Not confirmed yet: stay on the current track. Only the
             pressed button pulses. The device fields are still learned
             from the sample, so footer and volume follow a device
             change made while the skip is in flight. */
          if (Date.now() - S.awaiting.atMs > 9000) {
            S.awaiting = null;
            renderControls();
          } else {
            if (current && (state.deviceId || state.deviceName) &&
                (state.deviceId !== current.deviceId ||
                 state.deviceName !== current.deviceName)) {
              current.deviceId = state.deviceId;
              current.deviceName = state.deviceName;
              current.deviceType = state.deviceType;
              current.supportsVolume = state.supportsVolume;
              current.volumePercent = state.volumePercent;
              current.receivedAtMs = state.receivedAtMs;
              renderFooter();
              renderVolume();
            }
            return false;
          }
        } else {
          S.awaiting = null;
        }
      }
      if (state.timestamp && S.lastTimestamp && state.timestamp < S.lastTimestamp - 1000 &&
          state.trackUri !== currentUri && currentUri) {
        /* Eventual consistency can repeat one older-looking sample.
           Drop the first repeats so the previous track never flashes,
           but do not freeze forever if Spotify keeps confirming it. */
        if (S.staleCandidateUri === state.trackUri) S.staleCandidateCount++;
        else {
          S.staleCandidateUri = state.trackUri;
          S.staleCandidateCount = 1;
          S.staleCandidateAt = Date.now();
        }
        if (S.staleCandidateCount < 3 && Date.now() - S.staleCandidateAt < 15000)
          return false;
      }
      S.staleCandidateUri = null;
      S.staleCandidateCount = 0;
      S.staleCandidateAt = 0;
      if (seq) S.appliedSeq = seq;
      if (state.timestamp) S.lastTimestamp = Math.max(S.lastTimestamp, state.timestamp);
      S.errorStreak = 0;
      $("syncError").classList.add("hidden");

      var trackChanged = state.trackUri !== currentUri;
      var firstTrack = !currentUri && !!state.trackUri;
      var deviceChanged = !!(current && state.trackUri &&
        ((state.deviceId && current.deviceId && state.deviceId !== current.deviceId) ||
         (state.deviceName && current.deviceName && state.deviceName !== current.deviceName)));
      S.playback = state;
      if (deviceChanged) {
        /* Playback moved to another device: the old volume override
           belongs to the old device. Commands are implicit, so they
           follow Spotify's active device on their own. */
        delete S.override.volume;
      }
      if (trackChanged) {
        S.override = {};
      } else if (S.override.atMs) {
        var agedOut = Date.now() - S.override.atMs > 6000;
        if (agedOut || S.override.status === state.status) delete S.override.status;
        if (agedOut || S.override.shuffle === state.shuffle) delete S.override.shuffle;
        if (agedOut || S.override.repeatMode === state.repeatMode) delete S.override.repeatMode;
        if (agedOut || S.override.volume === state.volumePercent) delete S.override.volume;
        if (!S.override.status && S.override.shuffle == null &&
            !S.override.repeatMode && S.override.volume == null) S.override = {};
      }
      /* While a play/pause override is unconfirmed, the optimistic clock
         wins over a stale sample that still reports the old status. */
      if (!(S.override.status && S.override.status !== state.status)) {
        clockReconcile(state);
      }
      renderTrack();

      if (trackChanged && state.trackUri) {
        if (S.queue.length && S.queue[0].uri === state.trackUri) S.queue.shift();
        if (S.queue.length) { preloadImage(S.queue[0].coverUrl); fetchLyricsFor(S.queue[0]); renderUpcoming(); }
        resolveContextName(state);
        loadLyricsForCurrent(state);
        if (!firstTrack) runTrackTransition(S.pendingDir);
        S.pendingDir = 1;
        S.endRefreshFor = null;
      } else if (trackChanged && !state.trackUri) {
        S.lyrics = { trackUri: null, status: "idle", lines: [], instrumental: false };
        S.contextName = null;
        renderLyrics(false);
        renderContextChip();
      }
      updateLyricPosition(false);
      return true;
    }

    function fetchQueue() {
      if (S.queueInFlight) return S.queueInFlight;
      if (Date.now() < S.rateLimitedUntil) return Promise.resolve(S.queue);
      S.queueInFlight = api("/me/player/queue").then(function (data) {
        var queue = (data && data.queue) || [];
        S.queue = queue.slice(0, 5).map(function (item) {
          var images = (item.album && item.album.images) || item.images || [];
          var cover = null;
          images.forEach(function (img) {
            if (!cover || (img.width || 0) > (cover.width || 0)) cover = img;
          });
          return {
            uri: item.uri || null,
            id: item.id || null,
            name: item.name || "",
            artists: (item.artists || []).map(function (a) { return a.name; }).filter(Boolean),
            albumName: item.album ? item.album.name : null,
            durationMs: item.duration_ms || null,
            coverUrl: cover ? cover.url : null,
            isEpisode: item.type === "episode"
          };
        }).filter(function (item) { return item.name; });
        renderUpcoming();
        /* Preload the next covers and prefetch the next lyrics, so the
           confirmed change crossfades with no network wait and the text
           is already there when the animation runs. */
        for (var qi = 0; qi < S.queue.length; qi++) preloadImage(S.queue[qi].coverUrl);
        if (S.queue.length) fetchLyricsFor(S.queue[0]);
      }).catch(function () { /* queue is decoration; keep the last one */ })
        .then(function () { S.queueInFlight = null; return S.queue; });
      return S.queueInFlight;
    }
    function fetchDevices(force) {
      if (S.devicesInFlight) return S.devicesInFlight;
      if (Date.now() < S.rateLimitedUntil) return Promise.resolve(S.devices);
      S.devicesInFlight = api("/me/player/devices").then(function (data) {
        var fresh = ((data && data.devices) || []).filter(function (d) {
          return d.name && !/^[0-9a-f]{32,}$/i.test(d.name);
        }).map(function (d) {
          return {
            id: d.id || null, name: d.name, type: d.type, isActive: !!d.is_active,
            isRestricted: !!d.is_restricted,
            supportsVolume: !!d.supports_volume,
            volumePercent: d.volume_percent != null ? d.volume_percent : null
          };
        });
        /* A transient empty answer never blanks a recent known list;
           a manual refresh (force) accepts the empty truth. */
        if (fresh.length || force || !S.devices.length || Date.now() - S.devicesAt > 900000) {
          S.devices = fresh;
          S.devicesAt = Date.now();
          lsSet("standby.devicesCache", JSON.stringify({ at: S.devicesAt, devices: S.devices }));
        }
        S.devicesError = null;
        S.devicesErrorDetail = null;
        renderDevices();
        return S.devices;
      }).catch(function (err) {
        S.devicesError = "Elenco non aggiornato: riprova con Aggiorna.";
        S.devicesErrorDetail = "Elenco dispositivi non letto: " +
          (err && err.status ? "HTTP " + err.status : "nessuna risposta HTTP") +
          (err && err.reason ? " · reason: " + err.reason : "") +
          (err && err.message ? " · «" + err.message + "»" : "");
        renderDevices();
        return S.devices;
      }).then(function (devices) {
        S.devicesInFlight = null;
        return devices;
      });
      return S.devicesInFlight;
    }

    function clearDeviceDiscovery() {
      S.devices = [];
      S.devicesAt = 0;
      S.deviceResults = {};
      S.devicesSignature = "";
      S.devicesError = null;
      S.devicesErrorDetail = null;
      if (typeof seenDeviceIds !== "undefined") seenDeviceIds.clear();
      lsDel("standby.devicesCache");
      renderDevices(true);
    }

    var pollCount = 0;
    function pollNow(manual) {
      if (!S.started) return Promise.resolve(null);
      if (Date.now() < S.rateLimitedUntil) return Promise.resolve(null);
      if (S.pollInFlightPromise) return S.pollInFlightPromise;
      var seq = ++S.pollSeq;
      if (manual) {
        var refreshBtn = $("refreshBtn");
        refreshBtn.classList.remove("spin-once");
        void refreshBtn.offsetWidth;
        refreshBtn.classList.add("spin-once");
      }
      var timing = {};
      S.pollInFlightPromise = api("/me/player", null, false, timing).then(function (data) {
        var state = normalizePlayback(data);
        /* Fetch instant (request midpoint): the conservative anchor for
           progress_ms, and the reference for the anchor-mode deltas. */
        state.receivedAtMs = timing.t0 && timing.t1 ? (timing.t0 + timing.t1) / 2 : Date.now();
        var applied = applySnapshot(state, seq);
        if (applied) {
          pollCount++;
          if (state.trackUri) {
            if (pollCount % 8 === 1 || manual) fetchQueue(); /* queue rarely: quota-safe */
            if (settings.layout === "devices" &&
                (pollCount % 6 === 0 || manual)) fetchDevices();
          } else if (pollCount % 4 === 1 || manual) {
            fetchDevices();
          }
          S.lastSyncAt = Date.now();
        }
        if (state.trackUri || !S.initialSyncing) hideLoading();
        return state;
      }).catch(function (err) {
        handleApiError(err, manual);
        return null;
      }).then(function (state) {
        S.pollInFlightPromise = null;
        return state;
      });
      return S.pollInFlightPromise;
    }
    function handleApiError(err, manual) {
      if (err && (err.message === "no-token" || err.message === "no-refresh")) {
        showSetup("La sessione Spotify è scaduta: accedi di nuovo.");
        return;
      }
      if (err && err.status === 401) {
        showSetup("La sessione Spotify è scaduta: accedi di nuovo.");
        return;
      }
      if (err && err.status === 403) {
        if (/insufficient.*scope|scope/i.test(err.message || "")) {
          tokens = null;
          saveTokens();
          showSetup("Spotify ha rifiutato l'accesso perché l'autorizzazione salvata non è completa. Premi Accedi con Spotify e accetta di nuovo.");
        } else {
          showNotice("Spotify ha rifiutato la richiesta" +
            (err.message ? ": " + err.message : "") + ".");
        }
        return;
      }
      if (err && err.status === 429) return; /* polling pauses itself */
      S.errorStreak++;
      if (S.playback) $("syncError").classList.remove("hidden");
      if (manual || S.errorStreak === 3) showNotice("Non riesco a leggere Spotify, riprovo…");
      hideLoading();
    }
    function schedulePolling() {
      clearTimeout(S.pollTimer);
      var generation = ++S.pollGeneration;
      var tick = function () {
        if (!S.started || generation !== S.pollGeneration) return;
        /* Quota-safe polling: Spotify's development-mode quota is shared
           per account and unpublished, and a 429 can lock the player out
           for hours. Five seconds while playing is the pace the Spotify
           API community recommends; position and lyrics are computed
           locally between polls, track end and commands poll at once,
           and Retry-After is always respected. Paused: half a minute. */
        var delay = S.awaiting ? 850 : (S.playback && S.playback.isPlaying ? 5000 : 30000);
        if (Date.now() < S.rateLimitedUntil) delay = Math.max(delay, S.rateLimitedUntil - Date.now());
        S.pollTimer = setTimeout(function () {
          if (generation !== S.pollGeneration) return;
          if (document.hidden) { tick(); return; }
          pollNow(false).then(tick, tick);
        }, delay);
      };
      tick();
    }
    function pollSoon(delays) {
      delays.forEach(function (delay) {
        setTimeout(function () { pollNow(false); }, delay);
      });
    }

    /* Startup/return sync: Spotify can answer the first read with idle
       or the previous track (eventual consistency), and ordinary idle
       polling would then wait 30s -- exactly why the manual refresh
       button seemed to fix it. Read playback first, then confirm with
       two short retries. Queue/devices/lyrics never block this path;
       Retry-After still stops everything, and the burst is capped. */
    function initialSync(reason) {
      if (!S.started || S.initialSyncing) return Promise.resolve();
      if (Date.now() < S.rateLimitedUntil) {
        hideLoading();
        schedulePolling(); /* its delay already respects Retry-After */
        return Promise.resolve();
      }
      S.initialSyncing = true;
      var delays = [0, 750, 1900];
      var startedAt = Date.now();
      var chain = Promise.resolve(), foundTrack = false;
      delays.forEach(function (delay, i) {
        chain = chain.then(function () {
          if (!S.started || Date.now() < S.rateLimitedUntil) return null;
          if (foundTrack && i > 1) return null; /* one confirmation is enough */
          return new Promise(function (resolve) {
            setTimeout(resolve, Math.max(0, delay - (Date.now() - startedAt)));
          })
            .then(function () { return pollNow(false); })
            .then(function (state) {
              if (state && state.trackUri) { foundTrack = true; hideLoading(); }
              return state;
            });
        });
      });
      return chain.then(function () {
        S.initialSyncing = false;
        hideLoading();
        schedulePolling();
      }, function () {
        S.initialSyncing = false;
        hideLoading();
        schedulePolling();
      });
    }

    /* ---------------- commands ----------------
       Simple implicit player calls, exactly as in the first working
       version: no device_id, no transfer/claim of the active session,
       no retries. Spotify routes each command to the currently active
       Connect device itself, so a device change made in the Spotify
       app while playing is followed automatically. The only transfers
       is explicit and user-pressed: startOnDevice below, when the
       user taps a device on the idle screen or the devices page.
       Normal commands never transfer anything on their own. */
    function command(path, options, noticeOnError) {
      return api(path, options).then(function () {
        return true;
      }).catch(function (err) {
        S.override = {};
        S.awaiting = null;
        renderControls();
        renderVolume();
        if (noticeOnError !== false) {
          if (err && err.status === 403) {
            showNotice("Comando rifiutato: controlla che i Sonos siano attivi e l'account Premium.");
          } else if (err && err.status === 404) {
            showNotice("Nessun dispositivo attivo: avvia Spotify sui Sonos.");
          } else if (err && err.status === 429) {
            showNotice("Spotify sta limitando le richieste: aspetta qualche secondo e riprova.");
          } else {
            showNotice("Comando non riuscito, riprova.");
          }
        }
        pollSoon([700]);
        return false;
      });
    }
    function sendPlayPause() {
      var playing = effectivePlaying();
      if (playing) {
        S.override.status = "paused"; S.override.atMs = Date.now();
        clock.playing = false;
        clock.hasDesired = false;
        renderControls(); renderFooter();
        command("/me/player/pause", { method: "PUT" }).then(function () { pollSoon([900, 2200]); });
      } else {
        S.override.status = "playing"; S.override.atMs = Date.now();
        clock.playing = true;
        clock.hasDesired = false;
        clock.lastFrameMs = 0;
        renderControls(); renderFooter();
        command("/me/player/play", { method: "PUT" }).then(function () { pollSoon([900, 2200]); });
      }
    }
    function sendSkip(dir) {
      /* Stay on the current track until Spotify confirms the change:
         only the pressed button pulses while waiting. */
      S.pendingDir = dir;
      S.awaiting = {
        fromUri: S.playback ? S.playback.trackUri : null,
        dir: dir,
        atMs: Date.now()
      };
      renderControls();
      command(dir > 0 ? "/me/player/next" : "/me/player/previous", { method: "POST" })
        .then(function (ok) {
          if (ok) pollSoon([450, 1100, 2200, 3800, 6000]);
        });
      setTimeout(function () {
        if (S.awaiting && Date.now() - S.awaiting.atMs >= 9000) {
          S.awaiting = null;
          renderControls();
          pollNow(false);
        }
      }, 9200);
    }
    /* Shuffle and repeat stay. Unlike the removed heart they need no
       extra scope: both run on user-modify-playback-state, the same
       permission play/pause/next already use, through the same implicit
       command() route with no device_id, only when pressed, and their
       state is read from the playback poll that already runs. On a
       restricted device they can be refused like any other command,
       but they cannot poison the session or the other commands.
       The one real risk was rapid taps stacking PUTs that could land
       out of order or trip rate limiting, so each is serialized below:
       while one is in flight, further taps only update the desired
       state, sent once when the previous call settles. A refused call
       drops the queued state instead of retrying into the same refusal. */
    var shuffleInFlight = false, shufflePending = null;
    function dispatchShuffle(next) {
      shuffleInFlight = true;
      S.override.shuffle = next; S.override.atMs = Date.now();
      renderControls();
      command("/me/player/shuffle?state=" + next, { method: "PUT" }).then(function (ok) {
        shuffleInFlight = false;
        var pending = shufflePending; shufflePending = null;
        if (ok && pending != null && pending !== next) dispatchShuffle(pending);
        else pollSoon([1200]);
      });
    }
    function sendShuffle() {
      if (!S.playback || !S.playback.trackUri) {
        showNotice("Nessun dispositivo attivo: avvia Spotify sui Sonos.");
        return;
      }
      var current = S.override.shuffle != null ? S.override.shuffle : !!S.playback.shuffle;
      var next = !current;
      if (shuffleInFlight) {
        shufflePending = next;
        S.override.shuffle = next; S.override.atMs = Date.now();
        renderControls();
        return;
      }
      dispatchShuffle(next);
    }
    var repeatInFlight = false, repeatPending = null;
    function dispatchRepeat(next) {
      repeatInFlight = true;
      S.override.repeatMode = next; S.override.atMs = Date.now();
      renderControls();
      var apiState = next === "one" ? "track" : next === "all" ? "context" : "off";
      command("/me/player/repeat?state=" + apiState, { method: "PUT" }).then(function (ok) {
        repeatInFlight = false;
        var pending = repeatPending; repeatPending = null;
        if (ok && pending && pending !== next) dispatchRepeat(pending);
        else pollSoon([1200]);
      });
    }
    function sendRepeat() {
      if (!S.playback || !S.playback.trackUri) {
        showNotice("Nessun dispositivo attivo: avvia Spotify sui Sonos.");
        return;
      }
      var current = S.override.repeatMode || S.playback.repeatMode || "off";
      var next = current === "off" ? "all" : current === "all" ? "one" : "off";
      if (repeatInFlight) {
        repeatPending = next;
        S.override.repeatMode = next; S.override.atMs = Date.now();
        renderControls();
        return;
      }
      dispatchRepeat(next);
    }
    function sendSeek(ms) {
      clock.displayMs = ms;
      clock.desiredBaseMs = ms;
      clock.desiredBaseAtMs = Date.now();
      clock.hasDesired = clock.playing;
      clock.lastSnapshotKey = "";
      clock.lastSample = null; /* deltas across a seek prove nothing */
      clock.seekGuardUntil = Date.now() + 5000;
      clock.seekAtEpochMs = Date.now() + S.clockOffsetMs;
      command("/me/player/seek?position_ms=" + Math.round(ms), { method: "PUT" })
        .then(function () { pollSoon([1100, 2600]); });
    }
    var volumeTimer = 0;
    function sendVolume(value) {
      value = clamp(Math.round(value), 0, 100);
      S.override.volume = value; S.override.atMs = Date.now();
      renderVolume();
      clearTimeout(volumeTimer);
      volumeTimer = setTimeout(function () {
        command("/me/player/volume?volume_percent=" + value, { method: "PUT" })
          .then(function () { pollSoon([1400]); });
      }, 180);
    }
    /* Tapping a device: the one explicit, user-pressed transfer. It first
       tries transferring playback to the chosen device with play:true;
       if Spotify refuses that route, it tries starting playback
       directly on that device. Both answers are reported exactly
       (HTTP status, Spotify reason and message) on the devices page
       and in a notice, so it is clear which devices accept being
       started from here and which Spotify marks restricted. The
       normal play/pause/next commands above stay simple and implicit:
       this never runs on its own. */
    function attemptLine(label, timing, err) {
      if (!err) {
        return label + " → HTTP " + (timing && timing.status ? timing.status : 204) +
          " · accettato da Spotify";
      }
      var parts = [label + " → " +
        (err.status ? "HTTP " + err.status : "nessuna risposta HTTP")];
      if (err.reason) parts.push("reason: " + err.reason);
      else if (err.status) parts.push("reason: non fornita da Spotify");
      var message = err.message === "rate-limited"
        ? "rate limit Spotify, aspetta qualche secondo" : err.message;
      if (message) parts.push("«" + message + "»");
      return parts.join(" · ");
    }
    function recordDeviceResult(device, ok, lines, atMs, shortText) {
      var detail = device.name + " · " + clockFmt.format(new Date(atMs)) + "\n" + lines.join("\n");
      S.deviceResults[device.id] = { ok: ok, text: shortText, detail: detail, atMs: atMs };
      var panel = $("deviceResult");
      panel.textContent = shortText;
      panel.title = detail;
      panel.classList.remove("hidden");
      panel.classList.toggle("result-ok", ok);
      panel.classList.toggle("result-fail", !ok);
      panel.style.animation = "none";
      void panel.offsetWidth;
      panel.style.animation = "row-in 0.5s var(--ease-out) backwards";
      renderDevices();
    }
    function startOnDevice(device, btn) {
      if (!device || !device.id) return;
      if (S.deviceAttemptId) {
        showNotice("Prova già in corso su un altro dispositivo: aspetta l'esito.");
        return;
      }
      S.deviceAttemptId = device.id;
      if (btn) btn.disabled = true;
      renderDevices();
      var atMs = Date.now();
      var lines = [];
      var transferTiming = {};
      api("/me/player", {
        method: "PUT",
        body: { device_ids: [device.id], play: true }
      }, false, transferTiming).then(function () {
        lines.push(attemptLine("Transfer (PUT /me/player, play:true)", transferTiming, null));
        finishStartAttempt(device, true, lines, atMs);
      }).catch(function (transferErr) {
        lines.push(attemptLine("Transfer (PUT /me/player, play:true)", transferTiming, transferErr));
        var playTiming = {};
        return api("/me/player/play?device_id=" + encodeURIComponent(device.id),
          { method: "PUT" }, false, playTiming).then(function () {
          lines.push(attemptLine("Avvio diretto (PUT /me/player/play?device_id=…)", playTiming, null));
          finishStartAttempt(device, true, lines, atMs);
        }).catch(function (playErr) {
          lines.push(attemptLine("Avvio diretto (PUT /me/player/play?device_id=…)", playTiming, playErr));
          finishStartAttempt(device, false, lines, atMs);
        });
      });
    }
    function finishStartAttempt(device, ok, lines, atMs) {
      S.deviceAttemptId = null;
      var codeMatch = lines[lines.length - 1].match(/HTTP (\d+)/);
      var shortText = ok
        ? "Avviato su " + device.name
        : device.name + ": avvio rifiutato" + (codeMatch ? " (" + codeMatch[1] + ")" : "");
      recordDeviceResult(device, ok, lines, atMs, shortText);
      if (!document.activeElement || document.activeElement === document.body) {
        var selector = (settings.layout === "devices" ? "#deviceList" : "#deviceButtons") +
          ' [data-device-start="' + device.id + '"]';
        var startBtn = document.querySelector(selector);
        if (startBtn && !startBtn.disabled) startBtn.focus({ preventScroll: true });
      }
      showNotice(shortText, 5000);
      pollSoon([800, 2000, 4000]);
      setTimeout(function () { fetchDevices(); }, 1800);
      if (!ok) return;
      /* An accepted transfer with no context to resume can still leave
         silence: verify what Spotify actually confirms a few seconds
         later and append it to the same result. */
      setTimeout(function () {
        var saved = S.deviceResults[device.id];
        if (!saved || saved.atMs !== atMs) return;
        var state = S.playback;
        var verdict, verdictShort;
        if (state && state.trackUri && state.isPlaying &&
            (state.deviceId === device.id || state.deviceName === device.name)) {
          verdict = "Verifica: confermato, in riproduzione su " + device.name + ".";
          verdictShort = "In riproduzione su " + device.name;
        } else if (state && state.trackUri && state.deviceName) {
          verdict = "Verifica: Spotify segnala la riproduzione su " + state.deviceName +
            (state.isPlaying ? "." : ", in pausa.");
          verdictShort = "In riproduzione su " + state.deviceName;
        } else {
          verdict = "Verifica: ancora niente in riproduzione. Spotify ha accettato la richiesta ma non aveva un contesto da riprendere: avvia un brano o una playlist dall'app Spotify una volta, poi riprova.";
          verdictShort = "Avviato su " + device.name + ", ma niente da riprendere: avvia un brano dall'app Spotify una volta.";
        }
        recordDeviceResult(device, ok, lines.concat([verdict]), atMs, verdictShort);
      }, 4200);
    }

    /* ---------------- frame loop: progress + lyrics ---------------- */
    var lastShownSecond = -1, frameEls = null, lastSeekMax = null, lastSeekValue = null;
    function frameLoop(nowMs) {
      requestAnimationFrame(frameLoop);
      clockTick();
      if (!S.playback || !S.playback.trackUri) return;
      var progressMs = displayProgressMs();
      var duration = S.playback.durationMs || 0;
      var shown = S.scrubMs != null ? S.scrubMs : progressMs;
      if (!frameEls) frameEls = { seek: $("seekBar"), elapsed: $("timeElapsed"), remaining: $("timeRemaining") };
      var seek = frameEls.seek;
      var seen = settings.layout !== "stage";
      if (seen && (document.activeElement !== seek || S.scrubMs == null)) {
        var seekMax = Math.max(duration, 1), seekValue = Math.round(shown);
        if (lastSeekMax !== seekMax) { lastSeekMax = seekMax; seek.max = seekMax; }
        if (lastSeekValue !== seekValue || Number(seek.value) !== seekValue) {
          lastSeekValue = seekValue;
          seek.value = seekValue;
        }
      }
      if (seen) {
        paintRange(seek, duration > 0 ? shown / duration : 0);
        if (!seek._shadowSet) {
          seek._shadowSet = true;
          seek.style.boxShadow = "0 2px 18px -4px color-mix(in srgb, var(--accent) 50%, transparent)";
        }
      }
      var second = Math.floor(shown / 1000);
      var timeSeen = settings.layout !== "stage" || settings.stageBar;
      if (!timeSeen) lastShownSecond = -1; /* repaint on the first visible frame */
      else if (second !== lastShownSecond) {
        lastShownSecond = second;
        frameEls.elapsed.textContent = formatMs(shown);
        frameEls.remaining.textContent = duration > 0 ? "-" + formatMs(Math.max(0, duration - shown)) : "--:--";
      }
      updateLyricPosition(false);
      if (duration && progressMs < duration - 10000 &&
          S.endRefreshFor === S.playback.trackUri) S.endRefreshFor = null;
      /* Track finished: pull the next one right away. */
      if (effectivePlaying() && duration && progressMs >= duration - 2500 &&
          S.endRefreshFor !== S.playback.trackUri) {
        S.endRefreshFor = S.playback.trackUri;
        var remainingMs = Math.max(0, duration - progressMs);
        setTimeout(function () { pollNow(false); }, remainingMs + 250);
        setTimeout(function () { pollNow(false); }, remainingMs + 1400);
      }
    }
    requestAnimationFrame(frameLoop);


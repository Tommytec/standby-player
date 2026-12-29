"use strict";
    /* ---------------- OAuth PKCE ---------------- */
    /* Playback scopes only. The library scopes (user-library-read /
       user-library-modify) that the removed heart button needed are
       gone: commands started being refused right after that button was
       pressed, so nothing here asks Spotify for library access anymore.
       Bump SCOPE_VERSION whenever SCOPES changes: tokens saved under an
       older scope set are discarded once, below, and the user signs in
       again cleanly instead of reusing a session Spotify may have
       invalidated. */
    var SCOPES = "user-read-playback-state user-read-currently-playing user-modify-playback-state";
    var SCOPE_VERSION = 2;
    var scopeResetNotice = null;
    if (tokens && tokens.scopeVersion !== SCOPE_VERSION) {
      tokens = null;
      saveTokens();
      scopeResetNotice = "Ho rimosso il cuoricino e i permessi sulla libreria: per sicurezza la vecchia sessione è stata chiusa. Premi Accedi con Spotify e autorizza di nuovo, poi i comandi ripartono puliti.";
    }

    function randomString(length) {
      var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
      var bytes = new Uint8Array(length);
      crypto.getRandomValues(bytes);
      var out = "";
      for (var i = 0; i < length; i++) out += chars[bytes[i] % chars.length];
      return out;
    }
    function base64Url(buffer) {
      var bytes = new Uint8Array(buffer), bin = "";
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function startLogin() {
      if (!crypto.subtle) {
        showSetupError("Questo indirizzo non è un contesto sicuro, quindi il login Spotify (PKCE) non può partire. Apri la pagina da http://127.0.0.1 oppure da un indirizzo HTTPS.");
        $("connectBtn").disabled = false;
        return;
      }
      var verifier = randomString(96);
      var state = randomString(32);
      try {
        sessionStorage.setItem("standby.pkceVerifier", verifier);
        sessionStorage.setItem("standby.pkceState", state);
      } catch (e) {}
      /* Also in localStorage: if Spotify's consent opens in another tab or
         the browser drops sessionStorage across the round trip, the code
         exchange on return still finds the verifier. Cleared on return. */
      lsSet("standby.pkceVerifier", verifier);
      lsSet("standby.pkceState", state);
      crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)).then(function (hash) {
        var params = new URLSearchParams({
          client_id: clientId,
          response_type: "code",
          redirect_uri: redirectUri(),
          scope: SCOPES,
          code_challenge_method: "S256",
          code_challenge: base64Url(hash),
          state: state,
          /* Always show the consent screen: a half-finished earlier
             authorization can otherwise make Spotify fail with its
             generic error instead of issuing a fresh code. */
          show_dialog: "true"
        });
        location.assign("https://accounts.spotify.com/authorize?" + params.toString());
      }).catch(function () {
        showSetupError("Questo browser non supporta il login sicuro (PKCE). Prova con Chrome aggiornato.");
      });
    }
    function tokenRequest(body) {
      var ctl = ("AbortController" in window) ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 15000) : 0;
      return fetch("https://accounts.spotify.com/api/token", {
        signal: ctl ? ctl.signal : undefined,
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body).toString()
      }).then(function (res) {
        clearTimeout(timer);
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            var err = new Error(data.error_description || data.error || ("HTTP " + res.status));
            err.status = res.status;
            err.code = data.error || "";
            throw err;
          }
          return data;
        });
      });
    }
    function storeTokenResponse(data, previousRefresh) {
      tokens = {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || previousRefresh || null,
        expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
        scopeVersion: SCOPE_VERSION
      };
      saveTokens();
    }
    var refreshPromise = null;
    function refreshAccessToken() {
      if (!tokens || !tokens.refreshToken || !clientId) return Promise.reject(new Error("no-refresh"));
      if (refreshPromise) return refreshPromise;
      var previousRefresh = tokens.refreshToken;
      refreshPromise = tokenRequest({
        grant_type: "refresh_token",
        refresh_token: previousRefresh,
        client_id: clientId
      }).then(function (data) {
        storeTokenResponse(data, previousRefresh);
        refreshPromise = null;
        return tokens.accessToken;
      }).catch(function (err) {
        refreshPromise = null;
        if (err.status === 400 || err.status === 401) {
          tokens = null;
          saveTokens();
        }
        throw err;
      });
      return refreshPromise;
    }
    function ensureAccessToken() {
      if (!tokens) return Promise.reject(new Error("no-token"));
      if (tokens.expiresAt - Date.now() > 60000) return Promise.resolve(tokens.accessToken);
      return refreshAccessToken();
    }

    /* ---------------- Spotify Web API ---------------- */
    function api(path, options, isRetry, timing) {
      options = options || {};
      return ensureAccessToken().then(function (accessToken) {
        var t0 = Date.now();
        if (timing) timing.t0 = t0;
        var ctl = ("AbortController" in window) ? new AbortController() : null;
        var timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : 0;
        return fetch("https://api.spotify.com/v1" + path, {
          signal: ctl ? ctl.signal : undefined,
          method: options.method || "GET",
          headers: Object.assign(
            { Authorization: "Bearer " + accessToken },
            options.body ? { "Content-Type": "application/json" } : {}
          ),
          body: options.body ? JSON.stringify(options.body) : undefined
        }).then(function (res) {
          clearTimeout(timer);
          var t1 = Date.now();
          if (timing) { timing.t1 = t1; timing.status = res.status; }
          measureClockSkew(res, t0, t1);
          if (res.status === 401 && !isRetry) {
            if (tokens) tokens.expiresAt = 0;
            return refreshAccessToken().then(function () { return api(path, options, true, timing); });
          }
          if (res.status === 204) return null;
          if (res.status === 429) {
            var retryAfter = Number(res.headers.get("Retry-After")) || 5;
            S.rateLimitedUntil = Math.max(S.rateLimitedUntil, Date.now() + retryAfter * 1000);
            var rl = new Error("rate-limited");
            rl.status = 429;
            throw rl;
          }
          return res.text().then(function (text) {
            var data = null;
            try { data = text ? JSON.parse(text) : null; } catch (e) {}
            if (!res.ok) {
              var err = new Error((data && data.error && data.error.message) || ("HTTP " + res.status));
              err.status = res.status;
              /* Keep Spotify's exact reason (e.g. on a restricted-device
                 refusal) so the re-hook can report it verbatim. */
              err.reason = data && data.error && data.error.reason ? data.error.reason : null;
              throw err;
            }
            return data;
          });
        }).catch(function (err) {
          clearTimeout(timer);
          throw err;
        });
      });
    }
    /* Estimate this device's clock skew from the response Date header so
       Spotify's sample timestamp can be mapped onto local time. Fastest
       round trips are the most trustworthy. */
    function measureClockSkew(res, t0, t1) {
      try {
        var dateHeader = res.headers.get("Date");
        if (!dateHeader) return;
        var serverMs = Date.parse(dateHeader);
        if (!serverMs) return;
        var rtt = t1 - t0;
        /* The Date header has one-second resolution and is floored, so
           its midpoint (+500ms) is the unbiased server instant. */
        var sample = serverMs + 500 + rtt / 2 - t1;
        S.bestRtt *= 1.05;
        if (rtt < S.bestRtt) {
          S.bestRtt = rtt;
          S.clockOffsetMs = sample;
        } else if (rtt < 400 && Math.abs(sample) < 120000) {
          S.clockOffsetMs = S.clockOffsetMs * 0.75 + sample * 0.25;
        }
      } catch (e) {}
    }

    function normalizePlayback(data) {
      if (!data || !data.item) {
        return {
          status: "idle", trackUri: null, trackId: null, trackName: null,
          artists: [], albumName: null, coverUrl: null, isExplicit: false,
          durationMs: null, progressMs: null, progressAtMs: null,
          isPlaying: false, shuffle: false, repeatMode: "off",
          deviceId: null, deviceName: null, deviceType: null,
          deviceRestricted: false,
          supportsVolume: false,
          volumePercent: null, contextType: null, contextUri: null,
          isEpisode: false, timestamp: data && data.timestamp ? data.timestamp : 0
        };
      }
      var item = data.item;
      var isEpisode = item.type === "episode";
      var images = isEpisode
        ? (item.images || (item.show && item.show.images) || [])
        : ((item.album && item.album.images) || []);
      var cover = null;
      for (var i = 0; i < images.length; i++) {
        if (!cover || (images[i].width || 0) > (cover.width || 0)) cover = images[i];
      }
      var device = data.device || {};
      return {
        status: data.is_playing ? "playing" : "paused",
        trackUri: item.uri || null,
        trackId: item.id || null,
        trackName: item.name || null,
        artists: isEpisode
          ? [item.show && item.show.name].filter(Boolean)
          : (item.artists || []).map(function (a) { return a.name; }).filter(Boolean),
        albumName: !isEpisode && item.album ? item.album.name : null,
        coverUrl: cover ? cover.url : null,
        isExplicit: !!item.explicit,
        durationMs: item.duration_ms || null,
        progressMs: data.progress_ms != null ? data.progress_ms : null,
        progressAtMs: data.timestamp || null,
        isPlaying: !!data.is_playing,
        shuffle: !!data.shuffle_state,
        repeatMode: data.repeat_state === "track" ? "one" : data.repeat_state === "context" ? "all" : "off",
        deviceId: device.id || null,
        deviceName: device.name || null,
        deviceType: device.type || null,
        deviceRestricted: !!device.is_restricted,
        supportsVolume: !!device.supports_volume,
        volumePercent: device.volume_percent != null ? device.volume_percent : null,
        contextType: data.context ? data.context.type : null,
        contextUri: data.context ? data.context.uri : null,
        isEpisode: isEpisode,
        timestamp: data.timestamp || 0
      };
    }

    /* ---------------- playback clock ----------------
       One corrected position drives the seek bar, the times and the
       lyrics alike. Anchoring it is the delicate part, because Spotify
       is inconsistent across devices:
       - some devices report a frozen (progress_ms, timestamp) pair, so
         the position at fetch time is progress_ms + (now - timestamp);
       - Sonos instead reports progress_ms already advanced to fetch
         time while timestamp stays at the last state change, so adding
         the timestamp age double-counts it and puts bar and lyrics
         seconds ahead of the voice (beyond any ±3s calibration).
       The anchor is therefore learned from successive samples of the
       same track (see the delta rules in clockReconcile) and starts
       conservative: progress_ms taken at fetch time, never ahead by
       the timestamp age, until samples prove the frozen-pair model.
       The learned mode persists across tracks on the same device.
       Between samples the displayed position advances every animation
       frame and slews toward the desired one; it never jumps backwards
       on a refresh. Only a track change, a resume, an anchor-mode flip
       or a detected seek/restart re-anchors it in one step. */
    var clock = {
      trackUri: null, displayMs: 0, playing: false,
      desiredBaseMs: 0, desiredBaseAtMs: 0, hasDesired: false,
      lastFrameMs: 0, lastSnapshotKey: "",
      anchorMode: "receipt",   // "receipt" | "timestamp"
      anchorDeviceKey: null,
      lastSample: null         // {trackUri, status, progressMs, tsLocalMs, receivedAtMs}
    };
    function clockReconcile(state) {
      if (!state || !state.trackUri) {
        clock.trackUri = null; clock.playing = false;
        clock.hasDesired = false; clock.lastSnapshotKey = "";
        clock.lastSample = null;
        return;
      }
      var receivedAtMs = state.receivedAtMs || Date.now();
      var key = [state.trackUri, state.status, state.progressMs, state.progressAtMs, Math.round(receivedAtMs)].join("|");
      if (key === clock.lastSnapshotKey) return;
      clock.lastSnapshotKey = key;
      var durationMs = state.durationMs || 0;
      var progressMs = state.progressMs || 0;
      var tsLocalMs = state.progressAtMs ? state.progressAtMs - S.clockOffsetMs : null;
      var deviceKey = state.deviceId || state.deviceName || null;
      if (deviceKey && clock.anchorDeviceKey && deviceKey !== clock.anchorDeviceKey) {
        clock.anchorMode = "receipt"; /* new device: start conservative again */
        clock.lastSample = null;
      }
      if (deviceKey) clock.anchorDeviceKey = deviceKey;
      if (state.status !== "playing") {
        var sameTrack = clock.trackUri === state.trackUri;
        clock.trackUri = state.trackUri;
        clock.playing = false;
        clock.hasDesired = false;
        var target = clamp(progressMs + settings.syncOffsetMs, 0, durationMs || Number.MAX_SAFE_INTEGER);
        if (!sameTrack || Math.abs(target - clock.displayMs) > 1500) clock.displayMs = target;
        clock.lastSample = { trackUri: state.trackUri, status: state.status, progressMs: progressMs, tsLocalMs: tsLocalMs, receivedAtMs: receivedAtMs };
        return;
      }
      if (clock.seekGuardUntil && Date.now() < clock.seekGuardUntil &&
          state.progressAtMs && state.progressAtMs < clock.seekAtEpochMs - 250) {
        return; /* pre-seek sample: keep advancing from the seek point */
      }
      var ageMs = tsLocalMs ? receivedAtMs - tsLocalMs : 0;
      var modeFlipped = false, discontinuity = false;
      var setMode = function (mode) {
        if (clock.anchorMode !== mode) { clock.anchorMode = mode; modeFlipped = true; }
      };
      var prev = clock.lastSample;
      if (prev && prev.trackUri === state.trackUri && prev.status === "playing") {
        var dReceived = receivedAtMs - prev.receivedAtMs;
        var dProgress = progressMs - prev.progressMs;
        var dTimestamp = (tsLocalMs && prev.tsLocalMs) ? tsLocalMs - prev.tsLocalMs : 0;
        if (dReceived >= 800 && dReceived <= 20000) {
          if (Math.abs(dProgress) <= 700 && Math.abs(dTimestamp) <= 700 && dReceived >= 1800) {
            setMode("timestamp"); /* frozen pair: progress sampled at timestamp */
          } else if (Math.abs(dProgress - dReceived) <= Math.max(700, dReceived * 0.3) &&
                     ageMs > 2500 && dTimestamp < dReceived - 1500) {
            setMode("receipt"); /* progress fresh, timestamp stale: no double count */
          } else if (ageMs > 1200 && Math.abs(dTimestamp - dReceived) <= 900 &&
                     Math.abs(dProgress - dReceived) <= 900) {
            setMode("timestamp"); /* paired samples arriving with a constant lag */
          } else if (dTimestamp >= 800 && Math.abs(dProgress - dTimestamp) <= 700 &&
                     dProgress < dReceived - 1500) {
            setMode("timestamp"); /* progress advances only when timestamp does */
          } else if (Math.abs(dProgress - dReceived) > 3500) {
            discontinuity = true; /* external seek / restart / long pause */
          }
        }
      }
      var anchorAtMs = receivedAtMs;
      if (clock.anchorMode === "timestamp" && tsLocalMs && ageMs > 0) {
        anchorAtMs = tsLocalMs;
        if (durationMs) {
          /* Never extrapolate past the end of the track: the bar lands
             exactly on the duration and the end-of-track refresh pulls
             the next track, instead of overshooting into it. */
          anchorAtMs = Math.max(anchorAtMs, receivedAtMs - Math.max(0, durationMs - progressMs));
        }
      }
      var desiredBaseMs = progressMs + settings.syncOffsetMs;
      var desiredNowMs = clamp(desiredBaseMs + (Date.now() - anchorAtMs),
        0, durationMs || Number.MAX_SAFE_INTEGER);
      if (clock.trackUri !== state.trackUri || !clock.playing || modeFlipped || discontinuity) {
        clock.displayMs = desiredNowMs;
      }
      clock.trackUri = state.trackUri;
      clock.playing = true;
      clock.desiredBaseMs = desiredBaseMs;
      clock.desiredBaseAtMs = anchorAtMs;
      clock.hasDesired = true;
      clock.lastSample = { trackUri: state.trackUri, status: state.status, progressMs: progressMs, tsLocalMs: tsLocalMs, receivedAtMs: receivedAtMs };
    }
    function clockTick() {
      /* Epoch time, not the rAF timestamp: desiredBaseAtMs is an epoch
         instant, and mixing the two origins would zero the bar. */
      var nowMs = Date.now();
      var dt = clock.lastFrameMs ? nowMs - clock.lastFrameMs : 0;
      clock.lastFrameMs = nowMs;
      if (!clock.playing || dt <= 0 || dt > 1000) return;
      var rate = 1;
      if (clock.hasDesired) {
        var desired = clock.desiredBaseMs + (nowMs - clock.desiredBaseAtMs);
        var error = desired - clock.displayMs;
        if (error > 6000) clock.displayMs = desired; /* far behind: catch up in one step */
        else rate = clamp(1 + error / 3000, 0.55, 1.45); /* ahead: slow down, never jump back */
      }
      clock.displayMs += dt * rate;
      var duration = S.playback && S.playback.trackUri === clock.trackUri ? S.playback.durationMs : 0;
      clock.displayMs = clamp(clock.displayMs, 0, duration || Number.MAX_SAFE_INTEGER);
    }
    function displayProgressMs() {
      var duration = S.playback && S.playback.durationMs;
      return clamp(clock.displayMs, 0, duration || Number.MAX_SAFE_INTEGER);
    }


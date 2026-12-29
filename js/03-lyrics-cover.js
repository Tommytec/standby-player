"use strict";
    /* ---------------- lyrics (LRCLIB) ---------------- */
    function parseSyncedLyrics(text) {
      var lines = [];
      text.split("\n").forEach(function (raw) {
        var match = /^\[(\d+):(\d+(?:\.\d+)?)\]\s?(.*)$/.exec(raw.trim());
        if (match) lines.push({ t: Number(match[1]) * 60 + Number(match[2]), text: match[3] });
      });
      lines.sort(function (a, b) { return a.t - b.t; });
      return lines;
    }
    function fetchLyricsFor(track) {
      /* track: {uri, name, artists, albumName, durationMs, isEpisode} */
      if (!track || !track.uri) return Promise.resolve(null);
      if (lyricsCache.has(track.uri)) {
        var cachedLyrics = lyricsCache.get(track.uri);
        if (!cachedLyrics.missing || Date.now() - (cachedLyrics.cachedAt || 0) < 600000)
          return Promise.resolve(cachedLyrics);
        lyricsCache.delete(track.uri); /* a miss may be filled later */
      }
      if (lyricsInFlight.has(track.uri)) return lyricsInFlight.get(track.uri);
      if (track.isEpisode || !track.artists.length || !track.name) {
        var miss = { lines: [], instrumental: false, missing: true, cachedAt: Date.now() };
        lyricsCache.set(track.uri, miss);
        return Promise.resolve(miss);
      }
      var params = new URLSearchParams({
        artist_name: track.artists[0],
        track_name: track.name
      });
      if (track.durationMs) params.set("duration", String(Math.round(track.durationMs / 1000)));
      if (track.albumName) params.set("album_name", track.albumName);
      var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      var timeout = controller ? setTimeout(function () { controller.abort(); }, 8000) : 0;
      var request = fetch("https://lrclib.net/api/get?" + params.toString(), {
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        clearTimeout(timeout);
        if (res.status === 404) return { lines: [], instrumental: false, missing: true };
        if (!res.ok) throw new Error("LRCLIB " + res.status);
        return res.json();
      }).then(function (data) {
        var result;
        if (!data || data.missing) result = { lines: [], instrumental: false, missing: true };
        else if (data.instrumental === true) result = { lines: [], instrumental: true };
        else if (data.syncedLyrics) {
          var lines = parseSyncedLyrics(data.syncedLyrics);
          result = lines.length ? { lines: lines, instrumental: false } : { lines: [], instrumental: false, missing: true };
        } else if (data.plainLyrics) {
          var plain = data.plainLyrics.split("\n").map(function (text) { return { t: null, text: text }; });
          result = { lines: plain, instrumental: false };
        } else result = { lines: [], instrumental: false, missing: true };
        result.cachedAt = Date.now();
        lyricsCache.set(track.uri, result);
        while (lyricsCache.size > 80) lyricsCache.delete(lyricsCache.keys().next().value);
        return result;
      }).catch(function () {
        clearTimeout(timeout);
        return null; /* transient: caller may retry, nothing cached */
      }).then(function (result) {
        lyricsInFlight.delete(track.uri);
        return result;
      });
      lyricsInFlight.set(track.uri, request);
      return request;
    }
    function loadLyricsForCurrent(state) {
      var uri = state.trackUri;
      if (lyricsCache.has(uri)) {
        var cached = lyricsCache.get(uri);
        S.lyrics = { trackUri: uri, status: "ready", lines: cached.lines, instrumental: cached.instrumental };
        if (typeof mindPrepareSoon === "function") mindPrepareSoon();
        renderLyrics(true);
        return;
      }
      /* While lyrics are still loading the layout keeps its shape: no
         morph to full width and back for a track whose text is simply
         a moment away. Only a confirmed miss morphs. */
      S.lyrics = { trackUri: uri, status: "loading", lines: [], instrumental: false };
      renderLyrics(true);
      var attempt = function (retriesLeft) {
        fetchLyricsFor({
          uri: uri, name: state.trackName, artists: state.artists,
          albumName: state.albumName, durationMs: state.durationMs, isEpisode: state.isEpisode
        }).then(function (result) {
          if (!S.playback || S.playback.trackUri !== uri) return;
          if (!result) {
            if (retriesLeft > 0) {
              setTimeout(function () { attempt(retriesLeft - 1); }, 3500);
            } else {
              S.lyrics = { trackUri: uri, status: "ready", lines: [], instrumental: false };
              renderLyrics(true);
            }
            return;
          }
          S.lyrics = { trackUri: uri, status: "ready", lines: result.lines, instrumental: result.instrumental };
          if (typeof mindPrepareSoon === "function") mindPrepareSoon();
          renderLyrics(true);
        });
      };
      attempt(2);
    }
    function currentLyricIndex(progressMs) {
      var lines = S.lyrics.lines;
      if (!lines.length || lines[0].t == null) return -1;
      /* Synced LRC lines are sorted at parse time: binary search keeps the
         per-frame lookup inexpensive even on long lyric files. */
      var low = 0, high = lines.length - 1, index = -1;
      while (low <= high) {
        var mid = (low + high) >> 1;
        var at = lines[mid].t;
        if (at == null) { high = mid - 1; continue; }
        if (at * 1000 <= progressMs) { index = mid; low = mid + 1; }
        else high = mid - 1;
      }
      return index;
    }
    function lineProgressRatio(progressMs, knownIndex) {
      var index = knownIndex == null ? currentLyricIndex(progressMs) : knownIndex;
      if (index < 0) return 0;
      var line = S.lyrics.lines[index];
      var start = line.t;
      var next = S.lyrics.lines[index + 1];
      var end = next ? next.t : (S.playback && S.playback.durationMs ? S.playback.durationMs / 1000 : null);
      if (start == null || end == null || end <= start) return 0;
      var span = end - start;
      var sung = span * 0.94;
      if (line.text && span > 7) sung = Math.min(sung, Math.max(5, line.text.length * 0.11));
      return clamp((progressMs / 1000 - start) / sung, 0, 1);
    }

    /* Karaoke fill, word by word, by character offset in the line: the
       fill travels along the first visual row, then continues on the
       second, exactly as sung. A single gradient across the paragraph
       would light both rows at once. */
    function buildKaraokeSpans(container, text) {
      container.textContent = "";
      var spans = [], offset = 0;
      /* Build off-tree and insert once: the finished DOM is identical,
         without a live-tree mutation for every word. */
      var fragment = document.createDocumentFragment();
      var tokens = text.split(/(\s+)/);
      for (var ti = 0; ti < tokens.length; ti++) {
        var token = tokens[ti], start = offset;
        offset += token.length;
        if (!token.trim()) {
          fragment.appendChild(document.createTextNode(token));
          continue;
        }
        var span = document.createElement("span");
        span.className = "w";
        span.textContent = token;
        span.dataset.start = start;
        span.dataset.len = token.length;
        span._s = start;
        span._l = token.length;
        fragment.appendChild(span);
        spans.push(span);
      }
      container.appendChild(fragment);
      return spans;
    }
    /* Word fill as a soft wipe inside each word: --p is the position of
       the bright edge (-16% .. 116% of the word's width), the CSS gradient
       does the rest. Unlike the reference file, the word being sung does
       not lift or jump: no translate is ever written on a word span, only
       the fill advances. Values are cached on the span so only real
       changes touch the DOM. */
    function paintKaraoke(spans, textLength, ratio, dimAlpha) {
      var sungChars = clamp(ratio, 0, 1) * textLength;
      for (var i = 0; i < spans.length; i++) {
        var span = spans[i];
        if (span._s === undefined) { span._s = Number(span.dataset.start); span._l = Number(span.dataset.len); }
        var local = clamp((sungChars - span._s) / Math.max(span._l, 1), 0, 1);
        var edge = Math.round((local * 116 - 16) * 10) / 10;
        if (span._p !== edge) { span.style.setProperty("--p", edge + "%"); span._p = edge; }
        if (span._d !== dimAlpha) { span.style.setProperty("--dim", dimAlpha); span._d = dimAlpha; }
      }
    }
    function paintDots(dots, ratio) {
      for (var k = 0; k < dots.length; k++) {
        var lit = clamp(ratio * 3 - k, 0, 1);
        var opacity = (0.28 + 0.72 * lit).toFixed(2);
        if (dots[k]._o !== opacity) { dots[k].style.opacity = opacity; dots[k]._o = opacity; }
      }
    }
    function paintLine(i, ratio) {
      var spans = lyricWordSpans[i];
      if (spans && spans.length) paintKaraoke(spans, S.lyrics.lines[i].text.length, ratio, 0.5);
      else if (lyricDots[i]) paintDots(lyricDots[i], ratio);
    }

    /* ---------------- cover, backdrop, accent ---------------- */
    function crossfadeLayers(container, url, className, alt) {
      if (!url) return;
      var top = container.lastElementChild;
      if (top && top.dataset.url === url) return;
      var isBg = className === "bg-layer";
      var img = document.createElement("img");
      img.className = className;
      img.alt = alt || "";
      img.draggable = false;
      img.dataset.url = url;
      /* The background is blurred once into a small bitmap, so the screen only
         has to move it: no live blur, no black tiles on weak GPUs. */
      var node = isBg ? document.createElement("canvas") : img;
      if (isBg) { node.width = node.height = 96; node.className = className; node.dataset.url = url; }
      img.onload = function () {
        if (isBg) paintBlurred(node, img);
        void node.offsetWidth;
        node.classList.add("loaded");
        setTimeout(function () {
          if (!container.contains(node)) return;
          while (container.firstChild && container.firstChild !== node) container.removeChild(container.firstChild);
        }, 1500);
      };
      img.onerror = function () {
        if (container.contains(node)) container.removeChild(node);
      };
      container.appendChild(node);
      /* Keep at most the previous layer under the new one: the old cover
         stays painted until the new one has loaded, so there is never a
         black or blank frame between tracks. */
      while (container.children.length > 2) container.removeChild(container.firstChild);
      img.src = url;
    }
    function paintBlurred(canvas, img) {
      var tiny = document.createElement("canvas"), mid = document.createElement("canvas");
      tiny.width = tiny.height = 7; mid.width = mid.height = 24;
      var t = tiny.getContext("2d"), m = mid.getContext("2d"), g = canvas.getContext("2d");
      t.imageSmoothingQuality = m.imageSmoothingQuality = g.imageSmoothingQuality = "high";
      t.drawImage(img, 0, 0, 7, 7);
      m.drawImage(tiny, 0, 0, 24, 24);
      if ("filter" in g) g.filter = "saturate(1.5)";
      g.drawImage(mid, 0, 0, 96, 96);
    }
    function setCover(url, trackName) {
      if (url === S.coverUrl) return;
      S.coverUrl = url;
      $("coverPlaceholder").classList.toggle("hidden", !!url);
      if (url) {
        crossfadeLayers($("coverLayers"), url, "cover-layer", "Copertina di " + (trackName || "brano in riproduzione"));
        crossfadeLayers($("bgLayers"), url, "bg-layer", "");
        extractAccent(url);
      }
    }
    /* The CSS colour already fades (registered --accent); this does the same
       for S.accent, which the canvases read, so they do not flip in a frame. */
    var accentRaf = 0;
    function tweenAccent(to) {
      cancelAnimationFrame(accentRaf);
      var from = /^#[0-9a-f]{6}$/i.test(S.accent) ? S.accent : to, t0 = 0;
      var last = 0;
      var fromRgb = [0, 1, 2].map(function (i) { return parseInt(from.substr(1 + i * 2, 2), 16); });
      var toRgb = [0, 1, 2].map(function (i) { return parseInt(to.substr(1 + i * 2, 2), 16); });
      var step = function (now) {
        t0 = t0 || now;
        var u = Math.min(1, (now - t0) / 1300), e = u * u * (3 - 2 * u), out = "#";
        for (var i = 0; i < 3; i++)
          out += Math.round(fromRgb[i] + (toRgb[i] - fromRgb[i]) * e).toString(16).padStart(2, "0");
        /* ~12 aggiornamenti al secondo: le cache legate al colore non si rigenerano a ogni frame */
        if (u >= 1 || now - last > 80) { S.accent = out; last = now; }
        if (u < 1) accentRaf = requestAnimationFrame(step);
      };
      accentRaf = requestAnimationFrame(step);
    }
    function extractAccent(url) {
      var img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = function () {
        if (S.coverUrl !== url) return;
        try {
          var canvas = document.createElement("canvas");
          canvas.width = 24; canvas.height = 24;
          var ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, 24, 24);
          var data = ctx.getImageData(0, 0, 24, 24).data;
          var r = 0, g = 0, b = 0, weight = 0;
          for (var i = 0; i < data.length; i += 4) {
            var pr = data[i], pg = data[i + 1], pb = data[i + 2];
            var max = Math.max(pr, pg, pb), min = Math.min(pr, pg, pb);
            var saturation = max === 0 ? 0 : (max - min) / max;
            var w = 0.25 + saturation * saturation * 2.2;
            r += pr * w; g += pg * w; b += pb * w; weight += w;
          }
          if (!weight) return;
          r /= weight; g /= weight; b /= weight;
          var brightest = Math.max(r, g, b, 1);
          var boost = Math.min(3.4, 238 / brightest);
          var toHex = function (v) {
            return Math.round(clamp(v * boost * 0.82 + 255 * 0.18, 0, 255)).toString(16).padStart(2, "0");
          };
          var next = "#" + toHex(r) + toHex(g) + toHex(b);
          document.documentElement.style.setProperty("--accent", next);
          tweenAccent(next);
        } catch (e) { /* tainted canvas: keep the previous accent */ }
      };
      img.src = url;
    }
    var preloadedImages = new Map();
    function preloadImage(url) {
      if (!url || preloadedImages.has(url)) return;
      var img = new Image();
      img.src = url;
      preloadedImages.set(url, img);
      /* Keep the decoded covers warm, bounded so a long session cannot
         accumulate every cover it has ever queued. */
      if (preloadedImages.size > 12) preloadedImages.delete(preloadedImages.keys().next().value);
    }

    /* ---------------- track transition ---------------- */
    var transitionTimer = 0, slideEls = null;
    function runTrackTransition(dir) {
      if (document.documentElement.classList.contains("vt-run")) return;
      if (!slideEls) slideEls = document.querySelectorAll("[data-slide]");
      slideEls.forEach(function (el) {
        var parts = (el.dataset.slide || "0,40").split(",");
        el.classList.remove("anim-slide-in");
        el.style.animationDelay = parts[0] + "ms";
        el.style.setProperty("--dir", dir);
        el.style.setProperty("--slide-dist", parts[1] + "px");
      });
      void appEl.offsetWidth;
      slideEls.forEach(function (el) {
        el.classList.add("anim-slide-in");
      });
      clearTimeout(transitionTimer);
      transitionTimer = setTimeout(function () {
        slideEls.forEach(function (el) {
          el.classList.remove("anim-slide-in");
          el.style.animationDelay = "";
        });
      }, 1400);
    }


"use strict";
/* Rifiniture: detailed picture scenes (drawn once, scrolled as images)
   plus a gentle idle life for words that stay on screen. */
(function () {
  /* ---------- scenari: la parte ferma è disegnata una volta sola, poi si muove come immagine ---------- */
  function layer(key, w, h, paint) {
    var id = key + Math.round(w) + "x" + Math.round(h);
    if (layer.cache[id]) return layer.cache[id];
    var keys = Object.keys(layer.cache);
    if (keys.length > 12) delete layer.cache[keys[0]];
    var c = document.createElement("canvas"), k = Math.min(1, 1280 / w);
    c.width = Math.ceil(w * k); c.height = Math.ceil(h * k);
    var g = c.getContext("2d"); g.scale(k, k); paint(g);
    return (layer.cache[id] = c);
  }
  layer.cache = {};
  function sky(c, w, h, stops) {
    c.drawImage(layer("cielo" + stops.join(), w, h, function (g) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      stops.forEach(function (s, i) { gr.addColorStop(i / (stops.length - 1), s); });
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }), 0, 0, w, h);
  }
  function stars(c, t, w, h, n, floor) {
    var base = c.globalAlpha;
    c.fillStyle = "#fff";
    for (var i = 0; i < n; i++) {
      c.globalAlpha = base * (0.25 + 0.55 * Math.abs(Math.sin(t * (0.3 + sr(i, 3)) + i)));
      var r = 0.6 + sr(i, 4) * 1.6;
      c.fillRect(sr(i, 1) * w, sr(i, 2) * h * floor, r, r);
    }
    c.globalAlpha = base;
  }
  /* striscia che scorre senza giunture */
  function scroll(c, img, t, w, h, speed) {
    var x = -((t * speed) % w);
    c.drawImage(img, x, 0, w + 1, h); c.drawImage(img, x + w, 0, w + 1, h);
  }

  SCENE_DRAW.x_citta = function (c, w, h, t) {
    sky(c, w, h, ["rgba(8,10,34,.75)", "rgba(40,22,70,.6)", "rgba(150,60,90,.45)"]);
    stars(c, t, w, h, 70, 0.5);
    sceneGlow(c, w * 0.78, h * 0.2, h * 0.28, h * 0.28, "255,230,200", 0.35);
    [[0, 0.5, "#1b1440", 6], [1, 0.36, "#100c2a", 13], [2, 0.22, "#07061a", 24]].forEach(function (l) {
      scroll(c, layer("citta" + l[0], w, h, function (g) {
        for (var x = 0, i = 0; x < w; i++) {
          var bw = Math.min(w - x, w * (0.04 + sr(i, l[0] + 1) * 0.06)), bh = h * l[1] * (0.45 + sr(i, l[0] + 7) * 0.55), y = h - bh;
          g.fillStyle = l[2]; g.fillRect(x, y, bw + 1, bh);
          if (sr(i, 9) > 0.7) g.fillRect(x + bw * 0.45, y - h * 0.04, 3, h * 0.04);
          for (var wy = y + 8; wy < h - 8; wy += 16) for (var wx = x + 6; wx < x + bw - 8; wx += 13)
            if (sr(wx + i, wy) > 0.74) { g.fillStyle = sr(wy, wx) > 0.3 ? "rgba(255,205,120,.75)" : "rgba(140,200,255,.7)"; g.fillRect(wx, wy, 5, 7); }
          x += bw;
        }
      }), t, w, h, l[3]);
    });
    for (var i = 0; i < 9; i++) sceneGlow(c, frac(sr(i, 1) + t * (0.02 + sr(i, 2) * 0.03)) * w, h * (0.9 + sr(i, 3) * 0.08), h * 0.05, h * 0.012, i % 2 ? "255,90,90" : "255,235,190", 0.5);
  };

  SCENE_DRAW.x_monti = function (c, w, h, t) {
    sky(c, w, h, ["rgba(10,20,50,.72)", "rgba(40,70,120,.55)", "rgba(240,160,130,.45)"]);
    stars(c, t, w, h, 110, 0.55);
    sceneGlow(c, w * 0.22, h * 0.26, h * 0.34, h * 0.34, "255,240,215", 0.4);
    c.fillStyle = "rgba(255,246,225,.85)"; c.beginPath(); c.arc(w * 0.22, h * 0.26, h * 0.055, 0, 6.283); c.fill();
    [[0.56, "#2c3d66", 3], [0.68, "#1a2647", 7], [0.82, "#0b1128", 14]].forEach(function (l, n) {
      scroll(c, layer("monti" + n, w, h, function (g) {
        g.fillStyle = l[1]; g.beginPath(); g.moveTo(0, h);
        for (var i = 0; i <= 120; i++) {
          var u = i / 120 * 6.283;
          g.lineTo(i / 120 * w, h * (l[0] + Math.sin(u * (2 + n)) * 0.07 + Math.sin(u * (5 + n * 2) + n) * 0.035 + Math.sin(u * 17) * 0.008));
        }
        g.lineTo(w, h); g.fill();
      }), t, w, h, l[2]);
      sceneGlow(c, w * (0.5 + 0.3 * Math.sin(t * 0.08 + n * 2)), h * (l[0] + 0.1), w * 0.45, h * 0.07, "190,210,255", 0.12);
    });
    var q = frac(t / 7);
    if (q < 0.18) sceneGlow(c, w * (0.9 - q * 2.6), h * (0.08 + q * 0.9), w * 0.05, 2.5, "255,255,255", Math.sin(q / 0.18 * 3.14) * 0.9);
  };

  SCENE_DRAW.x_mare = function (c, w, h, t) {
    sky(c, w, h, ["rgba(20,24,70,.65)", "rgba(190,80,110,.55)", "rgba(255,170,90,.55)", "rgba(10,30,65,.75)", "rgba(4,12,30,.85)"]);
    var hz = h * 0.66;
    sceneGlow(c, w / 2, hz - h * 0.08, h * 0.45, h * 0.45, "255,190,120", 0.45);
    c.fillStyle = "rgba(255,214,150,.85)"; c.beginPath(); c.arc(w / 2, hz, h * 0.13, 3.1416, 6.2832); c.fill();
    var base = c.globalAlpha;
    for (var i = 0; i < 60; i++) {
      var d = sr(i, 1), y = hz + d * d * (h - hz), spread = w * (0.03 + d * 0.16);
      var x = w / 2 + (sr(i, 2) - 0.5) * spread * 2 + Math.sin(t * (0.7 + sr(i, 3)) + i) * 8;
      c.globalAlpha = base * (0.2 + 0.5 * Math.abs(Math.sin(t * 1.3 + i * 2)));
      c.fillStyle = "#ffd9a0"; c.fillRect(x - 6 - d * 30, y, 12 + d * 60, 1 + d * 2);
    }
    c.globalAlpha = base; c.strokeStyle = "rgba(170,200,255,.22)"; c.lineWidth = 1.5;
    for (var r = 0; r < 7; r++) {
      var u = frac(r / 7 + t * 0.03), yy = hz + u * u * (h - hz);
      c.beginPath();
      for (var k = 0; k <= 24; k++) c.lineTo(k / 24 * w, yy + Math.sin(k * 1.1 + t + r) * (1 + u * 7));
      c.stroke();
    }
  };

  SCENE_DRAW.x_neon = function (c, w, h, t) {
    sky(c, w, h, ["rgba(14,4,38,.75)", "rgba(80,14,100,.6)", "rgba(20,4,40,.8)"]);
    stars(c, t, w, h, 60, 0.45);
    var hz = h * 0.6, base = c.globalAlpha;
    c.drawImage(layer("sole", w, h, function (g) {
      var r = h * 0.2, gr = g.createLinearGradient(0, hz - r, 0, hz);
      gr.addColorStop(0, "#ffd86b"); gr.addColorStop(1, "#ff3d9a");
      g.fillStyle = gr; g.beginPath(); g.arc(w / 2, hz, r, 3.1416, 6.2832); g.fill();
      for (var i = 0; i < 6; i++) g.clearRect(w / 2 - r, hz - i * r * 0.11 - 4, r * 2, 6 - i * 0.8);
    }), 0, 0, w, h);
    c.strokeStyle = "rgba(90,220,255,.55)"; c.lineWidth = 1.5;
    c.beginPath();
    for (var v = -14; v <= 14; v++) { c.moveTo(w / 2 + v * w * 0.02, hz); c.lineTo(w / 2 + v * w * 0.16, h); }
    c.stroke();
    for (var i = 0; i < 12; i++) {
      var u = frac(i / 12 + t * 0.09), y = hz + u * u * (h - hz);
      c.globalAlpha = base * u; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
    }
    c.globalAlpha = base;
  };

  SCENE_DRAW.x_bosco = function (c, w, h, t) {
    sky(c, w, h, ["rgba(6,24,34,.7)", "rgba(18,70,66,.5)", "rgba(4,20,18,.8)"]);
    for (var r = 0; r < 4; r++) sceneGlow(c, w * (0.2 + r * 0.2) + Math.sin(t * 0.15 + r) * w * 0.03, h * 0.3, w * 0.05, h * 0.55, "190,255,220", 0.11);
    [[0.34, "#0f3a38", 4], [0.48, "#092522", 9], [0.66, "#041210", 17]].forEach(function (l, n) {
      scroll(c, layer("bosco" + n, w, h, function (g) {
        g.fillStyle = l[1];
        for (var i = 0; i < 34 - n * 7; i++) {
          var x = sr(i, n + 2) * w * 0.94 + w * 0.03, th = h * l[0] * (0.55 + sr(i, n + 11) * 0.6), tw = th * 0.2;
          g.beginPath();
          for (var k = 0; k < 4; k++) { var y = h - th + k * th * 0.2; g.moveTo(x, y); g.lineTo(x + tw * (0.5 + k * 0.25), y + th * 0.34); g.lineTo(x - tw * (0.5 + k * 0.25), y + th * 0.34); }
          g.fill(); g.fillRect(x - 3, h - th * 0.2, 6, th * 0.2);
        }
        g.fillRect(0, h - 6, w, 6);
      }), t, w, h, l[2]);
    });
    sceneDrift(28, t, w, h, 0.05, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 3 + z * 7, 3 + z * 7, "230,255,140", 0.75 * f * Math.abs(Math.sin(t * 1.4 + i))); });
  };


  /* ---------- idle life: a settled line keeps breathing, never frozen ----------
     Starts from exact rest, composite add so it never fights entrances,
     holds or exits; the element leaves with its line, so it ends softly. */
  function breath(fn) {
    var frames = [];
    for (var i = 0; i <= 192; i++) frames.push(fn(i / 192 * 6.283185)); /* 27 ms segments: no velocity steps */
    return frames;
  }
  function swell() { return breath(function (a) { return { scale: (1 + 0.0225 * (1 - Math.cos(a))).toFixed(4) }; }); }
  var idleLine = null, idleSince = 0;
  setInterval(function () {
    var line = stage.el;
    if (line !== idleLine) { idleLine = line; idleSince = performance.now(); return; }
    if (!line || line.classList.contains("st-intro") || settings.layout !== "stage" || reducedMotionQuery.matches || !effectivePlaying()) return; /* title stays put */
    if (/^(chat|call|gigante|tunnel|fiume|fondo|colonna|prospettiva)$/.test(line.dataset.regia || "")) return; /* centred regie breathe in their own builders */
    var now = S.lyrics.lines[stage.index], next = S.lyrics.lines[stage.index + 1];
    if (!now || now.t == null) return;
    var spanLeft = (next ? next.t * 1000 : displayProgressMs() + 4000) - displayProgressMs();
    /* Hero held a long time: only the hero word itself keeps a discreet
       living swell and halo pulse, composite add from exact rest, so it
       never fights the spring, the seat or the return. */
    if (stage.hero) {
      if (line.dataset.vitaParola || performance.now() - idleSince < 1800 || spanLeft < 3600) return;
      var heroWord = stage.hero.word && stage.hero.word.querySelector(".st-word");
      if (!heroWord) return;
      line.dataset.vitaParola = "1";
      /* Emphasis only, no motion of its own: a private up/down float
         here ran on a different clock from the line breath, so the
         highlighted word rose and fell against the phrase. Scale
         peaks on the same 5.2 s phase as the line breath below. */
      heroWord.animate(swell(), { duration: 5200, iterations: Infinity, easing: "linear", composite: "add" });
      return;
    }
    if (!line.dataset.vita) {
      if (performance.now() - idleSince < 1600 || spanLeft < 2600) return;
      line.dataset.vita = "1";
      line._vitaAt = performance.now();
      line.animate(breath(function (a) {
        var v = Math.pow(Math.sin(a), 3);
        return { translate: "0 " + (-0.06 * v).toFixed(4) + "em", scale: (1 + 0.0225 * (1 - Math.cos(a))).toFixed(4),
          rotate: "0 0 1 " + (0.4 * v).toFixed(3) + "deg" };
      }), { duration: 5200, iterations: Infinity, easing: "linear", composite: "add" });
    }
    /* The last word gets its own discreet life on top of the line
       breath, but only once the singing has reached it: starting it
       with the line breath highlighted the last word while earlier
       words were still being sung. A negative delay keeps it in
       phase with the breath whenever it joins. */
    if (line.dataset.vitaParola || spanLeft < 2600) return;
    var plainWords = line.querySelectorAll(".st-word");
    var lastPlain = plainWords[plainWords.length - 1];
    if (!lastPlain) return;
    var spanMs = (next ? next.t * 1000 : now.t * 1000 + 8000) - now.t * 1000;
    var lineWords = now.text.trim().split(/\s+/);
    var lastOnset = plusTiming(lineWords, spanMs)[lineWords.length - 1].from;
    if (displayProgressMs() - now.t * 1000 < lastOnset) return;
    line.dataset.vitaParola = "1";
    /* Positive delay to the next phase start: a negative delay joined
       mid-swell and applied up to +4.5% scale in one frame. */
    lastPlain.animate(swell(), { duration: 5200, delay: 5200 - ((performance.now() - (line._vitaAt || performance.now())) % 5200),
      iterations: Infinity, easing: "linear", composite: "add" });
  }, 400);

  /* ---------- parola gigante che resta a lungo: un'onda di lettere ----------
     Dopo l'arrivo le lettere saltano una dopo l'altra e si accendono.
     Sta in stage.anims, quindi segue pausa e avanzamento della canzone. */
  var buildBefore = plusBuild;
  plusBuild = function (kind, text, spanMs, holder, mind) {
    var line = buildBefore(kind, text, spanMs, holder, mind);
    if (kind !== "gigante" || reducedMotionQuery.matches) return line;
    var words = text.trim().split(/\s+/), times = plusTiming(words, spanMs);
    var nodes = line.querySelectorAll(".pl-w"), node = nodes[nodes.length - 1];
    var from = times[times.length - 1].from, held = spanMs - from;
    var start = from + Math.max(520, held * 0.34) + 300, cycle = 2400;
    var rounds = Math.floor((spanMs - start - 400) / cycle);
    var ink = node && node.firstChild;
    if (rounds < 1 || !ink || ink.nodeType !== 3) return line;
    var chars = Array.from(ink.textContent), flash = node.classList.contains("pl-hot") ? "#fff" : "var(--accent)";
    var step = Math.min(110, 700 / chars.length);
    var box = document.createDocumentFragment();
    var spans = chars.map(function (ch) {
      var el = document.createElement("span");
      el.textContent = ch; el.style.display = "inline-block";
      box.appendChild(el); return el;
    });
    node.replaceChild(box, ink);
    spans.forEach(function (el, i) {
      var base = getComputedStyle(node).color, frames = [];
      for (var f = 0; f <= 72; f++) {
        var u = f / 72, v = u < 0.45 ? Math.pow(Math.sin(u / 0.45 * Math.PI), 2) : 0;
        frames.push({ translate: "0 " + (-0.13 * v).toFixed(4) + "em", scale: (1 + 0.07 * v).toFixed(4),
          rotate: (v * (i % 2 ? 5 : -5)).toFixed(2) + "deg" });
      }
      var timing = { duration: cycle, delay: start + i * step, iterations: rounds, easing: "linear" };
      stage.anims.push(el.animate(frames, timing));
      var colourFrames = frames.map(function (fr, fi) { var uu = fi / (frames.length - 1);
        var vv = uu < 0.45 ? Math.pow(Math.sin(uu / 0.45 * Math.PI), 2) : 0;
        return { color: "color-mix(in srgb, " + flash + " " + (vv * 100).toFixed(2) + "%, " + base + ")", offset: uu }; });
      stage.anims.push(el.animate(colourFrames, timing));
    });
    return line;
  };
})();

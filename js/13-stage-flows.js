"use strict";
    /* ================= Flussi =================
       1) Arrivals: a background that never stops moving and, in time with the
          voice, reaches the words. All of them follow the song clock and read
          where the words really are on screen (camera and motion included).
       2) Abstract backgrounds tinted with the cover, for lines that do not
          call up a picture.
       3) Extra depth for the picture backgrounds. */

    /* cover colour as "r,g,b", in coarse steps so sprites get reused */
    var flowRgbCache = { accent: "", values: [] };
    function flowRgb(shift) {
      var a = S.accent || "#1ed760", r, g, b, m;
      /* called several times per frame: cache per accent colour */
      if (flowRgbCache.accent === a && flowRgbCache.values[shift]) return flowRgbCache.values[shift];
      if (flowRgbCache.accent !== a) { flowRgbCache.accent = a; flowRgbCache.values = []; }
      if (a.charAt(0) === "#") { var n = parseInt(a.slice(1, 7), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
      else { m = a.match(/\d+/g) || [30, 215, 96]; r = +m[0]; g = +m[1]; b = +m[2]; }
      /* shift 1 and 2: the two neighbouring tints */
      if (shift === 1) { var x = r; r = Math.round(g * 0.5 + b * 0.5); g = Math.round(x * 0.4 + g * 0.6); b = Math.min(255, b + 70); }
      if (shift === 2) { r = Math.min(255, r + 90); g = Math.round(g * 0.75 + 40); b = Math.round(b * 0.85 + 20); }
      function q(v) { return Math.min(255, Math.round(v / 16) * 16); }
      return (flowRgbCache.values[shift] = q(r) + "," + q(g) + "," + q(b));
    }
    /* quantised colour strings, built once instead of per frame */
    var flowStyleCache = {};
    function flowStyle(rgb, alpha) {
      var key = rgb + "|" + Math.round(alpha * 32);
      var hit = flowStyleCache[key];
      if (hit) return hit;
      if (Object.keys(flowStyleCache).length > 256) flowStyleCache = {};
      return (flowStyleCache[key] = "rgba(" + rgb + "," + (Math.round(alpha * 32) / 32).toFixed(3) + ")");
    }
    function mix(a, b, e) { return a + (b - a) * e; }
    function ramp(t, from, to) { return smooth((t - from) / (to - from || 0.001)); }

    /* ---------- arrivals ---------- */
    /* where each word is right now, in canvas pixels */
    function flowSpots(words, reuse) {
      var base = $("stageFx").getBoundingClientRect();
      var out = reuse || [];
      for (var i = 0; i < words.length; i++) {
        var r = words[i].getBoundingClientRect(), s = out[i] || (out[i] = {});
        s.x = r.left - base.left + r.width / 2; s.y = r.top - base.top + r.height / 2;
        s.w = r.width; s.h = r.height;
      }
      out.length = words.length;
      return out;
    }
    /* One particle of kind "ponte-flusso" carries a whole scene: draw(ctx,
       songSeconds, clockSeconds, spots, W, H, alpha). */
    function flowPart(wordEls, times, spanMs, draw) {
      stage.parts.forEach(function (p) {
        if (p.kind === "ponte-flusso" && !p.kill) { p.kill = 0.9; p.killAge = p.age; }
      });
      var start = stage.startMs, lastMs = times[times.length - 1].from + times[times.length - 1].dur;
      var life = Math.max(spanMs, lastMs) / 1000 + 2.5;
      stage.parts.push({
        kind: "ponte-flusso", age: 0, life: life, x: 0, y: 0, vx: 0, vy: 0, r: 1,
        draw: function (ctx, p, W, H, alpha) {
          var song = (displayProgressMs() - start) / 1000;
          /* Closing animation: when the line ends or its words leave the
             DOM, the trail does not jump to mid-screen or vanish. Its
             spots freeze where the words were, the sung pull releases
             (the wave settles back to its base line) and the whole
             drawing dissolves with a zero-slope curve. */
          if (!wordEls[0].isConnected && !p.kill) { p.kill = 0.9; p.killAge = p.age; }
          var a = alpha * smooth(p.age / 0.5) * smooth((p.life - p.age) / 0.9);
          if (a <= 0.003) return;
          /* Word geometry is sampled at ~8Hz and interpolated between
             samples: no forced layout inside most draw frames, and the
             trail still follows camera/hero motion smoothly. Frozen
             while closing. */
          if (!p.kill && wordEls[0].isConnected) {
            var spotNow = performance.now();
            if (!p.spotsNext || spotNow - p.spotsAt >= 120) {
              /* Two persistent buffers, alternating: reusing spotsPrev
                 as the destination aliased prev/next to one array, so
                 interpolation was identity and trails jumped every
                 120 ms instead of gliding. */
              if (!p.spotsA) { p.spotsA = []; p.spotsB = []; p.spotsBuf = 0; }
              p.spotsPrev = p.spotsNext || flowSpots(wordEls, p.spotsA);
              p.spotsBuf ^= 1;
              p.spotsNext = flowSpots(wordEls, p.spotsBuf ? p.spotsB : p.spotsA);
              if (p.spotsNext === p.spotsPrev) p.spotsNext = flowSpots(wordEls, p.spotsBuf ? p.spotsA : p.spotsB);
              p.spotsAt = spotNow;
              if (!p.spots) p.spots = wordEls.map(function () { return { x: 0, y: 0, w: 0, h: 0 }; });
            }
            /* Critically damped spring toward the newest sample: velocity
               is continuous across sample seams (smooth() interpolation
               stopped dead every 120 ms, then restarted). */
            var spotDt = Math.min(0.05, Math.max(0.001, (spotNow - (p.spotsFrameAt || spotNow)) / 1000));
            p.spotsFrameAt = spotNow;
            if (!p.spotsVel) p.spotsVel = wordEls.map(function () { return { x: 0, y: 0, w: 0, h: 0 }; });
            var omega = 16, decay = Math.exp(-omega * spotDt);
            for (var si = 0; si < wordEls.length; si++) {
              var toSpot = p.spotsNext[si], outSpot = p.spots[si], velSpot = p.spotsVel[si];
              if (!outSpot.x && !outSpot.y) { outSpot.x = toSpot.x; outSpot.y = toSpot.y; outSpot.w = toSpot.w; outSpot.h = toSpot.h; }
              ["x", "y", "w", "h"].forEach(function (key) {
                var d = outSpot[key] - toSpot[key], j = (velSpot[key] + omega * d) * spotDt;
                velSpot[key] = (velSpot[key] - omega * j) * decay;
                outSpot[key] = toSpot[key] + (d + j) * decay;
              });
            }
          }
          if (!p.spots) return;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          draw(ctx, song, p.age, p.spots, W, H, a);
          ctx.restore();
        }
      });
    }

    /* points that fill the shape of a word, as fractions of its box */
    function flowShape(el, max) {
      var w = el.offsetWidth, h = el.offsetHeight;
      if (!w || !h) return [];
      var k = Math.min(1, 320 / w), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      var g = c.getContext("2d", { willReadFrequently: true }), cs = getComputedStyle(el);
      g.font = cs.fontWeight + " " + parseFloat(cs.fontSize) * k + "px " + cs.fontFamily;
      g.textBaseline = "middle"; g.fillStyle = "#fff";
      g.fillText(el.textContent, 0, c.height * 0.48);
      var data = g.getImageData(0, 0, c.width, c.height).data, all = [];
      for (var y = 1; y < c.height; y += 3) for (var x = 1; x < c.width; x += 3)
        if (data[(y * c.width + x) * 4 + 3] > 140) all.push([x / c.width, y / c.height]);
      var out = [], step = Math.max(1, all.length / max);
      for (var i = 0; i < all.length; i += step) out.push(all[Math.floor(i)]);
      return out;
    }

    var FLOW_LIGHT_TRAILS = {
      /* a drifting dust that condenses into each word as it is sung */
      condensa: function (wordEls, times, spanMs, W, H) {
        var per = Math.min(120, Math.floor(700 * quality.q / wordEls.length)), dots = [], seed = Math.random() * 100;
        wordEls.forEach(function (el, i) {
          flowShape(el, per).forEach(function (pt, k) {
            var n = dots.length;
            dots.push({ i: i, u: pt[0], v: pt[1], hx: sr(n, seed) * W, hy: sr(n, seed + 1) * H, ph: sr(n, seed + 2) * 6.283, z: 0.4 + sr(n, seed + 3) * 0.6, lag: sr(n, seed + 4) * 0.25 });
          });
        });
        flowPart(wordEls, times, spanMs, function (c, t, clock, spots, W, H, alpha) {
          var sprite = glowSpriteSmall();
          for (var n = 0; n < dots.length; n++) {
            var d = dots[n], s = spots[d.i], T = times[d.i].from / 1000 + 0.1, out = T + times[d.i].dur / 1000 + 0.25;
            /* the dust is always on the move, in one common current */
            var wx = frac((d.hx + clock * (18 + 40 * d.z) + Math.sin(clock * 0.45 + d.ph) * 34) / W) * W + Math.sin(clock * 0.9 + d.ph) * 26;
            var wy = d.hy + Math.sin(clock * 0.55 + d.ph + d.hx * 0.006) * H * 0.05;
            var e = ramp(t, T - 1.25 + d.lag, T + d.lag * 0.4), r = ramp(t, out + d.lag, out + 1.3 + d.lag);
            var tx = s.x - s.w / 2 + d.u * s.w, ty = s.y - s.h / 2 + d.v * s.h;
            var bend = Math.sin(e * 3.1416) * s.h * (d.ph > 3.1416 ? 0.9 : -0.9);
            var bx = wx + Math.round((tx - wx) / W) * W; /* unwrap: no teleport when the current wraps */
            var x = mix(bx, tx, e) + bend * 0.5, y = mix(wy, ty, e) + bend;
            if (r > 0) { x += r * (30 + 60 * d.z) * Math.cos(d.ph); y -= r * (40 + 90 * d.z); }
            var size = (2.2 + d.z * 3.2) * (1 + (1 - e) * 0.6);
            var dotA = alpha * (0.22 + 0.68 * e) * (1 - r) * mix(smooth(clamp(Math.min(wx, W - wx) / (W * 0.1), 0, 1)), 1, e);
            if (dotA <= 0.004 || x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
            c.globalAlpha = dotA;
            c.drawImage(sprite, x - size * 1.6, y - size * 1.6, size * 3.2, size * 3.2);
            if (e > 0.6 && r < 0.5 && n % 3 === 0) { c.fillStyle = "#fff"; c.globalAlpha *= 0.6; c.fillRect(x - 1, y - 1, 2, 2); }
          }
        });
        return function (i) { return times[i].from + 100; };
      },

      /* flowing lines that swell up to touch each word */
      onda: function (wordEls, times, spanMs) {
        var livePool = [], liveView = [], wavePts = [];
        flowPart(wordEls, times, spanMs, function (c, t, clock, spots, W, H, alpha) {
          var low = 0, i;
          for (i = 0; i < spots.length; i++) low = Math.max(low, spots[i].y + spots[i].h / 2);
          var base = Math.min(H * 0.9, low + H * 0.11);
          var live = liveView, liveCount = 0; /* pooled: no map/filter allocation per frame */
          for (i = 0; i < spots.length; i++) {
            var from = times[i].from / 1000, to = from + times[i].dur / 1000;
            var e = ramp(t, from - 0.55, from + 0.08) * (1 - ramp(t, to, to + 0.75));
            if (e > 0.01) { var o = livePool[liveCount] || (livePool[liveCount] = {}); o.s = spots[i]; o.e = e; live[liveCount++] = o; }
          }
          live.length = liveCount;
          c.lineCap = "round";
          for (var k = 0; k < 6; k++) {
            c.strokeStyle = k < 3 ? S.accent : "#fff";
            c.lineWidth = k === 0 ? 3.5 : 1.4;
            c.globalAlpha = alpha * (k === 0 ? 0.75 : k < 3 ? 0.42 : 0.14);
            var pn = 0;
            for (var x = -16; x <= W + 16; x += 8) {
              var y = base + Math.sin(x / W * (7 + k) - clock * (1.6 + k * 0.2) + k * 0.9) * H * 0.022 + Math.sin(x / W * 3 + clock * 0.7 + k) * H * 0.018 + (k - 2) * 5;
              var pull = 0, to = 0;
              for (var j = 0; j < live.length; j++) {
                var s = live[j].s, d = (x - s.x) / (s.w * 0.55 + 40);
                if (d > 3 || d < -3) continue;
                var g = Math.exp(-d * d) * live[j].e;
                pull += g; to += g * (s.y + s.h * 0.47 + k * 3);
              }
              if (pull > 0.001) y = mix(y, to / pull, 1 - Math.exp(-2.4 * pull));
              var pt = wavePts[pn] || (wavePts[pn] = {}); pt.x = x; pt.y = y; pn++;
            }
            /* Midpoint quadratic joins: tangent-continuous, no linear
               segments or visible corners where the line meets a word. */
            c.beginPath(); c.moveTo(wavePts[0].x, wavePts[0].y);
            for (var qi = 1; qi < pn - 1; qi++)
              c.quadraticCurveTo(wavePts[qi].x, wavePts[qi].y,
                (wavePts[qi].x + wavePts[qi + 1].x) / 2, (wavePts[qi].y + wavePts[qi + 1].y) / 2);
            c.lineTo(wavePts[pn - 1].x, wavePts[pn - 1].y);
            c.stroke();
          }
          var sprite = glowSprite();
          for (var q = 0; q < live.length; q++) {
            var o = live[q].s;
            c.globalAlpha = alpha * live[q].e * 0.6;
            c.drawImage(sprite, o.x - o.w * 0.75, o.y + o.h * 0.47 - 18, o.w * 1.5, 36);
          }
        });
        return function (i) { return times[i].from; };
      },

      /* a river of sparks: some leave it, visit their word and go back */
      corrente: function (wordEls, times, spanMs, W, H) {
        var dots = [], seed = Math.random() * 100;
        for (var n = 0; n < Math.round(340 * quality.q); n++) dots.push({ x: sr(n, seed), y: sr(n, seed + 1) - 0.5, z: 0.35 + sr(n, seed + 2) * 0.65, ph: sr(n, seed + 3) * 6.283, i: n % 2 ? -1 : (n >> 1) % wordEls.length });
        /* trail segments are pooled into width/alpha buckets and
           stroked as a handful of paths instead of 340 single strokes */
        var buckets = [];
        for (var bi = 0; bi < 64; bi++) buckets.push([]);
        flowPart(wordEls, times, spanMs, function (c, t, clock, spots, W, H, alpha) {
          var sprite = glowSpriteSmall(), low = 0, i;
          for (i = 0; i < spots.length; i++) low = Math.max(low, spots[i].y + spots[i].h / 2);
          var mid = Math.min(H * 0.86, low + H * 0.14);
          c.strokeStyle = S.accent; c.lineCap = "round";
          for (var bj = 0; bj < 64; bj++) buckets[bj].length = 0;
          var scratchA = {}, scratchB = {}; /* reused: two objects per spark per frame was GC pressure */
          function at(d, when, song, out) {
            var x = frac(d.x + when * (0.05 + d.z * 0.09) + Math.sin(when * 0.42 + d.ph) * 0.009) * (W + 160) - 80; /* speed breathes, never constant */
            var y = mid + Math.sin(x / W * 6 - when * 1.1) * H * 0.06 + d.y * H * 0.13;
            if (d.i < 0) { out.x = x; out.y = y; out.e = 0; return out; }
            var s = spots[d.i], from = times[d.i].from / 1000, to = from + times[d.i].dur / 1000 + 0.2;
            x += Math.round((s.x - x) / (W + 160)) * (W + 160); /* unwrap base near its word */
            var e = ramp(song, from - 0.95 + d.ph * 0.04, from + d.ph * 0.03) * (1 - ramp(song, to, to + 1.1));
            var ang = d.ph + when * (1.6 + d.z);
            out.x = mix(x, s.x + Math.cos(ang) * (s.w * 0.56 + d.z * 14), e);
            out.y = mix(y, s.y + Math.sin(ang) * s.h * (0.46 + d.z * 0.12), e); out.e = e; return out;
          }
          for (var k = 0; k < dots.length; k++) {
            var d = dots[k], p = at(d, clock, t, scratchA), q = at(d, clock - 0.07, t - 0.07, scratchB);
            var relA = (0.2 + 0.35 * d.z + 0.4 * p.e) * smooth(clamp(Math.min(p.x, W - p.x) / (W * 0.12), 0, 1));
            /* skip the trail on the frame where the spark wraps around */
            if (Math.abs(p.x - q.x) < W * 0.5 && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40) {
              var bucket = buckets[Math.min(3, (d.z * 4) | 0) * 16 + Math.min(15, (relA * 16) | 0)];
              bucket.push(q.x, q.y, p.x, p.y);
            }
            var s = 2 + d.z * 5;
            if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue;
            c.globalAlpha = alpha * relA;
            c.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2);
          }
          for (var bk = 0; bk < 64; bk++) {
            var segs = buckets[bk];
            if (!segs.length) continue;
            c.globalAlpha = alpha * (((bk % 16) + 0.5) / 16);
            c.lineWidth = ((bk >> 4) + 0.5) / 4 * 2.4;
            c.beginPath();
            for (var sg = 0; sg < segs.length; sg += 4) { c.moveTo(segs[sg], segs[sg + 1]); c.lineTo(segs[sg + 2], segs[sg + 3]); }
            c.stroke();
          }
        });
        return function (i) { return times[i].from; };
      },

      /* drops of light falling on the beat of the words */
      gocce: function (wordEls, times, spanMs) {
        var seed = Math.random() * 100;
        flowPart(wordEls, times, spanMs, function (c, t, clock, spots, W, H, alpha) {
          var sprite = glowSprite(), i;
          c.lineCap = "round"; c.strokeStyle = S.accent;
          for (i = 0; i < 70; i++) {
            var z = 0.3 + sr(i, seed) * 0.7, q = frac(sr(i, seed + 1) + clock * (0.22 + z * 0.3)), x = sr(i, seed + 2) * W, y = q * (H + 120) - 60;
            c.globalAlpha = alpha * 0.3 * z * smooth(Math.min(1, q * 6)) * smooth(Math.min(1, (1 - q) * 6)); c.lineWidth = z * 2;
            c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 40 * z); c.stroke();
          }
          for (i = 0; i < spots.length; i++) {
            var s = spots[i], T = times[i].from / 1000 + 0.05, hit = s.y - s.h * 0.34;
            if (t < T) {
              var u = clamp((t - (T - 1.05)) / 1.05, 0, 1);
              if (u <= 0) continue;
              var yy = mix(-60, hit, u * u), len = 30 + u * 150;
              c.globalAlpha = alpha * smooth(Math.min(1, u * 3)); c.lineWidth = 3.5;
              c.beginPath(); c.moveTo(s.x, yy); c.lineTo(s.x, yy - len); c.stroke();
              c.drawImage(sprite, s.x - 20, yy - 20, 40, 40);
              c.fillStyle = "#fff"; c.beginPath(); c.arc(s.x, yy, 3.5, 0, 6.283); c.fill();
              continue;
            }
            var a = (t - T) / 1.4;
            if (a >= 1) continue;
            var grow = 1 - Math.pow(1 - a, 3), fade = (1 - a) * (1 - a);
            c.globalAlpha = alpha * fade * 0.8;
            c.drawImage(sprite, s.x - s.w * 0.8, hit - s.h * 0.4, s.w * 1.6, s.h * 0.8);
            for (var r = 0; r < 3; r++) {
              var g = clamp(grow - r * 0.16, 0, 1);
              c.globalAlpha = alpha * fade * (0.7 - r * 0.2); c.lineWidth = 2.5 - r * 0.6;
              c.beginPath(); c.ellipse(s.x, s.y + s.h * 0.44, (s.w * 0.4 + g * W * 0.11), (s.h * 0.06 + g * s.h * 0.34), 0, 0, 6.283); c.stroke();
            }
            c.fillStyle = "#fff";
            for (var k = 0; k < 12; k++) {
              var ang = -3.1416 * (k + 0.5) / 12, v = s.h * (0.7 + sr(k, i + 5) * 0.9), tt = t - T;
              c.globalAlpha = alpha * fade;
              c.fillRect(s.x + Math.cos(ang) * v * tt * 1.6, hit + Math.sin(ang) * v * tt * 1.4 + tt * tt * s.h * 1.4, 2.5, 2.5);
            }
          }
        });
        return function (i) { return times[i].from + 50; };
      }
    };

    /* ---------- abstract backgrounds, tinted with the cover ---------- */
    var profondoBuckets = [];
    for (var pbi = 0; pbi < 24; pbi++) profondoBuckets.push([]);
    var FLOW_SCENES = ["f_nastri", "f_aurea", "f_profondo", "f_orizzonte", "f_curve", "f_vetrata", "f_binari", "f_pioggiavetro", "x_citta", "x_monti", "x_mare", "x_neon", "x_bosco"];
    SCENE_DRAW.f_nastri = function (c, w, h, t) {
      for (var k = 0; k < 3; k++) {
        var rgb = flowRgb(k), y0 = h * (0.26 + k * 0.25);
        sceneGlow(c, w * (0.5 + 0.34 * Math.sin(t * 0.13 + k * 2.1)), y0, w * 0.34, h * 0.24, rgb, 0.22);
        c.lineWidth = 1.2;
        for (var j = 0; j < 14; j++) {
          c.strokeStyle = flowStyle(rgb, 0.05 + 0.2 * Math.sin(Math.PI * (j + 0.5) / 14));
          c.beginPath();
          for (var i = 0; i <= 48; i++) {
            var x = i / 48;
            c.lineTo(x * w, y0 + Math.sin(x * 3.6 + t * (0.22 + k * 0.05) + k * 1.7 + j * 0.055) * h * 0.14
              + Math.sin(x * 7.3 - t * 0.31 + j * 0.11) * h * 0.035 + (j - 7) * h * 0.006 * (1 + Math.sin(x * 4 + t * 0.4 + k)));
          }
          c.stroke();
        }
      }
    };
    SCENE_DRAW.f_aurea = function (c, w, h, t) {
      for (var i = 0; i < 7; i++) {
        var x = w * (0.5 + 0.42 * Math.sin(t * (0.09 + sr(i, 1) * 0.08) + i * 2.4));
        var y = h * (0.5 + 0.38 * Math.cos(t * (0.07 + sr(i, 2) * 0.09) + i * 1.7));
        var r = Math.max(w, h) * (0.18 + 0.1 * sr(i, 3)) * (1 + 0.12 * Math.sin(t * 0.4 + i));
        sceneGlow(c, x, y, r, r * 0.8, flowRgb(i % 3), 0.34);
      }
      /* slow beads of light inside the colour */
      sceneDrift(26, t, w, h, 0.018, true, function (i, x, y, z, f) {
        var s = 3 + z * z * 26;
        sceneGlow(c, x, y, s, s, "255,255,255", (s > 14 ? 0.1 : 0.45) * f);
      });
    };
    SCENE_DRAW.f_profondo = function (c, w, h, t) {
      var cx = w * (0.5 + 0.05 * Math.sin(t * 0.17)), cy = h * (0.5 + 0.05 * Math.cos(t * 0.13)), R = Math.hypot(w, h) * 0.6;
      sceneGlow(c, cx, cy, w * 0.3, h * 0.3, flowRgb(1), 0.3);
      var rgb = flowRgb(0);
      c.lineCap = "round";
      /* 190 streaks pooled into depth/colour buckets: a dozen paths
         instead of 190 strokes with a fresh colour string each */
      var buckets = profondoBuckets;
      for (var bj = 0; bj < buckets.length; bj++) buckets[bj].length = 0;
      for (var i = 0; i < Math.round(190 * quality.q); i++) {
        var q = frac(sr(i, 1) + t * (0.04 + sr(i, 2) * 0.05)), a = sr(i, 3) * 6.283;
        var d = q * q * R + 30, d0 = Math.max(30, d - q * q * R * 0.11);
        var bucket = buckets[Math.min(11, (q * 12) | 0) * 2 + (i % 4 ? 0 : 1)];
        bucket.push(cx + Math.cos(a) * d0, cy + Math.sin(a) * d0, cx + Math.cos(a) * d, cy + Math.sin(a) * d);
      }
      for (var bk = 0; bk < buckets.length; bk++) {
        var segs = buckets[bk];
        if (!segs.length) continue;
        var qMid = ((bk >> 1) + 0.5) / 12;
        c.strokeStyle = bk % 2 ? flowStyle(rgb, 0.9 * qMid) : flowStyle("235,240,255", 0.6 * qMid);
        c.lineWidth = 0.5 + qMid * 2.4;
        c.beginPath();
        for (var sg = 0; sg < segs.length; sg += 4) { c.moveTo(segs[sg], segs[sg + 1]); c.lineTo(segs[sg + 2], segs[sg + 3]); }
        c.stroke();
      }
    };
    SCENE_DRAW.f_orizzonte = function (c, w, h, t) {
      var hz = h * 0.52, rgb = flowRgb(0), rgb2 = flowRgb(2);
      sceneGlow(c, w / 2, hz, w * 0.5, h * 0.2, rgb, 0.38);
      /* a sea of points rolling towards the viewer */
      for (var row = 0; row < 24; row++) {
        var d = frac(row / 24 + t * 0.028), p = d * d, y = hz + p * h * 0.55;
        c.fillStyle = "rgba(" + (row % 3 ? rgb : rgb2) + "," + (Math.min(1, d * 2.4) * 0.8 * Math.min(1, (1 - d) * 7)).toFixed(3) + ")";
        for (var col = -26; col <= 26; col++) {
          var x = w / 2 + col * w * (0.012 + p * 0.075);
          if (x < -10 || x > w + 10) continue;
          var lift = (Math.sin(col * 0.42 + t * 0.9 + d * 7) + Math.sin(col * 0.17 - t * 0.6 + d * 13)) * h * 0.028 * (0.2 + p);
          var s = 1 + p * 4.5;
          c.fillRect(x, y + lift, s, s);
        }
      }
      sceneDrift(30, t, w, hz, 0.02, true, function (i, x, y, z, f) { c.fillStyle = "rgba(255,255,255," + 0.45 * f * z + ")"; c.fillRect(x, y, z * 2.2, z * 2.2); });
    };
    SCENE_DRAW.f_curve = function (c, w, h, t) {
      /* contour lines that slowly reshape themselves, like a living map */
      [[0.2, 0.3, 0], [0.82, 0.72, 1]].forEach(function (o) {
        var cx = w * (o[0] + 0.05 * Math.sin(t * 0.11 + o[2] * 3)), cy = h * (o[1] + 0.06 * Math.cos(t * 0.09 + o[2])), rgb = flowRgb(o[2]);
        sceneGlow(c, cx, cy, w * 0.3, h * 0.36, rgb, 0.22);
        c.lineWidth = 1.3;
        for (var k = 1; k <= 13; k++) {
          var R = h * 0.065 * (k + frac(t * 0.12) - 1) + 8;
          c.strokeStyle = flowStyle(rgb, 0.34 * (1 - (k + frac(t * 0.12) - 1) / 13) * Math.min(1, k - 1 + frac(t * 0.12)));
          c.beginPath();
          for (var i = 0; i <= 72; i++) {
            var a = i / 72 * 6.283185, m = 1 + 0.13 * Math.sin(a * 3 + t * 0.35 + R * 0.012 + o[2]) + 0.07 * Math.sin(a * 5 - t * 0.27 - R * 0.02);
            c.lineTo(cx + Math.cos(a) * R * m * 1.35, cy + Math.sin(a) * R * m);
          }
          c.closePath(); c.stroke();
        }
      });
    };

    /* Stained-glass rays that slowly open, tinted by the cover. */
    SCENE_DRAW.f_vetrata = function (c, w, h, t) {
      var cx = w * (0.5 + 0.04 * Math.sin(t * 0.11)), cy = h * 0.42, open = 0.72 + 0.28 * Math.sin(t * 0.16);
      sceneGlow(c, cx, cy, w * 0.42, h * 0.5, flowRgb(1), 0.34);
      for (var k = 0; k < 12; k++) {
        var a = k / 12 * 6.283 + Math.sin(t * 0.05) * 0.12, rgb = flowRgb(k % 3);
        var spread = (0.1 + 0.05 * Math.sin(t * 0.23 + k)) * open, R = Math.hypot(w, h) * 0.72;
        c.fillStyle = "rgba(" + rgb + "," + (0.05 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.3 + k * 1.7))).toFixed(3) + ")";
        c.beginPath(); c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a - spread) * R, cy + Math.sin(a - spread) * R);
        c.lineTo(cx + Math.cos(a + spread) * R, cy + Math.sin(a + spread) * R);
        c.closePath(); c.fill();
      }
      sceneDrift(22, t, w, h, 0.016, true, function (i, x, y, z, f) {
        sceneGlow(c, x, y, 3 + z * z * 18, 3 + z * z * 18, "255,240,210", 0.4 * f);
      });
    };
    /* Night tracks rushing under the viewer: departure, travel, action. */
    SCENE_DRAW.f_binari = function (c, w, h, t) {
      var hz = h * 0.46, rgb = flowRgb(0), rgb2 = flowRgb(2);
      sceneGlow(c, w / 2, hz, w * 0.44, h * 0.2, rgb, 0.36);
      c.lineCap = "round";
      [-0.16, -0.05, 0.05, 0.16].forEach(function (off, i) {
        c.strokeStyle = "rgba(" + (i % 2 ? rgb : "235,240,255") + ",0.5)"; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(w * (0.5 + off * 0.24), hz); c.lineTo(w * (0.5 + off * 3.4), h * 1.05); c.stroke();
      });
      for (var row = 0; row < 16; row++) {
        var d = frac(row / 16 + t * 0.16), p = d * d, y = hz + p * h * 0.62, half = w * (0.03 + p * 0.52);
        c.strokeStyle = "rgba(" + rgb2 + "," + (0.65 * Math.min(1, d * 3) * Math.min(1, (1 - d) * 5)).toFixed(3) + ")";
        c.lineWidth = 1 + p * 5;
        c.beginPath(); c.moveTo(w / 2 - half, y); c.lineTo(w / 2 + half, y); c.stroke();
      }
      sceneDrift(34, t, w, hz, 0.03, true, function (i, x, y, z, f) {
        c.fillStyle = "rgba(255,255,255," + 0.55 * f * z + ")"; c.fillRect(x, y, z * 2.4, z * 2.4);
      });
    };
    /* Rain on glass over city bokeh; drops slide, merge and clear. */
    SCENE_DRAW.f_pioggiavetro = function (c, w, h, t) {
      for (var i = 0; i < 16; i++) {
        var bx = w * frac(sr(i, 1) + Math.sin(t * 0.03 + i) * 0.01), by = h * (0.14 + sr(i, 2) * 0.72);
        sceneGlow(c, bx, by, h * (0.05 + sr(i, 3) * 0.09), h * (0.05 + sr(i, 3) * 0.09), flowRgb(i % 3), 0.3);
      }
      for (var j = 0; j < 64; j++) {
        var speed = 0.012 + sr(j, 4) * 0.03, q = frac(sr(j, 5) + t * speed);
        var x = w * frac(sr(j, 6) + Math.sin(q * 9 + j) * 0.004), y = q * h * 1.06 - h * 0.03;
        var r = 1.6 + sr(j, 7) * 3.6, trail = r * (2 + q * 7);
        var baseA = c.globalAlpha;
        c.strokeStyle = "rgb(220,238,255)";
        c.globalAlpha = baseA * 0.34 * Math.min(1, q * 6);
        c.lineWidth = r * 0.55; c.lineCap = "round";
        c.beginPath(); c.moveTo(x, y - trail); c.lineTo(x, y); c.stroke();
        c.globalAlpha = baseA;
        sceneGlow(c, x, y, r * 2.4, r * 2.4, "210,235,255", 0.5);
      }
    };

    var flowDeck = [], flow = { name: null, lines: 0, last: null };
    /* a new abstract background every few lines, with a stretch of plain
       particles now and then */
    function flowNext(fresh) {
      if (!fresh && --flow.lines > 0) return flow.name;
      if (!flowDeck.length) flowDeck = plusShuffle(FLOW_SCENES.concat([null]));
      if (flowDeck[flowDeck.length - 1] === flow.last) flowDeck.unshift(flowDeck.pop());
      flow.name = flow.last = flowDeck.pop();
      flow.lines = 3 + Math.floor(Math.random() * 2);
      return flow.name;
    }

    /* ---------- more depth and detail for the picture backgrounds ---------- */
    function sceneExtra(name, extra) {
      var base = SCENE_DRAW[name];
      if (base) SCENE_DRAW[name] = function (c, w, h, t) { base(c, w, h, t); extra(c, w, h, t); };
    }
    sceneExtra("amore", function (c, w, h, t) {
      sceneDrift(9, t, w, h, 0.02, true, function (i, x, y, z, f) {
        var s = h * 0.05 * z * z + 14;
        sceneGlow(c, x, y, s * 2.4, s * 2.4, "255,90,150", 0.2 * f);
        c.strokeStyle = "rgba(255,170,200," + 0.22 * f + ")"; c.lineWidth = 1.5; c.beginPath(); heartPath(c, x, y, s); c.stroke();
      });
      sceneDrift(40, t, w, h, 0.035, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 2 + z * 3, 2 + z * 3, "255,220,230", f * (0.3 + 0.4 * Math.abs(Math.sin(t * 1.4 + i)))); });
    });
    sceneExtra("pioggia", function (c, w, h, t) {
      var cols = ["255,190,110", "120,180,255", "255,110,160"];
      for (var i = 0; i < 18; i++) {
        var r = h * (0.02 + sr(i, 21) * 0.05);
        sceneGlow(c, sr(i, 22) * w + Math.sin(t * 0.1 + i) * 12, h * (0.55 + sr(i, 23) * 0.3), r, r, cols[i % 3], 0.14 + 0.07 * Math.sin(t * 0.7 + i * 2));
      }
      rainFall(c, t * 1.25, w, h, 14, 0.42, 0.3);
    });
    sceneExtra("sole", function (c, w, h, t) {
      var x = w / 2, y = h * 0.9, a = -1.57 + Math.sin(t * 0.11) * 0.7;
      [0.25, 0.42, 0.6, 0.74].forEach(function (k, i) {
        var r = h * [0.035, 0.018, 0.06, 0.025][i];
        sceneGlow(c, x + Math.cos(a) * h * k, y + Math.sin(a) * h * k, r, r, i % 2 ? "255,230,170" : "255,160,110", 0.3);
      });
      sceneDrift(46, t, w, h, 0.026, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 2 + z * 4, 2 + z * 4, "255,230,170", f * z * 0.7); });
    });
    sceneExtra("mare", function (c, w, h, t) {
      for (var i = 0; i < 70; i++) {
        var q = sr(i, 31), glint = Math.pow(Math.max(0, Math.sin(t * (1.2 + sr(i, 32) * 2) + i * 2.3)), 6);
        if (glint < 0.02) continue;
        var y = h * (0.62 + q * 0.34), x = w * 0.72 + (sr(i, 33) - 0.5) * w * (0.06 + q * 0.34);
        sceneGlow(c, x, y, 4 + q * 9, 2 + q * 3, "235,248,255", glint * 0.9);
      }
    });
    sceneExtra("fuoco", function (c, w, h, t) {
      c.lineCap = "round";
      sceneDrift(34, t, w, h, 0.22, true, function (i, x, y, z, f) {
        var sx = x + Math.sin(t * 2.2 + i) * 18 * z;
        c.strokeStyle = "rgba(255," + (150 + (i % 4) * 22) + ",70," + (f * z * 0.8) * Math.min(1, y / h) + ")"; c.lineWidth = z * 2;
        c.beginPath(); c.moveTo(sx, y); c.lineTo(sx - Math.cos(t * 2.2 + i) * 7, y + 16 * z); c.stroke();
      });
      sceneGlow(c, w / 2, h * 1.08, w * 0.6, h * (0.34 + 0.03 * Math.sin(t * 2.3)), "255,90,20", 0.3);
    });
    sceneExtra("neve", function (c, w, h, t) {
      sceneDrift(12, t, w, h, 0.075, false, function (i, x, y, z, f) { sceneGlow(c, x + Math.sin(t * 0.6 + i) * 30, y, 10 + z * 16, 10 + z * 16, "235,244,255", 0.22 * f); });
    });

"use strict";
    /* ============ sfondi di scena: continui, legati solo al tempo ============ */
    var scenes = { layers: [], t: 0, speed: 1, lift: 0, chorus: false, quiet: false, kick: 0, kickB: 0, kickGoal: 0 };
    function sceneSet(name, strength) {
      var top = scenes.layers[scenes.layers.length - 1];
      if (top && top.name === name && top.goal) { top.goal = strength; return; }
      scenes.layers.forEach(function (l) { l.goal = 0; });
      if (!name) return;
      var again = scenes.layers.filter(function (l) { return l.name === name; })[0];
      if (again) { scenes.layers.splice(scenes.layers.indexOf(again), 1); again.goal = strength; scenes.layers.push(again); }
      else scenes.layers.push({ name: name, a: 0, goal: strength });
      while (scenes.layers.length > 2) {
        var oldest = scenes.layers[0];
        oldest.goal = 0;
        oldest.dissolve = 3; /* crossfade stays, third fullscreen scene leaves fast */
        if (oldest.a >= 0.01) break;
        scenes.layers.shift();
      }
    }
    /* numeri stabili tra 0 e 1: ogni elemento ha sempre lo stesso posto */
    /* Stable pseudo-random in [0,1). The same (i,k) pairs are asked
       for every frame by every scene, so integer pairs are memoised
       in a flat table: identical values, no repeated sine hash per
       particle per frame. Out-of-range pairs compute directly. */
    var srCache = null;
    function sr(i, k) {
      if (i >= 0 && i < 1024 && k >= 0 && k < 256 && i === (i | 0) && k === (k | 0)) {
        if (!srCache) { srCache = new Float64Array(1024 * 256); srCache.fill(NaN); }
        var at = i * 256 + k, hit = srCache[at];
        if (hit === hit) return hit;
        var v0 = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
        return (srCache[at] = v0 - Math.floor(v0));
      }
      var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v);
    }
    function frac(v) { return v - Math.floor(v); }
    var sceneSprites = {};
    /* Full visual fidelity: no adaptive quality mode, no automatic class
       that pauses backgrounds, and no dynamic reduction of effects. */
    var quality = { level: 0, q: 1 };
    function sceneGlow(ctx, x, y, rx, ry, rgb, alpha) {
      if (!(alpha > 0.003) || !(rx > 0) || !(ry > 0)) return; /* invisible: no draw at all */
      /* tiny glows sample a 32 px sprite instead of stretching the
         128 px one down: same falloff, far less texture traffic */
      var size = rx <= 10 && ry <= 10 ? 32 : 128;
      var key = size === 32 ? rgb + "|s" : rgb;
      var s = sceneSprites[key];
      if (!s) {
        s = sceneSprites[key] = document.createElement("canvas");
        s.width = s.height = size;
        var half = size / 2;
        var g = s.getContext("2d"), gr = g.createRadialGradient(half, half, 0, half, half, half);
        [[0,0.9],[0.32,0.42],[0.58,0.14],[0.78,0.025],[1,0]].forEach(function (s) { gr.addColorStop(s[0], "rgba(" + rgb + "," + s[1] + ")"); }); /* smooth falloff: no visible rim */
        g.fillStyle = gr; g.fillRect(0, 0, size, size);
      }
      var base = ctx.globalAlpha;
      ctx.globalAlpha = base * alpha;
      ctx.drawImage(s, x - rx, y - ry, rx * 2, ry * 2);
      ctx.globalAlpha = base;
    }
    var washCache = {};
    function wash(ctx, w, h, rgb, top, bottom) {
      /* Same gradient every frame: build once per colour/height pair. */
      var key = rgb + "|" + top + "|" + bottom + "|" + h, g = washCache[key];
      if (!g) {
        if (Object.keys(washCache).length > 40) washCache = {};
        g = washCache[key] = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "rgba(" + rgb + "," + top + ")"); g.addColorStop(1, "rgba(" + rgb + "," + bottom + ")");
      }
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    function heartPath(ctx, x, y, s) {
      ctx.moveTo(x, y + s * 0.9);
      ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.4);
      ctx.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
    }
    /* cose che salgono o scendono e rientrano senza stacchi (sfumate ai bordi) */
    function sceneDrift(n, t, w, h, speed, up, draw) {
      n = Math.ceil(n * quality.q);
      for (var i = 0; i < n; i++) {
        var z = 0.4 + sr(i, 1) * 0.6, q = frac(sr(i, 2) + t * speed * z + Math.sin(t * 0.5 + i) * 0.01);
        var y = (up ? 1.08 - q * 1.16 : -0.08 + q * 1.16) * h;
        draw(i, sr(i, 3) * w + Math.sin(t * (0.3 + sr(i, 4) * 0.4) + i) * w * 0.018, y, z, smooth(Math.min(1, q * 7, (1 - q) * 7)));
      }
    }
    function swell(ctx, w, h, t, rgb, base, amp, len, speed, alpha) {
      ctx.fillStyle = "rgba(" + rgb + "," + alpha + ")";
      ctx.beginPath(); ctx.moveTo(0, h);
      for (var x = 0; x <= w + 16; x += 16)
        ctx.lineTo(x, h * base + Math.sin(x / (w * len) + t * speed) * h * amp + Math.sin(x / (w * len * 0.47) - t * speed * 0.7) * h * amp * 0.4);
      ctx.lineTo(w, h); ctx.fill();
    }
    function rainFall(ctx, t, w, h, n, alpha, slant) {
      ctx.strokeStyle = "rgba(170,200,255," + alpha + ")"; ctx.lineCap = "round";
      sceneDrift(n, t, w, h, 0.85, false, function (i, x, y, z, f) {
        ctx.lineWidth = z * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - slant * 40 * z, y - 46 * z); ctx.stroke();
      });
    }
    var SCENE_DRAW = {
      amore: function (c, w, h, t) {
        var beat = Math.pow(Math.max(0, Math.sin(t * 3.4)), 6) + 0.6 * Math.pow(Math.max(0, Math.sin(t * 3.4 - 0.9)), 6);
        sceneGlow(c, w / 2, h * 0.55, w * (0.42 + beat * 0.03), h * (0.55 + beat * 0.04), "255,60,120", 0.3 + beat * 0.08);
        sceneDrift(26, t, w, h, 0.055, true, function (i, x, y, z, f) {
          c.fillStyle = "rgba(255," + (70 + (i % 4) * 30) + ",150," + (0.34 * f * z) + ")";
          c.beginPath(); heartPath(c, x, y, 6 + z * z * 20); c.fill();
        });
      },
      cuorerotto: function (c, w, h, t) {
        wash(c, w, h, "40,60,110", 0.34, 0.08);
        var gap = w * 0.012 + Math.sin(t * 0.35) * w * 0.008, s = h * 0.2, cx = w / 2, cy = h * 0.46;
        [-1, 1].forEach(function (side) {
          c.save(); c.translate(cx + side * gap, cy + Math.sin(t * 0.5 + side) * h * 0.012); c.rotate(side * (0.06 + Math.sin(t * 0.4) * 0.025));
          c.beginPath(); c.rect(side < 0 ? -s * 2 : 0, -s * 2, s * 2, s * 4); c.clip();
          c.strokeStyle = "rgba(255,110,140,0.55)"; c.lineWidth = 4; c.beginPath(); heartPath(c, 0, 0, s); c.stroke();
          c.beginPath(); c.moveTo(0, -s * 0.4); c.lineTo(side * s * 0.1, -s * 0.1); c.lineTo(-side * s * 0.08, s * 0.25); c.lineTo(side * s * 0.06, s * 0.55); c.lineTo(0, s * 0.9); c.stroke();
          c.restore();
        });
        sceneDrift(30, t, w, h, 0.07, false, function (i, x, y, z, f) {
          c.save(); c.translate(x, y); c.rotate(t * 0.5 * (z - 0.6) + i);
          c.fillStyle = "rgba(220,100,130," + (0.6 * f * z) + ")";
          c.beginPath(); c.ellipse(0, 0, 9 * z, 4.5 * z, 0, 0, 6.283); c.fill(); c.restore();
        });
      },
      mare: function (c, w, h, t) {
        wash(c, w, h, "20,110,190", 0.05, 0.34);
        sceneGlow(c, w * 0.72, h * 0.3, h * 0.3, h * 0.3, "220,240,255", 0.34);
        for (var i = 0; i < 22; i++) {
          var q = i / 22, ww = h * 0.02 + q * w * 0.09 * (0.6 + 0.4 * Math.sin(t * 1.3 + i * 2.1));
          c.fillStyle = "rgba(210,240,255," + (0.16 * (1 - q * 0.5)) + ")";
          c.fillRect(w * 0.72 - ww / 2 + Math.sin(t * 0.8 + i) * 12, h * (0.6 + q * 0.38), ww, 2);
        }
        swell(c, w, h, t, "60,170,230", 0.64, 0.018, 0.09, 0.6, 0.14);
        swell(c, w, h, -t, "30,130,210", 0.72, 0.026, 0.12, 0.75, 0.18);
        swell(c, w, h, t, "20,90,170", 0.82, 0.034, 0.15, 0.9, 0.26);
        swell(c, w, h, -t, "12,60,130", 0.92, 0.026, 0.11, 1.1, 0.34);
      },
      pioggia: function (c, w, h, t) {
        wash(c, w, h, "50,80,130", 0.32, 0.12);
        rainFall(c, t, w, h, 150, 0.34, 0.25);
        for (var i = 0; i < 16; i++) {
          var q = frac(t * 0.55 + sr(i, 5)), r = 4 + q * 46;
          c.strokeStyle = "rgba(170,210,255," + (0.34 * (1 - q) * Math.min(1, q * 8)) + ")"; c.lineWidth = 1.5;
          c.beginPath(); c.ellipse(sr(i, 6) * w, h * (0.8 + sr(i, 7) * 0.18), r, r * 0.26, 0, 0, 6.283); c.stroke();
        }
      },
      tempesta: function (c, w, h, t) {
        wash(c, w, h, "45,40,90", 0.45, 0.12);
        for (var i = 0; i < 9; i++) sceneGlow(c, (frac(sr(i, 1) + t * 0.012 * (1 + i % 3)) * 1.5 - 0.25) * w, h * (0.04 + sr(i, 2) * 0.2), w * 0.22, h * 0.16, "120,120,165", 0.3);
        /* bagliore lontano, morbido: niente flash secchi */
        var glow = Math.pow(Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1)), 5);
        sceneGlow(c, w * (0.3 + 0.4 * sr(Math.floor(t * 0.9 / 3.1416), 3)), h * 0.12, w * 0.45, h * 0.5, "200,200,255", glow * 0.5);
        rainFall(c, t * 1.3, w, h, 130, 0.3, 0.9);
      },
      notte: function (c, w, h, t) {
        wash(c, w, h, "25,30,90", 0.4, 0.05);
        for (var i = 0; i < 130; i++) {
          var a = 0.25 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.5 + sr(i, 4) * 1.4) + i), 2);
          c.fillStyle = "rgba(235,240,255," + a + ")";
          c.beginPath(); c.arc(frac(sr(i, 1) + t * 0.0035) * w, sr(i, 2) * h * 0.85, 0.6 + sr(i, 3) * 1.5, 0, 6.283); c.fill();
        }
        var mx = w * 0.82, my = h * 0.2 + Math.sin(t * 0.2) * 6, r = h * 0.07;
        sceneGlow(c, mx, my, r * 3.6, r * 3.6, "190,205,255", 0.3);
        c.fillStyle = "rgba(245,240,215,0.85)"; c.beginPath(); c.arc(mx, my, r, -1.35, 1.9); c.quadraticCurveTo(mx - r * 0.1, my, mx + Math.cos(-1.35) * r, my + Math.sin(-1.35) * r); c.fill();
        var p = frac(t / 7), k = Math.floor(t / 7);
        if (p < 0.18) {
          var q = p / 0.18, x = w * (0.15 + sr(k, 8) * 0.5) + q * w * 0.25, y = h * (0.08 + sr(k, 9) * 0.25) + q * h * 0.18;
          var g = c.createLinearGradient(x, y, x - w * 0.09, y - h * 0.065);
          g.addColorStop(0, "rgba(255,255,255," + (0.8 * Math.sin(Math.PI * q)) + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
          c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - w * 0.09, y - h * 0.065); c.stroke();
        }
      },
      sole: function (c, w, h, t) {
        wash(c, w, h, "255,140,60", 0.02, 0.24);
        var x = w / 2, y = h * (0.9 + Math.sin(t * 0.15) * 0.02), len = Math.max(w, h);
        sceneGlow(c, x, y, h * 0.75, h * 0.6, "255,170,70", 0.55);
        sceneGlow(c, x, y, h * 0.26, h * 0.26, "255,240,190", 0.85);
      },
      fuoco: function (c, w, h, t) {
        wash(c, w, h, "170,35,5", 0, 0.36);
        c.save(); c.globalCompositeOperation = "lighter";
        var breathe = 0.85 + 0.15 * Math.sin(t * 2.3) * Math.sin(t * 1.3);
        sceneGlow(c, w / 2, h * 1.06, w * 0.7, h * 0.34 * breathe, "255,80,10", 0.5);
        /* lingue di fuoco: tre piani di profondità, si assottigliano salendo */
        var n = Math.round(24 * (0.55 + 0.45 * quality.q));
        for (var i = 0; i < n; i++) {
          var z = 0.45 + (i % 3) * 0.275, x = frac(i * 0.618) * w;
          for (var k = 0; k < 4; k++) {
            var u = frac(t * (0.45 + 0.35 * sr(i, 1)) + sr(i, 2) + k / 4), r = w * 0.038 * z * (1 - u * 0.75);
            var sway = Math.sin(t * 2.1 + i + u * 5) * w * 0.022 * u;
            sceneGlow(c, x + sway, h * (1.03 - u * 0.46 * z), r, r * 2.6, u < 0.3 ? "255,190,70" : u < 0.65 ? "255,105,20" : "200,35,10", Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) * 0.42 * z);
          }
        }
        /* braci con scia */
        c.lineCap = "round";
        var m = Math.round(70 * quality.q);
        for (var j = 0; j < m; j++) {
          var d = 0.35 + sr(j, 3) * 0.65, v = frac(t * (0.09 + 0.16 * d) + sr(j, 4));
          var ex = sr(j, 5) * w + Math.sin(t * 1.4 + j + v * 7) * w * 0.02, ey = h * (1.02 - v * 0.95);
          c.strokeStyle = "rgba(255," + Math.round(200 - 130 * v) + ",60," + ((1 - v) * d).toFixed(2) + ")";
          c.lineWidth = 1 + 3 * d;
          c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - Math.cos(t * 1.4 + j + v * 7) * 6 * d, ey + 8 + 18 * d); c.stroke();
        }
        c.restore();
      },
      cielo: function (c, w, h, t) {
        wash(c, w, h, "80,160,230", 0.24, 0.04);
        for (var i = 0; i < 11; i++) {
          var z = 0.4 + sr(i, 1) * 0.6, x = (frac(sr(i, 2) + t * 0.014 * z) * 1.6 - 0.3) * w, y = h * (0.1 + sr(i, 3) * 0.75);
          for (var k = 0; k < 3; k++) sceneGlow(c, x + (k - 1) * w * 0.055 * z, y - (k === 1 ? h * 0.03 * z : 0), w * 0.09 * z, h * 0.075 * z, "235,245,255", 0.2);
        }
        c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 2; c.lineCap = "round";
        for (var b = 0; b < 7; b++) {
          var bx = (frac(0.1 + t * 0.028 + b * 0.022 + sr(b, 4) * 0.03) * 1.3 - 0.15) * w;
          var by = h * (0.24 + Math.abs(b - 3) * 0.028) + Math.sin(t * 0.5 + b * 0.4) * h * 0.03;
          var flap = Math.sin(t * 4.2 + b * 0.8) * 6, s = 11 + sr(b, 5) * 5;
          c.beginPath(); c.moveTo(bx - s, by - flap); c.quadraticCurveTo(bx - s * 0.4, by - 5, bx, by); c.quadraticCurveTo(bx + s * 0.4, by - 5, bx + s, by - flap); c.stroke();
        }
      },
      strada: function (c, w, h, t) {
        var hz = h * 0.55, cx = w / 2 + Math.sin(t * 0.22) * w * 0.05;
        sceneGlow(c, cx, hz, w * 0.4, h * 0.2, "255,130,90", 0.45);
        c.strokeStyle = "rgba(190,210,255,0.28)"; c.lineWidth = 2;
        [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(cx, hz); c.quadraticCurveTo(w / 2 + s * w * 0.12, h * 0.75, w / 2 + s * w * 0.48, h); c.stroke(); });
        for (var i = 0; i < 12; i++) {
          var q = frac(i / 12 + t * 0.22), d = q * q, y = hz + d * (h - hz), x = cx + (w / 2 - cx) * d;
          c.fillStyle = "rgba(255,225,150," + (0.6 * Math.min(1, q * 3)) + ")";
          c.fillRect(x - 1 - d * 5, y, 2 + d * 10, 3 + d * 60);
          [-1, 1].forEach(function (s) { sceneGlow(c, cx + s * (d * w * 0.62 + 6), y - d * h * 0.16, 4 + d * 34, 4 + d * 34, s < 0 ? "255,200,120" : "150,190,255", 0.55 * Math.min(1, q * 3, (1 - q) * 9)); });
        }
      },
      citta: function (c, w, h, t) {
        wash(c, w, h, "70,40,120", 0.1, 0.3);
        [0.45, 1].forEach(function (z, layer) {
          var bw = w * (layer ? 0.085 : 0.06), n = Math.ceil(w / bw) + 2, shift = t * 9 * z, first = Math.floor(shift / bw);
          for (var i = first; i < first + n; i++) {
            var x = i * bw - shift, bh = h * (0.12 + sr(i, layer + 1) * (layer ? 0.24 : 0.36));
            c.fillStyle = layer ? "rgba(8,8,22,0.62)" : "rgba(50,40,100,0.34)"; c.fillRect(x, h - bh, bw - 4, bh);
            for (var row = 0; row < bh / 22 - 1; row++) for (var col = 0; col < 3; col++) {
              var id = i * 97 + row * 7 + col + layer * 31;
              if (sr(id, 3) < 0.6) continue;
              c.fillStyle = "rgba(255,214,130," + ((0.2 + 0.3 * (0.5 + 0.5 * Math.sin(t * 0.4 + id))) * (layer ? 1 : 0.6)) + ")";
              c.fillRect(x + 8 + col * (bw - 20) / 3, h - bh + 10 + row * 22, (bw - 20) / 5, 7);
            }
          }
        });
        for (var k = 0; k < 8; k++) sceneGlow(c, (frac(sr(k, 6) + t * 0.01) * 1.2 - 0.1) * w, h * (0.15 + sr(k, 7) * 0.4), 40 + sr(k, 8) * 40, 40 + sr(k, 8) * 40, k % 2 ? "255,90,170" : "80,190,255", 0.18);
      },
      neve: function (c, w, h, t) {
        wash(c, w, h, "150,190,235", 0.2, 0.08);
        sceneDrift(150, t, w, h, 0.05, false, function (i, x, y, z, f) {
          if (i % 12 === 0) { sceneGlow(c, x, y, 14 * z, 14 * z, "240,248,255", 0.55 * f); return; }
          c.fillStyle = "rgba(245,250,255," + (0.75 * f * z) + ")"; c.beginPath(); c.arc(x + Math.sin(t * 0.8 + i) * 10, y, z * z * 3.4, 0, 6.283); c.fill();
        });
        swell(c, w, h, t * 0.05, "225,238,255", 0.95, 0.012, 0.2, 1, 0.16);
      },
      festa: function (c, w, h, t) {
        var cols = ["255,60,160", "60,200,255", "255,200,60", "150,90,255"];
        for (var i = 0; i < 4; i++) {
          var x = w * (0.12 + i * 0.253), a = Math.sin(t * (0.55 + i * 0.09) + i * 1.9) * 0.55;
          var ex = x + Math.sin(a) * h * 1.2, g = c.createLinearGradient(x, 0, ex, h);
          g.addColorStop(0, "rgba(" + cols[i] + ",0.36)"); g.addColorStop(1, "rgba(" + cols[i] + ",0)");
          c.fillStyle = g; c.beginPath(); c.moveTo(x - 6, -4); c.lineTo(x + 6, -4); c.lineTo(ex + w * 0.085, h); c.lineTo(ex - w * 0.085, h); c.fill();
        }
        sceneDrift(70, t, w, h, 0.1, false, function (i, x, y, z, f) {
          c.save(); c.translate(x, y); c.rotate(t * (1 + z) + i); c.scale(1, Math.cos(t * 2.4 + i));
          c.fillStyle = "rgba(" + cols[i % 4] + "," + (0.6 * f) + ")"; c.fillRect(-5 * z, -3 * z, 10 * z, 6 * z); c.restore();
        });
      },
      musica: function (c, w, h, t) {
        var cols = ["120,230,200", "120,170,255", "220,130,255"];
        for (var k = 0; k < 9; k++) {
          c.strokeStyle = "rgba(" + cols[k % 3] + "," + (0.3 - (k % 3) * 0.04) + ")"; c.lineWidth = 1.6;
          c.beginPath();
          for (var x = 0; x <= w + 14; x += 14) {
            var env = Math.sin(Math.PI * Math.min(1, x / w));
            var y = h * 0.62 + (k - 4) * h * 0.012 + Math.sin(x / w * (7 + k % 3) - t * (1.1 + k * 0.08) + k * 0.6) * h * 0.11 * env * (0.6 + 0.4 * Math.sin(t * 0.9 + k));
            if (x) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.stroke();
        }
      },
      tempo: function (c, w, h, t) {
        var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.44;
        sceneGlow(c, cx, cy, R * 1.5, R * 1.5, "200,160,100", 0.2);
        c.strokeStyle = "rgba(235,210,160,0.22)"; c.lineCap = "round";
        [1, 0.82].forEach(function (k) { c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, R * k, 0, 6.283); c.stroke(); });
        for (var i = 0; i < 60; i++) {
          var a = i / 60 * 6.283 + t * 0.03, r0 = R * (i % 5 ? 0.95 : 0.9);
          c.lineWidth = i % 5 ? 1 : 3; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
        }
        [[0.75, 0.5, 2], [0.55, 0.045, 4]].forEach(function (s) {
          var a = t * s[1] - 1.57; c.lineWidth = s[2]; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R * s[0], cy + Math.sin(a) * R * s[0]); c.stroke();
        });
        sceneDrift(40, t, w, h, 0.035, false, function (i, x, y, z, f) { c.fillStyle = "rgba(240,205,140," + (0.5 * f * z) + ")"; c.beginPath(); c.arc(x, y, z * 2, 0, 6.283); c.fill(); });
      },
      sogno: function (c, w, h, t) {
        var cols = ["170,100,255", "255,120,200", "90,160,255", "110,230,220"];
        for (var i = 0; i < 8; i++) sceneGlow(c, w * (0.5 + 0.42 * Math.sin(t * (0.07 + sr(i, 1) * 0.08) + i * 2.3)), h * (0.5 + 0.38 * Math.cos(t * (0.06 + sr(i, 2) * 0.09) + i)), w * 0.24, h * 0.3, cols[i % 4], 0.2);
        sceneDrift(55, t, w, h, 0.03, true, function (i, x, y, z, f) {
          var s = (2 + z * 4) * (0.5 + 0.5 * Math.sin(t * 1.3 + i * 2));
          c.strokeStyle = "rgba(255,245,255," + (0.7 * f) + ")"; c.lineWidth = 1;
          c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
        });
      },
      fiori: function (c, w, h, t) {
        wash(c, w, h, "255,150,190", 0.1, 0.04);
        sceneDrift(48, t, w, h, 0.052, false, function (i, x, y, z, f) {
          c.save(); c.translate(x + Math.sin(t * 0.7 + i) * 30 * z, y); c.rotate(Math.sin(t * 0.6 + i) * 1.3 + i); c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + i)));
          c.fillStyle = (i % 3 ? "rgba(255,170,200," : "rgba(255,225,235,") + (0.55 * f * z) + ")";
          c.beginPath(); c.moveTo(0, -11 * z); c.bezierCurveTo(10 * z, -7 * z, 8 * z, 8 * z, 0, 11 * z); c.bezierCurveTo(-8 * z, 8 * z, -10 * z, -7 * z, 0, -11 * z); c.fill(); c.restore();
        });
      },
      vuoto: function (c, w, h, t) {
        var x = w * (0.5 + Math.sin(t * 0.13) * 0.12);
        if (!scenes._coneGrad || scenes._coneH !== h) {
          scenes._coneH = h;
          scenes._coneGrad = c.createLinearGradient(0, 0, 0, h);
          scenes._coneGrad.addColorStop(0, "rgba(190,200,220,0.2)"); scenes._coneGrad.addColorStop(1, "rgba(190,200,220,0)");
        }
        c.fillStyle = scenes._coneGrad; c.beginPath(); c.moveTo(w * 0.47, 0); c.lineTo(w * 0.53, 0); c.lineTo(x + w * 0.22, h); c.lineTo(x - w * 0.22, h); c.fill();
        sceneGlow(c, x, h * 0.92, w * 0.25, h * 0.09, "190,200,225", 0.2);
        var baseA = c.globalAlpha; c.fillStyle = "rgb(220,228,245)";
        sceneDrift(45, t, w, h, 0.012, true, function (i, px, y, z, f) { c.globalAlpha = baseA * 0.35 * f * z; c.beginPath(); c.arc(px, y, z * 1.8, 0, 6.283); c.fill(); });
        c.globalAlpha = baseA;
      },
      ricordo: function (c, w, h, t) {
        wash(c, w, h, "150,105,60", 0.24, 0.12);
        sceneDrift(11, t, w, h, 0.026, true, function (i, x, y, z, f) {
          var s = 50 + z * 70;
          c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.3 + i) * 0.22);
          c.fillStyle = "rgba(245,232,205," + (0.17 * f) + ")"; c.fillRect(-s / 2, -s * 0.6, s, s * 1.2);
          c.fillStyle = "rgba(60,40,25," + (0.45 * f) + ")"; c.fillRect(-s * 0.42, -s * 0.52, s * 0.84, s * 0.84);
          sceneGlow(c, 0, -s * 0.1, s * 0.4, s * 0.4, "255,200,130", 0.4 * f);
          c.restore();
        });
      },
      speranza: function (c, w, h, t) {
        wash(c, w, h, "40,40,100", 0.3, 0.1);
        sceneGlow(c, w / 2, h * 1.05, w * 0.6, h * 0.5, "255,170,90", 0.3);
        sceneDrift(24, t, w, h, 0.038, true, function (i, x, y, z, f) {
          var s = 8 + z * z * 24;
          sceneGlow(c, x, y, s * 3, s * 3, "255,160,60", 0.4 * f);
          c.fillStyle = "rgba(255,200,115," + (0.75 * f * z) + ")";
          c.beginPath(); c.moveTo(x - s * 0.55, y - s * 0.7); c.quadraticCurveTo(x, y - s, x + s * 0.55, y - s * 0.7); c.lineTo(x + s * 0.4, y + s * 0.7); c.lineTo(x - s * 0.4, y + s * 0.7); c.fill();
        });
      },
      pace: function (c, w, h, t) {
        wash(c, w, h, "40,150,140", 0.08, 0.24);
        for (var i = 0; i < 7; i++) {
          var q = frac(i / 7 + t * 0.045);
          c.strokeStyle = "rgba(180,240,225," + (0.26 * Math.sin(Math.PI * q)) + ")"; c.lineWidth = 2;
          c.beginPath(); c.ellipse(w / 2, h * 0.72, q * w * 0.55, q * h * 0.22, 0, 0, 6.283); c.stroke();
        }
        for (var k = 0; k < 28; k++) sceneGlow(c, w * (sr(k, 1) + 0.04 * Math.sin(t * 0.3 + k)), h * (sr(k, 2) * 0.9 + 0.03 * Math.cos(t * 0.4 + k * 2)), 12, 12, "210,255,160", 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.9 + k * 3)));
      },
      spazio: function (c, w, h, t) {
        wash(c, w, h, "30,15,70", 0.45, 0.2);
        var cx = w / 2, cy = h / 2, R = Math.max(w, h) * 0.6;
        for (var i = 0; i < 260; i++) {
          var q = frac(sr(i, 1) + t * 0.028), a = sr(i, 2) * 6.283, d = q * q * R;
          c.fillStyle = "rgba(220,225,255," + (Math.min(1, q * 2.5) * 0.8) + ")";
          c.beginPath(); c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.4 + q * 1.8, 0, 6.283); c.fill();
        }
        sceneGlow(c, w * 0.3, h * 0.65, w * 0.3, h * 0.25, "160,80,220", 0.28);
        var px = w * 0.8 + Math.sin(t * 0.08) * w * 0.02, py = h * 0.3 + Math.cos(t * 0.1) * h * 0.02, r = h * 0.11;
        var g = c.createRadialGradient(px - r * 0.4, py - r * 0.4, r * 0.1, px, py, r);
        g.addColorStop(0, "rgba(255,190,140,0.85)"); g.addColorStop(1, "rgba(90,40,110,0.75)");
        c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, 6.283); c.fill();
        c.strokeStyle = "rgba(255,220,190,0.45)"; c.lineWidth = 4; c.beginPath(); c.ellipse(px, py, r * 1.8, r * 0.42, -0.3, -0.35, 3.5); c.stroke();
      },
      natura: function (c, w, h, t) {
        wash(c, w, h, "50,110,100", 0.2, 0.05);
        sceneGlow(c, w * 0.7, h * 0.4, h * 0.35, h * 0.35, "255,225,160", 0.4);
        [["70,120,120", 0.66, 0.11, 2], ["35,85,80", 0.75, 0.09, 4], ["12,45,40", 0.86, 0.06, 7]].forEach(function (m, k) {
          c.fillStyle = "rgba(" + m[0] + ",0.6)"; c.beginPath(); c.moveTo(0, h);
          for (var x = 0; x <= w + 20; x += 20) {
            var u = (x + t * m[3]) / w;
            c.lineTo(x, h * m[1] - h * m[2] * (Math.sin(u * 7 + k * 2) * 0.6 + Math.sin(u * 17 + k) * 0.3));
          }
          c.lineTo(w, h); c.fill();
        });
        for (var i = 0; i < 6; i++) sceneGlow(c, (frac(sr(i, 1) + t * 0.008) * 1.4 - 0.2) * w, h * (0.68 + sr(i, 2) * 0.16), w * 0.2, h * 0.05, "200,230,220", 0.16);
        sceneDrift(30, t, w, h, 0.022, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 5 + z * 5, 5 + z * 5, "220,255,150", f * (0.3 + 0.4 * Math.abs(Math.sin(t + i)))); });
      },
      paradiso: function (c, w, h, t) {
        wash(c, w, h, "255,225,160", 0.24, 0.02);
        for (var i = 0; i < 9; i++) {
          var a = (i - 4) * 0.17 + Math.sin(t * 0.2 + i) * 0.04;
          c.fillStyle = "rgba(255,240,200," + (0.05 + 0.035 * Math.sin(t * 0.6 + i * 2)) + ")";
          c.beginPath(); c.moveTo(w / 2, -h * 0.2); c.lineTo(w / 2 + Math.tan(a - 0.045) * h * 1.3, h * 1.1); c.lineTo(w / 2 + Math.tan(a + 0.045) * h * 1.3, h * 1.1); c.fill();
        }
        sceneGlow(c, w / 2, 0, w * 0.35, h * 0.4, "255,245,215", 0.45);
        sceneDrift(20, t, w, h, 0.032, false, function (i, x, y, z, f) {
          var s = 10 + z * 16;
          c.save(); c.translate(x + Math.sin(t * 0.7 + i) * 45 * z, y); c.rotate(Math.cos(t * 0.7 + i) * 0.8);
          c.fillStyle = "rgba(255,252,240," + (0.5 * f * z) + ")"; c.beginPath(); c.ellipse(0, 0, s, s * 0.28, 0, 0, 6.283); c.fill();
          c.strokeStyle = "rgba(255,230,180," + (0.6 * f) + ")"; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 1.2, 0); c.lineTo(s, 0); c.stroke(); c.restore();
        });
      },
      rabbia: function (c, w, h, t) {
        wash(c, w, h, "150,10,10", 0.22, 0.3);
        for (var k = 0; k < 6; k++) {
          c.strokeStyle = "rgba(255," + (50 + k * 18) + ",40," + (0.36 - k * 0.035) + ")"; c.lineWidth = 2;
          var base = h * (k < 3 ? 0.1 + k * 0.07 : 0.76 + (k - 3) * 0.08);
          c.beginPath();
          for (var x = 0; x <= w + 22; x += 22) {
            var y = base + (Math.sin(x * 0.045 + t * 5 + k) * Math.sin(x * 0.013 - t * 2.3 + k * 2)) * h * 0.07;
            if (x) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.stroke();
        }
        sceneDrift(45, t, w, h, 0.3, true, function (i, x, y, z, f) { c.strokeStyle = "rgba(255,130,60," + (0.5 * f * z) + ")"; c.lineWidth = z * 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 24 * z); c.stroke(); });
      },
      paura: function (c, w, h, t) {
        wash(c, w, h, "20,50,40", 0.3, 0.3);
        for (var i = 0; i < 12; i++) sceneGlow(c, w * (0.5 + 0.6 * Math.sin(t * (0.05 + sr(i, 1) * 0.08) + i)), h * (0.55 + sr(i, 2) * 0.5), w * 0.22, h * 0.14, "90,120,110", 0.22);
        for (var k = 0; k < 6; k++) {
          var q = frac(t * 0.07 + sr(k, 3)), side = k % 2 ? 0.04 + sr(k, 4) * 0.18 : 0.78 + sr(k, 4) * 0.18;
          var x = w * side, y = h * (0.12 + sr(k, 5) * 0.7), open = Math.pow(Math.sin(Math.PI * q), 2) * (frac(t * 0.31 + sr(k, 6)) > 0.95 ? 0.2 : 1);
          [-1, 1].forEach(function (s) { sceneGlow(c, x + s * 16, y, 11, 2 + 7 * open, "220,255,190", 0.75 * open); });
        }
      },
      passione: function (c, w, h, t) {
        wash(c, w, h, "130,0,40", 0.24, 0.3);
        for (var k = 0; k < 5; k++) {
          c.fillStyle = "rgba(" + (k % 2 ? "255,50,90" : "190,20,110") + ",0.13)";
          var top = [], x;
          for (x = 0; x <= w + 24; x += 24) top.push(h * (0.2 + k * 0.16) + Math.sin(x / w * 5 + t * (0.5 + k * 0.07) + k * 1.7) * h * 0.11);
          c.beginPath(); top.forEach(function (y, i) { if (i) c.lineTo(i * 24, y); else c.moveTo(0, y); });
          for (var i = top.length - 1; i >= 0; i--) c.lineTo(i * 24, top[i] + h * 0.07 * (1 + Math.sin(i * 0.17 - t * 0.8 + k)));
          c.fill();
        }
      },
      lusso: function (c, w, h, t) {
        wash(c, w, h, "120,85,10", 0.24, 0.14);
        sceneDrift(46, t, w, h, 0.07, false, function (i, x, y, z, f) {
          var r = 5 + z * 10, turn = Math.cos(t * (1 + z) + i);
          c.fillStyle = "rgba(255," + Math.round(180 + 55 * Math.abs(turn)) + ",80," + (0.55 * f * z) + ")";
          c.beginPath(); c.ellipse(x, y, Math.max(1, r * Math.abs(turn)), r, 0, 0, 6.283); c.fill();
        });
        for (var k = 0; k < 18; k++) {
          var a = Math.pow(Math.max(0, Math.sin(t * 1.1 + k * 2.4)), 4), x = sr(k, 1) * w, y = sr(k, 2) * h, s = 16 * a;
          c.strokeStyle = "rgba(255,240,190," + (0.8 * a) + ")"; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke();
        }
      },
      fumo: function (c, w, h, t) {
        wash(c, w, h, "90,60,110", 0.12, 0.22);
        for (var k = 0; k < 4; k++) for (var i = 0; i < 24; i++) {
          var q = frac(i / 24 + t * 0.04 + k * 0.13);
          var x = w * (0.14 + k * 0.24) + Math.sin(q * 7 - t * 0.6 + k * 2) * w * 0.05 * q, r = h * (0.02 + q * 0.11);
          sceneGlow(c, x, h * (1.05 - q * 0.95), r, r, "200,190,220", 0.13 * Math.sin(Math.PI * q));
        }
      },
      messaggi: function (c, w, h, t) {
        wash(c, w, h, "30,100,180", 0.2, 0.08);
        sceneDrift(18, t, w, h, 0.05, true, function (i, x, y, z, f) {
          var bw = 60 + z * 80, bh = bw * 0.48, mine = i % 2;
          c.fillStyle = "rgba(" + (mine ? "70,170,255," : "210,220,240,") + (0.2 * f * z) + ")";
          c.beginPath(); c.ellipse(x, y, bw / 2, bh / 2, 0, 0, 6.283); c.moveTo(x + (mine ? 1 : -1) * bw * 0.3, y + bh * 0.3); c.lineTo(x + (mine ? 1 : -1) * bw * 0.5, y + bh * 0.62); c.lineTo(x + (mine ? 1 : -1) * bw * 0.1, y + bh * 0.46); c.fill();
          for (var d = -1; d <= 1; d++) { c.fillStyle = "rgba(255,255,255," + (f * (0.25 + 0.4 * Math.max(0, Math.sin(t * 4 - d * 1.1 + i)))) + ")"; c.beginPath(); c.arc(x + d * bw * 0.16, y, 2 + z * 2.5, 0, 6.283); c.fill(); }
        });
      },
      forza: function (c, w, h, t) {
        wash(c, w, h, "230,110,20", 0.03, 0.24);
        var pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
        sceneGlow(c, w / 2, h * 1.02, w * (0.34 + pulse * 0.05), h * (0.6 + pulse * 0.08), "255,160,40", 0.45);
        sceneDrift(70, t, w, h, 0.34, true, function (i, x, y, z, f) {
          c.strokeStyle = "rgba(255,210,130," + (0.45 * f * z) + ")"; c.lineWidth = z * 2;
          c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 70 * z); c.stroke();
        });
        for (var i = 0; i < 3; i++) {
          var q = frac(i / 3 + t * 0.18);
          c.strokeStyle = "rgba(255,190,80," + (0.3 * Math.sin(Math.PI * q)) + ")"; c.lineWidth = 3;
          c.beginPath(); c.moveTo(w * 0.2, h * (1.1 - q)); c.lineTo(w / 2, h * (0.9 - q)); c.lineTo(w * 0.8, h * (1.1 - q)); c.stroke();
        }
      },
      casa: function (c, w, h, t) {
        wash(c, w, h, "140,80,35", 0.14, 0.26);
        var x = w * 0.13, y = h * 0.18, s = h * 0.24;
        sceneGlow(c, x + s / 2, y + s / 2, s * 1.7, s * 1.7, "255,190,100", 0.28 + 0.04 * Math.sin(t * 2.3) * Math.sin(t * 3.7));
        c.strokeStyle = "rgba(255,215,150,0.42)"; c.lineWidth = 5; c.strokeRect(x, y, s, s);
        c.lineWidth = 3; c.beginPath(); c.moveTo(x + s / 2, y); c.lineTo(x + s / 2, y + s); c.moveTo(x, y + s / 2); c.lineTo(x + s, y + s / 2); c.stroke();
        for (var i = 0; i < 22; i++) {
          var px = i / 21 * w, py = h * 0.07 + Math.sin(i / 21 * 9.42) * h * 0.035;
          sceneGlow(c, px, py, 18, 18, "255,205,120", 0.4 + 0.35 * Math.sin(t * 1.4 + i * 1.9));
        }
        sceneDrift(30, t, w, h, 0.016, true, function (i, mx, my, z, f) { c.fillStyle = "rgba(255,220,170," + (0.4 * f * z) + ")"; c.beginPath(); c.arc(mx, my, z * 2.2, 0, 6.283); c.fill(); });
      },
      inganno: function (c, w, h, t) {
        wash(c, w, h, "70,20,110", 0.28, 0.14);
        for (var i = 0; i < 16; i++) {
          var x = w * (sr(i, 1) + 0.03 * Math.sin(t * 0.2 + i)), y = h * (sr(i, 2) + 0.03 * Math.cos(t * 0.17 + i)), s = h * (0.05 + sr(i, 3) * 0.13);
          var shine = 0.06 + 0.16 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.3), 3);
          c.save(); c.translate(x, y); c.rotate(t * 0.06 * (i % 2 ? 1 : -1) + i);
          c.fillStyle = "rgba(190,200,255," + shine + ")"; c.strokeStyle = "rgba(225,215,255," + (shine * 2) + ")"; c.lineWidth = 1;
          c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.45, s * 0.2); c.lineTo(-s * 0.2, s * 0.8); c.closePath(); c.fill(); c.stroke(); c.restore();
        }
      },
      gioia: function (c, w, h, t) {
        var cols = ["255,110,110", "255,180,80", "255,235,110", "120,230,150", "100,180,255", "180,130,255"];
        c.lineWidth = h * 0.028;
        for (var i = 0; i < 6; i++) {
          c.strokeStyle = "rgba(" + cols[i] + "," + (0.17 + 0.04 * Math.sin(t * 0.9 - i * 0.6)) + ")";
          c.beginPath(); c.arc(w / 2, h * 1.12, Math.min(w * 0.48, h * 0.95) - i * h * 0.028 + Math.sin(t * 0.5) * 5, 3.1416, 6.2832); c.stroke();
        }
        sceneDrift(36, t, w, h, 0.07, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 7 + z * 16, 7 + z * 16, cols[i % 6], 0.55 * f); });
      }
    };
    /* The background answers the words: it is shoved the same way the old
       line leaves, on a critically damped spring, so it glides back. */
    var push = { x: 0, y: 0, vx: 0, vy: 0 };
    function scenePush(turn) {
      if (reducedMotionQuery.matches || !turn) return;
      var to = String(turn.out.translate).split(" ");
      var x = parseFloat(to[0]) || 0, y = parseFloat(to[1]) || 0, n = Math.hypot(x, y);
      var force = 90 * (0.4 + settings.stageIntensity * 0.6);
      if (n) { push.vx += x / n * force; push.vy += y / n * force; }
      scenes.kickGoal = Math.min(1, scenes.kickGoal + 0.3);
    }
    function pushStep(dt) {
      var om = 2.2, decay = Math.exp(-om * dt);
      ["x", "y"].forEach(function (k) {
        var v = "v" + k, j = (push[v] + om * push[k]) * dt;
        push[v] = (push[v] - om * j) * decay;
        push[k] = (push[k] + j) * decay;
      });
    }
    var sceneCanvas = null, sceneCtx = null;
    function sceneDraw(dt, playing) {
      var canvas = sceneCanvas || (sceneCanvas = $("stageScene"));
      if (!canvas) return;
      if (!canvas._w || (canvas._n = (canvas._n || 0) + 1) > 120) { canvas._n = 0; canvas._w = canvas.clientWidth; canvas._h = canvas.clientHeight; }
      var w = canvas._w, h = canvas._h, res = Math.min(1, 1280 / (w || 1));
      if (canvas.width !== Math.round(w * res) || canvas.height !== Math.round(h * res)) { canvas.width = Math.round(w * res); canvas.height = Math.round(h * res); }
      var c = sceneCtx || (sceneCtx = canvas.getContext("2d"));
      c.setTransform(res, 0, 0, res, 0, 0);
      c.clearRect(0, 0, w, h);
      if (reducedMotionQuery.matches) return;
      if (!settings.stageReactive) scenes.layers.forEach(function (l) { l.goal = 0; }); /* fade out, never clear in one frame */
      /* in pausa rallenta fino a un respiro lento, poi riparte piano */
      scenes.speed += ((playing ? 1 : 0.18) - scenes.speed) * (1 - Math.exp(-dt * 2.5));
      var arc = stage.arc == null ? 0.55 : stage.arc;
      /* ritornello: la scena si accende e accelera; pausa strumentale: si abbassa */
      scenes.lift += ((scenes.chorus ? 1 : scenes.quiet ? -0.6 : 0) - scenes.lift) * (1 - Math.exp(-dt * 1.2));
      scenes.t += dt * scenes.speed * (settings.stageStyle === "calma" ? 0.65 : 0.8 + arc * 0.4) * (1 + scenes.lift * 0.35);
      /* the scene swells when a trail of light reaches the words */
      var soften = 1 - Math.exp(-dt * 7);
      scenes.kickB += (scenes.kickGoal - scenes.kickB) * soften;
      scenes.kick += (scenes.kickB - scenes.kick) * soften;
      scenes.kickGoal *= Math.exp(-dt * 2.6);
      pushStep(dt);
      var layerWrite = 0;
      var fadeK = 1 - Math.exp(-dt * 2.4);
      for (var layerRead = 0; layerRead < scenes.layers.length; layerRead++) { var l = scenes.layers[layerRead];
        /* two stages: the fade starts softly as well as ending softly */
        var k = l.dissolve ? 1 - Math.exp(-dt * 2.4 * l.dissolve) : fadeK;
        l.b = (l.b || 0) + (l.goal - (l.b || 0)) * k;
        l.a += (l.b - l.a) * k;
        if (!l.goal && l.a < 0.01) continue; /* invisible: safe to drop */
        c.save();
        /* a new scene settles in from slightly closer, the old one drifts past */
        /* the zoom has its own easing: tying it to the alpha made it jump
           whenever the strength of the scene changed */
        if (l.z == null) l.z = 0.07;
        l.z += ((l.goal ? 0 : 0.07) - l.z) * (1 - Math.exp(-dt * 1.4));
        /* parallax: the far layer drifts against the camera that moves the
           words; the extra 5% of zoom keeps the edges off screen */
        var zoom = 1.18 + l.z + 0.035 * scenes.kick; /* overscan: camera/push never uncover an edge */
        c.translate(w / 2 - cam.ry * w * 0.0022 + push.x, h / 2 + cam.rx * h * 0.003 - cam.y * 0.6 + push.y);
        c.rotate(-cam.rz * 0.004);
        c.scale(zoom, zoom); c.translate(-w / 2, -h / 2);
        c.globalAlpha = clamp(l.a * (0.55 + settings.stageIntensity * 0.55) * (1 + scenes.lift * 0.3 + scenes.kick * 0.5), 0, 1);
        /* sceneGlow e le forme usano il proprio alfa sopra quello del livello */
        SCENE_DRAW[l.name](c, w, h, scenes.t);
        c.restore();
        scenes.layers[layerWrite++] = l;
      }
      scenes.layers.length = layerWrite;
      if (playing && settings.stageReactive) worldTick(dt);
      plusDepth(c, w, h, scenes.t);
      if (scenes.lift > 0.02 && scenes.layers.length) {
        c.globalAlpha = scenes.lift;
        sceneGlow(c, w / 2, h * 0.5, w * 0.55, h * 0.6, "255,240,220", 0.09 + 0.03 * Math.sin(scenes.t * 1.6));
        sceneMotes(c, scenes.t, w, h);
        c.globalAlpha = 1;
      }
    }
    function sceneMotes(c, t, w, h) {
      sceneDrift(34, t, w, h, 0.09, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 4 + z * 9, 4 + z * 9, "255,225,170", 0.6 * f); });
    }
    function sceneActive() { return scenes.layers.some(function (l) { return l.goal > 0; }); }

    function stageShow(text, spanMs, intro, animateIn) {
      try { return stageShowInner(text, spanMs, intro, animateIn); }
      catch (err) {
        var holder = $("stageText");
        holder.innerHTML = "";
        var plain = document.createElement("div");
        plain.className = "st-line"; /* centred flex line, not an unstyled block at the left */
        plain.style.fontSize = Math.min(innerWidth * 0.07, innerHeight * 0.11) + "px";
        if (window.console) console.warn("stageShow fallback", err);
        plain.textContent = text;
        holder.appendChild(plain);
        stage.line = plain; stage.words = []; stage.span = spanMs; stage.born = displayProgressMs();
        return plain;
      }
    }
    /* The word worth highlighting: one that carries the meaning (it calls up
       an image), otherwise the longest one that is not just grammar. */
    var STOP_WORDS = /^(il|lo|la|le|gli|un|uno|una|di|del|dello|della|dei|degli|delle|da|dal|dalla|nel|nella|nei|nelle|negli|sul|sulla|con|per|tra|fra|che|chi|non|come|quando|mentre|perche|anche|ancora|sempre|questo|questa|quello|quella|sono|sei|siamo|hai|hanno|the|and|but|with|from|into|onto|that|this|these|those|your|their|there|then|than|what|when|where|while|because|through|just|have|has|was|were|will|would|could|should|about|over|under|for|you|are|our|her|his|its|los|las|una|unos|pero|porque|cuando|donde|como|para|esta|este)$/;
    function keyWordIndex(words, mind) {
      var best = 0, top = -1;
      words.forEach(function (w, i) {
        var bare = mindNorm(w).split(" ").pop();
        var score = (STOP_WORDS.test(bare) ? 0 : 100) + (mind && mind.emo[i] ? 40 + mind.emo[i].w : 0) + bare.length;
        if (score > top) { top = score; best = i; }
      });
      return best;
    }

    function dampTurnFrame(frame, k) {
      if (!frame || k >= 1) return Object.assign({}, frame);
      var out = Object.assign({}, frame);
      if (out.translate) out.translate = out.translate.split(" ").map(function (part) {
        var m = /^(-?[\d.]+)(.*)$/.exec(part);
        return m ? (parseFloat(m[1]) * k).toFixed(3).replace(/\.?0+$/, "") + m[2] : part;
      }).join(" ");
      if (out.scale) out.scale = String(1 + (parseFloat(out.scale) - 1) * k);
      if (out.rotate) out.rotate = out.rotate.replace(/(-?[\d.]+)deg/, function (_, n) {
        return (parseFloat(n) * k).toFixed(3).replace(/\.?0+$/, "") + "deg";
      });
      /* A damped turn never carries a mask: clip-path on the container
         clips the hero word, the focus glow and emoji, and its removal
         at the end of the entrance pops them back. */
      return out;
    }
    function dampTurn(turn, k) {
      var out = Object.assign({}, turn);
      out.in = dampTurnFrame(turn.in, k); out.out = dampTurnFrame(turn.out, k);
      if (turn.midIn) out.midIn = dampTurnFrame(turn.midIn, k);
      if (turn.midOut) out.midOut = dampTurnFrame(turn.midOut, k);
      return out;
    }
    /* Reference easing curves, solved so sampled mid-pose turns keep
       exactly the v1.2.0 velocity profile instead of restarting the
       easing at the mid keyframe (the velocity kink that read as a
       scattino halfway through diagonal/orbit/wave turns). */
    function bezierEase(x1, y1, x2, y2) {
      return function (x) {
        var t = x;
        for (var i = 0; i < 6; i++) {
          var u = 1 - t, px = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t - x;
          var dx = 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2);
          if (!dx) break;
          t -= px / dx;
        }
        var v = 1 - t;
        return 3 * v * v * t * y1 + 3 * v * t * t * y2 + t * t * t;
      };
    }
    var turnEaseIn = bezierEase(0.32, 0.72, 0, 1);   /* reference entrance */
    var turnEaseOut = bezierEase(0.4, 0, 0.2, 1);    /* reference exit */
    function parsePose(frame) {
      var parts = String(frame.translate || "0 0 0").split(" ");
      function num(part) {
        var m = /^(-?[\d.]+)(.*)$/.exec(part || "0");
        return m ? { v: parseFloat(m[1]), u: m[2] || "" } : { v: 0, u: "" };
      }
      var x = num(parts[0]), y = num(parts[1]), z = num(parts[2]);
      var rot = /(-?[\d.]+)deg/.exec(frame.rotate || "");
      return { x: x.v, xu: x.u, y: y.v, yu: y.u, z: z.v, zu: z.u,
        s: frame.scale ? parseFloat(frame.scale) : 1, r: rot ? parseFloat(rot[1]) : 0,
        off: frame.offset };
    }
    var POSE_REST = { x: 0, xu: "", y: 0, yu: "", z: 0, zu: "", s: 1, r: 0 };
    /* Catmull-Rom through start/mid/end poses: velocity is continuous
       through the mid pose, no per-segment easing restart. */
    function poseThrough(from, mid, to, p) {
      var pts = [{ p: from, at: 0 }, { p: mid, at: mid.off == null ? 0.5 : mid.off }, { p: to, at: 1 }];
      var i = p <= pts[1].at ? 0 : 1;
      var p1 = pts[i], p2 = pts[i + 1];
      var p0 = pts[Math.max(0, i - 1)], p3 = pts[Math.min(2, i + 2)];
      var span = Math.max(0.0001, p2.at - p1.at), t = clamp((p - p1.at) / span, 0, 1), t2 = t * t, t3 = t2 * t;
      var out = { xu: from.xu || to.xu, yu: from.yu || to.yu, zu: from.zu || to.zu };
      ["x", "y", "z", "s", "r"].forEach(function (key) {
        var m1 = (p2.p[key] - p0.p[key]) * span / Math.max(0.0001, p2.at - p0.at);
        var m2 = (p3.p[key] - p1.p[key]) * span / Math.max(0.0001, p3.at - p1.at);
        out[key] = (2 * t3 - 3 * t2 + 1) * p1.p[key] + (t3 - 2 * t2 + t) * m1 +
          (-2 * t3 + 3 * t2) * p2.p[key] + (t3 - t2) * m2;
      });
      return out;
    }
    function poseFrame(pose) {
      return { translate: pose.x.toFixed(3) + pose.xu + " " + pose.y.toFixed(3) + pose.yu + " " + pose.z.toFixed(3) + pose.zu,
        scale: pose.s.toFixed(4), rotate: "0 0 1 " + pose.r.toFixed(3) + "deg" };
    }
    /* Entrance: exact reference two-frame form (blur 8px -> 0, one
       easing) unless the turn has a mid pose, which is sampled on the
       same reference easing and the same blur envelope. No clip-path
       in the resting frame except for mask turns themselves. */
    function turnEntranceFrames(turn) {
      if (!turn.midIn) {
        var first = Object.assign({ opacity: turn.family === "maschera" ? 0.18 : 0,
          filter: "blur(8px)" }, turn.in);
        var rest = { opacity: 1, filter: "blur(0px)", translate: "0 0 0", scale: "1", rotate: "0 0 1 0deg" };
        return [first, rest];
      }
      var from = parsePose(turn.in), mid = parsePose(turn.midIn), frames = [];
      for (var i = 0; i <= 24; i++) {
        var u = i / 24, pr = turnEaseIn(u);
        var f = poseFrame(poseThrough(from, mid, POSE_REST, pr));
        f.opacity = pr;
        f.filter = "blur(" + (8 * (1 - pr)).toFixed(3) + "px)";
        f.offset = u;
        frames.push(f);
      }
      return frames;
    }
    /* Exit: exact reference form (opacity gone by 60%, blur 8px at the
       end, replace composite so alive/holds do not sum into the exit
       and drag the detached hero word with them). Mid-pose exits are
       sampled on the same reference easing/fade/blur envelope. */
    function turnExitFrames(turn, seenNow) {
      if (!turn.midOut)
        return [{ opacity: seenNow, offset: 0 }, { opacity: 0, offset: 0.6 }, Object.assign({ opacity: 0, filter: "blur(8px)" }, turn.out)];
      var mid = parsePose(turn.midOut), to = parsePose(turn.out), frames = [];
      for (var i = 0; i <= 24; i++) {
        var u = i / 24, pr = turnEaseOut(u);
        var f = poseFrame(poseThrough(POSE_REST, mid, to, pr));
        f.opacity = seenNow * (1 - clamp(pr / 0.6, 0, 1));
        f.filter = "blur(" + (8 * pr).toFixed(3) + "px)";
        f.offset = u;
        frames.push(f);
      }
      return frames;
    }
    function stageShowInner(text, spanMs, intro, animateIn) {
      var holder = $("stageText");
      var gen = stage.gen = (stage.gen || 0) + 1; var bornBefore = stage.lineBornAt || performance.now();
      /* Reference v1.2.0: the detached hero word and the focus boxes
         freeze exactly where they are and leave with their line. The
         leaving-flag decay never ran (nothing read it): heroStep kept
         following the new line's clock, snapped h.t back to ~0 and
         cleared the word's transform mid-exit, and focusStep kept
         scaling/blurring/glowing boxes on the leaving line. */
      heroDrop();
      var old = stage.el;
      var withArt = !!(intro && text);
      var oldIntro = !!(old && (old.classList.contains("st-intro") || stage.introLine === old));
      /* very short lines can leave two still on their way out: the oldest one
         finishes its fade quickly instead of blinking off */
      Array.prototype.forEach.call(holder.children, function (node, i) {
        if (node === old || node._leaving) return;
        node._leaving = true;
        var quick = node.animate([{ opacity: 0 }], { duration: 220, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
        quick.onfinish = function () { node.remove(); };
      });
      /* Excess leaving lines fade to invisible before DOM cleanup. */
      Array.prototype.forEach.call(holder.children, function (node, i) {
        if (i < holder.children.length - 4 && !node._leaving) {
          node._leaving = true;
          var quickOut = node.animate([{ opacity: 0 }], { duration: 220, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
          quickOut.onfinish = function () { node.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); node.remove(); };
        }
      });
      if (old) lightTrailClear(); /* background line closes elegantly into the next phrase */
      stage.lineSpan = spanMs; stage.evolvedKey = null;
      /* Reference timing: the turn is chosen and the old line starts
         leaving before the new one is built, so it is already a ghost
         while construction runs. Deferring the exit until after the
         build froze the old phrase at full opacity, then aligned every
         WAAPI startTime to the build end: the entrance (newly pushed
         into stage.anims) was then rate-corrected by the song-clock
         loop while the exit was not, desyncing the pair in steps. */
      var turn = nextTurn();
      /* Tall stacked posters get a gentle turn: a dive or side glide
         magnifies any off-centre composition past the edges. */
      if (old && (old.classList.contains("st-stack") ||
          old.dataset.regia === "manifesto"))
        turn = { name: "poster-morbido", family: "incrocio",
          out: { translate: "0 -10% 0", scale: "0.94" },
          in: { translate: "0 10% 0", scale: "1.02" } };
      /* Leaving the title: a short settle down and shrink, never a long
         climb through the incoming lyric. */
      if (oldIntro) turn = { name: "titolo", family: "incrocio",
        out: { translate: "0 -6% 0", scale: "0.92" },
        in: { translate: "0 18% 0", scale: "0.96" } };
      var turnMs = Math.min(1500, Math.max(900, spanMs * 0.55)), turnEase = "cubic-bezier(0.32, 0.72, 0, 1)"; /* reference v1.2.0 turn, duration cap included */
      var prevTurnMs = stage.turnMs || turnMs; /* outgoing entrance age uses ITS turn, not the new one */
      stage.turnMs = turnMs;
      if (old && oldIntro) {
        old.style.zIndex = "1"; /* the incoming line always crosses above */
        old._leaving = true;
        /* Transform leaves as composite:"add" so alive/holds motion is not
           cancelled in one frame; opacity/blur fade separately, and the
           title is a ghost before the lyric is readable. */
        var seenNow = turnEaseIn(clamp(Math.max(0, performance.now() - bornBefore) / Math.max(1, prevTurnMs), 0, 1)); /* no forced style flush in transition frame */
        if (!isFinite(seenNow)) seenNow = 1;
        /* One replace exit, as in the reference: split add-transform +
           opacity let alive keep wobbling under the fade. */
        var gone = old.animate(reducedMotionQuery.matches ? [{ opacity: 0 }]
          : [{ opacity: seenNow, filter: "blur(0px)", translate: "0 0 0", scale: "1", rotate: "0 0 1 0deg" },
             { opacity: 0, filter: "blur(8px)", offset: 0.38 },
             Object.assign({ opacity: 0, filter: "blur(8px)" }, turn.out)],
          { duration: turnMs * 0.95, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
        gone.onfinish = function () { old.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); old.remove(); };
      } else if (old) {
        old.style.zIndex = "1";
        old._leaving = true;
        var seenExit = turnEaseIn(clamp(Math.max(0, performance.now() - bornBefore) / Math.max(1, prevTurnMs), 0, 1));
        if (!isFinite(seenExit)) seenExit = 1;
        var exitDamp = /^(gigante|fondo|colonna|prospettiva)$/.test(old.dataset.regia || "") ? 0.28 : old.dataset.regia === "manifesto" || old.classList.contains("st-stack") ? 0.5 : 0.6;
        var exit = reducedMotionQuery.matches ? [{ opacity: 0 }] : turnExitFrames(dampTurn(turn, exitDamp), seenExit);
        var gone2 = old.animate(exit, { duration: turnMs * 0.95, easing: turn.midOut ? "linear" : "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }); /* sampled frames already carry reference easing */
        gone2.onfinish = function () { old.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); old.remove(); };
      }
      stage.el = null; stage.lineBornAt = performance.now();
      stage.anims = [];
      if (!text) return;

      var words0 = text.trim().split(/\s+/);
      var energy = clamp((words0.length / Math.max(spanMs / 1000, 0.6)) / 3.2, 0, 1);
      var chorusKey = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").trim();
      stage.chorusFx = stage.chorusFx || {};
      var isChorus = settings.stageChorus && chorusKey.length > 8 && !!stage.chorusFx[chorusKey];
      var mind = settings.stageReactive && !/^[•\s]*$/.test(text) ? mindRead(text, stage.index) : null;
      var semantic = mind && mind.fx.length ? { fx: mind.fx, bg: null } : null;
      scenes.chorus = !!isChorus;
      scenes.quiet = /^[•\s]*$/.test(text);
      if (settings.stageReactive) { var sceneName = plusScene(mind); sceneSet(sceneName, mind && sceneName === mind.scene ? mind.strength : 1); }
      else sceneSet(null);
      var regia = plusPickRegia(text, spanMs, withArt);
      if (isChorus) plusEdge((stage.arc || 0) > 0.6);
      if (regia) {
        var special = plusBuild(regia, text, spanMs, holder, mind);
        special.style.zIndex = "2";
        stage.el = special; stage.text = text;
        stage.settled = 0;
        /* Centred single-word regie enter almost in place: a full turn
           (side glide, dive, 42% rise) dragged the composition away
           from the centre its own maths had solved, and a full alive
           drift on an inflated font moved it further. Gentle entrance,
           calm alive: the sung word stays on the optical centre. */
        var centredRegia = /^(gigante|fondo|colonna|prospettiva)$/.test(regia);
        var regiaTurn = dampTurn(turn, centredRegia ? 0.28 : regia === "manifesto" ? 0.5 : 0.6);
        /* Entrance stays out of stage.anims, as in the reference: the
           song-clock loop must not rate-correct it in steps. */
        if (!reducedMotionQuery.matches) special.animate(turnEntranceFrames(regiaTurn),
          { duration: turnMs, easing: regiaTurn.midIn ? "linear" : turnEase, fill: "backwards" });
        if (centredRegia) stageAlive(special, [], { amp: 0.15, side: 1, dur: 11000 });
        else stageAlive(special, []);
        scenePush(turn);
        nextStageBg();
        stage.since = 0; stage.lineBornAt = performance.now();
        stageBurst("polvere", 0.3);
        return;
      }
      var name = isChorus ? stage.chorusFx[chorusKey]
        : plusPickFx(semantic ? semantic.fx : /[!?]$/.test(text.trim()) ? ["impatto","manifesto","ondaurto","battito"] : null);
      if (settings.stageChorus && chorusKey.length > 8 && !stage.chorusFx[chorusKey]) stage.chorusFx[chorusKey] = name;
      if (name === "copertina" && !S.coverUrl) name = stageDraw(energy);
      if (S.coverUrl && stage.coverVar !== S.coverUrl) { /* rewriting it restyles every word on stage */
        stage.coverVar = S.coverUrl;
        $("stageText").style.setProperty("--stage-cover", 'url("' + S.coverUrl + '")');
      }
      var fx = STAGE_FX[name];
      var line = document.createElement("div");
      line.className = "st-line " + (fx.cls || "") + (isChorus ? " st-chorus" : "");
      line.dataset.fx = name;
      var words = text.trim().split(/\s+/);
      var longest = keyWordIndex(words, mind);
      if (fx.cls === "st-stack" && words.length > 6) line.className = "st-line";
      var offsets = [], at = 0, themes = [];
      var calmIn = reducedMotionQuery.matches;
      stage.heroPlan = null;
      stage.sinceHero = (stage.sinceHero || 0) + 1;
      stage.heroGap = stage.heroGap || 3;
      var plan = null;
      /* About one line in three is followed word by word instead. */
      stage.sinceFocus = (stage.sinceFocus || 0) + 1;
      var focusing = !calmIn && !withArt && words.length > 1 && spanMs >= 2000 && stage.sinceFocus >= 3;
      if (focusing) stage.sinceFocus = 0;
      if (!focusing && !calmIn && !withArt && words.length > 1 && words[longest].length >= 4 && !STOP_WORDS.test(mindNorm(words[longest])) && stage.sinceHero >= stage.heroGap && spanMs >= 2200) {
        /* The lyrics only time whole lines: the word's moment is estimated
           from the syllables before it. */
        var weights = words.map(sungWeight);
        var total_w = weights.reduce(function (a, b) { return a + b; }, 0);
        var singing = Math.min(spanMs * 0.92, Math.max(1200, total_w * 330));
        var onset = weights.slice(0, longest).reduce(function (a, b) { return a + b; }, 0) / total_w * singing;
        var from = Math.max(0, onset - 600);
        var peak = Math.max(onset + 100, from + 500);
        var hold = clamp(weights[longest] / total_w * singing, 350, 1400);
        var fall = Math.min(800, spanMs - 150 - peak - hold);
        if (fall < 500) { hold = Math.max(150, hold - (500 - fall)); fall = Math.min(500, spanMs - 150 - peak - hold); }
        if (fall >= 450) plan = { from: from, peak: peak, hold: hold, fall: fall, onset: onset };
      }
      words.forEach(function (w, i) {
        var word = document.createElement("span");
        word.className = "st-word" + (plan && i === longest ? " st-hot" : "");
        Array.from(w).forEach(function (c) {
          var ch = document.createElement("span");
          ch.className = "st-ch";
          ch.textContent = c;
          word.appendChild(ch);
        });
        var theme = !settings.stageEmoji ? null
          : mind ? (mind.emo[i] ? { icons: [mind.emo[i].icon], move: mind.emo[i].move } : null)
          : !settings.stageReactive && themes.length < 3 ? stageTheme(w, text) : null;
        if (theme && themes.indexOf(theme) < 0) {
          themes.push(theme);
          var emo = document.createElement("span");
          emo.className = "st-ch st-emo";
          emo.appendChild(emojiInline(theme.icons[0]));
          emo.dataset.move = theme.move;
          emo.style.setProperty("--pop", (250 + i * 120) + "ms");
          word.appendChild(emo);
        }
        if (plan && i === longest) {
          var lift = document.createElement("span");
          lift.className = "st-lift";
          lift.appendChild(word);
          line.appendChild(lift);
          plan.word = lift;
        } else line.appendChild(word);
        offsets.push(at);
        at += w.length + 1;
      });
      if (withArt) {
        line.classList.add("st-intro");
        /* Singer under the title in the same composition, as a subtitle
           proportional to the fitted title. It is not a .st-word, so
           hero/focus/letter effects never touch it, and it leaves with
           the title line. The bottom caption stays the next lyric. */
        var introArtists = (S.playback && S.playback.artists || []).join(", ");
        if (introArtists) {
          var artistEl = document.createElement("div");
          artistEl.className = "st-intro-artist";
          artistEl.textContent = introArtists;
          line.appendChild(artistEl);
        }
      }
      line.style.zIndex = "2";
      holder.appendChild(line);
      stage.el = line; stage.text = text;
      if (withArt) stage.introLine = line;
      else if (stage.introLine === old) stage.introLine = null;
      /* Fit BEFORE creating the entrance animations: fitting afterwards
         burned the first frames of the turn, so the phrase jumped
         straight to near its resting place and then settled. */
      stageFit(line, withArt);
      if (plan && !calmIn) heroPrepareRaster(plan, line);
      if (!reducedMotionQuery.matches && animateIn === false) {
        /* Title shown again without its entrance (seek back, same song):
           a plain melt, never the entrance animation a second time. */
        line.animate([{ opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)" }],
          { duration: 650, easing: turnEase, fill: "backwards" });
      } else if (!reducedMotionQuery.matches && withArt) {
        line.animate([{ opacity: 0, filter: "blur(6px)", translate: "0 3% 0", scale: "0.99" },
          { opacity: 1, filter: "blur(0px)", translate: "0 0 0", scale: "1", rotate: "0 0 1 0deg" }],
          { duration: turnMs, easing: turnEase, fill: "backwards" }); /* single replace entrance, reference form */
      } else if (!reducedMotionQuery.matches) {
        /* One entrance carries turn, opacity and blur, out of
           stage.anims as in the reference. When the hero word detaches
           or the focus glow runs during the entrance, the gesture is
           damped hard and any mask dropped, so the container never
           drags/clips/blurs the detached word or its drop-shadow glow
           beyond the reference blur. Long/fast lines damp too. */
        var heroSoon = !!(plan && plan.from < turnMs);
        var lineTurn = heroSoon || focusing ? dampTurn(turn, 0.3)
          : words.length >= 11 || spanMs < 1900 ? dampTurn(turn, 0.5) : turn;
        line.animate(turnEntranceFrames(lineTurn),
          { duration: turnMs, easing: lineTurn.midIn ? "linear" : turnEase, fill: "backwards" });
      }

      var sing = Math.min(spanMs * 0.35, Math.max(500, text.length * 35));
      var counter = 0;
      var wordEls = Array.from(line.querySelectorAll(".st-word"));
      var longPlain = !withArt && words.length >= 7 && text.length >= 42;
      if (longPlain && wordEls[longest] && !wordEls[longest].classList.contains("st-hot"))
        wordEls[longest].classList.add("st-hot");
      if ((plan || longPlain) && wordEls[longest])
        hotArrival(wordEls[longest], plan ? plan.onset : plusTiming(words, spanMs)[longest].from, line);

      var alive = alivePreset();
      /* Song movement: chorus / high-energy lines breathe and travel
         more; quiet lines stay calm. Smooth amplitude only, same loops. */
      alive.amp *= isChorus ? 1.55 : energy > 0.72 ? 1.35 : energy < 0.3 ? 0.72 : 1;
      alive.dur /= isChorus ? 1.35 : energy > 0.72 ? 1.2 : 1;
      /* Mask letter delays, staggered across the line. */
      var units_n = fx.unit === "ch" ? line.querySelectorAll(".st-ch").length : wordEls.length; /* reference: emoji counts as a unit */
      var total = (fx.cascade ? Math.min(fx.cascade * wordEls.length, spanMs * 0.45) : sing) + units_n * (fx.stagger || 0) + fx.dur * 1.4;
      var squeeze = Math.min(1, Math.max(350, spanMs * 0.6) / total);
      var settled = 0;
      wordEls.forEach(function (word, i) {
        var delay = fx.cascade ? i * Math.min(fx.cascade, spanMs * 0.45 / wordEls.length) : offsets[i] / Math.max(at, 1) * sing;
        /* Reference v1.2.0: emoji is a normal unit, same entrance,
             delay, stagger, wave and loop as the letters around it.
             Excluding it desynced its pop clock from the word. */
        var units = fx.unit === "ch" && !calmIn ? Array.from(word.children) : [word];
        units.forEach(function (el, k) {
          var d = (delay + k * (fx.stagger || 0)) * squeeze;
          var dur = (calmIn ? 300 : fx.dur * 1.4) * squeeze;
          settled = Math.max(settled, d + dur);
          var from = calmIn ? { opacity: 0 } : gentle(fx.from(fx.unit === "ch" ? counter : i));
          /* v1.2.0/finale geometry: keep authored letter blur
             (iperspazio blur(8px)); gentle() still caps it at 12px. */
          /* Emoji stays out of the WAAPI entrance/wave/loop entirely:
             script animations composite above CSS pop/float/burst and
             masked them until they ended, then revealed the CSS phase
             in one settling frame. Its pop is timed to its own slot. */
          var isEmo = el.classList.contains("st-emo");
          if (isEmo) {
            el.style.setProperty("--pop", Math.round(d) + "ms");
            el.style.setProperty("--float-delay", Math.round(d + 720) + "ms");
          }
          var frames = [].concat(from, Object.assign({ opacity: 1, offset: 1, transform: "none", translate: "0 0", scale: "1", rotate: "0deg", filter: "blur(0px)" }, calmIn ? {} : fx.to));
          if (!isEmo) stage.anims.push(el.animate(frames,
            { duration: dur, delay: d, easing: fx.ease || OUT, fill: "backwards" }));
          if (fx.wave && !isEmo && !calmIn && !withArt) {
            var waveAt = d + dur + counter * 20;
            var waveOpts = { duration: 1600, delay: waveAt, iterations: Infinity };
            stage.anims.push(el.animate(soft([{ translate: "0 0" }, { translate: "0 -0.14em" }, { translate: "0 0" }]), waveOpts));
          }
          if (fx.loop && !isEmo && !calmIn && !withArt) {
            var targets = fx.unit === "word" && name === "alternanza" ? Array.from(el.children).filter(function (c) { return !c.classList.contains("st-emo"); }) : [el];
            var spec = fx.loop(counter, i, wordEls.length);
            var loopAt = d + dur + (spec[1].delay || 0);
            var opts = Object.assign({ iterations: Infinity }, spec[1], { delay: loopAt });
            delete opts.easing;
            targets.forEach(function (target) { stage.anims.push(target.animate(soft(spec[0]), opts)); });
          }
          counter++;
        });
      });
      stage.settled = settled;
      if (!withArt) {
        var echoDelays = wordEls.map(function (w, i) {
          return (fx.cascade ? i * Math.min(fx.cascade, spanMs * 0.45 / wordEls.length) : offsets[i] / Math.max(at, 1) * sing) * squeeze;
        });
        stageEcho(line, wordEls, echoDelays, withArt);
      }
      if (plan) {
        stage.heroPlan = plan;
        stage.sinceHero = 0;
        stage.heroGap = 3 + Math.floor(Math.random() * 3);
      }
      /* Long lines keep moving: a new gesture every few seconds. */
      var holdFrom = plan ? Math.max(settled, plan.peak + plan.hold + plan.fall + 900) : settled;
      if (focusing) {
        focusStart(wordEls, words, spanMs);
        holdFrom = Math.max(settled, stage.focus.end + 250);
      }
      /* The title gets no holds. Holds/alive are created after the first
         paint; their delays are long, so two frames change nothing
         visually and keep the entrance frame light. */
      if (!calmIn && !withArt && spanMs - holdFrom > 1600) stageHolds(line, holdFrom, spanMs, !!fx.loop);
      if (withArt) stageAlive(line, [], { amp: 0.05, side: 1, dur: 14000 });
      else stageAlive(line, wordEls, alive);
      nextStageBg();
      stage.since = 0;
      if (old && turn.out.translate !== "0 0 0") stageLift();
      scenePush(turn);
      if (sceneActive()) stageBurst("polvere", 0.3);
      else {
        stageBurst();
        var primaryBg = STAGE_BG[stage.fx];
        if (BG_SECONDARY[primaryBg]) stageBurst(BG_SECONDARY[primaryBg], 0.22);
        else if ((stage.arc || 0) > 0.72) stageBurst("nebulosa", 0.7);
      }
      stageWordBurst(line, wordEls, longest, semantic);
      if (!withArt) lightTrailStart(line, wordEls, words, spanMs);
      if (isChorus && !reducedMotionQuery.matches) {
        stage.chorusSeen = stage.chorusSeen || {};
        var seen = stage.chorusSeen[chorusKey] = (stage.chorusSeen[chorusKey] || 0) + 1;
        var sad = /addio|solo|sola|vuoto|mai|piango|lacrime|perso|broken|alone|empty|goodbye|tears/.test(chorusKey);
        var charged = !sad && (/[!?]$/.test(text.trim()) || energy > 0.55 || (stage.arc || 0) > 0.72);
        if (sad) {
          line.classList.add("st-triste");
          if (!sceneActive()) { stage.fx = STAGE_BG.indexOf("pioggialuce"); stageBurst(); }
          line.animate([{ translate: "0 0" }, { translate: "0 0.05em" }, { translate: "0 0" }], { duration: 3400, easing: "ease-in-out", composite: "add" });
        } else if (charged) {
          stagePulse();
          if (!sceneActive()) { stage.fx = STAGE_BG.indexOf(seen % 2 ? "coriandoli" : "scintille"); stageBurst(); }
          line.animate([{ scale: "1" }, { scale: (1.04 + Math.min(seen, 4) * 0.012).toFixed(3) }, { scale: "1" }], { duration: 1500, easing: "ease-in-out", composite: "add" });
        } else {
          stagePulse();
          line.animate([{ scale: "1" }, { scale: "1.045" }, { scale: "1" }], { duration: 1600, easing: "ease-in-out", composite: "add" });
        }
      }
      if (settings.stageEmoji) {
        if (!settings.stageReactive) themes.forEach(stageEmojiRain);
        else if (mind && mind.rain && (stage.rainScene !== mind.scene || stage.index - stage.rainAt > 3 || stage.index < stage.rainAt)) {
          stage.rainScene = mind.scene; stage.rainAt = stage.index;
          stageEmojiRain(mind.rain);
        }
      }
    }

    var stageLyricsMeta = { uri: null, lines: null, hasSynced: false, sungPrefix: [], firstSungMs: null };
    function ensureStageLyricsMeta(lines, uri) {
      if (stageLyricsMeta.lines === lines && stageLyricsMeta.uri === uri) return;
      var hasSynced = false, hasSung = false, prefix = new Array(lines.length), firstSungMs = null;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i];
        if (line && line.t != null) hasSynced = true;
        if (line && line.t != null && line.text) { hasSung = true; if (firstSungMs == null) firstSungMs = line.t * 1000; }
        prefix[i] = hasSung;
      }
      stageLyricsMeta.firstSungMs = firstSungMs;
      stageLyricsMeta.uri = uri;
      stageLyricsMeta.lines = lines;
      stageLyricsMeta.hasSynced = hasSynced;
      stageLyricsMeta.sungPrefix = prefix;
    }
    function stageUpdate(progressMs, index) {
      if (settings.layout !== "stage" || appEl.classList.contains("is-idle")) return;
      var lines = S.lyrics.lines;
      ensureStageLyricsMeta(lines, S.lyrics.trackUri);
      if (stage.uri === S.lyrics.trackUri && index === stage.index - 1 && lines[stage.index] &&
          lines[stage.index].t * 1000 - progressMs < 700) index = stage.index;
      stage.uri = S.lyrics.trackUri;
      stage.index = index;
      var line = index >= 0 ? lines[index] : null;
      var next = lines[index + 1];
      var synced = stageLyricsMeta.hasSynced;
      var title = (S.playback && S.playback.trackName) || "";
      var text, start = 0, span = 6000, caption = "";
      if (line && line.text) {
        text = line.text;
        start = line.t * 1000;
        span = next && next.t != null ? (next.t - line.t) * 1000 : 6000;
        caption = next && next.text ? next.text : "";
      } else if (synced) {
        /* No title intro: a clean living wait, then straight to the lyric. */
        text = "• • •";
        start = line ? line.t * 1000 : 0;
        span = next ? next.t * 1000 - start : 6000;
        caption = next && next.text ? next.text : "";
      } else {
        text = "• • •";
        caption = S.lyrics.status === "loading" ? "" : "Testo sincronizzato non disponibile";
      }
      /* Cover + title intro, once per track: it starts as soon as a
         new URI is confirmed, without waiting for LRCLIB. While the
         lyrics are still loading the intro is provisional; when they
         arrive the same on-screen intro is only given its real end,
         never rebuilt or replayed:
         - already singing: about 3.0 s from first sight;
         - instrumental intro: cover and title stay until about
           1.1 s before the first sung line, however long it is;
         - no synced line: about 3.0 s, then the clean wait;
         - seek back, layout change, pause/resume and late lyrics
           never replay it for the same URI. */
      var trackUri = (S.playback && S.playback.trackUri) || S.lyrics.trackUri || "";
      if (trackUri && stage.introUri !== trackUri) {
        stage.introUri = trackUri;
        stage.intro = null; stage.introDecided = false;
        stage.chorusFx = {}; stage.chorusSeen = {}; /* chorus motif is per song */
      }
      if (trackUri && title && effectivePlaying()) {
        var lyricsReady = S.lyrics.trackUri === trackUri && S.lyrics.status !== "loading";
        var firstSung = lyricsReady ? stageLyricsMeta.firstSungMs : null;
        if (!stage.introDecided && !stage.intro) {
          if (line && line.text) {
            stage.intro = { uri: trackUri, from: progressMs, until: progressMs + 3000 };
            stage.introDecided = true;
          } else if (lyricsReady) {
            var readyUntil = firstSung != null && firstSung > progressMs + 1100
              ? firstSung - 1100
              : firstSung != null && firstSung > progressMs
                ? Math.max(progressMs + 650, firstSung - 250)
                : progressMs + 3000;
            stage.intro = { uri: trackUri, from: progressMs, until: readyUntil };
            stage.introDecided = true;
          } else {
            /* Provisional hold: long enough for a slow lyrics answer
               at a track change, shorter when joining mid-track. */
            stage.intro = { uri: trackUri, from: progressMs,
              until: progressMs + (progressMs < 2000 ? 12000 : 6000),
              provisional: true };
          }
        } else if (stage.intro && stage.intro.provisional && lyricsReady) {
          if (firstSung != null && firstSung > progressMs + 1100 && !(line && line.text))
            stage.intro.until = firstSung - 1100;
          else if (firstSung != null && firstSung > progressMs && !(line && line.text))
            stage.intro.until = Math.max(progressMs + 650, firstSung - 250);
          else
            stage.intro.until = clamp(stage.intro.from + 3000, progressMs + 650, progressMs + 3000);
          stage.intro.provisional = false;
          stage.introDecided = true;
        }
      }
      if (stage.intro && progressMs >= stage.intro.until) stage.introDecided = true;
      var showArt = !!(stage.intro && stage.intro.uri === trackUri &&
        progressMs < stage.intro.until);
      if (stage.intro && !showArt) stage.intro = null;
      if (showArt) {
        text = title;
        /* Caption keeps the reference meaning (next lyric); the singer
           is rendered under the title by stageShowInner. */
        start = stage.intro.from;
        span = stage.intro.until - stage.intro.from;
      }
      var key = showArt ? trackUri + "|intro|" + title + "|" + (S.playback && S.playback.artists || []).join(", ")
        : (S.lyrics.trackUri || "") + "|" + index + "|" + text;
      var size = $("stageText").clientWidth + "x" + $("stageText").clientHeight;
      var art = $("stageArt");
      if (showArt && S.coverUrl && art.getAttribute("src") !== S.coverUrl) art.src = S.coverUrl;
      if (art.classList.contains("on") !== showArt) art.classList.toggle("on", showArt);
      /* Only refit in place when the title itself stays: when the lyric is
         about to replace it, the exit animation owns the title, so no
         transform transition or font jump fights the crossing. */
      if (stage.el && !showArt && stage.el.classList.contains("st-intro") && key === stage.key) {
        stage.el.classList.remove("st-intro"); stageFit(stage.el, false);
      }
      if (key !== stage.key && $("stageText").clientWidth) {
        stage.key = key;
        stage.arc = stageArcValue(index);
        stage.bpm = settings.stageBeat ? stageTempoBpm() : 0;
        stage.startMs = start;
        stage.size = size;
        var introAnimate = !showArt || stage.introShownUri !== trackUri;
        if (showArt) stage.introShownUri = trackUri;
        stageShow(text, span, showArt, introAnimate);
        var capEl = $("stageCaption");
        if (capEl.textContent !== caption) {
          var hadCap = !!capEl.textContent;
          if (hadCap && !caption && !reducedMotionQuery.matches) {
            if (!capEl._out) {
              capEl._out = capEl.animate([{ opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(6px)", translate: "0 -6px" }],
                { duration: 550, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" });
              capEl._out.onfinish = function () { capEl._out = null; if (!capEl.dataset.next) capEl.textContent = ""; };
            }
            capEl.dataset.next = "";
          } else {
            if (capEl._out) { capEl._out.cancel(); capEl._out = null; }
            capEl.dataset.next = caption;
            capEl.textContent = caption;
          }
          /* caption melts instead of swapping in one frame */
          if (hadCap && caption && !reducedMotionQuery.matches)
            capEl.animate([{ opacity: 0, filter: "blur(6px)", translate: "0 6px" },
              { opacity: 1, filter: "blur(0px)", translate: "0 0" }],
              { duration: 750, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
        }
      } else if (size !== stage.size && stage.el && $("stageText").clientWidth) {
        /* Centred regie bake their geometry (inflated page, margin-
           centred words) at build: refitting would reset font sizes
           under live animations and throw the centre away. */
        stage.size = size;
        if (!/^(gigante|fondo|colonna|prospettiva)$/.test(stage.el.dataset.regia || ""))
          stageFit(stage.el, stage.el.classList.contains("st-intro"));
      }
      /* Keep the animations on the song's clock. */
      var t = Math.max(0, progressMs - stage.startMs), playing = effectivePlaying();
      if (!playing) t = Math.max(t, stage.settled || 0);
      stage.anims.forEach(function (a) {
        if (a._end == null) a._end = a.effect.getComputedTiming().endTime;
        if (a._done) { if (t >= a._end - 40) return; a._done = false; } /* seek back revives it */
        if (playing && a.playState === "finished" && t >= a._end) { a._done = true; return; }
        var off = t - (a.currentTime || 0);
        if (Math.abs(off) > 1500 || !playing) a.currentTime = t;
        else if (a.playState === "running") {
          var rate = Math.round((Math.abs(off) < 40 ? 1 : 1 + clamp(off / 4000, -0.08, 0.08)) * 200) / 200;
          if (a._rate !== rate) {
            a._rate = rate;
            if (a.updatePlaybackRate) a.updatePlaybackRate(rate); else a.playbackRate = rate;
          }
        }
        if (playing && a.playState === "paused") {
          if (a.currentTime >= a._end) a.finish(); else a.play();
        }
        else if (!playing && a.playState === "running") a.pause();
      });
      if (stage.heroPlan && t >= stage.heroPlan.from && playing) {
        if (stage.heroPlan.word.isConnected) heroStart(stage.heroPlan);
        stage.heroPlan = null;
      }
      if (!stage.raf) stage.raf = requestAnimationFrame(stageFxFrame);
    }

    function stagePulse() {
      var c = $("stageFx"), w = c.clientWidth, h = c.clientHeight;
      for (var i = 0; i < 3; i++) stage.parts.push({ kind: "urto", age: -i * 0.14, life: 1.3, x: w / 2, y: h / 2, vx: 0, vy: 0, r: h * 0.12 });
      for (var k = 0; k < 26; k++) {
        var a = k / 26 * 6.283, v = rnd(260, 620);
        stage.parts.push({ kind: "scintille", age: 0, life: rnd(0.8, 1.4), x: w / 2 + Math.cos(a) * w * 0.16, y: h / 2 + Math.sin(a) * h * 0.1,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55, r: rnd(1.5, 3.5) });
      }
    }
    function stageLift() {
      if (reducedMotionQuery.matches) return;
      var c = $("stageFx"), w = c.clientWidth, h = c.clientHeight;
      for (var i = 0; i < 18; i++) stage.parts.push({ kind: "slancio", age: -rnd(0, 0.25), life: rnd(0.8, 1.3), x: rnd(w * 0.05, w * 0.95), y: rnd(h * 0.6, h * 1.05),
        vx: 0, vy: -rnd(h * 0.6, h * 1.3), r: rnd(1, 2.5) });
    }

    /* Background particles; the style rotates with every line. */
    function stageBurst(kindOverride, scale) {
      if (reducedMotionQuery.matches) return;
      var kind = kindOverride || STAGE_BG[stage.fx], canvas = $("stageFx");
      var w = canvas.clientWidth, h = canvas.clientHeight;
      var count = { polvere: 70, stelle: 110, bolle: 28, scintille: 90, anelli: 5, onde: 4, meteore: 14, coriandoli: 70, bokeh: 16, tunnel: 7, aurora: 4, costellazioni: 45, raggi: 9, griglia: 1, spirale: 90, solidi: 9, neve: 110, vortice: 120, equalizzatore: 40, laser: 7, bagliori: 24, scie: 45, cerchi: 14, pioggialuce: 90, lucciolebg: 55, ondeconcentriche: 6, campo: 130, fiamme: 60, foglie: 42, fulmini: 5, cuori: 26, mareggiata: 5, tramonto: 4, nebulosa: 7, magnetico: 26, radio: 5, prisma: 18 }[kind];
      count = Math.round(count * (scale || 1) * (0.35 + settings.stageIntensity * 1.15) * (0.45 + (stage.arc == null ? 0.55 : stage.arc)) * (settings.stageStyle === "calma" ? 0.55 : settings.stageStyle === "concerto" ? 1.35 : 1) * quality.q);
      count = Math.min(count, Math.round(64 * quality.q)); /* tetto per singola ondata */
      for (var i = 0; i < count; i++) {
        var a = rnd(0, 6.283), p = { kind: kind, age: 0, life: rnd(2.5, 5), x: rnd(0, w), y: rnd(0, h), vx: rnd(-14, 14), vy: rnd(-26, -6), r: rnd(1, 3.5) };
        if (kind === "stelle") { var v = rnd(30, 140); p.x = w / 2 + Math.cos(a) * 60; p.y = h / 2 + Math.sin(a) * 60; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; }
        if (kind === "bolle") { p.r = rnd(10, 46); p.y = h + rnd(0, 120); p.vy = rnd(-130, -50); }
        if (kind === "scintille") { var s = rnd(80, 420); p.x = w / 2; p.y = h / 2; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s * 0.6; p.life = rnd(0.8, 1.8); }
        if (kind === "anelli") { p.x = w / 2; p.y = h / 2; p.r = i * 40; p.life = 2.4 + i * 0.3; }
        if (kind === "onde") { p.y = h * (0.62 + i * 0.08); p.r = rnd(18, 50); p.x = rnd(0, 6.283); p.life = 6; }
        if (kind === "meteore") { p.x = rnd(0, w * 1.3); p.y = rnd(-h * 0.5, h * 0.4); p.vx = -rnd(220, 420); p.vy = -p.vx * 0.55; p.life = rnd(1.4, 3); }
        if (kind === "coriandoli") { p.y = rnd(-h * 0.4, h * 0.3); p.vy = rnd(60, 150); p.vx = rnd(-30, 30); p.r = rnd(5, 11); p.hue = rnd(0, 360); }
        if (kind === "bokeh") { p.r = rnd(40, 120); p.vx = rnd(-20, 20); p.vy = rnd(-14, 14); p.life = rnd(4, 7); }
        if (kind === "tunnel") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.age = -i * 0.45; p.life = 2.8; }
        if (kind === "aurora") { p.x = w * (i + 0.5) / 4; p.y = h / 2; p.vx = rnd(-40, 40); p.vy = 0; p.r = rnd(w * 0.12, w * 0.22); p.life = 6; }
        if (kind === "costellazioni") { p.vx = rnd(-30, 30); p.vy = rnd(-30, 30); p.r = 2; p.life = 6; }
        if (kind === "raggi") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.r = i * 0.698; p.life = 6; }
        if (kind === "griglia") { p.x = w / 2; p.y = h * 0.6; p.vx = p.vy = 0; p.life = 6; }
        if (kind === "spirale") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.r = i; p.life = 5.5; }
        if (kind === "solidi") { p.r = rnd(18, 55); p.life = rnd(4, 7); p.hue = rnd(0, 6.283); }
        if (kind === "neve") { p.y = rnd(-h * 0.2, h * 0.8); p.vy = rnd(25, 70); p.r = rnd(1.5, 4); }
        if (kind === "vortice") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.r = rnd(40, w * 0.45); p.hue = rnd(0, 6.283); }
        if (kind === "equalizzatore") { p.x = (i + 0.5) * w / 40; p.y = h * 0.86; p.vx = p.vy = 0; p.hue = rnd(0, 6.283); p.life = 6; }
        if (kind === "laser") { p.x = w * (i + 0.5) / 7; p.y = h; p.vx = p.vy = 0; p.hue = rnd(0, 6.283); p.life = 5; }
        if (kind === "bagliori") { p.r = rnd(10, 30); p.vx = p.vy = 0; p.life = rnd(2, 5); }
        if (kind === "scie") { p.x = rnd(-w * 0.3, w); p.vx = rnd(70, 190); p.vy = 0; p.r = rnd(1, 2.5); p.hue = rnd(0, 6.283); p.age = -rnd(0, 1.4); }
        if (kind === "cerchi") { p.r = rnd(20, 90); p.vx = rnd(-12, 12); p.vy = rnd(-12, 12); p.life = rnd(4, 6); }
        if (kind === "pioggialuce") { p.y = rnd(-h * 0.3, h * 0.4); p.vy = rnd(260, 520); p.vx = rnd(-25, 25); p.r = rnd(1, 2.4); p.life = rnd(1.2, 2.2); }
        if (kind === "lucciolebg") { p.r = rnd(1.5, 4); p.vx = rnd(-35, 35); p.vy = rnd(-22, 22); p.life = rnd(3, 6); p.hue = rnd(0, 6.283); }
        if (kind === "ondeconcentriche") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.r = i * 26; p.life = 3.2; }
        if (kind === "campo") { p.r = rnd(0.8, 2.2); p.vx = rnd(-8, 8); p.vy = rnd(-8, 8); p.life = rnd(3, 6); }
        if (kind === "fiamme") { p.y = h + rnd(0, 80); p.vy = -rnd(90, 230); p.vx = rnd(-22, 22); p.r = rnd(8, 30); p.life = rnd(1.6, 3.2); }
        if (kind === "foglie") { p.y = rnd(-h * 0.2, h * 0.3); p.vy = rnd(35, 85); p.vx = rnd(-45, 45); p.r = rnd(5, 11); p.hue = rnd(0, 6.283); p.life = rnd(3.5, 6); }
        if (kind === "fulmini") { p.x = rnd(w * 0.15, w * 0.85); p.y = 0; p.vx = p.vy = 0; p.age = -i * rnd(0.5, 1.1); p.life = 0.55; p.hue = rnd(0, 100); }
        if (kind === "cuori") { p.y = h + rnd(0, 60); p.vy = -rnd(45, 105); p.vx = rnd(-18, 18); p.r = rnd(7, 16); p.life = rnd(3, 5.5); }
        if (kind === "mareggiata") { p.y = h * (0.58 + i * 0.09); p.vx = p.vy = 0; p.r = rnd(16, 34); p.hue = rnd(0, 6.283); p.life = 6; }
        if (kind === "tramonto") { p.x = w * (0.2 + i * 0.2); p.y = h * 0.78; p.vx = rnd(-12, 12); p.vy = -rnd(4, 12); p.r = rnd(w * 0.16, w * 0.3); p.life = 6; }
        if (kind === "nebulosa") { p.r = rnd(w * 0.18, w * 0.42); p.vx = rnd(-26, 26); p.vy = rnd(-14, 14); p.hue = rnd(0, 360); p.life = rnd(4.5, 7); }
        if (kind === "magnetico") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.r = 40 + i * 22; p.hue = i / 26 * 6.283; p.life = 6; }
        if (kind === "radio") { p.x = w / 2; p.y = h / 2; p.vx = p.vy = 0; p.age = -i * 0.55; p.r = 30; p.life = 3.4; }
        if (kind === "prisma") { p.r = rnd(24, 90); p.vx = rnd(-30, 30); p.vy = rnd(-18, 18); p.hue = rnd(0, 360); p.life = rnd(3.5, 6); }
        var dyn = 0.55 + (stage.arc == null ? 0.55 : stage.arc) * 0.9 + settings.stageIntensity * 0.35;
        p.vx *= dyn; p.vy *= dyn;
        stage.parts.push(p);
      }
      /* too many: the oldest dissolve smoothly instead of vanishing or
         jumping alpha through a rewritten life/age pair */
      for (var x = 0; x < stage.parts.length - 250; x++) {
        var old = stage.parts[x];
        if (old.age > 0 && !old.kill) { old.kill = 0.7; old.killAge = old.age; }
      }
    }
    function nebulaRgb(h) {
      function f(n) { var k = (n + h / 30) % 12; return Math.round(255 * (0.65 - 0.3 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }
      return f(0) + "," + f(8) + "," + f(4);
    }
    var glow = { color: "", canvas: null, small: null };
    function glowSprite() {
      if (glow.color === S.accent && glow.canvas) return glow.canvas;
      var c = glow.canvas || document.createElement("canvas");
      c.width = c.height = 128;
      var g = c.getContext("2d");
      g.clearRect(0, 0, 128, 128);
      var grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      [[0,"e6"],[0.32,"6b"],[0.58,"24"],[0.78,"06"],[1,"00"]].forEach(function (s) { grad.addColorStop(s[0], S.accent + s[1]); }); /* soft radial, zero before the edge */
      g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
      glow.color = S.accent; glow.canvas = c; glow.small = null;
      return c;
    }
    /* 32 px twin for the hundreds of tiny sparks: same falloff,
       a sixteenth of the texture to sample per dot */
    function glowSpriteSmall() {
      glowSprite();
      if (glow.small) return glow.small;
      var c = document.createElement("canvas");
      c.width = c.height = 32;
      var g = c.getContext("2d");
      var grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      [[0,"e6"],[0.32,"6b"],[0.58,"24"],[0.78,"06"],[1,"00"]].forEach(function (s) { grad.addColorStop(s[0], S.accent + s[1]); });
      g.fillStyle = grad; g.fillRect(0, 0, 32, 32);
      return (glow.small = c);
    }
    function stageFxFrame(now) {
      stage.raf = 0;
      if (settings.layout !== "stage") { heroDrop(); stage.heroPlan = null; stage.parts = []; scenes.layers = []; stage.rainScene = null; $("stageArt").classList.remove("on"); stage.key = ""; stage.el = null; stage.anims = []; $("stageText").textContent = ""; stage.lastTs = 0; return; }
      var canvas = stage._fxCanvas || (stage._fxCanvas = $("stageFx")), ctx = stage._fxCtx || (stage._fxCtx = canvas.getContext("2d"));
      var playingNow = effectivePlaying();
      var dt = stage.lastTs ? Math.min((now - stage.lastTs) / 1000, 0.05) : 0.016;
      stage.lastTs = now;
      /* drawn in screen units, on a bitmap no larger than the computer can fill */
      if (!canvas._w || (canvas._n = (canvas._n || 0) + 1) > 120) { canvas._n = 0; canvas._w = canvas.clientWidth; canvas._h = canvas.clientHeight; }
      var W = canvas._w, H = canvas._h, res = Math.min(1, 1440 / (W || 1));
      if (canvas.width !== Math.round(W * res) || canvas.height !== Math.round(H * res)) { canvas.width = Math.round(W * res); canvas.height = Math.round(H * res); }
      ctx.setTransform(res, 0, 0, res, 0, 0);
      ctx.clearRect(0, 0, W, H);
      camStep(dt, playingNow);
      sceneDraw(dt, playingNow);
      if (settings.stageBeat && stage.bpm && playingNow && !reducedMotionQuery.matches) {
        var beatMs = 60000 / stage.bpm, beatNo = Math.floor(displayProgressMs() / beatMs);
        if (beatNo !== stage.beatNo) {
          stage.beatNo = beatNo;
          var strong = beatNo % 4 === 0;
          stage.parts.push({ kind: "urto", age: 0, life: strong ? 1.15 : 0.8, x: W / 2, y: H / 2, vx: 0, vy: 0, r: H * (strong ? 0.1 : 0.06) });
          if (stage.el && strong) stage.el.animate([{ scale: "1" }, { scale: (1 + 0.018 * settings.stageIntensity).toFixed(4) }, { scale: "1" }], { duration: Math.min(beatMs, 620), easing: "cubic-bezier(0.45, 0, 0.55, 1)", composite: "add" });
        }
      }
      heroStep(dt, playingNow);
      focusStep(dt, playingNow);
      /* Mid-phrase evolution: on a long line or a chorus the scenery can
         open into a new detailed scene halfway through, crossfading via
         the layer system instead of waiting for the next line. */
      if (playingNow && !reducedMotionQuery.matches && stage.el && stage.lineSpan > 8000 &&
          stage.evolvedKey !== stage.key) {
        var into = displayProgressMs() - stage.startMs;
        if (into > stage.lineSpan * 0.52) {
          stage.evolvedKey = stage.key;
          var evolved = ["f_vetrata", "f_binari", "f_pioggiavetro", "f_aurea", "f_profondo"]; /* reference set; shuffle bag only removes repeats */
          if (!stage.evolveDeck || !stage.evolveDeck.length)
            stage.evolveDeck = shuffleBag(evolved.filter(function (n) { return n !== stage.evolveLast; }));
          stage.evolveLast = stage.evolveDeck.pop();
          sceneSet(stage.evolveLast, scenes.chorus ? 1 : 0.85);
          stageBurst("polvere", 0.45);
        }
      }
      stage.flow = (stage.flow == null ? 1 : stage.flow) + ((playingNow ? 1 : 0.15) - (stage.flow == null ? 1 : stage.flow)) * (1 - Math.exp(-dt * 2.5));
      dt *= stage.flow;
      var damping = Math.pow(0.97, dt * 60); /* same braking at 30, 60 or 120 fps */
      stage.since = (stage.since || 0) + dt;
      var evolveEvery = 7.5 - (stage.arc == null ? 0.55 : stage.arc) * 3.2 - settings.stageIntensity * 0.9;
      if (stage.since > evolveEvery && playingNow && !sceneActive()) { stage.since = 0; nextStageBg();
        stageBurst(null, 0.55);
        var evolved = STAGE_BG[stage.fx];
        if (BG_SECONDARY[evolved]) stageBurst(BG_SECONDARY[evolved], 0.3); }
      var extra = stage.parts.length - Math.round(220 * quality.q);
      /* In-place compaction instead of two filter() allocations a frame,
         and constellation pairs are linked once, not once per particle. */
      var constel = null;
      var write = 0;
      for (var read = 0; read < stage.parts.length; read++) {
        var p = stage.parts[read];
        if (extra > 0 && p.kind.indexOf("ponte") !== 0 && !p.kill && p.age > 0) {
          extra--; p.kill = 0.7; p.killAge = p.age; /* over the cap: dissolve, never pop out */
        }
        p.age += dt;
        if (p.age >= p.life || p.kill && p.age - p.killAge >= p.kill) continue;
        stage.parts[write++] = p;
        if (p.age < 0) continue; /* tunnel frames wait their turn */
        p.x += p.vx * dt; p.y += p.vy * dt;
        var fade = Math.sin(Math.PI * p.age / p.life);
        if (p.kill) fade *= smooth(clamp(1 - (p.age - p.killAge) / p.kill, 0, 1)); /* every object leaves by dissolving */
        if (fade <= 0.004) continue; /* fully dissolved: nothing to paint */
        /* simple kinds wholly off screen are not painted (they keep
           ageing above, so they still leave by dissolving, never by
           popping); full-frame kinds are never culled */
        if (/^(polvere|stelle|bolle|scintille|neve|coriandoli|bokeh|bagliori|cerchi|pioggialuce|lucciolebg|campo|fiamme|foglie|cuori|prisma|solidi|emoji|alone|slancio|scie|meteore)$/.test(p.kind)) {
          var margin = 180 + Math.abs(p.r || 0) * 4;
          if (p.x < -margin || p.x > W + margin || p.y < -margin || p.y > H + margin) continue;
        }
        ctx.globalAlpha = fade * (p.kind === "anelli" || p.kind === "bolle" ? 0.3 : 0.7);
        ctx.fillStyle = ctx.strokeStyle = p.kind === "stelle" ? "#fff" : S.accent;
        ctx.beginPath();
        if (p.kind.indexOf("ponte") === 0) {
          lightTrailDraw(ctx, p, W, H);
        } else if (p.kind === "alone") {
          var q = p.age / p.life, rr = p.r * (0.6 + 0.9 * (1 - Math.pow(1 - q, 3)));
          ctx.globalAlpha = Math.pow(Math.sin(Math.PI * Math.sqrt(q)), 2) * (settings.stageWorlds && PLUS_WORLDS[world.name] ? 0.18 : 0.38);
          ctx.drawImage(glowSprite(), p.x - rr * 1.3, p.y - rr * 0.8, rr * 2.6, rr * 1.6);
        } else if (p.kind === "urto") {
          var u = p.age / p.life, grow = 1 - Math.pow(1 - u, 3);
          ctx.globalAlpha = (1 - u) * 0.42; ctx.lineWidth = 1 + 4 * (1 - u);
          var rw = p.r + grow * W * 0.4, rh = p.r * 0.7 + grow * H * 0.38, rr2 = Math.min(rw, rh) * 0.42;
          if (ctx.roundRect) { ctx.roundRect(p.x - rw, p.y - rh, rw * 2, rh * 2, rr2); } else { ctx.rect(p.x - rw, p.y - rh, rw * 2, rh * 2); }
          ctx.stroke();
        } else if (p.kind === "slancio") {
          ctx.globalAlpha = fade * 0.35; ctx.lineWidth = p.r; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - p.vy * 0.14); ctx.stroke();
        } else if (p.kind === "bagliori") {
          var s1 = p.r * fade; ctx.lineWidth = 1.5; ctx.moveTo(p.x - s1, p.y); ctx.lineTo(p.x + s1, p.y); ctx.moveTo(p.x, p.y - s1); ctx.lineTo(p.x, p.y + s1); ctx.stroke();
        } else if (p.kind === "scie") {
          var edge = smooth(clamp(Math.min(p.x, W - p.x) / (W * 0.14), 0, 1));
          var sy = p.y + Math.sin(p.age * 1.35 + (p.hue || 0)) * 9;
          var tailY = sy - Math.cos(p.age * 1.35 + (p.hue || 0)) * 4;
          ctx.globalAlpha = fade * edge * 0.38; ctx.lineWidth = p.r; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(p.x, sy);
          ctx.quadraticCurveTo(p.x - p.vx * 0.16, (sy + tailY) / 2, p.x - p.vx * 0.32, tailY); ctx.stroke();
        } else if (p.kind === "cerchi") {
          ctx.lineWidth = 1.5; ctx.globalAlpha = fade * 0.3; ctx.arc(p.x, p.y, p.r * (0.7 + p.age * 0.08), 0, 6.283 * Math.min(1, p.age / 2)); ctx.stroke();
        } else if (p.kind === "neve") {
          ctx.fillStyle = "#fff"; ctx.arc(p.x + Math.sin(p.age + p.r * 3) * 14, p.y, p.r, 0, 6.283); ctx.fill();
        } else if (p.kind === "vortice") {
          var va = p.hue + p.age * (90 / (p.r + 40));
          ctx.lineWidth = 1.5; ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0, va, va + 0.18); ctx.stroke();
        } else if (p.kind === "equalizzatore") {
          var bar = H * 0.16 * (0.25 + Math.abs(Math.sin(p.age * 2.1 + p.hue) * Math.sin(p.age * 0.9 + p.x))), bw = W / 70;
          ctx.globalAlpha = fade * 0.3; ctx.fillRect(p.x - bw / 2, p.y - bar, bw, bar);
        } else if (p.kind === "laser") {
          var tip = p.x + Math.sin(p.age * 0.7 + p.hue) * W * 0.3;
          ctx.globalAlpha = fade * 0.55; ctx.arc(tip, H * 0.18, 3.5, 0, 6.283); ctx.fill();
        } else if (p.kind === "raggi") {
          var a0 = p.r + p.age * 0.18 + Math.sin(p.age * 0.45 + p.r) * 0.055, len = W; /* ray speed breathes, never constant */
          ctx.globalAlpha = fade * 0.5; ctx.arc(p.x + Math.cos(a0) * W * 0.18, p.y + Math.sin(a0) * H * 0.18, 3, 0, 6.283); ctx.fill();
        } else if (p.kind === "griglia") {
          var floor = H - p.y;
          ctx.globalAlpha = fade * 0.35; ctx.lineWidth = 1.5;
          for (var gx = -9; gx <= 9; gx++) { ctx.moveTo(p.x + gx * 14, p.y); ctx.lineTo(p.x + gx * W * 0.16, H); }
          for (var gy = 0; gy < 9; gy++) { var d0 = ((gy + p.age * 0.8) % 9) / 9, yy = p.y + d0 * d0 * floor; ctx.moveTo(0, yy); ctx.lineTo(W, yy); }
          ctx.stroke();
        } else if (p.kind === "spirale") {
          var ang = p.r * 0.33 + p.age * 0.9, rad = (8 + p.r * 4.5) * (0.6 + p.age * 0.16);
          ctx.arc(p.x + Math.cos(ang) * rad, p.y + Math.sin(ang) * rad * 0.65, 1 + p.r / 45, 0, 6.283); ctx.fill();
        } else if (p.kind === "solidi") {
          /* a slowly turning wireframe cube */
          var ra = p.age * 0.8 + p.hue, rb = p.age * 0.55 + p.hue, pts = p._pts || (p._pts = []); pts.length = 0;
          for (var v = 0; v < 8; v++) {
            var X = v & 1 ? 1 : -1, Y = v & 2 ? 1 : -1, Z = v & 4 ? 1 : -1;
            var x1 = X * Math.cos(ra) - Z * Math.sin(ra), z1 = X * Math.sin(ra) + Z * Math.cos(ra);
            var y1 = Y * Math.cos(rb) - z1 * Math.sin(rb), z2 = Y * Math.sin(rb) + z1 * Math.cos(rb);
            var persp = 4 / (4 + z2);
            pts.push([p.x + x1 * p.r * persp, p.y + y1 * p.r * persp]);
          }
          ctx.lineWidth = 1.5; ctx.globalAlpha = fade * 0.45;
          [1, 2, 4].forEach(function (bit) { for (var e = 0; e < 8; e++) if (!(e & bit)) { ctx.moveTo(pts[e][0], pts[e][1]); ctx.lineTo(pts[e | bit][0], pts[e | bit][1]); } });
          ctx.stroke();
        } else if (p.kind === "emoji") {
          if (p.move === "scoppia") { p.vx *= damping; p.vy *= damping; }
          var sway = Math.sin(p.age * (p.move === "onda" ? 4 : 2) + p.phase);
          ctx.globalAlpha = Math.min(1, fade * 1.6) * 0.9;
          ctx.translate(p.x + (p.move === "sale" || p.move === "cade" ? sway * 18 : 0), p.y + (p.move === "onda" || p.move === "galleggia" ? sway * 22 : 0));
          ctx.rotate(sway * 0.25);
          var size = p.r * 1.5;
          var sprite = emojiSprite(p.icon);
          if (sprite.width && sprite.complete !== false) ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
          ctx.setTransform(res, 0, 0, res, 0, 0);
        } else if (p.kind === "onde") {
          ctx.lineWidth = 2; ctx.globalAlpha = fade * 0.45;
          for (var x = 0; x <= W; x += 16) ctx.lineTo(x, p.y + Math.sin(x / 150 + p.x + p.age * 1.6) * p.r);
          ctx.stroke();
        } else if (p.kind === "meteore") {
          /* two fading segments instead of a fresh gradient per meteor */
          ctx.strokeStyle = "#fff"; ctx.lineWidth = p.r;
          ctx.globalAlpha = fade * 0.75; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.18, p.y - p.vy * 0.18); ctx.stroke();
          ctx.beginPath(); ctx.globalAlpha = fade * 0.3; ctx.moveTo(p.x - p.vx * 0.18, p.y - p.vy * 0.18); ctx.lineTo(p.x - p.vx * 0.35, p.y - p.vy * 0.35); ctx.stroke();
        } else if (p.kind === "coriandoli") {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * 2 + p.hue);
          ctx.fillStyle = "hsl(" + p.hue + ",85%,65%)"; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2 * Math.cos(p.age * 4 + p.hue)); ctx.restore();
        } else if (p.kind === "bokeh" || p.kind === "aurora") {
          ctx.globalAlpha = fade * (p.kind === "bokeh" ? 0.3 : 0.22);
          var bx = p.kind === "aurora" ? p.r * 0.6 : p.r, by = p.kind === "aurora" ? p.r * 2.2 : p.r;
          ctx.drawImage(glowSprite(), p.x - bx, p.y - by, bx * 2, by * 2);
        } else if (p.kind === "tunnel") {
          var k = smooth(p.age / p.life), tw = W * (0.1 + k * 1.2), th = H * (0.1 + k * 1.2); /* tunnel frame eases in and out, no constant zoom, no seam */
          ctx.lineWidth = 2; ctx.globalAlpha = fade * 0.4; ctx.strokeRect(p.x - tw / 2, p.y - th / 2, tw, th);
        } else if (p.kind === "costellazioni") {
          ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          if (!constel) { constel = stage._constel || (stage._constel = []); constel.length = 0; for (var cq = 0; cq < stage.parts.length; cq++) if (stage.parts[cq].kind === "costellazioni") { stage.parts[cq]._ci = constel.length; constel.push(stage.parts[cq]); } }
          for (var ci = (p._ci || 0) + 1; ci < constel.length; ci++) {
            var q = constel[ci], ddx = q.x - p.x, ddy = q.y - p.y, d2 = ddx * ddx + ddy * ddy;
            if (d2 > 0 && d2 < 19600) { ctx.globalAlpha = fade * (1 - Math.sqrt(d2) / 140) * 0.25; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
          }
        } else if (p.kind === "pioggialuce") {
          ctx.globalAlpha = fade * 0.55; ctx.lineWidth = p.r; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.12, p.y - p.vy * 0.12); ctx.stroke();
        } else if (p.kind === "lucciolebg" || p.kind === "campo") {
          var tw = 0.35 + 0.65 * Math.abs(Math.sin(p.age * 1.7 + (p.hue || p.x)));
          ctx.globalAlpha = fade * tw * 0.8; ctx.arc(p.x + Math.sin(p.age + (p.hue || 0)) * 16, p.y + Math.cos(p.age * 0.8 + (p.hue || 0)) * 12, p.r, 0, 6.283); ctx.fill();
        } else if (p.kind === "ondeconcentriche") {
          p.r += 190 * dt; ctx.globalAlpha = fade * 0.32; ctx.lineWidth = 2; ctx.ellipse(p.x, p.y, p.r, p.r * 0.58, 0, 0, 6.283); ctx.stroke();
        } else if (p.kind === "fiamme") {
          var fr = p.r * (1 + p.age * 0.35);
          ctx.globalAlpha = 1;
          sceneGlow(ctx, p.x + Math.sin(p.age * 5 + p.r) * 14, p.y, fr * 0.7, fr * 1.6, "255,130,30", fade * 0.7);
          sceneGlow(ctx, p.x + Math.sin(p.age * 5 + p.r) * 14, p.y, fr * 0.3, fr * 0.7, "255,200,100", fade * 0.6);
        } else if (p.kind === "foglie") {
          ctx.save(); ctx.translate(p.x + Math.sin(p.age * 1.6 + p.hue) * 34, p.y); ctx.rotate(p.age * 1.8 + p.hue);
          ctx.globalAlpha = fade * 0.75; ctx.fillStyle = S.accent;
          ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.45, 0.7, 0, 6.283); ctx.fill(); ctx.restore();
        } else if (p.kind === "fulmini") {
          ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * 0.85; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5;
          var fx0 = p.x, fy0 = 0; ctx.moveTo(fx0, fy0);
          for (var seg = 1; seg <= 6; seg++) { fx0 += Math.sin(p.hue + seg * 2.7) * 46; fy0 = H * 0.62 * seg / 6; ctx.lineTo(fx0, fy0); }
          ctx.stroke();
        } else if (p.kind === "cuori") {
          var hs = p.r * (1 + 0.12 * Math.sin(p.age * 4));
          ctx.save(); ctx.translate(p.x + Math.sin(p.age * 1.4 + p.r) * 20, p.y); ctx.globalAlpha = fade * 0.8; ctx.fillStyle = S.accent;
          ctx.beginPath(); ctx.moveTo(0, hs * 0.85);
          ctx.bezierCurveTo(-hs * 1.25, hs * 0.1, -hs * 0.72, -hs * 0.95, 0, -hs * 0.32);
          ctx.bezierCurveTo(hs * 0.72, -hs * 0.95, hs * 1.25, hs * 0.1, 0, hs * 0.85); ctx.fill(); ctx.restore();
        } else if (p.kind === "mareggiata") {
          ctx.lineWidth = 3; ctx.globalAlpha = fade * 0.5;
          for (var mx = 0; mx <= W; mx += 14) ctx.lineTo(mx, p.y + Math.sin(mx / 120 + p.hue + p.age * 2.2) * p.r + Math.sin(mx / 47 - p.age * 3.1) * p.r * 0.35);
          ctx.stroke();
        } else if (p.kind === "tramonto") {
          ctx.globalAlpha = 1;
          sceneGlow(ctx, p.x, p.y, p.r, p.r, "255,140,85", fade * 0.45);
        } else if (p.kind === "nebulosa") {
          ctx.globalAlpha = 1;
          var nh = Math.round(p.hue / 30) * 30;
          if (!p.rgb) p.rgb = nebulaRgb(nh);
          sceneGlow(ctx, p.x, p.y, p.r * 1.5, p.r * 0.72, p.rgb, fade * 0.25);
        } else if (p.kind === "magnetico") {
          ctx.globalAlpha = fade * 0.4; ctx.lineWidth = 1.6;
          for (var ma = 0; ma <= 40; ma++) { var mt = ma / 40 * 6.283, mr = p.r * (0.72 + 0.28 * Math.sin(mt * 2 + p.age * 0.7));
            var mx2 = p.x + Math.cos(mt + p.age * 0.12) * mr * 1.45, my2 = p.y + Math.sin(mt + p.age * 0.12) * mr * 0.72;
            if (ma === 0) ctx.moveTo(mx2, my2); else ctx.lineTo(mx2, my2); }
          ctx.stroke();
        } else if (p.kind === "radio") {
          p.r += 260 * dt; ctx.globalAlpha = fade * 0.45; ctx.lineWidth = 2.5;
          ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, 0, 0, 6.283); ctx.stroke();
        } else if (p.kind === "prisma") {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.age * 0.6 + p.hue);
          ctx.globalAlpha = fade * 0.4; ctx.fillStyle = "hsla(" + ((p.hue + p.age * 40) % 360) + ",85%,68%,0.55)";
          ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.8, p.r * 0.7); ctx.lineTo(-p.r * 0.8, p.r * 0.7); ctx.closePath(); ctx.fill(); ctx.restore();
        } else if (p.kind === "anelli") { p.r += 130 * dt; ctx.lineWidth = 2; ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke(); }
        else if (p.kind === "scintille") { p.vx *= damping; p.vy *= damping; ctx.lineWidth = p.r; ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.stroke(); }
        else { ctx.arc(p.x, p.y, p.r, 0, 6.283); if (p.kind === "bolle") { ctx.lineWidth = 1.5; ctx.stroke(); } else ctx.fill(); }
      }
      stage.parts.length = write;
      stage.raf = requestAnimationFrame(stageFxFrame);
    }


"use strict";
    /* ================= Stage Plus =================
       Extra layers on top of the Scena: detailed "worlds", new ways of
       laying out a line ("regie"), gentle blinking and a living sky behind
       the player. Everything that moves with a line is a Web Animation in
       stage.anims, so it follows play / pause / seek like the rest, and
       every move ends where it rests: nothing snaps into place afterwards. */

    /* ---------- worlds: layered backgrounds, driven by time only ---------- */
    var plusCache = {};
    /* static parts (mountains, sand, skyline) are painted once per size */
    function plusStill(key, w, h, paint) {
      var c = plusCache[key];
      if (!c || c.width !== w || c.height !== h) {
        if (!c && Object.keys(plusCache).length >= 12)
          delete plusCache[Object.keys(plusCache)[0]];
        c = plusCache[key] = document.createElement("canvas");
        c.width = w; c.height = h;
        paint(c.getContext("2d"));
      }
      return c;
    }
    function ridge(g, w, h, base, amp, seed, fill) {
      g.fillStyle = fill; g.beginPath(); g.moveTo(0, h);
      for (var x = 0; x <= w + 8; x += 8) {
        var u = x / w;
        g.lineTo(x, h * base - h * amp * (Math.abs(Math.sin(u * 5.1 + seed)) * 0.6 + Math.abs(Math.sin(u * 13.7 + seed * 2)) * 0.28 + Math.sin(u * 41 + seed) * 0.06));
      }
      g.lineTo(w, h); g.fill();
    }
    function stars(c, w, h, t, n, seed, drift, size) {
      /* alpha through globalAlpha: no colour string built per star */
      var base = c.globalAlpha;
      c.fillStyle = "rgb(230,238,255)";
      for (var i = 0; i < n; i++) {
        var tw = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.6 + sr(i, seed + 1) * 1.8) + i), 2);
        c.globalAlpha = base * tw * 0.75;
        var r = 0.5 + sr(i, seed + 2) * size;
        c.fillRect(frac(sr(i, seed) + t * drift) * w, sr(i, seed + 3) * h, r, r);
      }
      c.globalAlpha = base;
    }
    var plusGradCache = {};
    var trailSprite = null;
    function plusTrail() {
      if (trailSprite) return trailSprite;
      trailSprite = document.createElement("canvas");
      trailSprite.width = 4; trailSprite.height = 128;
      var g = trailSprite.getContext("2d");
      var lg = g.createLinearGradient(0, 0, 0, 128);
      lg.addColorStop(0, "rgba(200,220,255,0)"); lg.addColorStop(1, "rgba(200,220,255,1)");
      g.fillStyle = lg; g.fillRect(0, 0, 4, 128);
      return trailSprite;
    }
    var PLUS_WORLDS = {
      boreale: function (c, w, h, t) {
        wash(c, w, h, "8,18,55", 0.6, 0.15);
        stars(c, w, h * 0.7, t, 160, 11, 0.0015, 1.6);
        [["80,255,170", 0.20, 0], ["70,200,255", 0.28, 2.1], ["180,110,255", 0.15, 4.2]].forEach(function (b) {
          for (var x = 0; x <= w; x += w / 40) {
            var u = x / w;
            var y = h * (b[1] + 0.09 * Math.sin(u * 4.2 + t * 0.22 + b[2]) + 0.05 * Math.sin(u * 11 - t * 0.31 + b[2]));
            var a = 0.10 + 0.09 * Math.sin(u * 17 + t * 0.7 + b[2] * 3);
            sceneGlow(c, x, y + h * 0.08, w * 0.034, h * (0.16 + 0.06 * Math.sin(u * 7 - t * 0.4)), b[0], Math.max(0.02, a));
          }
        });
        c.drawImage(plusStill("boreale", w, h, function (g) {
          ridge(g, w, h, 0.86, 0.2, 1.3, "rgba(20,34,70,0.85)");
          ridge(g, w, h, 0.93, 0.13, 4.7, "rgba(8,14,32,0.95)");
        }), 0, 0);
        for (var i = 0; i < 24; i++) {
          c.fillStyle = "rgba(120,255,200," + (0.07 + 0.06 * Math.sin(t + i)) + ")";
          var ww = w * (0.04 + sr(i, 4) * 0.12);
          c.fillRect(sr(i, 5) * w - ww / 2 + Math.sin(t * 0.5 + i) * 18, h * (0.93 + sr(i, 6) * 0.07), ww, 1.5);
        }
      },
      galassia: function (c, w, h, t) {
        wash(c, w, h, "18,8,40", 0.55, 0.35);
        stars(c, w, h, t, 130, 21, 0.001, 1.2);
        var cx = w / 2, cy = h / 2, R = Math.min(w * 0.55, h * 0.95);
        c.save(); c.translate(cx, cy); c.rotate(-0.35); c.scale(1, 0.48);
        sceneGlow(c, 0, 0, R * 0.5, R * 0.5, "255,225,200", 0.4);
        for (var i = 0; i < 380; i++) {
          var d = Math.pow(sr(i, 1), 0.7), a = (i % 3) * 2.094 + d * 4.6 + (sr(i, 2) - 0.5) * 0.7 + t * (0.05 - d * 0.02);
          var x = Math.cos(a) * d * R, y = Math.sin(a) * d * R, s = 0.8 + sr(i, 3) * 2.4;
          if (i % 13 === 0) sceneGlow(c, x, y, R * 0.09, R * 0.09, i % 2 ? "150,100,255" : "255,100,170", 0.2);
          c.fillStyle = d < 0.35 ? "rgba(255,236,210,0.85)" : "rgba(170,195,255," + (0.85 - d * 0.5) + ")";
          c.fillRect(x, y, s, s);
        }
        c.restore();
        sceneDrift(30, t, w, h, 0.03, true, function (i, x, y, z, f) { sceneGlow(c, x, y, z * 6, z * 6, "200,215,255", 0.7 * f); });
      },
      meduse: function (c, w, h, t) {
        wash(c, w, h, "4,60,100", 0.45, 0.7);
        c.save();
        for (var r = 0; r < 7; r++) {
          var x0 = w * (r / 7 + 0.06) + Math.sin(t * 0.2 + r * 2) * w * 0.04;
          c.fillStyle = "rgba(150,225,255," + (0.035 + 0.025 * Math.sin(t * 0.5 + r * 1.7)) + ")";
          c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + w * 0.05, 0); c.lineTo(x0 + w * 0.2, h); c.lineTo(x0 + w * 0.06, h); c.fill();
        }
        c.restore();
        for (var j = 0; j < 7; j++) {
          var z = 0.45 + sr(j, 1) * 0.55, q = frac(sr(j, 2) + t * 0.018 * z);
          var pulse = Math.sin(t * (1.3 + z) + j * 2), x = w * (0.06 + sr(j, 3) * 0.88) + Math.sin(t * 0.25 + j) * w * 0.03;
          var y = h * (1.2 - q * 1.45), s = h * 0.065 * z * (1 + pulse * 0.08), fade = Math.min(1, q * 6, (1 - q) * 6);
          var col = j % 2 ? "255,140,220" : "130,220,255";
          sceneGlow(c, x, y, s * 2.6, s * 2.6, col, 0.28 * fade);
          c.fillStyle = "rgba(" + col + "," + 0.32 * fade + ")";
          c.beginPath(); c.ellipse(x, y, s, s * (0.82 - pulse * 0.1), 0, Math.PI, 0); c.quadraticCurveTo(x, y + s * 0.35, x - s, y); c.fill();
          c.strokeStyle = "rgba(" + col + "," + 0.4 * fade + ")"; c.lineWidth = 1.6;
          for (var k = 0; k < 6; k++) {
            var tx = x - s * 0.75 + k * s * 0.3; c.beginPath(); c.moveTo(tx, y);
            for (var m = 1; m <= 9; m++) c.lineTo(tx + Math.sin(t * 2 - m * 0.7 + k + j) * s * 0.11 * m / 4, y + m * s * 0.27);
            c.stroke();
          }
        }
        sceneDrift(60, t, w, h, 0.045, true, function (i, x, y, z, f) {
          c.strokeStyle = "rgba(200,240,255," + 0.45 * f * z + ")"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 1 + z * z * 5, 0, 6.283); c.stroke();
        });
      },
      retrowave: function (c, w, h, t) {
        var hz = h * 0.62, cx = w / 2, R = h * 0.26, sy = hz - R * 0.55;
        wash(c, w, h, "60,10,90", 0.55, 0.25);
        stars(c, w, hz * 0.8, t, 90, 31, 0.001, 1.3);
        sceneGlow(c, cx, sy, R * 2.3, R * 2, "255,60,150", 0.4);
        c.save(); c.beginPath(); c.rect(0, 0, w, hz); c.clip();
        var g = c.createLinearGradient(0, sy - R, 0, sy + R);
        g.addColorStop(0, "rgba(255,220,110,0.9)"); g.addColorStop(1, "rgba(255,50,140,0.9)");
        c.fillStyle = g; c.beginPath(); c.arc(cx, sy, R, 0, 6.283); c.fill();
        c.globalCompositeOperation = "destination-out";
        for (var i = 0; i < 9; i++) { var q = frac(i / 9 + t * 0.045); c.fillRect(cx - R, sy + q * R, R * 2, 1 + q * R * 0.085); }
        c.restore();
        c.drawImage(plusStill("retro", w, h, function (p) {
          ridge(p, w * 0.36, h, 0.62, 0.16, 2.2, "rgba(30,8,60,0.95)");
          p.save(); p.translate(w * 0.64, 0); ridge(p, w * 0.36, h, 0.62, 0.19, 5.4, "rgba(30,8,60,0.95)"); p.restore();
          p.clearRect(0, hz, w, h);
          p.fillStyle = "rgba(14,4,34,0.82)"; p.fillRect(0, hz, w, h - hz);
        }), 0, 0);
        c.strokeStyle = "rgba(80,220,255,0.5)"; c.lineWidth = 1.5; c.beginPath();
        for (var k = -14; k <= 14; k++) { c.moveTo(cx + k * w * 0.012, hz); c.lineTo(cx + k * w * 0.13, h); }
        for (var n = 0; n < 14; n++) { var d = frac(n / 14 + t * 0.07), y = hz + d * d * (h - hz); c.moveTo(0, y); c.lineTo(w, y); }
        c.moveTo(0, hz); c.lineTo(w, hz); c.stroke();
      },
      finestra: function (c, w, h, t) {
        wash(c, w, h, "16,22,48", 0.55, 0.45);
        var cols = ["255,180,90", "255,90,130", "90,170,255", "255,230,160", "120,255,210"];
        for (var i = 0; i < 46; i++) {
          var x = frac(sr(i, 1) + Math.sin(t * 0.05 + i) * 0.015) * w, y = h * (0.35 + sr(i, 2) * 0.6), r = h * (0.015 + sr(i, 3) * 0.06);
          sceneGlow(c, x, y, r * 1.6, r * 1.6, cols[i % 5], 0.22 + 0.16 * Math.sin(t * (0.4 + sr(i, 4)) + i));
        }
        /* drops sliding on the glass, each leaving a thin trail */
        for (var k = 0; k < 34; k++) {
          var q = frac(sr(k, 5) + t * (0.02 + sr(k, 6) * 0.05)), dx = sr(k, 7) * w, ease = q + Math.sin(q * 38) * 0.008;
          var dy = ease * h * 1.15 - h * 0.08, rr = 2 + sr(k, 8) * 5, f = Math.min(1, q * 8, (1 - q) * 8);
          /* the trail is one cached gradient sprite stretched to the
             drop, alpha through globalAlpha: no gradient per drop */
          var baseA = c.globalAlpha;
          c.globalAlpha = baseA * 0.28 * f;
          c.drawImage(plusTrail(), dx - rr * 0.3, dy - rr * 18, rr * 0.6, rr * 18);
          c.globalAlpha = baseA;
          c.fillStyle = "rgba(210,230,255," + 0.45 * f + ")"; c.beginPath(); c.ellipse(dx, dy, rr * 0.8, rr, 0, 0, 6.283); c.fill();
          c.fillStyle = "rgba(255,255,255," + 0.8 * f + ")"; c.fillRect(dx - rr * 0.35, dy - rr * 0.45, rr * 0.35, rr * 0.35);
        }
        c.drawImage(plusStill("finestra", w, h, function (g) {
          g.strokeStyle = "rgba(4,6,16,0.6)"; g.lineWidth = Math.max(8, w * 0.009);
          g.beginPath(); g.moveTo(w / 3, 0); g.lineTo(w / 3, h); g.moveTo(w * 2 / 3, 0); g.lineTo(w * 2 / 3, h); g.moveTo(0, h * 0.72); g.lineTo(w, h * 0.72); g.stroke();
        }), 0, 0);
      },
      lanterne: function (c, w, h, t) {
        wash(c, w, h, "35,14,60", 0.55, 0.2);
        stars(c, w, h * 0.6, t, 80, 41, 0.001, 1.2);
        sceneDrift(30, t, w, h, 0.028, true, function (i, x, y, z, f) {
          var s = h * 0.045 * z * z + 5, sway = Math.sin(t * 0.7 + i) * 0.09, flick = 0.85 + 0.15 * Math.sin(t * 3.1 + i * 2);
          c.save(); c.translate(x, y); c.rotate(sway);
          sceneGlow(c, 0, 0, s * 3, s * 3, "255,150,60", 0.3 * f * flick);
          c.fillStyle = "rgba(255,150,70," + 0.78 * f + ")";
          c.beginPath(); c.moveTo(-s * 0.55, -s); c.quadraticCurveTo(0, -s * 1.25, s * 0.55, -s); c.lineTo(s * 0.78, s * 0.75); c.lineTo(-s * 0.78, s * 0.75); c.closePath(); c.fill();
          c.fillStyle = "rgba(255,230,160," + 0.8 * f * flick + ")"; c.beginPath(); c.ellipse(0, s * 0.45, s * 0.42, s * 0.22, 0, 0, 6.283); c.fill();
          c.restore();
        });
        swell(c, w, h, t, "20,30,80", 0.9, 0.012, 0.08, 0.5, 0.75);
      },
      sakura: function (c, w, h, t) {
        wash(c, w, h, "90,40,90", 0.3, 0.15);
        sceneGlow(c, w * 0.78, h * 0.22, h * 0.45, h * 0.45, "255,220,235", 0.35);
        function branch(x, y, ang, len, depth, seed) {
          var a = ang + Math.sin(t * 0.6 + seed) * 0.012 * (6 - depth);
          var ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
          c.strokeStyle = "rgba(30,14,30,0.85)"; c.lineWidth = depth * depth * 0.55 + 1; c.lineCap = "round";
          c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
          if (depth <= 2) for (var i = 0; i < 5; i++) {
            var bx = ex + (sr(seed, i) - 0.5) * len, by = ey + (sr(seed, i + 9) - 0.5) * len * 0.7, r = h * (0.006 + sr(seed, i + 3) * 0.008);
            c.fillStyle = i % 2 ? "rgba(255,185,215,0.85)" : "rgba(255,225,238,0.85)";
            c.beginPath(); c.arc(bx, by, r, 0, 6.283); c.fill();
          }
          if (depth > 1) {
            branch(ex, ey, a - 0.45 - sr(seed, 1) * 0.2, len * 0.74, depth - 1, seed * 2 + 1);
            branch(ex, ey, a + 0.38 + sr(seed, 2) * 0.2, len * 0.7, depth - 1, seed * 2 + 2);
          }
        }
        branch(-w * 0.01, h * 0.3, -0.12, h * 0.2, 5, 1);
        branch(w * 1.01, h * 0.12, 2.9, h * 0.15, 4, 3);
        sceneDrift(70, t, w, h, 0.055, false, function (i, x, y, z, f) {
          c.save(); c.translate(x + Math.sin(t * 0.8 + i) * 30 * z, y); c.rotate(t * (0.5 + z) + i);
          c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.4 * z + i)));
          c.fillStyle = "rgba(255," + (170 + (i % 4) * 18) + ",215," + 0.75 * f * z + ")";
          c.beginPath(); c.moveTo(0, -9 * z); c.quadraticCurveTo(10 * z, -3 * z, 0, 9 * z); c.quadraticCurveTo(-10 * z, -3 * z, 0, -9 * z); c.fill(); c.restore();
        });
      },
      orbite: function (c, w, h, t) {
        var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.3;
        wash(c, w, h, "10,14,35", 0.45, 0.45);
        var accent = S.accent || "#1ed760";
        c.save(); c.translate(cx, cy);
        /* a ring of bars breathing like a spectrum */
        c.strokeStyle = accent; c.lineWidth = 3; c.lineCap = "round";
        var base = c.globalAlpha; c.globalAlpha = base * 0.45; c.beginPath();
        for (var i = 0; i < 120; i++) {
          var a = i / 120 * 6.283 + t * 0.05;
          var v = Math.abs(Math.sin(i * 0.37 + t * 2.2) * Math.sin(i * 0.11 - t * 1.3)) + 0.12;
          c.moveTo(Math.cos(a) * R * 1.35, Math.sin(a) * R * 1.35); c.lineTo(Math.cos(a) * R * (1.35 + v * 0.45), Math.sin(a) * R * (1.35 + v * 0.45));
        }
        c.stroke(); c.globalAlpha = base;
        for (var k = 0; k < 5; k++) {
          c.save(); c.rotate(k * 0.628 + t * (k % 2 ? 0.06 : -0.045));
          c.strokeStyle = "rgba(180,200,255,0.2)"; c.lineWidth = 1.2;
          c.beginPath(); c.ellipse(0, 0, R * (1.1 + k * 0.33), R * (0.45 + k * 0.1), 0, 0, 6.283); c.stroke();
          var p = t * (0.5 - k * 0.06) + k * 1.9;
          for (var tr = 0; tr < 10; tr++)
            sceneGlow(c, Math.cos(p - tr * 0.05) * R * (1.1 + k * 0.33), Math.sin(p - tr * 0.05) * R * (0.45 + k * 0.1), 14 - tr, 14 - tr, "220,235,255", 0.75 * (1 - tr / 10));
          c.restore();
        }
        c.restore();
        stars(c, w, h, t, 70, 51, 0.002, 1.4);
      }
    };
    Object.keys(PLUS_WORLDS).forEach(function (k) { SCENE_DRAW[k] = PLUS_WORLDS[k]; });

    /* ---------- ten more worlds, so the background has somewhere to go ---------- */
    Object.assign(PLUS_WORLDS, {
      seta: function (c, w, h, t) {
        wash(c, w, h, "25,8,45", 0.55, 0.3);
        var cols = ["255,80,150", "120,90,255", "60,200,230", "255,160,90", "190,80,255"];
        for (var k = 0; k < 5; k++) {
          var top = [], x, i;
          for (i = 0; i <= 40; i++) { x = i / 40; top.push(h * (0.18 + k * 0.16) + Math.sin(x * 4.2 + t * 0.3 + k * 1.4) * h * 0.11 + Math.sin(x * 9 - t * 0.21 + k) * h * 0.04); }
          var gKey = cols[k] + ">" + cols[(k + 1) % 5] + "|" + w;
          var g = plusGradCache[gKey];
          if (!g) {
            if (Object.keys(plusGradCache).length > 32) plusGradCache = {};
            g = plusGradCache[gKey] = c.createLinearGradient(0, 0, w, 0);
            g.addColorStop(0, "rgba(" + cols[k] + ",0.02)"); g.addColorStop(0.5, "rgba(" + cols[k] + ",0.26)"); g.addColorStop(1, "rgba(" + cols[(k + 1) % 5] + ",0.04)");
          }
          c.fillStyle = g; c.beginPath();
          for (i = 0; i <= 40; i++) c.lineTo(i / 40 * w, top[i]);
          for (i = 40; i >= 0; i--) c.lineTo(i / 40 * w, top[i] + h * (0.03 + 0.09 * Math.abs(Math.sin(i * 0.11 + t * 0.4 + k))));
          c.fill();
        }
        sceneDrift(34, t, w, h, 0.025, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 2 + z * 5, 2 + z * 5, "255,230,240", 0.6 * f); });
      },
      lava: function (c, w, h, t) {
        wash(c, w, h, "45,5,40", 0.55, 0.45);
        for (var i = 0; i < 13; i++) {
          var x = w * (0.06 + sr(i, 1) * 0.88) + Math.sin(t * 0.13 + i * 2) * w * 0.05;
          var y = h * (0.5 + 0.46 * Math.sin(t * (0.07 + sr(i, 2) * 0.09) + i * 1.9));
          var r = h * (0.08 + sr(i, 3) * 0.15), squash = 1 + 0.22 * Math.sin(t * 0.5 + i);
          sceneGlow(c, x, y, r * 1.7 / squash, r * 1.7 * squash, ["255,90,40", "255,40,120", "255,160,40"][i % 3], 0.45);
        }
        sceneGlow(c, w / 2, h * 1.05, w * 0.55, h * 0.3, "255,120,40", 0.45);
      },
      dune: function (c, w, h, t) {
        wash(c, w, h, "120,50,110", 0.45, 0.2);
        stars(c, w, h * 0.45, t, 70, 111, 0.001, 1.2);
        var x = w * 0.7, y = h * (0.42 + Math.sin(t * 0.05) * 0.03);
        sceneGlow(c, x, y, h * 0.55, h * 0.5, "255,150,90", 0.5);
        disc(c, x, y, h * 0.11, "rgba(255,215,150,0.85)");
        [["150,70,80", 0.66, 0.07, 3], ["110,45,70", 0.76, 0.09, 6], ["65,22,52", 0.88, 0.08, 11]].forEach(function (d, k) {
          c.fillStyle = "rgba(" + d[0] + ",0.82)"; c.beginPath(); c.moveTo(0, h);
          for (var px = 0; px <= w + 16; px += 16) { var u = (px + t * d[3]) / w; c.lineTo(px, h * d[1] - h * d[2] * (Math.sin(u * 4.1 + k * 2) * 0.7 + Math.sin(u * 9.3 + k) * 0.3)); }
          c.lineTo(w, h); c.fill();
        });
        sceneDrift(60, t, h, w, 0.06, false, function (i, a, b, z, f) { c.fillStyle = "rgba(255,210,160," + 0.45 * f * z + ")"; c.fillRect(b, h * 0.55 + a * 0.45, 3 + z * 7, 1.2); });
      },
      fondale: function (c, w, h, t) {
        wash(c, w, h, "5,70,95", 0.4, 0.7);
        for (var r = 0; r < 6; r++) {
          var x0 = w * (r / 6 + 0.05) + Math.sin(t * 0.17 + r) * w * 0.05;
          c.fillStyle = "rgba(170,240,255," + (0.04 + 0.025 * Math.sin(t * 0.6 + r * 2)) + ")";
          c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + w * 0.04, 0); c.lineTo(x0 - w * 0.07, h); c.lineTo(x0 - w * 0.2, h); c.fill();
        }
        for (var f = 0; f < 16; f++) {
          var dir = f % 2 ? 1 : -1, z = 0.4 + sr(f, 1) * 0.6, q = frac(sr(f, 2) + t * 0.02 * z);
          var fx = (dir > 0 ? q * 1.3 - 0.15 : 1.15 - q * 1.3) * w, fy = h * (0.12 + sr(f, 3) * 0.6) + Math.sin(t * 0.8 + f) * h * 0.025, s = h * 0.032 * z;
          c.save(); c.translate(fx, fy); c.scale(dir, 1);
          c.fillStyle = "rgba(" + (f % 3 ? "120,220,240" : "255,170,110") + "," + 0.65 * z + ")";
          c.beginPath(); c.ellipse(0, 0, s, s * 0.45, 0, 0, 6.283); c.fill();
          var tail = Math.sin(t * 7 + f) * s * 0.25;
          c.beginPath(); c.moveTo(-s * 0.8, 0); c.lineTo(-s * 1.6, -s * 0.45 + tail); c.lineTo(-s * 1.6, s * 0.45 + tail); c.fill();
          c.restore();
        }
        c.lineCap = "round";
        for (var a = 0; a < 26; a++) {
          var ax = (a + sr(a, 4)) / 26 * w, len = h * (0.08 + sr(a, 5) * 0.22);
          c.strokeStyle = a % 3 ? "rgba(30,140,110,0.6)" : "rgba(200,80,130,0.5)"; c.lineWidth = 4 + sr(a, 6) * 6;
          c.beginPath(); c.moveTo(ax, h);
          c.quadraticCurveTo(ax + Math.sin(t * 0.7 + a) * w * 0.012, h - len * 0.55, ax + Math.sin(t * 0.7 + a - 1) * w * 0.022, h - len); c.stroke();
        }
        sceneDrift(45, t, w, h, 0.05, true, function (i, x, y, z, fade) { c.strokeStyle = "rgba(210,245,255," + 0.45 * fade * z + ")"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 1 + z * z * 5, 0, 6.283); c.stroke(); });
      },
      vinile: function (c, w, h, t) {
        wash(c, w, h, "30,12,30", 0.5, 0.4);
        var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.47, accent = S.accent || "#1ed760";
        sceneGlow(c, cx, cy, R * 2, R * 1.6, "255,120,160", 0.25);
        disc(c, cx, cy, R, "rgba(8,8,12,0.75)");
        c.lineWidth = 1;
        for (var i = 0; i < 16; i++) { c.strokeStyle = "rgba(200,200,230," + (0.05 + 0.05 * (i % 4 === 0)) + ")"; c.beginPath(); c.arc(cx, cy, R * (0.38 + i * 0.038), 0, 6.283); c.stroke(); }
        c.save(); c.translate(cx, cy); c.rotate(t * 0.9);
        [0, 3.1416].forEach(function (a) {
          c.fillStyle = "rgba(255,255,255,0.07)"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a - 0.22, a + 0.22); c.fill();
        });
        var base = c.globalAlpha; c.globalAlpha = base * 0.55; disc(c, 0, 0, R * 0.3, accent); c.globalAlpha = base;
        disc(c, R * 0.17, 0, R * 0.035, "rgba(255,255,255,0.7)"); disc(c, 0, 0, R * 0.025, "rgba(0,0,0,0.9)");
        c.restore();
        sceneDrift(22, t, w, h, 0.04, true, function (i, x, y, z, f) {
          var s = 5 + z * 9;
          c.save(); c.translate(x, y); c.rotate(Math.sin(t + i) * 0.3);
          c.strokeStyle = c.fillStyle = "rgba(255,220,235," + 0.55 * f * z + ")"; c.lineWidth = 2;
          c.beginPath(); c.ellipse(0, 0, s * 0.6, s * 0.45, -0.4, 0, 6.283); c.fill();
          c.beginPath(); c.moveTo(s * 0.55, -s * 0.1); c.lineTo(s * 0.55, -s * 2); c.quadraticCurveTo(s * 1.4, -s * 1.6, s * 1.2, -s); c.stroke(); c.restore();
        });
      },
      mongolfiere: function (c, w, h, t) {
        wash(c, w, h, "60,120,200", 0.45, 0.1);
        sceneGlow(c, w * 0.2, h * 0.85, w * 0.45, h * 0.4, "255,180,120", 0.4);
        for (var k = 0; k < 8; k++) {
          var cx = (frac(sr(k, 1) + t * 0.006) * 1.4 - 0.2) * w, cy = h * (0.12 + sr(k, 2) * 0.6);
          for (var m = 0; m < 3; m++) sceneGlow(c, cx + (m - 1) * w * 0.045, cy - (m === 1 ? h * 0.02 : 0), w * 0.07, h * 0.045, "240,240,255", 0.16);
        }
        var cols = ["255,100,100", "255,190,70", "90,210,190", "180,130,255", "255,130,190"];
        for (var i = 0; i < 6; i++) {
          var z = 0.45 + sr(i, 3) * 0.55, q = frac(sr(i, 4) + t * 0.012 * z), s = h * 0.085 * z;
          var x = w * ((i + 0.5) / 6) + Math.sin(t * 0.25 + i * 2) * w * 0.03, y = h * (1.25 - q * 1.5);
          c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.4 + i) * 0.05);
          c.fillStyle = "rgba(" + cols[i % 5] + ",0.78)"; c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.7, -s * 0.2, -s * 1.05, -s * 1.5, 0, -s * 1.5); c.bezierCurveTo(s * 1.05, -s * 1.5, s * 1.7, -s * 0.2, 0, s); c.fill();
          c.fillStyle = "rgba(255,255,255,0.28)"; c.beginPath(); c.ellipse(0, -s * 0.35, s * 0.38, s * 1.12, 0, 0, 6.283); c.fill();
          c.strokeStyle = "rgba(60,40,40,0.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-s * 0.3, s * 0.8); c.lineTo(-s * 0.17, s * 1.45); c.moveTo(s * 0.3, s * 0.8); c.lineTo(s * 0.17, s * 1.45); c.stroke();
          c.fillStyle = "rgba(80,50,35,0.9)"; c.fillRect(-s * 0.2, s * 1.45, s * 0.4, s * 0.28); c.restore();
        }
        c.drawImage(plusStill("hills", w, h, function (g) { ridge(g, w, h, 0.95, 0.12, 2.7, "rgba(30,60,80,0.8)"); ridge(g, w, h, 1, 0.08, 5.9, "rgba(12,30,40,0.95)"); }), 0, 0);
      },
      mandala: function (c, w, h, t) {
        wash(c, w, h, "15,10,45", 0.5, 0.45);
        var cx = w / 2, cy = h / 2, R = Math.max(w, h) * 0.5, cols = ["255,110,180", "150,120,255", "80,200,255", "120,255,200", "255,200,110"];
        sceneGlow(c, cx, cy, R * 0.6, R * 0.6, "160,120,255", 0.25);
        c.save(); c.translate(cx, cy);
        for (var k = 0; k < 5; k++) {
          var n = 8 + k * 4, r = R * (0.2 + k * 0.17) * (1 + 0.05 * Math.sin(t * 0.5 - k * 0.8));
          c.save(); c.rotate(t * 0.045 * (k % 2 ? -1 : 1));
          c.strokeStyle = "rgba(" + cols[k] + ",0.26)"; c.lineWidth = 1.6; c.beginPath();
          for (var i = 0; i < n; i++) {
            var a = i / n * 6.283, b = 2.6 / n;
            c.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
            c.quadraticCurveTo(Math.cos(a - b) * r, Math.sin(a - b) * r, Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
            c.quadraticCurveTo(Math.cos(a + b) * r, Math.sin(a + b) * r, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55);
          }
          c.stroke(); c.restore();
        }
        c.restore();
        stars(c, w, h, t, 60, 121, 0.001, 1.2);
      },
      foresta: function (c, w, h, t) {
        wash(c, w, h, "15,60,65", 0.5, 0.25);
        sceneGlow(c, w * 0.3, h * 0.18, h * 0.5, h * 0.5, "200,255,220", 0.28);
        [[0.78, 0.3, "rgba(35,85,80,0.6)", 34, 1], [0.9, 0.4, "rgba(16,52,50,0.8)", 24, 2], [1.03, 0.52, "rgba(3,18,20,0.95)", 15, 3]].forEach(function (L, k) {
          c.drawImage(plusStill("wood" + k, w, h, function (g) {
            g.fillStyle = L[2];
            for (var i = 0; i < L[3]; i++) {
              var x = (i + sr(i, L[4]) * 0.8) / L[3] * w, th = h * L[1] * (0.55 + sr(i, L[4] + 5) * 0.6), y = h * L[0], tw = th * 0.2;
              for (var s = 0; s < 4; s++) { g.beginPath(); g.moveTo(x, y - th + s * th * 0.17); g.lineTo(x + tw * (0.5 + s * 0.22), y - th * 0.55 + s * th * 0.19); g.lineTo(x - tw * (0.5 + s * 0.22), y - th * 0.55 + s * th * 0.19); g.fill(); }
              g.fillRect(x - 2, y - th * 0.1, 4, th * 0.1);
            }
          }), 0, 0);
          for (var m = 0; m < 4; m++) sceneGlow(c, (frac(sr(m, k + 9) + t * 0.008 * (k + 1)) * 1.6 - 0.3) * w, h * (L[0] - 0.1), w * 0.24, h * 0.06, "170,220,210", 0.14);
        });
        sceneDrift(34, t, w, h, 0.018, true, function (i, x, y, z, f) { sceneGlow(c, x + Math.sin(t + i * 2) * 22, y, 3 + z * 6, 3 + z * 6, "220,255,130", f * (0.25 + 0.55 * Math.abs(Math.sin(t * 1.2 + i)))); });
      },
      sapone: function (c, w, h, t) {
        wash(c, w, h, "30,45,100", 0.45, 0.25);
        sceneDrift(24, t, w, h, 0.032, true, function (i, x, y, z, f) {
          var r = h * (0.025 + z * z * z * 0.13), wob = 1 + 0.04 * Math.sin(t * 2 + i);
          c.lineWidth = 2;
          ["255,130,210", "120,220,255", "190,255,170"].forEach(function (col, k) {
            var a = t * 0.6 + i + k * 2.094;
            c.strokeStyle = "rgba(" + col + "," + 0.55 * f + ")"; c.beginPath(); c.ellipse(x, y, r * wob, r / wob, 0, a, a + 2.3); c.stroke();
          });
          sceneGlow(c, x - r * 0.35, y - r * 0.4, r * 0.3, r * 0.22, "255,255,255", 0.8 * f);
          sceneGlow(c, x, y, r, r, "180,200,255", 0.1 * f);
        });
      },
      circuito: function (c, w, h, t) {
        wash(c, w, h, "4,30,45", 0.55, 0.4);
        c.lineWidth = 1.5; c.lineCap = "round";
        for (var i = 0; i < 26; i++) {
          var y0 = h * (i + 0.5) / 26, y1 = y0 + (sr(i, 1) - 0.5) * h * 0.22, x1 = w * (0.2 + sr(i, 2) * 0.4), x2 = x1 + Math.abs(y1 - y0);
          var col = i % 4 ? "60,230,210" : "150,130,255";
          c.strokeStyle = "rgba(" + col + ",0.14)"; c.beginPath(); c.moveTo(0, y0); c.lineTo(x1, y0); c.lineTo(x2, y1); c.lineTo(w, y1); c.stroke();
          var px = frac(sr(i, 3) + t * (0.06 + sr(i, 4) * 0.07)) * w;
          var py = px < x1 ? y0 : px > x2 ? y1 : y0 + (y1 - y0) * (px - x1) / (x2 - x1 || 1);
          sceneGlow(c, px, py, 26, 9, col, 0.9); disc(c, px, py, 2.2, "rgba(230,255,250,0.9)");
          disc(c, x2, y1, 3, "rgba(" + col + ",0.4)");
        }
        sceneGlow(c, w / 2, h / 2, w * 0.35, h * 0.35, "40,160,190", 0.18 + 0.06 * Math.sin(t * 1.3));
      }
    });
    Object.keys(PLUS_WORLDS).forEach(function (k) { SCENE_DRAW[k] = PLUS_WORLDS[k]; });

    var worldDeck = [], world = { name: null, last: null, lines: 0, age: 0, hold: 0 };
    function plusShuffle(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
      return a;
    }
    /* The next background: every world once before any comes back, with a
       couple of stretches of pure particles (null) shuffled in. */
    function worldNext() {
      if (!worldDeck.length) {
        worldDeck = plusShuffle(Object.keys(PLUS_WORLDS).concat([null, null]));
        if (worldDeck[worldDeck.length - 1] === world.last) worldDeck.unshift(worldDeck.pop());
      }
      world.name = world.last = worldDeck.pop();
      world.lines = 3 + Math.floor(Math.random() * 2); /* reference cadence */
      world.age = 0;
      return world.name;
    }
    /* Words that call up a picture win, for that line and the two after it.
       Without them the background keeps changing: every 3–4 lines, or after
       a few seconds if the lines are long. The reading's fallback guess
       (own === false) no longer pins one picture on the whole song. */
    function plusScene(mind) {
      if (mind && mind.own && mind.scene) {
        world.hold = 3; world.lines = 0; world.age = 0; /* reference cadence */
        return (world.name = mind.scene);
      }
      if (world.hold > 0) world.hold--;
      if (world.hold > 0) return world.name;
      if (!settings.stageWorlds) return (world.name = flowNext(FLOW_SCENES.indexOf(world.name) < 0 && world.name !== null));
      if (--world.lines < 0) return worldNext();
      return world.name;
    }
    /* Long lines and instrumental breaks: rotate on the clock too. */
    function worldTick(dt) {
      if (!settings.stageWorlds) return;
      world.age += dt;
      if (world.age < (world.hold > 0 ? 22 : 13)) return;
      world.hold = 0;
      sceneSet(worldNext(), 1);
    }

    /* ---------- word effects: everything gets its turn ----------
       One shuffled deck of all the effects. A phrase may still ask for a
       fitting one, but at most every third line and never one seen lately. */
    var fxDeck = [], fxRecent = [], fxTurn = 0;
    function plusPickFx(wanted) {
      var style = settings.stageStyle;
      var pool = style === "calma" ? FX_CALMA : style === "concerto" ? FX_CONCERTO : style === "cinema" ? FX_CINEMA : Object.keys(STAGE_FX);
      /* Reference frequencies: 60% catalogue memory, a semantic wish
         honoured one line in three. The 72% memory + 58% semantic
         version made the newer-feeling effects return too often and
         the familiar frequent ones too rarely. */
      var memory = Math.floor(pool.length * 0.6), recent = fxRecent.slice(-memory);
      function fresh(n) { return STAGE_FX[n] && pool.indexOf(n) >= 0 && recent.indexOf(n) < 0; }
      var name = null;
      fxTurn++;
      if (wanted && fxTurn % 3 === 0) {
        var fit = plusShuffle(wanted.filter(fresh));
        if (fit.length) name = fit[0];
      }
      if (!name) {
        if (!fxDeck.some(fresh)) fxDeck = plusShuffle(pool.slice());
        for (var i = fxDeck.length - 1; i >= 0 && !name; i--) if (fresh(fxDeck[i])) name = fxDeck[i];
      }
      name = name || pool[fxTurn % pool.length];
      var at = fxDeck.indexOf(name);
      if (at >= 0) fxDeck.splice(at, 1);
      fxRecent.push(name);
      if (fxRecent.length > 200) fxRecent.shift();
      return name;
    }

    /* two planes of slow dust in front of every scene, for depth */
    function plusDepth(c, w, h, t) {
      if (!scenes.layers.length) return;
      var depthA = 0;
      for (var i = 0; i < scenes.layers.length; i++) depthA = Math.max(depthA, scenes.layers[i].a || 0);
      if (depthA < 0.01) return;
      sceneDrift(18, t, w, h, 0.022, true, function (i, x, y, z, f) { sceneGlow(c, x, y, z * 4, z * 4, "255,255,255", 0.32 * f * depthA); });
      sceneDrift(5, t + 40, w, h, 0.04, true, function (i, x, y, z, f) { sceneGlow(c, x, y, z * h * 0.07, z * h * 0.07, "200,215,255", 0.1 * f * depthA); });
    }

    var REGIE = {
      gigante:     { min: 2, max: 9, span: 1800 },  /* one huge word at a time, flying through */
      karaoke:     { min: 2, max: 16, span: 1800 }, /* light fills the words as they are sung */
      manifesto:   { min: 3, max: 10, span: 2000 }, /* justified poster rows */
      fiume:       { min: 1, max: 12, span: 2200 }, /* giant outlined words flowing behind */
      arco:        { min: 2, max: 5, span: 2000 },  /* words on an arc, rocking */
      prospettiva: { min: 4, max: 16, span: 2600 }, /* a tilted page gliding to the horizon */
      tunnel:      { min: 1, max: 7, span: 2200 }   /* echoes of the line zooming outwards */
    };
    var regiaDeck = [], regiaCount = 0, regiaRecent = [], nextRegiaAt = 3;
    var deepRegiaAt = -99; /* shared with fondo/colonna in 14: one deep-page family */
    function plusPickRegia(text, spanMs, withArt) {
      if (!settings.stageRegie || withArt || reducedMotionQuery.matches || /^[•\s]*$/.test(text)) return null;
      regiaCount++;
      if (regiaCount < nextRegiaAt) return null; /* roughly one in four, never metronomic */
      nextRegiaAt = regiaCount + 3 + Math.floor(Math.random() * 3);
      var style = settings.stageStyle;
      var allowed = style === "calma" ? ["karaoke", "arco", "prospettiva"]
        : style === "concerto" ? ["gigante", "manifesto", "tunnel", "fiume"]
        : style === "cinema" ? ["prospettiva", "karaoke", "fiume", "gigante"]
        : Object.keys(REGIE);
      var n = text.trim().split(/\s+/).length;
      function fits(name) { var r = REGIE[name]; return allowed.indexOf(name) >= 0 && n >= r.min && n <= r.max && spanMs >= r.span && text.length < 90 &&
        regiaRecent.slice(-4).indexOf(name) < 0 && (name !== "prospettiva" || regiaCount - deepRegiaAt > 14); }
      if (!regiaDeck.some(fits)) regiaDeck = plusShuffle(Object.keys(REGIE).filter(function (k) { return regiaDeck.indexOf(k) < 0; })).concat(regiaDeck);
      for (var i = regiaDeck.length - 1; i >= 0; i--) if (fits(regiaDeck[i])) {
        var picked = regiaDeck.splice(i, 1)[0];
        regiaRecent.push(picked); if (regiaRecent.length > 12) regiaRecent.shift();
        if (picked === "prospettiva") deepRegiaAt = regiaCount;
        return picked;
      }
      return null;
    }
    function el(cls, text) {
      var s = document.createElement("span");
      s.className = cls;
      if (text != null) s.textContent = text;
      return s;
    }
    function play(node, frames, options) {
      var a = node.animate(frames, Object.assign({ fill: "both" }, options));
      stage.anims.push(a);
      return a;
    }
    /* estimated start and length of each word, from its syllables */
    function plusTiming(words, spanMs) {
      var weights = words.map(sungWeight), total = weights.reduce(function (a, b) { return a + b; }, 0);
      var singing = Math.min(spanMs * 0.86, Math.max(1100, total * 330)), at = 0;
      return weights.map(function (v) { var o = { from: at / total * singing, dur: v / total * singing }; at += v; return o; });
    }
    var SOFT = "cubic-bezier(0.45, 0, 0.55, 1)", GLIDE = "cubic-bezier(0.16, 1, 0.3, 1)";


    function plusBuild(kind, text, spanMs, holder, mind) {
      var words = text.trim().split(/\s+/), times = plusTiming(words, spanMs);
      var longest = words.reduce(function (a, b, i) { return b.length > words[a].length ? i : a; }, 0);
      var line = document.createElement("div");
      line.className = "st-line pl pl-" + kind;
      line.dataset.regia = kind;
      line.dataset.fx = kind;
      holder.appendChild(line);
      var nodes = [];
      function addWords(host) {
        words.forEach(function (w, i) {
          var s = el("pl-w" + (i === longest ? " pl-hot" : ""), w);
          if (settings.stageEmoji && mind && mind.emo[i]) {
            var emo = el("st-ch st-emo");
            emo.appendChild(emojiInline(mind.emo[i].icon));
            emo.dataset.move = mind.emo[i].move;
            emo.style.setProperty("--pop", (250 + i * 120) + "ms");
            s.appendChild(emo);
          }
          host.appendChild(s); nodes.push(s);
        });
      }
      function rise(delayStep) {
        nodes.forEach(function (n, i) {
          play(n, [{ opacity: 0, filter: "blur(12px)", translate: "0 0.6em" }, { opacity: 1, filter: "blur(0px)", translate: "0 0em" }],
            { duration: 900, delay: i * delayStep, easing: GLIDE });
        });
      }

      if (kind === "gigante") {
        addWords(line);
        /* Contextual composition: the key word and the last word sit on the
           optical centre; the others lean a little around it, more when the
           line is energetic or a chorus, less for long words. Sizes vary
           with importance, and the fit reserves room for each peak scale. */
        var seed = 0; for (var ci = 0; ci < text.length; ci++) seed = (seed * 31 + text.charCodeAt(ci)) % 997;
        var energy = clamp(words.length / Math.max(spanMs / 1000, 0.6) / 3.2, 0, 1);
        var spread = (scenes.chorus ? 1.25 : 0.75 + energy * 0.5);
        nodes.forEach(function (n, i) {
          var last = i === nodes.length - 1, key = i === longest;
          var peak = key ? 1.14 : last ? 1.11 : 0.98 + Math.min(0.1, words[i].length * 0.012);
          n.dataset.peak = peak.toFixed(3);
          n.style.zIndex = String(i + 1); /* later words cross above earlier ones */
          /* Every sung word sits on the optical centre, key or not: the
             old seeded offsets parked non-key words up to ~6vw/7vh away,
             which read as the huge word stuck top-left. Variety stays in
             peak scale and tilt, never in a displaced centre. */
          n.style.left = "50%"; n.style.top = "50%";
        });
        plusFit(line);
        /* Oversized raster: glyphs built larger and scaled down, so the
           peak and the flight out stay crisp instead of stretching.
           Trimmed from 2.1/2.6: peak stack is ~1.58x, so 1.85/2.05
           still supersamples while freeing bitmap budget for hero. */
        var rasterK = coarsePointerQuery.matches ? 1.85 : 2.05;
        nodes.forEach(function (n) {
          n.style.fontSize = parseFloat(n.style.fontSize) * rasterK + "px";
          n.style.transformOrigin = "50% 50%";
          n.style.backfaceVisibility = "hidden";
          /* Centre by negative margins measured on the inflated box, not
             by the independent translate property: scale/rotate keyframes
             plus a separate translate compose differently across TV
             browsers, and that composition is what left words off-centre.
             Margins are plain layout, identical everywhere. The padded
             halo box is symmetric, so its centre is the glyph centre. */
          n.style.translate = "none";
        });
        var inflatedSizes = nodes.map(function (n) { return [n.offsetWidth, n.offsetHeight]; });
        nodes.forEach(function (n, ni) {
          n.style.marginLeft = (-inflatedSizes[ni][0] / 2) + "px";
          n.style.marginTop = (-inflatedSizes[ni][1] / 2) + "px";
        });
        nodes.forEach(function (n, i) {
          var last = i === nodes.length - 1;
          var peak = parseFloat(n.dataset.peak || "1.08") / rasterK;
          var from = times[i].from; /* appears as it is sung, not before */
          var out = last ? spanMs : times[i + 1].from + 260;
          var dur = Math.max(420, out - from), inAt = Math.min(0.45, 280 / dur), outAt = Math.max(inAt + 0.05, 1 - 320 / dur);
          var tilt = ((i % 2 ? 2.2 : -2.2) * (i === longest || last ? 0.35 : 1));
          /* Dense smootherstep samples with linear joins: one continuous
             velocity profile, no easing-segment kink at the turn. */
          var frames = [], sampleMs = last ? 50 : 40;
          for (var ms = 0; ms <= dur; ms += sampleMs) {
            var u = ms / dur, scale, opacity, rotate, blur = 0, translate = "0vh 0vh";
            if (last) {
              var settleMs = Math.min(dur - 100, Math.max(520, dur * 0.34));
              if (ms < settleMs) {
                var a = smooth(ms / settleMs);
                scale = (0.52 / rasterK) + (peak - 0.52 / rasterK) * a;
                opacity = a; rotate = tilt * (1 - a); blur = 14 * (1 - a);
              } else {
                var age = ms - settleMs, phase = age / 2600 * Math.PI * 2, breath = Math.sin(phase);
                var env = smooth(Math.min(1, age / 900));
                scale = peak * (1 + env * 0.038 * breath);
                opacity = 1; rotate = env * 0.9 * (Math.sin(phase - 1.2) + Math.sin(1.2));
                translate = (env * 0.45 * (Math.cos(phase) - 1)).toFixed(3) + "vh " + (env * -1.6 * breath).toFixed(3) + "vh";
              }
            } else {
              var inMs = Math.min(240, dur * 0.42), outMs = Math.max(inMs + 120, dur - Math.min(280, dur * 0.42));
              if (ms < inMs) {
                var a2 = smooth(ms / inMs);
                scale = (0.52 / rasterK) + (peak - 0.52 / rasterK) * a2;
                opacity = a2; rotate = tilt * (1 - a2); blur = 14 * (1 - a2);
              } else if (ms < outMs) {
                var holdU = (ms - inMs) / Math.max(1, outMs - inMs);
                var holdPulse = Math.pow(Math.sin(holdU * Math.PI), 2);
                scale = peak * (1 + 0.05 * holdPulse);
                opacity = 1; rotate = tilt * 0.3 * holdPulse;
              } else {
                var a3 = smooth((ms - outMs) / Math.max(1, dur - outMs));
                scale = peak + (1.42 / rasterK - peak) * a3;
                opacity = 1 - a3; rotate = 0; blur = 12 * a3;
              }
            }
            frames.push({ opacity: clamp(opacity, 0, 1), scale: scale.toFixed(4), rotate: rotate.toFixed(3) + "deg", translate: translate, filter: "blur(" + blur.toFixed(3) + "px)", offset: clamp(u, 0, 1) });
          }
          if (frames[frames.length - 1].offset < 1) {
            var endFrame = Object.assign({}, frames[frames.length - 1], { offset: 1 });
            if (!last) endFrame.opacity = 0;
            frames.push(endFrame);
          }
          play(n, frames, { duration: dur, delay: from, easing: "linear" });
        });
      } else if (kind === "karaoke") {
        addWords(line);
        plusFit(line);
        rise(55);
        nodes.forEach(function (n, i) {
          play(n, [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }], { duration: Math.max(160, times[i].dur), delay: times[i].from, easing: "linear" });
          play(n, [{ scale: "1" }, { scale: "1.09", offset: 0.4 }, { scale: "1" }], { duration: Math.max(500, times[i].dur * 1.5), delay: times[i].from, easing: SOFT });
        });
      } else if (kind === "manifesto") {
        var rows = [], rowStarts = [], size = Math.max(1, Math.round(words.join(" ").length / Math.min(4, Math.ceil(words.length / 2)))), cur = [], curStart = 0;
        words.forEach(function (w, wi) { if (!cur.length) curStart = wi; cur.push(w); if (cur.join(" ").length >= size) { rows.push(cur.join(" ")); rowStarts.push(curStart); cur = []; } });
        if (cur.length) { rows.push(cur.join(" ")); rowStarts.push(curStart); }
        rows.forEach(function (r, i) {
          var row = el("pl-row" + (i % 3 === 1 ? " pl-fill" : i % 3 === 2 ? " pl-line" : ""), r);
          line.appendChild(row); nodes.push(row);
        });
        plusFit(line);
        var step = Math.min(420, spanMs * 0.4 / rows.length);
        nodes.forEach(function (n, i) {
          var side = i % 2 ? 1 : -1;
          play(n, [{ opacity: 0, translate: side * 20 + "% 0", filter: "blur(10px)" }, { opacity: 1, translate: "0% 0", filter: "blur(0px)" }],
            { duration: 1000, delay: i * step, easing: GLIDE });
          /* Reference drift: constant linear velocity. SOFT easing
             stopped at both ends and peaked mid-line, still moving
             when the poster was replaced. No colour animation: its
             backwards fill overrode the accent row until onset. */
          play(n, [{ transform: "translateX(" + (-side * 1.6) + "%) scale(0.97)" }, { transform: "translateX(" + (side * 1.6) + "%) scale(1.03)" }],
            { duration: spanMs + 1400, easing: "linear" });
        });
      } else if (kind === "fiume") {
        var key = words[longest].replace(/[^\p{L}\p{N}']/gu, "") || words[longest];
        for (var r = 0; r < 4; r++) {
          var river = el("pl-river pl-river" + r);
          river.setAttribute("aria-hidden", "true");
          var chunk = new Array(Math.ceil(16 / Math.max(2, key.length)) + 2).join(key + " · ");
          var track = el("pl-track");
          track.appendChild(el("", chunk)); track.appendChild(el("", chunk));
          river.appendChild(track); line.appendChild(river);
          play(river, [{ opacity: 0 }, { opacity: 1 }], { duration: 1400, delay: r * 120, easing: SOFT });
          /* two identical halves: the loop has no seam */
          /* Constant river drift: linear is intentional, easing would
             make the seamless loop pulse and jump at the restart. */
          play(track, r % 2 ? [{ translate: "-50% 0" }, { translate: "0% 0" }] : [{ translate: "0% 0" }, { translate: "-50% 0" }],
            { duration: 16000 + r * 3500, iterations: Infinity, easing: "linear" });
        }
        var front = el("pl-front"); line.appendChild(front);
        addWords(front);
        plusFit(line);
        rise(Math.min(140, spanMs * 0.3 / words.length));
      } else if (kind === "arco") {
        var box = el("pl-arc"); line.appendChild(box);
        words.forEach(function (w, i) {
          var seat = el("pl-seat"), s = el("pl-w" + (i === longest ? " pl-hot" : ""), w);
          seat.appendChild(s); box.appendChild(seat); nodes.push(s);
        });
        plusFit(line);
        rise(Math.min(180, spanMs * 0.35 / words.length));
        var arcFrames = [], arcWordFrames = [];
        for (var af = 0; af <= 72; af++) {
          var aa = af / 72 * Math.PI * 2;
          arcFrames.push({ rotate: (2.2 * Math.sin(aa)).toFixed(3) + "deg", offset: af / 72 });
          arcWordFrames.push({ transform: "translateY(" + (-0.06 + 0.06 * Math.cos(aa)).toFixed(4) + "em)", offset: af / 72 });
        }
        play(box, arcFrames, { duration: 7200, iterations: Infinity, easing: "linear" });
        nodes.forEach(function (n, i) {
          play(n, arcWordFrames,
            { duration: 2600, delay: i * 190, iterations: Infinity, easing: "linear" });
        });
      } else if (kind === "prospettiva") {
        /* Reference page: the whole phrase glides as one tilted page,
           fitted inside the frame. No protagonist word centred alone,
           no oversized page extending past the left edge. */
        var page = el("pl-page"); line.appendChild(page);
        addWords(page);
        plusFit(line);
        /* Moderate oversampled page raster, inflated synchronously in
           build before first paint: container, gaps and font scale by k
           together (same wrap/composition), frame scale divides by k.
           Area cap makes it skip itself on very large screens. */
        var pageK = 1, pw = page.offsetWidth, ph = page.offsetHeight;
        var pageFont = parseFloat(getComputedStyle(line).fontSize) || 0;
        if (pw && ph && pageFont) {
          var coarseP = coarsePointerQuery.matches;
          pageK = Math.min(coarseP ? 1.35 : 1.5,
            Math.sqrt((coarseP ? 2000000 : 3200000) / Math.max(1, pw * ph)) /
              Math.min(window.devicePixelRatio || 1, 2));
          if (pageK >= 1.2) {
            page.style.width = (pw * pageK).toFixed(1) + "px";
            page.style.maxWidth = "none"; page.style.flex = "0 0 auto";
            line.style.fontSize = (pageFont * pageK).toFixed(2) + "px";
          } else pageK = 1;
        }
        var pageFrames = [], pageMs = spanMs + 1500;
        for (var pf = 0; pf <= 192; pf++) {
          var pu = pf / 192, pe = pu * pu * pu * (pu * (pu * 6 - 15) + 10);
          var breath = Math.sin(pu * Math.PI * 2) * 0.012 * Math.sin(Math.PI * pu);
          pageFrames.push({ transform: "rotateX(" + (34 - 21 * pe).toFixed(3) + "deg) rotateY(" +
            (Math.sin(pu * Math.PI * 2) * 3.2 * Math.sin(Math.PI * pu)).toFixed(3) + "deg) translateY(" +
            (16 - 27 * pe).toFixed(3) + "%) scale(" + ((1.06 - 0.1 * pe + breath) / pageK).toFixed(5) + ")", offset: pu });
        }
        play(page, pageFrames, { duration: pageMs, easing: "linear" });
        var settleMs = Math.max(900, Math.min(pageMs - 500, times[times.length - 1].from + 700));
        nodes.forEach(function (n, i) {
          play(n, [{ opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: 700, delay: times[i].from * 0.7, easing: SOFT });
          if (i < nodes.length - 1)
            play(n, [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0.42, filter: "blur(1.5px)" }],
              { duration: 1100, delay: settleMs, easing: SOFT, fill: "forwards" });
          else
            play(n, [{ scale: "1" }, { scale: "1.045" }, { scale: "1" }],
              { duration: 2600, delay: settleMs, iterations: Infinity, easing: "ease-in-out", composite: "add" });
        });
      } else if (kind === "tunnel") {
        for (var e = 0; e < 4; e++) {
          var echo = el("pl-echo", text); echo.setAttribute("aria-hidden", "true");
          line.appendChild(echo);
          /* Sampled perspective zoom: slow near the face, faster as the
             echo passes the camera, opacity zero at both loop ends so
             the seam is invisible and velocity never reads constant. */
          var echoFrames = [];
          for (var ef = 0; ef <= 64; ef++) {
            var eu = ef / 64;
            echoFrames.push({ scale: Math.exp(eu * Math.log(2.6)).toFixed(5),
              opacity: (0.52 * Math.pow(Math.sin(Math.PI * eu), 1.5)).toFixed(4), offset: eu });
          }
          play(echo, echoFrames, { duration: 3200, delay: 500 + e * 800, iterations: Infinity, easing: "linear", fill: "backwards" });
        }
        var face = el("pl-front"); line.appendChild(face);
        addWords(face);
        plusFit(line);
        rise(Math.min(150, spanMs * 0.3 / words.length));
        var faceFrames = [];
        for (var ff = 0; ff <= 60; ff++) {
          var fu = ff / 60, fv = fu * fu * fu * (fu * (fu * 6 - 15) + 10);
          faceFrames.push({ scale: (0.94 + 0.13 * fv).toFixed(5), offset: fu });
        }
        play(face, faceFrames, { duration: spanMs + 800, easing: "linear" });
      }
      if (kind !== "manifesto" && nodes[longest])
        hotArrival(nodes[longest], times[longest].from, line,
          kind === "gigante" || kind === "karaoke" ? { scale: 1, halo: kind === "karaoke" }
          : kind === "prospettiva" ? { scale: 1.03, halo: false } : {});
      if (settings.stageBlink) {
        var hot = line.querySelector(".pl-hot");
        /* a slow pulse, about one per second: visible but never a strobe */
        if (hot && kind !== "karaoke" && kind !== "gigante")
          play(hot, [{ color: "var(--accent)" }, { color: "#fff" }, { color: "var(--accent)" }],
            { duration: 1100, delay: times[longest].from + 700, iterations: 4, easing: SOFT, fill: "none" });
      }
      return line;
    }

    function plusFit(line) {
      var holder = $("stageText"), kind = line.dataset.regia;
      var W = line.clientWidth, H = line.clientHeight;
      if (!W || !H) return;
      /* Real content box (emoji included: it lives inside the word).
         Offsets ignore animations, so this is the resting composition. */
      var fitNodes = Array.from(line.querySelectorAll(".pl-w"));
      var arcBoxEl = line.querySelector(".pl-arc");
      function contentBox(selector) {
        var nodes = selector === ".pl-w" ? fitNodes : Array.from(line.querySelectorAll(selector)), box = null;
        nodes.forEach(function (n) {
          var at = inLine(n, line), x = at.x, y = at.y;
          if (kind === "arco" && n.parentNode && n.parentNode.classList.contains("pl-seat") && arcBoxEl) {
            var seat = n.parentNode, u = ((seat.offsetLeft - arcBoxEl.offsetLeft) + seat.offsetWidth / 2 - arcBoxEl.offsetWidth / 2) / (W / 2);
            y += u * u * H * 0.22 - H * 0.04; /* seat arc drop, applied after fit */
          }
          if (!box) box = { x0: x, y0: y, x1: x + n.offsetWidth, y1: y + n.offsetHeight };
          else {
            box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y);
            box.x1 = Math.max(box.x1, x + n.offsetWidth); box.y1 = Math.max(box.y1, y + n.offsetHeight);
          }
        });
        if (box) { box.w = box.x1 - box.x0; box.h = box.y1 - box.y0; }
        return box;
      }
      /* Centre the visual weight on the optical centre. The base
         translate adds under every composite:"add" entrance, alive,
         hold and exit move, so the composition stays centred through
         the whole animation instead of only at rest. */
      function centre(box, target, lim) {
        if (!box || !target) return;
        lim = lim || 0.08;
        var dx = clamp(W / 2 - (box.x0 + box.x1) / 2, -W * lim, W * lim);
        var dy = clamp(H / 2 - (box.y0 + box.y1) / 2, -H * lim, H * lim);
        target.style.translate = (Math.abs(dx) > 2 || Math.abs(dy) > 2)
          ? dx.toFixed(1) + "px " + dy.toFixed(1) + "px" : "";
      }
      if (kind === "gigante") {
        /* One common height for the whole phrase: short words no longer
           tower over long ones. Reads are batched before writes. */
        var giantNodes = Array.from(line.querySelectorAll(".pl-w"));
        giantNodes.forEach(function (n) { n.style.fontSize = "100px"; });
        var widths = giantNodes.map(function (n) { return Math.max(1, n.offsetWidth); });
        var common = H * 0.52 / 1.14; /* breath 1.038 x alive 1.005 x camera 1.09 reserve */
        giantNodes.forEach(function (n, i) {
          var peak = parseFloat(n.dataset.peak || "1.11");
          common = Math.min(common, 100 * W * 0.88 / (widths[i] * peak));
        });
        giantNodes.forEach(function (n) { n.style.fontSize = common + "px"; });
        return;
      }
      if (kind === "manifesto") {
        var rows = Array.from(line.querySelectorAll(".pl-row"));
        /* Reserve for the row drift (scale 1.03), camera (1.09), alive
           and chorus swell on top: a row fitted to the full line width
           used to cross the screen edge once everything stacked. */
        rows.forEach(function (r) { r.style.fontSize = "100px"; });
        /* A one-row manifesto is a protagonist line, not a poster block:
           use the empty frame. Multi-row values are unchanged. */
        var oneRow = rows.length === 1;
        var sizes = rows.map(function (r) { return Math.min(100 * W * (oneRow ? 0.92 : 0.72) / r.offsetWidth, H * (oneRow ? 0.48 : 0.29)); });
        var total = sizes.reduce(function (a, b) { return a + b * 1.04; }, 0), k = Math.min(1, H * (oneRow ? 0.76 : 0.64) / total);
        rows.forEach(function (r, i) { r.style.fontSize = sizes[i] * k + "px"; });
        /* No centre() write on the line: inline translate is suppressed
           by the replace entrance and reappears in one step at its end,
           and drops instantly at exit start. Reference has no offset. */
        return;
      }
      var box = line.querySelector(".pl-front, .pl-page, .pl-arc") || line;
      var lo = 16, hi = Math.min(H * 0.38, holder.clientWidth * (kind === "arco" ? 0.13 : 0.19));
      /* Fit the whole wrapped composition, not just the tallest stack
         and the widest single word: a row that fills the line exactly
         is pushed past the edge by camera + alive + chorus scale. */
      var maxW = W * (kind === "prospettiva" ? 0.74 : kind === "karaoke" || kind === "arco" ? 0.82 : 0.84), maxH = H * (kind === "prospettiva" ? 0.52 : 0.66); /* cumulative camera/alive/chorus reserve */ /* fiume/tunnel front stays protagonist over its backdrop */
      for (var i = 0; i < 9; i++) {
        var mid = (lo + hi) / 2;
        line.style.fontSize = mid + "px";
        var cb = contentBox(".pl-w");
        var wide = fitNodes.every(function (n) { return n.offsetWidth <= W * (kind === "prospettiva" ? 0.68 : 0.82); });
        if (cb && cb.w <= maxW && cb.h <= maxH && wide) lo = mid; else hi = mid;
      }
      line.style.fontSize = lo + "px";
      /* Wrap changes can make the search non-monotonic: verify the
         final box and shrink until it truly fits, emoji included. */
      for (var guard = 0; guard < 4; guard++) {
        var fin = contentBox(".pl-w");
        if (!fin || (fin.w <= maxW && fin.h <= maxH)) break;
        lo *= Math.min(maxW / fin.w, maxH / fin.h) * 0.98;
        line.style.fontSize = lo + "px";
      }
      /* Same one-row protagonist boost as the plain fit, scaled
         analytically from the verified resting box before paint.
         Karaoke/fiume/tunnel/arco: box 0.82-0.84 -> 0.94 of the line,
         height 0.66 -> 0.78, cap 0.38H/0.19W -> 0.54H/0.27W (arco
         0.13W -> 0.19W); no chorus pulse here, so camera x alive peaks
         near 87% of viewport width. Prospettiva keeps more reserve for
         its page scale/tilt/translate: box 0.74 -> 0.88, height
         0.52 -> 0.66, cap 0.38H/0.19W -> 0.52H/0.27W. A phrase that rests on more
         than one row keeps the baseline fit exactly; verification can
         only shrink back toward it, never wrap or settle. */
      fin = contentBox(".pl-w");
      if (fin && fin.w > 0 && fin.h > 0) {
        var rowTops = [], widestWord = 0;
        fitNodes.forEach(function (n) {
          var at = inLine(n, line);
          widestWord = Math.max(widestWord, n.offsetWidth);
          if (!rowTops.some(function (top) { return Math.abs(top - at.y) < Math.max(2, lo * 0.25); })) rowTops.push(at.y);
        });
        if (rowTops.length === 1) {
          var baseLo = lo;
          var boostMaxW = W * (kind === "prospettiva" ? 0.88 : 0.94);
          var boostMaxH = H * (kind === "prospettiva" ? 0.66 : 0.78);
          var boostCap = Math.min(H * (kind === "prospettiva" ? 0.52 : 0.54),
            holder.clientWidth * (kind === "arco" ? 0.19 : 0.27));
          var boostWordW = W * (kind === "prospettiva" ? 0.86 : 0.94);
          var boostScale = Math.min(boostCap / lo, boostMaxW / fin.w,
            boostMaxH / fin.h, boostWordW / Math.max(1, widestWord));
          if (boostScale > 1.01) {
            lo *= boostScale;
            line.style.fontSize = lo + "px";
            fin = contentBox(".pl-w");
            for (var boostGuard = 0; boostGuard < 4 && fin &&
                (fin.w > boostMaxW * 1.01 || fin.h > boostMaxH * 1.01); boostGuard++) {
              lo *= 0.98;
              line.style.fontSize = lo + "px";
              fin = contentBox(".pl-w");
            }
            /* Re-check the row count at the boosted size: flex wrap
               must not turn the protagonist line into two rows. */
            var boostedTops = [];
            fitNodes.forEach(function (n) {
              var at = inLine(n, line);
              if (!boostedTops.some(function (top) { return Math.abs(top - at.y) < Math.max(2, lo * 0.25); })) boostedTops.push(at.y);
            });
            if (lo < baseLo || boostedTops.length !== 1) {
              lo = baseLo;
              line.style.fontSize = lo + "px";
            }
          }
        }
      }
      if (kind === "arco") {
        var seats = Array.from(line.querySelectorAll(".pl-seat"));
        var cx = box.offsetWidth / 2;
        seats.forEach(function (seat) {
          var u = ((seat.offsetLeft - box.offsetLeft) + seat.offsetWidth / 2 - cx) / (W / 2); /* seat coords are line-relative */
          seat.style.transform = "translateY(" + (u * u * H * 0.22 - H * 0.04).toFixed(1) + "px) rotate(" + (u * 17).toFixed(2) + "deg)";
        });
      }
      /* Prospettiva settles its last word on the centre itself, and
         fiume/tunnel keep their front block centred by flex: only the
         plain wrapped compositions (karaoke, arco) need the nudge. */
      if (kind === "karaoke") { /* no line centre offset: see manifesto note */ }
      else if (kind === "arco") centre(contentBox(".pl-w"), box);
    }

    /* ---------- soft blink on the edges at the start of a chorus ---------- */
    function plusEdge(strong) {
      if (!settings.stageBlink || reducedMotionQuery.matches) return;
      var edge = $("plusEdge");
      /* Start from the current opacity: cancelling a running swell
         dropped the edge glow to zero in one frame. */
      var edgeNow = parseFloat(getComputedStyle(edge).opacity) || 0;
      edge.getAnimations().forEach(function (a) { a.cancel(); });
      edge.animate([{ opacity: edgeNow }, { opacity: strong ? 0.85 : 0.5, offset: 0.18 }, { opacity: 0.12, offset: 0.45 },
        { opacity: strong ? 0.7 : 0.4, offset: 0.64 }, { opacity: 0 }], { duration: 1900, easing: "ease-in-out" });
    }

    /* ---------- a living sky behind Player, Testi and Orologio ---------- */
    var sky = { canvas: null, a: 0, last: 0, raf: 0, t: 0, speed: 1, line: "", pulse: 0, glow: 0 };
    function skyWanted() {
      return settings.skyMode !== "off" && !document.hidden && !reducedMotionQuery.matches && settings.layout !== "stage" && settings.layout !== "devices";
    }
    function skyFrame(now) {
      sky.raf = 0;
      /* half resolution is enough for soft shapes; up to 60 fps so they glide */
      if (sky.last && now - sky.last < 14) { sky.raf = requestAnimationFrame(skyFrame); return; }
      var dt = sky.last ? Math.min((now - sky.last) / 1000, 0.1) : 0.033;
      sky.last = now;
      var switching = sky.mode && settings.skyMode !== "off" && sky.mode !== settings.skyMode;
      if (settings.layout === "stage") sky.a = 0; /* Player sky never fades through Scena */
      sky.a += ((skyWanted() && !switching ? 1 : 0) - sky.a) * (1 - Math.exp(-dt * (switching ? 5 : 2)));
      /* the old sky has faded out: now the new one can come in */
      if (settings.skyMode !== "off" && (!sky.mode || (switching && sky.a < 0.03))) sky.mode = settings.skyMode;
      /* slows down in pause, and every new line gives it a soft swell */
      sky.speed += ((effectivePlaying() ? 1 : 0.35) - sky.speed) * (1 - Math.exp(-dt * 1.5));
      if (S.duoLyricKey !== sky.line) { sky.line = S.duoLyricKey; sky.pulse = 1; }
      sky.pulse *= Math.exp(-dt * 1.3);
      sky.glow += (sky.pulse - sky.glow) * (1 - Math.exp(-dt * 4));
      sky.t += dt * sky.speed * (1 + sky.glow * 0.7);
      var cv = sky.canvas;
      if (!cv._w || (cv._n = (cv._n || 0) + 1) > 120) { cv._n = 0; cv._w = Math.round(cv.clientWidth / 2); cv._h = Math.round(cv.clientHeight / 2); }
      var w = cv._w, h = cv._h;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      var c = cv.getContext("2d"), t = sky.t, col = S.accent || "#1ed760";
      c.clearRect(0, 0, w, h);
      if (sky.a > 0.01) {
        /* a soft light in the colour of the cover, wandering behind it all */
        var gx = w * (0.5 + 0.3 * Math.sin(t * 0.11)), gy = h * (0.5 + 0.28 * Math.sin(t * 0.083 + 2));
        var hr = w * (0.38 + sky.glow * 0.08);
        c.globalAlpha = sky.a * (0.07 + sky.glow * 0.09);
        c.drawImage(glowSprite(), gx - hr, gy - hr, hr * 2, hr * 2); /* cached sprite, no gradient per frame */
        c.globalAlpha = sky.a;
        if (sky.mode === "stelle") {
          stars(c, w, h, t, 150, 61, 0.002, 1.3);
          sceneDrift(12, t, w, h, 0.012, true, function (i, x, y, z, f) { sceneGlow(c, x, y, 4 + z * 5, 4 + z * 5, "210,225,255", 0.7 * f); });
          var q = frac(t / 9), k0 = Math.floor(t / 9);
          if (q < 0.14) {
            var p = q / 0.14, mx = w * (0.1 + sr(k0, 2) * 0.6) + p * w * 0.22, my = h * (0.05 + sr(k0, 3) * 0.3) + p * h * 0.14;
            var tail = c.createLinearGradient(mx, my, mx - w * 0.08, my - h * 0.05);
            tail.addColorStop(0, "rgba(255,255,255," + Math.sin(Math.PI * p) + ")"); tail.addColorStop(1, "rgba(255,255,255,0)");
            c.strokeStyle = tail; c.lineWidth = 1.5; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx - w * 0.08, my - h * 0.05); c.stroke();
          }
        } else if (sky.mode === "bolle") {
          sceneDrift(38, t, w, h, 0.025, true, function (i, x, y, z, f) {
            var r = h * (0.015 + z * z * 0.085);
            c.globalAlpha = sky.a * f;
            if (i % 3) sceneGlow(c, x, y, r, r, "255,255,255", 0.16);
            c.fillStyle = col; c.globalAlpha = sky.a * f * 0.09; c.beginPath(); c.arc(x, y, r * 0.7, 0, 6.283); c.fill();
            c.strokeStyle = col; c.globalAlpha = sky.a * f * 0.35; c.lineWidth = 1; c.stroke();
          });
        } else if (sky.mode === "aurora") {
          stars(c, w, h * 0.7, t, 60, 71, 0.001, 1);
          var auroraCols = ["80,255,170", "90,180,255", "190,110,255"];
          for (var b = 0; b < 3; b++) for (var u = 0; u <= 36; u++) {
            var v = u / 36, y0 = h * (0.2 + b * 0.16 + 0.1 * Math.sin(v * 4 + t * 0.2 + b * 2) + 0.04 * Math.sin(v * 11 - t * 0.3));
            sceneGlow(c, v * w, y0, w * 0.04, h * 0.2, auroraCols[b], 0.09 + 0.05 * Math.sin(v * 15 + t * 0.6 + b));
          }
        } else {
          c.strokeStyle = col; c.lineWidth = 1;
          for (var k = 0; k < 3; k++) {
            c.globalAlpha = sky.a * 0.14;
            for (var j = 0; j < 5; j++) {
              c.beginPath();
              for (var x = 0; x <= w + 12; x += 12)
                c.lineTo(x, h * (0.3 + k * 0.24) + j * 5 + Math.sin(x / w * (3 + k) + t * (0.16 + k * 0.05) + j * 0.22) * h * 0.1 + Math.sin(x / w * 8 - t * 0.21 + k) * h * 0.03);
              c.stroke();
            }
          }
          c.globalAlpha = sky.a;
          sceneDrift(34, t, w, h, 0.02, true, function (i, x, y, z, f) {
            var r = i % 7 === 0 ? 10 + z * 22 : 1.5 + z * 3;
            sceneGlow(c, x, y, r, r, "255,255,255", (i % 7 === 0 ? 0.1 : 0.35 + 0.25 * Math.sin(t * 1.4 + i)) * f);
          });
        }
        c.globalAlpha = 1;
      }
      if (skyWanted() || sky.a > 0.01) sky.raf = requestAnimationFrame(skyFrame);
      else sky.last = 0;
    }
    function plusSky() { if (!sky.raf && (skyWanted() || sky.a > 0.01)) { sky.last = 0; sky.raf = requestAnimationFrame(skyFrame); } }

    /* ---------- wiring: settings switches and layers ---------- */
    (function () {
      var back = $("backdrop");
      sky.canvas = document.createElement("canvas");
      sky.canvas.id = "plusSky";
      back.insertBefore(sky.canvas, back.querySelector(".bg-vignette"));
      var edge = document.createElement("div");
      edge.id = "plusEdge"; edge.setAttribute("aria-hidden", "true");
      $("stageView").appendChild(edge);

      var buttons = Array.from(document.querySelectorAll("[data-key]"), function (b) {
        var key = b.dataset.key;
        b.addEventListener("click", function () {
          settings[key] = !settings[key];
          if (key === "stageRegie" || key === "stageWorlds") stage.key = "";
          saveSettings(); renderLayout();
        });
        return [key, b];
      });

      /* tabs: one short page at a time */
      var tabs = Array.from(document.querySelectorAll("#settings [data-tab]"));
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          tabs.forEach(function (o) { o.setAttribute("aria-selected", o === tab ? "true" : "false"); });
          document.querySelectorAll("#settings [data-panel]").forEach(function (p) { p.classList.toggle("on", p.dataset.panel === tab.dataset.tab); });
          document.querySelector("#settings .set-body").scrollTop = 0;
        });
      });
      var skyChips = Array.from(document.querySelectorAll("[data-sky]"));
      skyChips.forEach(function (b) {
        b.addEventListener("click", function () { settings.skyMode = b.dataset.sky; saveSettings(); renderLayout(); });
      });

      /* delay: every control moves the one slider, which does the rest */
      var bar = document.createElement("div");
      bar.id = "syncBar"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Ritardo del testo");
      bar.innerHTML = '<button type="button" data-nav data-sync-step="-500">−0,5</button><button type="button" data-nav data-sync-step="-100">−0,1</button>' +
        '<div><strong class="tnum" id="syncBarVal"></strong><small>ritardo testo</small></div>' +
        '<button type="button" data-nav data-sync-step="100">+0,1</button><button type="button" data-nav data-sync-step="500">+0,5</button>' +
        '<button type="button" data-nav id="syncBarClose" aria-label="Chiudi">✕</button>';
      appEl.appendChild(bar);
      var hideTimer = 0, pinned = false;
      function label() { $("syncBarVal").textContent = $("syncOffsetVal").textContent; }
      function showBar(keep) {
        pinned = pinned || keep;
        label(); bar.classList.add("on");
        clearTimeout(hideTimer);
        if (!pinned) hideTimer = setTimeout(closeBar, 2500);
      }
      function closeBar() { pinned = false; bar.classList.remove("on"); }
      function setSync(ms) {
        var slider = $("syncOffset");
        slider.value = clamp(ms, -SYNC_LIMIT_MS, SYNC_LIMIT_MS);
        slider.dispatchEvent(new Event("input"));
        renderLayout(); label();
      }
      document.addEventListener("click", function (event) {
        var step = event.target.closest("[data-sync-step]");
        if (step) setSync(settings.syncOffsetMs + Number(step.dataset.syncStep));
      }, true);
      document.querySelectorAll(".sync-bar-open").forEach(function (b) {
        b.addEventListener("click", function () { toggleSettings(false); showBar(true); });
      });
      document.querySelectorAll(".sync-tab-open").forEach(function (b) {
        b.addEventListener("click", function () {
          var tab = document.querySelector('#settings [data-tab="sync"]');
          if (tab) tab.click();
        });
      });
      $("syncBarClose").addEventListener("click", closeBar);
      document.addEventListener("keydown", function (event) {
        if (event.target.matches("input[type=text], textarea") || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === "," || event.key === ".") { toggleSettings(false); setSync(settings.syncOffsetMs + (event.key === "," ? -100 : 100)); showBar(false); }
        else if (event.key === "Escape" && bar.classList.contains("on")) { event.stopImmediatePropagation(); closeBar(); }
      }, true);

      var render = renderLayout;
      renderLayout = function () {
        render.apply(this, arguments);
        buttons.forEach(function (p) { p[1].setAttribute("aria-checked", settings[p[0]] ? "true" : "false"); });
        appEl.classList.toggle("blink-on", settings.stageBlink);
        skyChips.forEach(function (b) { var on = b.dataset.sky === settings.skyMode; b.classList.toggle("sel", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
        plusSky();
      };
      document.addEventListener("visibilitychange", plusSky);
    })();

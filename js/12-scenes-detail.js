"use strict";
    /* ---------- richer versions of the built-in scenes ----------
       Same names, so the phrase reading keeps choosing them. Static parts
       are painted once per size (plusStill, from 11-stage-plus.js, which
       is only called while drawing, after every script has loaded). */
    function disc(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }

    SCENE_DRAW.notte = function (c, w, h, t) {
      wash(c, w, h, "18,24,80", 0.6, 0.12);
      stars(c, w, h * 0.85, t, 220, 81, 0.0025, 1.8);
      var mx = w * 0.82, my = h * 0.22 + Math.sin(t * 0.2) * 5, r = h * 0.095;
      sceneGlow(c, mx, my, r * 5, r * 5, "170,190,255", 0.25);
      sceneGlow(c, mx, my, r * 2, r * 2, "235,240,255", 0.45);
      [1.45, 1.9].forEach(function (k, i) { c.strokeStyle = "rgba(200,215,255," + (0.12 - i * 0.04 + 0.03 * Math.sin(t * 0.7 + i)) + ")"; c.lineWidth = 1.5; c.beginPath(); c.arc(mx, my, r * k, 0, 6.283); c.stroke(); });
      var size = Math.ceil(r * 2) + 4;
      c.drawImage(plusStill("moon", size, size, function (g) {
        var m = size / 2, gr = g.createRadialGradient(m - r * 0.35, m - r * 0.35, r * 0.1, m, m, r);
        gr.addColorStop(0, "#fffdf0"); gr.addColorStop(0.7, "#e4e0cc"); gr.addColorStop(1, "#aaa894");
        disc(g, m, m, r, gr);
        g.save(); g.beginPath(); g.arc(m, m, r, 0, 6.283); g.clip();
        for (var i = 0; i < 26; i++) {
          var a = sr(i, 1) * 6.283, d = Math.sqrt(sr(i, 2)) * r * 0.92, cr = r * (0.03 + Math.pow(sr(i, 3), 3) * 0.2);
          var x = m + Math.cos(a) * d, y = m + Math.sin(a) * d;
          disc(g, x, y, cr, "rgba(120,118,105,0.28)");
          g.strokeStyle = "rgba(255,255,245,0.5)"; g.lineWidth = 1; g.beginPath(); g.arc(x, y, cr, 0.2, 2.4); g.stroke();
        }
        disc(g, m + r * 0.55, m - r * 0.1, r * 1.05, "rgba(20,30,80,0.28)");
        g.restore();
      }), mx - size / 2, my - size / 2);
      for (var i = 0; i < 7; i++) {
        var x = (frac(sr(i, 4) + t * 0.006 * (1 + i % 3)) * 1.5 - 0.25) * w, y = h * (0.12 + sr(i, 5) * 0.3);
        for (var k = 0; k < 4; k++) sceneGlow(c, x + k * w * 0.04, y + Math.sin(k * 2 + i) * h * 0.012, w * 0.08, h * 0.035, "110,125,190", 0.2);
      }
      c.drawImage(plusStill("nightland", w, h, function (g) {
        ridge(g, w, h, 0.9, 0.17, 0.6, "rgba(22,30,70,0.9)");
        ridge(g, w, h, 0.96, 0.11, 3.1, "rgba(6,10,28,0.96)");
        for (var i = 0; i < 90; i++) {
          var x = sr(i, 6) * w, s = h * (0.015 + sr(i, 7) * 0.035), y = h * (0.93 + sr(i, 8) * 0.07);
          g.fillStyle = "rgba(2,5,16,0.95)";
          for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, y - s * (1.6 - k * 0.35)); g.lineTo(x + s * (0.25 + k * 0.1), y - s * (0.75 - k * 0.38)); g.lineTo(x - s * (0.25 + k * 0.1), y - s * (0.75 - k * 0.38)); g.fill(); }
        }
      }), 0, 0);
      sceneDrift(26, t, w, h * 0.3, 0.02, true, function (i, x, y, z, f) { sceneGlow(c, x, y + h * 0.7, 3 + z * 4, 3 + z * 4, "220,255,140", f * (0.35 + 0.35 * Math.sin(t * 2 + i * 3))); });
      var p = frac(t / 6), k0 = Math.floor(t / 6);
      if (p < 0.2) {
        var q = p / 0.2, sx = w * (0.1 + sr(k0, 8) * 0.55) + q * w * 0.25, sy = h * (0.06 + sr(k0, 9) * 0.22) + q * h * 0.16;
        var lg = c.createLinearGradient(sx, sy, sx - w * 0.11, sy - h * 0.07);
        lg.addColorStop(0, "rgba(255,255,255," + 0.9 * Math.sin(Math.PI * q) + ")"); lg.addColorStop(1, "rgba(255,255,255,0)");
        c.strokeStyle = lg; c.lineWidth = 2.5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - w * 0.11, sy - h * 0.07); c.stroke();
      }
    };

    SCENE_DRAW.citta = function (c, w, h, t) {
      wash(c, w, h, "60,35,115", 0.3, 0.4);
      stars(c, w, h * 0.45, t, 80, 91, 0.001, 1.3);
      sceneGlow(c, w * 0.5, h * 0.86, w * 0.7, h * 0.35, "255,120,90", 0.28);
      var street = h * 0.93;
      [[0.45, 0.055, "rgba(70,55,130,0.5)", 0.44], [0.7, 0.068, "rgba(32,24,74,0.75)", 0.34], [1, 0.09, "rgba(8,8,22,0.93)", 0.26]].forEach(function (L, layer) {
        var bw = w * L[1], n = Math.ceil(w / bw) + 2, shift = t * 7 * L[0], first = Math.floor(shift / bw);
        for (var i = first; i < first + n; i++) {
          var x = i * bw - shift, id = i * 13 + layer * 101, bh = h * (0.1 + sr(id, 1) * L[3]), top = street - bh, W = bw * (0.82 + sr(id, 2) * 0.14);
          c.fillStyle = L[2]; c.fillRect(x, top, W, bh);
          var roof = Math.floor(sr(id, 4) * 4);
          if (roof === 0) c.fillRect(x + W * 0.2, top - bh * 0.09, W * 0.6, bh * 0.09);
          if (roof === 1) { c.beginPath(); c.moveTo(x, top); c.lineTo(x + W / 2, top - W * 0.35); c.lineTo(x + W, top); c.fill(); }
          if (roof === 2) {
            c.fillRect(x + W / 2 - 1, top - h * 0.06, 2, h * 0.06);
            var blink = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + id), 3);
            sceneGlow(c, x + W / 2, top - h * 0.06, 9, 9, "255,70,70", 0.3 + 0.7 * blink);
          }
          var cols = layer === 2 ? 5 : 4, cw = (W - 10) / cols;
          for (var row = 0; row * 17 < bh - 24; row++) for (var col = 0; col < cols; col++) {
            var k = id * 31 + row * 7 + col, v = sr(k, 3);
            if (v < 0.58) continue;
            var on = 0.5 + 0.5 * Math.sin(t * 0.25 + k);
            c.fillStyle = "rgba(" + (v > 0.93 ? "150,210,255" : "255,208,125") + "," + ((0.15 + 0.6 * on) * (0.45 + layer * 0.27)) + ")";
            c.fillRect(x + 6 + col * cw, top + 8 + row * 17, cw * 0.55, 7);
          }
          if (layer === 2 && sr(id, 9) > 0.72) {
            var sign = ["255,60,170", "70,220,255", "255,190,60"][Math.abs(id) % 3], a = 0.55 + 0.35 * Math.sin(t * 1.8 + id);
            sceneGlow(c, x + W / 2, top + bh * 0.28, W * 0.7, h * 0.035, sign, a * 0.6);
            c.strokeStyle = "rgba(" + sign + "," + a + ")"; c.lineWidth = 2; c.strokeRect(x + W * 0.18, top + bh * 0.28 - 9, W * 0.64, 18);
          }
        }
      });
      c.fillStyle = "rgba(6,6,16,0.85)"; c.fillRect(0, street, w, h - street);
      for (var car = 0; car < 14; car++) {
        var dir = car % 2 ? 1 : -1, q = frac(sr(car, 1) + t * (0.05 + sr(car, 2) * 0.05)), cx = dir > 0 ? q * 1.3 * w - w * 0.15 : w * 1.15 - q * 1.3 * w;
        var cy = street + (dir > 0 ? h * 0.042 : h * 0.018), col2 = dir > 0 ? "255,80,70" : "255,240,200";
        var lg = c.createLinearGradient(cx - dir * w * 0.07, 0, cx, 0);
        lg.addColorStop(0, "rgba(" + col2 + ",0)"); lg.addColorStop(1, "rgba(" + col2 + ",0.8)");
        c.fillStyle = lg; c.fillRect(dir > 0 ? cx - w * 0.07 : cx, cy - 1.5, w * 0.07, 3);
        sceneGlow(c, cx, cy, 12, 9, col2, 0.9);
      }
    };

    SCENE_DRAW.festa = function (c, w, h, t) {
      var cols = ["255,60,160", "60,200,255", "255,200,60", "150,90,255", "80,255,150", "255,100,70"];
      wash(c, w, h, "30,10,55", 0.45, 0.25);
      var rail = h * 0.045;
      for (var i = 0; i < 6; i++) {
        var x = w * (0.07 + i * 0.172), a = Math.sin(t * (0.55 + i * 0.07) + i * 1.9) * 0.55, len = h * 1.15;
        c.save(); c.translate(x, rail); c.rotate(-a);
        [[w * 0.085, 0.2], [w * 0.035, 0.22]].forEach(function (b) {
          var g = c.createLinearGradient(0, 0, 0, len);
          g.addColorStop(0, "rgba(" + cols[i] + "," + b[1] * 2 + ")"); g.addColorStop(1, "rgba(" + cols[i] + ",0)");
          c.fillStyle = g; c.beginPath(); c.moveTo(-8, 12); c.lineTo(8, 12); c.lineTo(b[0], len); c.lineTo(-b[0], len); c.fill();
        });
        /* the lamp itself: yoke, body, lens */
        c.fillStyle = "rgba(20,18,30,0.95)"; c.fillRect(-13, -10, 26, 24);
        c.strokeStyle = "rgba(170,170,200,0.6)"; c.lineWidth = 2; c.strokeRect(-13, -10, 26, 24);
        sceneGlow(c, 0, 15, 30, 24, cols[i], 0.95); disc(c, 0, 15, 5, "rgba(255,255,255,0.95)");
        c.restore();
        sceneGlow(c, x + Math.sin(a) * h * 0.95, h * 0.95, w * 0.09, h * 0.05, cols[i], 0.55);
      }
      c.strokeStyle = "rgba(170,170,200,0.45)"; c.lineWidth = 2; c.beginPath();
      c.moveTo(0, rail - 14); c.lineTo(w, rail - 14); c.moveTo(0, rail - 30); c.lineTo(w, rail - 30);
      for (var z = 0; z < w; z += 32) { c.moveTo(z, rail - 14); c.lineTo(z + 16, rail - 30); c.lineTo(z + 32, rail - 14); }
      c.stroke();
      var bx = w / 2, by = h * 0.14, br = h * 0.06;
      c.beginPath(); c.moveTo(bx, rail - 14); c.lineTo(bx, by - br); c.stroke();
      disc(c, bx, by, br, "rgba(60,60,90,0.9)");
      for (var lat = -3; lat <= 3; lat++) for (var lon = 0; lon < 12; lon++) {
        var an = lon / 12 * 6.283 + t * 0.6, la = lat * 0.4, depth = Math.cos(an);
        if (depth <= 0) continue;
        c.fillStyle = "rgba(225,235,255," + (0.15 + 0.65 * depth * (0.5 + 0.5 * Math.sin(lon * 2.7 + lat + t * 2))) + ")";
        c.fillRect(bx + Math.sin(an) * Math.cos(la) * br * 0.93 - 3, by + Math.sin(la) * br * 0.93 - 3, 6 * depth, 6);
      }
      for (var s = 0; s < 26; s++) sceneGlow(c, frac(sr(s, 1) + t * 0.035) * w, sr(s, 2) * h, 6, 6, "255,255,255", 0.25 + 0.2 * Math.sin(t * 1.5 + s));
      sceneDrift(90, t, w, h, 0.1, false, function (i, x, y, z, f) {
        c.save(); c.translate(x, y); c.rotate(t * (1 + z) + i); c.scale(1, Math.cos(t * 2.4 + i));
        c.fillStyle = "rgba(" + cols[i % 6] + "," + 0.65 * f + ")"; c.fillRect(-6 * z, -3 * z, 12 * z, 6 * z); c.restore();
      });
      /* the crowd, bouncing, some with a raised arm */
      c.fillStyle = "rgba(5,3,12,0.92)"; c.strokeStyle = "rgba(5,3,12,0.92)"; c.lineCap = "round";
      var n = 26;
      for (var p = 0; p < n; p++) {
        var px = (p + sr(p, 3) * 0.6) / n * w, r = h * (0.024 + sr(p, 4) * 0.014);
        var py = h * (0.94 + sr(p, 5) * 0.035) - Math.abs(Math.sin(t * 3 + p * 1.7)) * h * 0.016;
        disc(c, px, py, r, c.fillStyle);
        c.beginPath(); c.ellipse(px, py + r * 2.6, r * 1.9, r * 1.8, 0, 0, 6.283); c.fill();
        if (p % 3 === 0) { c.lineWidth = r * 0.55; c.beginPath(); c.moveTo(px + r, py + r * 1.6); c.lineTo(px + r * 2 + Math.sin(t * 3 + p) * r, py - r * 2.2); c.stroke(); }
      }
    };

    SCENE_DRAW.cuorerotto = function (c, w, h, t) {
      wash(c, w, h, "30,40,95", 0.55, 0.2);
      var s = h * 0.25, cx = w / 2, cy = h * 0.46;
      var gap = w * 0.018 + Math.sin(t * 0.35) * w * 0.012;
      var crack = [[0, -0.4], [0.13, -0.17], [-0.11, 0.04], [0.14, 0.27], [-0.08, 0.5], [0.06, 0.68], [0, 0.9]];
      var beat = Math.pow(Math.max(0, Math.sin(t * 2.2)), 8);
      sceneGlow(c, cx, cy, s * 3, s * 2.4, "200,40,90", 0.28 + beat * 0.14);
      sceneGlow(c, cx, cy, gap * 2 + s * 0.2, s * 1.3, "255,190,200", 0.3 + beat * 0.2);
      [-1, 1].forEach(function (side) {
        c.save(); c.translate(cx + side * gap, cy + Math.sin(t * 0.5 + side) * h * 0.012); c.rotate(side * (0.08 + Math.sin(t * 0.4) * 0.03));
        /* clip along the jagged fracture, not a straight cut */
        c.beginPath(); c.moveTo(side * s * 2, -s * 2); c.lineTo(0, -s * 2);
        crack.forEach(function (p) { c.lineTo(p[0] * s, p[1] * s); });
        c.lineTo(0, s * 2); c.lineTo(side * s * 2, s * 2); c.closePath(); c.clip();
        var g = c.createRadialGradient(side * s * 0.45, -s * 0.45, s * 0.05, 0, 0, s * 1.4);
        g.addColorStop(0, "rgba(255,140,165,0.75)"); g.addColorStop(0.5, "rgba(205,35,80,0.6)"); g.addColorStop(1, "rgba(80,8,45,0.55)");
        c.fillStyle = g; c.beginPath(); heartPath(c, 0, 0, s); c.fill();
        c.strokeStyle = "rgba(255,170,190,0.8)"; c.lineWidth = 3; c.stroke();
        c.clip();
        c.strokeStyle = "rgba(255,210,220,0.3)"; c.lineWidth = 1.2; c.beginPath();
        for (var i = 1; i < 6; i++) { var p = crack[i]; c.moveTo(p[0] * s, p[1] * s); c.lineTo(side * s * (0.3 + sr(i, side + 2) * 0.35), p[1] * s - s * 0.12); c.lineTo(side * s * (0.55 + sr(i, side + 4) * 0.4), p[1] * s + s * (sr(i, 6) - 0.5) * 0.3); }
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = s * 0.05; c.lineCap = "round"; c.beginPath(); c.arc(side * s * 0.52, -s * 0.34, s * 0.3, 3.6, 4.9); c.stroke();
        c.beginPath(); c.moveTo(0, crack[0][1] * s); crack.forEach(function (p) { c.lineTo(p[0] * s, p[1] * s); });
        c.strokeStyle = "rgba(255,225,230,0.85)"; c.lineWidth = 4; c.stroke();
        c.restore();
      });
      sceneDrift(34, t, w, h, 0.06, false, function (i, x, y, z, f) {
        var a = t * (0.4 + z * 0.4) + i, r = 6 + z * z * 18;
        c.save(); c.translate(i % 2 ? x : cx + (x - cx) * 0.4, y); c.rotate(a);
        c.fillStyle = "rgba(230,70,115," + 0.5 * f * z + ")"; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.7, r * 0.45); c.lineTo(-r * 0.5, r * 0.3); c.closePath(); c.fill();
        c.strokeStyle = "rgba(255,200,215," + 0.6 * f * Math.abs(Math.sin(a * 2)) + ")"; c.lineWidth = 1; c.stroke(); c.restore();
      });
      rainFall(c, t * 0.6, w, h, 60, 0.18, 0.2);
    };

    SCENE_DRAW.tempo = function (c, w, h, t) {
      var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.44;
      wash(c, w, h, "55,35,20", 0.35, 0.3);
      sceneGlow(c, cx, cy, R * 1.7, R * 1.7, "220,170,100", 0.22);
      function gear(x, y, r, teeth, a, alpha) {
        c.save(); c.translate(x, y); c.rotate(a);
        c.strokeStyle = "rgba(225,185,120," + alpha + ")"; c.lineWidth = 3; c.beginPath();
        for (var i = 0; i < teeth * 4; i++) { var q = i / (teeth * 4) * 6.283, rr = i % 4 < 2 ? r : r * 0.88; c.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); }
        c.closePath(); c.stroke();
        c.beginPath(); c.arc(0, 0, r * 0.62, 0, 6.283); c.moveTo(r * 0.14, 0); c.arc(0, 0, r * 0.14, 0, 6.283);
        for (var k = 0; k < 6; k++) { c.moveTo(Math.cos(k * 1.047) * r * 0.14, Math.sin(k * 1.047) * r * 0.14); c.lineTo(Math.cos(k * 1.047) * r * 0.62, Math.sin(k * 1.047) * r * 0.62); }
        c.stroke(); c.restore();
      }
      gear(w * 0.12, h * 0.24, h * 0.17, 18, t * 0.12, 0.3);
      gear(w * 0.12 + h * 0.2, h * 0.37, h * 0.09, 10, -t * 0.216, 0.34);
      gear(w * 0.88, h * 0.76, h * 0.21, 22, -t * 0.1, 0.3);
      gear(w * 0.88 - h * 0.25, h * 0.87, h * 0.09, 10, t * 0.22, 0.34);
      var swing = Math.sin(t * 2) * 0.28, px = cx + Math.sin(swing) * R * 1.12, py = cy + Math.cos(swing) * R * 1.12;
      c.strokeStyle = "rgba(235,200,140,0.35)"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(px, py); c.stroke();
      sceneGlow(c, px, py, R * 0.22, R * 0.22, "255,205,120", 0.55); disc(c, px, py, R * 0.075, "rgba(230,185,105,0.6)");
      var size = Math.ceil(R * 2.2);
      c.drawImage(plusStill("dial", size, size, function (g) {
        var m = size / 2;
        g.strokeStyle = "rgba(240,215,165,0.5)";
        [[1.07, 4], [1.0, 1.5], [0.82, 1.5], [0.6, 1]].forEach(function (k) { g.lineWidth = k[1]; g.beginPath(); g.arc(m, m, R * k[0], 0, 6.283); g.stroke(); });
        for (var i = 0; i < 60; i++) {
          var a = i / 60 * 6.283, r0 = R * (i % 5 ? 0.96 : 0.92);
          g.lineWidth = i % 5 ? 1 : 3; g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); g.lineTo(m + Math.cos(a) * R, m + Math.sin(a) * R); g.stroke();
        }
        g.fillStyle = "rgba(245,225,185,0.75)"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 " + Math.round(R * 0.11) + "px Georgia, serif";
        ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach(function (n, i) {
          var a = i / 12 * 6.283 - 1.571; g.fillText(n, m + Math.cos(a) * R * 0.73, m + Math.sin(a) * R * 0.73);
        });
      }), cx - size / 2, cy - size / 2);
      /* the hands tell the real time */
      var d = new Date(), sec = d.getSeconds() + d.getMilliseconds() / 1000, min = d.getMinutes() + sec / 60, hr = d.getHours() % 12 + min / 60;
      c.lineCap = "round";
      [[hr / 12, 0.45, 8, "245,225,185"], [min / 60, 0.68, 5, "245,225,185"], [sec / 60, 0.8, 2, "255,120,90"]].forEach(function (v) {
        var a = v[0] * 6.283 - 1.571;
        c.strokeStyle = "rgba(" + v[3] + ",0.7)"; c.lineWidth = v[2]; c.beginPath();
        c.moveTo(cx - Math.cos(a) * R * 0.1, cy - Math.sin(a) * R * 0.1); c.lineTo(cx + Math.cos(a) * R * v[1], cy + Math.sin(a) * R * v[1]); c.stroke();
      });
      disc(c, cx, cy, 9, "rgba(255,220,160,0.9)");
      sceneDrift(60, t, w, h, 0.035, false, function (i, x, y, z, f) { disc(c, x, y, z * 2.2, "rgba(240,205,140," + 0.5 * f * z + ")"); });
    };

    /* the older sea and road keep their drawing and gain things in it */
    (function () {
      var mare = SCENE_DRAW.mare, strada = SCENE_DRAW.strada, sole = SCENE_DRAW.sole;
      SCENE_DRAW.mare = function (c, w, h, t) {
        stars(c, w, h * 0.5, t, 60, 95, 0.001, 1.3);
        var lx = w * 0.12, ly = h * 0.47, a = t * 0.55, reach = Math.cos(a), len = w * 0.55 * reach;
        var g = c.createLinearGradient(lx, ly, lx + len || lx + 1, ly);
        g.addColorStop(0, "rgba(255,240,180," + 0.45 * Math.abs(reach) + ")"); g.addColorStop(1, "rgba(255,240,180,0)");
        c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx + len, ly - h * 0.09); c.lineTo(lx + len, ly + h * 0.09); c.fill();
        c.fillStyle = "rgba(225,235,250,0.75)"; c.beginPath(); c.moveTo(lx - 16, h * 0.68); c.lineTo(lx - 8, ly + 8); c.lineTo(lx + 8, ly + 8); c.lineTo(lx + 16, h * 0.68); c.fill();
        c.fillStyle = "rgba(220,70,70,0.85)"; c.fillRect(lx - 11, h * 0.53, 22, h * 0.035); c.fillRect(lx - 14, h * 0.61, 28, h * 0.035);
        c.fillRect(lx - 11, ly - 14, 22, 6);
        sceneGlow(c, lx, ly, 34, 34, "255,240,170", 0.9);
        mare(c, w, h, t);
        var bx = (frac(0.45 + t * 0.008) * 1.3 - 0.15) * w, by = h * 0.66 + Math.sin(t * 1.2) * 5;
        c.save(); c.translate(bx, by); c.rotate(Math.sin(t * 0.9) * 0.05);
        c.fillStyle = "rgba(10,25,50,0.95)"; c.beginPath(); c.moveTo(-44, 0); c.lineTo(48, 0); c.lineTo(30, 16); c.lineTo(-32, 16); c.fill();
        c.fillStyle = "rgba(235,245,255,0.8)"; c.beginPath(); c.moveTo(0, -70); c.lineTo(34, -6); c.lineTo(0, -6); c.fill(); c.beginPath(); c.moveTo(-5, -60); c.lineTo(-30, -6); c.lineTo(-5, -6); c.fill();
        c.restore();
      };
      SCENE_DRAW.strada = function (c, w, h, t) {
        var hz = h * 0.55, cx = w / 2 + Math.sin(t * 0.22) * w * 0.05;
        stars(c, w, hz, t, 90, 97, 0.001, 1.3);
        c.drawImage(plusStill("horizon", w, h, function (g) {
          ridge(g, w, h, 0.555, 0.11, 2.4, "rgba(25,25,60,0.85)");
          g.clearRect(0, h * 0.55, w, h);
          for (var i = 0; i < 46; i++) {
            var x = w * 0.3 + sr(i, 1) * w * 0.4, bh = h * (0.015 + sr(i, 2) * 0.055);
            g.fillStyle = "rgba(12,12,34,0.95)"; g.fillRect(x, h * 0.55 - bh, w * 0.012, bh);
            g.fillStyle = "rgba(255,210,130,0.8)"; g.fillRect(x + 4, h * 0.55 - bh + 5, 3, 3);
          }
        }), 0, 0);
        strada(c, w, h, t);
        for (var i = 7; i >= 0; i--) {
          var q = frac(i / 8 + t * 0.11), d = q * q, y = hz + d * (h - hz), f = Math.min(1, q * 4, (1 - q) * 8);
          [-1, 1].forEach(function (s) {
            var x = cx + (w / 2 - cx) * d + s * (d * w * 0.56 + 10), top = y - (8 + d * h * 0.55);
            c.strokeStyle = "rgba(120,130,170," + 0.8 * f + ")"; c.lineWidth = 1 + d * 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, top); c.lineTo(x - s * (4 + d * 50), top); c.stroke();
            sceneGlow(c, x - s * (4 + d * 50), top + 3, 5 + d * 60, 4 + d * 45, "255,210,140", 0.75 * f);
          });
        }
      };
      SCENE_DRAW.sole = function (c, w, h, t) {
        sole(c, w, h, t);
        for (var i = 0; i < 9; i++) {
          var x = (frac(sr(i, 1) + t * 0.008 * (1 + i % 3)) * 1.4 - 0.2) * w, y = h * (0.14 + sr(i, 2) * 0.4);
          for (var k = 0; k < 4; k++) sceneGlow(c, x + k * w * 0.045, y + Math.sin(k * 2.1 + i) * h * 0.016, w * 0.075, h * 0.03, i % 2 ? "255,150,130" : "255,200,150", 0.22);
        }
        c.fillStyle = "rgba(70,25,60,0.55)"; c.fillRect(0, h * 0.86, w, h * 0.14);
        for (var n = 0; n < 46; n++) {
          var q = n / 46, ww = w * (0.02 + q * 0.14) * (0.5 + 0.5 * Math.sin(t * 1.4 + n * 2.3));
          c.fillStyle = "rgba(255,205,130," + 0.55 * (1 - q * 0.6) + ")"; c.fillRect(w / 2 - ww / 2 + Math.sin(t * 0.9 + n) * 20, h * (0.862 + q * 0.135), ww, 2);
        }
      };
    })();

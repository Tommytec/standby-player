"use strict";
/* Extra: chat, parole in profondità, colonna, nastri. Solo transform/opacity. */
(function () {
  var css = document.createElement("style");
  css.textContent = ".fxx{position:relative;width:100%;height:66vh;font-weight:900}" +
    ".fxx-w{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;line-height:1.1;pointer-events:none;will-change:transform,opacity}" +
    ".fxx-ink{display:grid;animation:fxx-float 3.6s ease-in-out infinite alternate}.fxx-ink>span{grid-area:1/1;text-shadow:0 0 .22em color-mix(in srgb,var(--accent) 75%,transparent)}" +
    ".fxx-ink>.fxx-soft{color:transparent;text-shadow:0 0 .15em #dfe6ff}" +
    ".fxx-ink>.fxx-smear{color:transparent;text-shadow:0 -.07em .04em rgba(255,255,255,.55),0 -.16em .07em rgba(255,255,255,.3),0 -.28em .11em var(--accent)}" +
    ".fxx-deep{animation:fxx-sway 8s ease-in-out infinite alternate}@keyframes fxx-sway{from{transform:perspective(1200px) rotateY(-6deg) rotateX(2deg)}to{transform:perspective(1200px) rotateY(6deg) rotateX(-1deg)}}" +
    ".fxx-chat{display:flex;flex-direction:column;justify-content:center;gap:2.6vh;font-size:min(4.8vw,8vh);font-weight:700}" +
    ".fxx-row{display:flex;padding:0 17%;animation:fxx-float 3.2s ease-in-out infinite alternate}.fxx-row.me{justify-content:flex-end}.fxx-chat.solo .fxx-row{justify-content:center}" +
    ".fxx-b{position:relative;max-width:72%;padding:.45em .85em;border-radius:1.1em 1.1em 1.1em .25em;text-align:left;color:#fff;background:linear-gradient(160deg,rgba(70,70,82,.9),rgba(30,30,38,.88));box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 1.6vh 4vh rgba(0,0,0,.4)}" +
    ".me .fxx-b{border-radius:1.1em 1.1em .25em 1.1em;background:linear-gradient(160deg,#3fa2ff,#1463e6)}" +
    ".fxx-word{display:inline-block;white-space:nowrap}.fxx-ch{display:inline-block}" +
    ".fxx-dots{position:absolute;left:.85em;top:.8em;display:flex;gap:.18em}.fxx-dots>span{width:.26em;height:.26em;border-radius:50%;background:#fff}" +
    ".fxx-read{position:absolute;right:.4em;bottom:-1.5em;font-size:.45em;color:#8fd0ff;letter-spacing:-.15em}" +
    ".fxx-orb{position:absolute;left:8%;top:5%;width:45vh;height:45vh;border-radius:50%;z-index:-1;opacity:.35;background:radial-gradient(circle,var(--accent),transparent 68%);animation:fxx-orb 7s ease-in-out infinite alternate}" +
    ".fxx-orb.two{left:auto;right:6%;top:40%;background:radial-gradient(circle,#2b7bff,transparent 68%);animation-delay:-3.5s}" +
    "@keyframes fxx-float{from{translate:0 -.6vh}to{translate:0 .6vh}}@keyframes fxx-orb{to{transform:translate(9vw,7vh) scale(1.25)}}";
  document.head.appendChild(css);

  /* "sole" in una riga inglese vuol dire "solo": riconosci anche le righe brevi */
  var baseLang = stageLineLanguage;
  stageLineLanguage = function (text) {
    return baseLang(text) || (/\b(the|my|your|you|i'm|it's|of|and|soul|heart|never|only|reason)\b/i.test(text) ? "en" : null);
  };

  var TALK = /\b(talk\w*|say(ing)?|said|tell\w*|told|call(ing|ed)?|text(ing)?|phone|chat|message|words?|reply|answer|parl\w+|dic\w+|dire|detto|chiam\w+|scriv\w+|messaggi\w*|telefon\w+|parole|rispond\w+|habl\w+|llam\w+)\b/i;
  var DEEP = /(^|[^a-zà-ù])(away|far|deep|dreams?|forever|remember|sky|space|gone|inside|lontan[oaie]|profond\w*|sogn\w+|per sempre|ricord\w+|cielo|dentro|lejos|sueñ\w+|siempre)(?![a-zà-ù])/i;
  var LIST = /(^|[^a-zà-ù])(up|down|fall(ing)?|rise|higher|one|two|three|step|su|giù|cad\w+|sal[io]\w*|uno|due|tre|arriba|abajo)(?![a-zà-ù])/i;
  var lastDeep = -9, lastColumn = -9, nextDeepAt = 18 + Math.floor(Math.random() * 14), nextColumnAt = 28 + Math.floor(Math.random() * 14);
  var MINE = { chat: 1, fondo: 1, colonna: 1 };
  var basePick = plusPickRegia, baseBuild = plusBuild, baseFit = plusFit, n = 0, lastChat = -9, side = 1;

  plusPickRegia = function (text, spanMs, withArt) {
    if (!settings.stageRegie || withArt || reducedMotionQuery.matches || /^[•\s]*$/.test(text)) return null;
    n++;
    var count = text.trim().split(/\s+/).length;
    if (count >= 2 && count <= 14 && spanMs > 1600 && n - lastChat > 30 /* messaging is a treat, not a habit */ && TALK.test(text)) { lastChat = n; return "chat"; }
    if (count >= 2 && count <= 12 && spanMs > 1500) {
      /* profondità: quando il testo parla di distanza, tempo, sogno; colonna: per salite, cadute e conteggi */
      if (n - lastDeep > 14 && n - lastColumn > 10 && DEEP.test(text)) { lastDeep = n; deepRegiaAt = regiaCount; return "fondo"; }
      if (n - lastColumn > 14 && n - lastDeep > 10 && LIST.test(text)) { lastColumn = n; deepRegiaAt = regiaCount; return "colonna"; }
      /* altrimenti raramente, come gli altri effetti di regia */
      if (n >= nextDeepAt && n - lastDeep > 14 && n - lastColumn > 10) {
        lastDeep = n; nextDeepAt = n + 34 + Math.floor(Math.random() * 22); deepRegiaAt = regiaCount; return "fondo";
      }
      if (n >= nextColumnAt && n - lastColumn > 14 && n - lastDeep > 10) {
        lastColumn = n; nextColumnAt = n + 34 + Math.floor(Math.random() * 22); deepRegiaAt = regiaCount; return "colonna";
      }
    }
    return basePick(text, spanMs, withArt);
  };
  plusFit = function (line) { if (!MINE[line.dataset.regia]) baseFit(line); };

  plusBuild = function (kind, text, spanMs, holder, mind) {
    if (!MINE[kind]) return baseBuild(kind, text, spanMs, holder, mind);
    var words = text.trim().split(/\s+/), times = plusTiming(words, spanMs);
    var line = document.createElement("div"), box = document.createElement("div");
    line.className = "st-line pl pl-" + kind;
    line.dataset.regia = line.dataset.fx = kind;
    box.className = "fxx" + (kind === "chat" ? " fxx-chat" : "");
    line.appendChild(box); holder.appendChild(line);
    if (kind === "chat") { chat(box, words, times);
      var chatK = Math.min(1, (line.clientHeight * .84) / Math.max(1, box.scrollHeight), (line.clientWidth * .94) / Math.max(1, box.scrollWidth));
      if (chatK < 1) { box.style.scale = chatK.toFixed(3); box.style.transformOrigin = "50% 50%"; }
    } else { stack(box, words, times, kind, spanMs); ribbons(line, times, spanMs); }
    return line;
  };

  /* controllo finale per tutte le altre righe: se una parola sfora, il testo si riduce */
  var baseStageFit = stageFit;
  stageFit = function (line, withArt) {
    baseStageFit(line, withArt);
    var max = Math.min(line.clientWidth || innerWidth, innerWidth) * .94, widest = 0;
    line.querySelectorAll(".st-word").forEach(function (w) { widest = Math.max(widest, w.offsetWidth); });
    if (widest > max) line.style.fontSize = parseFloat(getComputedStyle(line).fontSize) * max / widest + "px";
  };

  HERO_MOVES.push("marea", "altalena", "avvicina", "arco");

  /* Messaggi: digitazione, lettere che salgono, i precedenti si allontanano sfocati */
  function chat(box, words, times) {
    box.appendChild(el("fxx-orb")); box.appendChild(el("fxx-orb two"));
    var size = Math.max(2, Math.ceil(words.length / 3)), items = [];
    for (var from = 0; from < words.length; from += size)
      items.push({ words: words.slice(from, from + size), at: times[from].from, last: Math.min(words.length, from + size) - 1 });
    var end = times[times.length - 1].from + times[times.length - 1].dur + 1500;
    if (items.length < 2) box.className += " solo";
    items.forEach(function (m, k) {
      var mine = k % 2, row = el("fxx-row" + (mine ? " me" : "")), b = el("fxx-b");
      row.style.animationDelay = -k * 1.7 + "s";
      var count = m.words.join("").length, step = (times[m.last].from + times[m.last].dur - m.at) * .75 / count, c = 0;
      m.words.forEach(function (w) {
        var word = el("fxx-word");
        Array.from(w).forEach(function (ch) {
          var letter = el("fxx-ch", ch); word.appendChild(letter);
          play(letter, [{ opacity: 0, transform: "translateY(.35em) scale(.7)" }, { opacity: 1, transform: "none" }],
            { duration: 260, delay: m.at + 320 + c++ * step, easing: GLIDE });
        });
        b.appendChild(word); b.appendChild(document.createTextNode(" "));
      });
      var dots = el("fxx-dots");
      for (var d = 0; d < 3; d++) {
        var dot = el(""); dots.appendChild(dot);
        play(dot, [{ transform: "none", opacity: .4 }, { transform: "translateY(-.25em)", opacity: 1 }, { transform: "none", opacity: .4 }],
          { duration: 360, delay: m.at + d * 90, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)", fill: "backwards" }); /* no opacity pop at delay */
      }
      play(dots, [{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 440, delay: m.at, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)" });
      b.appendChild(dots);
      if (mine) {
        var read = el("fxx-read", "✓✓"); b.appendChild(read);
        play(read, [{ opacity: 0 }, { opacity: .85 }], { duration: 300, delay: times[m.last].from + times[m.last].dur, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)" });
      }
      row.appendChild(b); box.appendChild(row);
      var next = items[k + 1], soft = quality.level === 0 ? "blur(2.5px)" : "blur(0px)";
      var frames = [{ offset: 0, opacity: 0, transform: "translateY(5vh) scale(.6)", filter: "blur(0px)", easing: GLIDE },
        { offset: Math.min(.98, (m.at + 520) / end), opacity: 1, transform: "none", filter: "blur(0px)" }];
      if (next && next.at > m.at + 540) frames.push(
        { offset: next.at / end, opacity: 1, transform: "none", filter: "blur(0px)", easing: SOFT },
        { offset: Math.min(.99, (next.at + 600) / end), opacity: .55, transform: "scale(.9)", filter: soft });
      var lastFrame = Object.assign({}, frames[frames.length - 1], { offset: 1 }); frames.push(lastFrame);
      b.style.transformOrigin = mine ? "100% 100%" : "0 100%";
      /* invisibile fino al suo momento */
      frames.splice(1, 0, Object.assign({}, frames[0], { offset: m.at / end }));
      play(b, frames, { duration: end, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)" });
    });
  }

  /* fondo: la parola cantata è grande e al centro; le prossime aspettano lontane, alternate a sinistra e a destra.
     colonna: le parole già cantate salgono e si rimpiccioliscono. */
  function stack(box, words, times, kind, spanMs) {
    side = -side;
    var size = Math.min(19, 130 / Math.max.apply(null, words.map(function (w) { return w.length; })), 36 * innerHeight / Math.max(1, innerWidth)); /* vw size also capped by height */
    var end = times[times.length - 1].from + times[times.length - 1].dur + 500;
    if (kind === "fondo") box.className += " fxx-deep";
    /* [opacity, x vw, y vh, scale, rotX, rotY, blur 0..1]
       colonna: words arrive from the top, blurred and tilted back in 3D,
       land sharp and slightly enlarged at the centre, then sink away
       below, smaller and blurred again — a continuous vertical roll. */
    function pose(d, s) {
      if (kind === "colonna") {
        if (d === 0) return [1, 0, 0, 1.08, -6, 0, 0];
        if (d > 0) return d > 3 ? [0, 0, -38, .4, 26, 0, 1] : [[.62, 0, -16, .58, 20, 0, .75], [.4, 0, -26, .46, 26, 0, .95], [.2, 0, -34, .38, 30, 0, 1]][d - 1];
        return d < -2 ? [0, 0, 30, .42, -20, 0, 1] : [[.55, 0, 15, .6, -16, 0, .7], [.3, 0, 24, .5, -20, 0, .9]][-d - 1];
      }
      if (d < 0) return [0, s * 5, 52, 1.25, -38, s * 14, 1];
      if (d > 3) return [0, s * 27, -34, .1, 34, -s * 55, 1];
      return [[1, 0, 0, 1, 0, 0, 0], [.72, s * 19, -16, .42, 20, -s * 38, .65], [.42, s * 24, -26, .24, 28, -s * 48, 1], [.2, s * 27, -32, .15, 32, -s * 52, 1]][d];
    }
    function css(p) { return { opacity: p[0], transform: "perspective(700px) translate3d(" + p[1] + "vw," + p[2] + "vh,0) rotateX(" + p[4] + "deg) rotateY(" + p[5] + "deg) scale(" + p[3] + ")" }; }
    words.forEach(function (w, i) {
      var s = i % 2 ? -side : side;
      var node = el("fxx-w"), ink = el("fxx-ink"), sharp = el("", w), blur = el("fxx-soft", w), smear = el("fxx-smear", w);
      node.style.fontSize = size + "vw"; node.style.zIndex = words.length - i;
      ink.style.animationDelay = (-i * 0.37) + "s"; /* float phase per word, not whole stack in sync */
      ink.appendChild(smear); ink.appendChild(sharp); ink.appendChild(blur); node.appendChild(ink); box.appendChild(node);
      /* misura reale: nessuna parola più larga dello schermo, anche con lettere larghe */
      var fit = Math.min(box.clientWidth || innerWidth, innerWidth) * .8;
      if (sharp.offsetWidth > fit) node.style.fontSize = size * fit / sharp.offsetWidth + "vw";
      if (sharp.offsetHeight > innerHeight * .4) node.style.fontSize = parseFloat(node.style.fontSize) * innerHeight * .4 / sharp.offsetHeight + "vw";
      /* posizione continua: scatto morbido sulla parola + lenta deriva, così non si ferma mai */
      var poses = [], steps = Math.ceil(end / 20), raw = [], blurs = []; /* spline poses sampled every 20 ms: no velocity steps */
      for (var q = 0; q <= steps; q++) {
        var ms = end * q / steps, c = 0;
        /* The sung word is exactly centred at its onset: c is the word
           index itself there, gliding to the next index across the
           interval with a smootherstep (zero speed at both ends, so
           the word rests on centre, then travels). The old blend
           (0.72 steps + 0.28 progress - 0.14, then a 350ms weighted
           average) left c fractional at every onset, parking the sung
           word several vw/vh off centre, up-left for early words. */
        if (ms <= times[0].from) c = 0;
        else if (ms >= times[times.length - 1].from) c = times.length - 1;
        else {
          var k = 0;
          while (k < times.length - 1 && times[k + 1].from <= ms) k++;
          var span = Math.max(1, times[k + 1].from - times[k].from);
          var uu = clamp((ms - times[k].from) / span, 0, 1); c = k + uu * 0.45 + smooth(uu) * 0.55; /* exact centre at onset, velocity never zero */
        }
        raw.push(c);
        var frac = c - Math.floor(c);
        blurs.push(Math.pow(4 * frac * (1 - frac), 2));
      }
      for (var z = 0; z <= steps; z++) {
        /* the pose's own moment: reusing the sampling loop's final ms
           here forced the last word to full opacity and zero blur for
           the whole line, highlighted long before it was sung */
        var poseMs = end * z / steps;
        var cur = raw[z], d = i - cur, lo = Math.floor(d), u2 = d - lo;
        /* curva Catmull-Rom tra le posizioni: nessun cambio di direzione brusco */
        var p0 = pose(lo - 1, s), p1 = pose(lo, s), p2 = pose(lo + 1, s), p3 = pose(lo + 2, s);
        var last = i === words.length - 1;
        var mix = p1.map(function (v, n) {
          var r = .5 * (2 * v + (p2[n] - p0[n]) * u2 + (2 * p0[n] - 5 * v + 4 * p2[n] - p3[n]) * u2 * u2 + (3 * v - p0[n] - 3 * p2[n] + p3[n]) * u2 * u2 * u2);
          if (last && (n === 1 || n === 5)) return 0;
          return n === 0 || n === 6 ? clamp(r, 0, 1) : n === 3 ? Math.max(.05, r) : r;
        });
        /* On centre means on centre: at d=0 the pose is exact, no
           spline residue in position, tilt or scale. */
        /* The last word stays alive after arrival instead of freezing
           on its pose: a living breath in float, scale and tilt,
           faded in from exact rest over the first moments so the
           landing itself never steps. Fit reserves 18% width, so the
           +2% breath and sub-vh float stay inside the frame. */
        if (last && poseMs > times[times.length - 1].from) {
          var age = poseMs - times[times.length - 1].from;
          var env = smooth(clamp(age / 900, 0, 1)), ph = age / 2700 * Math.PI * 2;
          mix[0] = 1; mix[6] = 0;
          mix[1] += env * 0.28 * (Math.cos(ph) - 1);
          mix[2] += env * -0.85 * Math.sin(ph);
          /* arrival swell born at the onset, then the living breath */
          var swell = age < 950 ? Math.pow(Math.sin(Math.PI * age / 950), 2) : 0;
          mix[3] *= (1 + 0.07 * swell) * (1 + env * 0.02 * Math.sin(ph));
          mix[4] += env * 1.5 * (Math.sin(ph - 1) + Math.sin(1));
          mix[5] += env * 1.8 * Math.sin(ph - 0.6);
        }
        poses.push([z / steps, mix, Math.abs(d) < 1.5 ? blurs[z] * .7 : 0]);
      }
      function run(target, map) {
        /* Dense Catmull-Rom sampled poses: linear timing between
           samples preserves the spline; the path itself is smooth. */
        play(target, poses.map(function (p) { return Object.assign({ offset: clamp(p[0], 0, 1) }, map(p[1], p[2])); }), { duration: end, easing: "linear" });
      }
      run(node, css);
      run(sharp, function (p, m) { return { opacity: (1 - p[6]) * (1 - m * .35) }; });
      run(blur, function (p) { return { opacity: p[6] }; });
      run(smear, function (p, m) { return { opacity: m }; });
    });
  }

  /* Nastri di luce in moto continuo: la testa arriva al centro insieme alla parola */
  function ribbons(line, times, spanMs) {
    flowPart([line], times, spanMs, function (ctx, song, age, spots, W, H, a) {
      var ms = age * 1000, k = 0;
      while (k < times.length - 1 && times[k].from <= ms) k++;
      var prev = k ? times[k - 1].from : 0, u = clamp((ms - prev) / Math.max(200, times[k].from - prev), 0, 1);
      var c = spots[0], sprite = glowSprite(), tail = Math.round(9 * quality.q);
      for (var r = 0; r < 5; r++) {
        var ang = r * 1.257 + age * .25, sx = c.x + Math.cos(ang) * W * .55, sy = c.y + Math.sin(ang) * H * .6;
        var mx = c.x + Math.cos(ang + 1.1) * W * .28, my = c.y + Math.sin(ang + 1.1) * H * .32;
        for (var j = 0; j < tail; j++) {
          var t = u - j * .028; if (t < 0) break;
          var q = 1 - t, x = q * q * sx + 2 * q * t * mx + t * t * c.x, y = q * q * sy + 2 * q * t * my + t * t * c.y;
          var d = H * .05 * (1 - j / tail) + 4;
          ctx.globalAlpha = a * (1 - j / tail) * .6 * Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 2); /* born and dies invisible: no restart pop */
          ctx.drawImage(sprite, x - d / 2, y - d / 2, d, d);
        }
      }
    });
  }
})();

/* Coda: se dopo l'ultima parola c'è ancora tempo, quella parola va al centro e resta viva */
(function () {
  var turn = 0;
  setInterval(function () {
    var line = stage.el;
    if (settings.layout !== "stage" || !line || line.dataset.coda || reducedMotionQuery.matches || !effectivePlaying()) return;
    if (/^(chat|call|gigante|tunnel|fiume|fondo|colonna|prospettiva)$/.test(line.dataset.regia || "") || stage.hero) return; /* centred regie already land their last word: the coda would drag it off */
    var now = S.lyrics.lines[stage.index], next = S.lyrics.lines[stage.index + 1];
    if (!now || now.t == null || !/[^•\s]/.test(now.text)) return;
    var end = next ? next.t * 1000 : (S.playback ? S.playback.durationMs : 0);
    var at = displayProgressMs(), from = now.t * 1000;
    /* the coda starts after the last word's estimated end, using the
       same word timing as the regie: the old word-count estimate
       could pull the last word to the centre and dim the rest while
       earlier words were still being sung */
    var times = plusTiming(now.text.trim().split(/\s+/), end - from);
    var lastEnd = times[times.length - 1].from + times[times.length - 1].dur;
    if (at < from + lastEnd + 250 || end - at < 2200) return;
    var words = line.querySelectorAll(".st-word, .pl-w, .fxx-w");
    if (!words.length) return;
    var word = words[words.length - 1], ink = word.querySelector(".fxx-ink>span:nth-child(2)") || word;
    var box = ink.getBoundingClientRect();
    if (!box.width) return;
    line.dataset.coda = "1";
    var dx = innerWidth / 2 - (box.left + box.width / 2), dy = innerHeight / 2 - (box.top + box.height / 2);
    var big = clamp(Math.min(innerWidth * 0.8 / box.width, innerHeight * 0.7 / Math.max(1, box.height)), 1, 1.7), kind = turn++ % 3;
    var go = { duration: 1600, easing: "cubic-bezier(0.45, 0, 0.15, 1)", fill: "forwards", composite: "add" };
    word.style.position = word.classList.contains("fxx-w") ? "absolute" : "relative";
    word.style.zIndex = "8";
    /* le altre parole si fanno da parte */
    Array.prototype.forEach.call(words, function (w) {
      if (w !== word) w.animate([{ opacity: 0.12 }], { duration: 1200, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
    });
    word.animate([{ translate: "0px 0px", scale: "1" }, { translate: dx + "px " + dy + "px", scale: String(big) }], go);
    /* poi un movimento continuo: galleggia, oscilla o pulsa */
    /* Live motion starts and ends at exact rest: the old first
       keyframe applied -0.07em / -2.5deg in one frame at landing. */
    var live = [
      [{ translate: "0 0" }, { translate: "0 -0.07em", offset: 0.25 }, { translate: "0 0", offset: 0.5 }, { translate: "0 0.07em", offset: 0.75 }, { translate: "0 0" }],
      [{ rotate: "0deg" }, { rotate: "-2.5deg", offset: 0.25 }, { rotate: "0deg", offset: 0.5 }, { rotate: "2.5deg", offset: 0.75 }, { rotate: "0deg" }],
      [{ scale: "1" }, { scale: "1.07", offset: 0.5 }, { scale: "1" }]
    ][kind];
    word.animate(live, { duration: 3600, delay: 1600, iterations: Infinity, easing: "ease-in-out", composite: "add" });
    ink.animate([{ textShadow: "0 0 0.55em var(--accent)" }],
      { duration: 1400, delay: 900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  }, 250);
})();

/* Telefonate e messaggi che cambiano in base alla frase */
(function () {
  var W = "(^|[^a-zà-ùñ])(?:", E = ")(?![a-zà-ùñ])";
  function rx(s) { return new RegExp(W + s + E, "i"); }
  var DEL = rx("delet\\w*|erase\\w*|unsend|take it back|cancell\\w*|elimin\\w*|borr[aoé]\\w*");
  var FAIL = rx("never sent|didn'?t send|can'?t send|couldn'?t send|non (l'ho )?(mai )?inviat\\w*|non inviat\\w*");
  var ALONE = rx("no (reply|answer)|never (answer\\w*|repl\\w+|call\\w* back)|you don'?t (answer|reply)|left on read|waiting for your|senza risposta|nessuna risposta|ignor\\w+");
  var CALL = rx("call(s|ed|ing)?|phone|ring(ing)?|chiam\\w+|telefon\\w+|llam\\w+");
  /* an ended, interrupted or refused call must hang up, never answer:
     these contexts are checked before every generic call word */
  var ENDED = rx("(telefonata|chiamata|llamada|call) (interrotta|interrumpida|cortada|chiusa|finita|terminata|terminada|caduta|staccata|ended|dropped|disconnected|cut off)|fine (della )?(chiamata|telefonata)|end(s|ed|ing)? the call|interromp\\w+ (la )?(chiamata|telefonata)|chiud\\w+ (la chiamata|la telefonata|il telefono)|butt(a|o|are|ato|ata|ano) (giù|giu)|mett(i|o|e|ere|endo) (giù|giu)|riagganc\\w+|riattac\\w+|ha attaccato|attaccato il telefono|stacc\\w+ (la )?(chiamata|telefonata|linea)|caduta la linea|linea caduta|non (voglio )?rispond\\w+|lascia squillare|don'?t answer|do not answer|won'?t answer|never answer|declin\\w+ the call|reject\\w* the call|hang(ing|s)? up|hung up|line went dead|no contest\\w+|no respond\\w+|cuelga|colg\\w+");
  var ANSWER = rx("rispond\\w+ (al telefono|alla chiamata)|rispondo|rispondi|answer(ing|ed)? the (call|phone)|pick(s|ed|ing)? up the (phone|call)|prendi la chiamata|contesta la llamada");
  var NO = rx("don'?t call|stop calling|won'?t pick up|non (mi )?chiamar\\w*|non chiamo|non chiamarmi|rifiut\\w+|no me llames");
  var BLOCK = rx("block(ed)?|blocc\\w+|bloque\\w+"), HES = rx("don'?t know what to say|can'?t say|hard to say|non so (cosa|come) dir\\w*|no s[eé] qu[eé] decir");
  var MAD = rx("shout\\w*|scream\\w*|yell\\w*|fight\\w*|url\\w+|litig\\w+|grit\\w+"), HUSH = rx("secrets?|whisper\\w*|segret\\w+|sussurr\\w+|secreto");
  var LOVE = rx("love you|i love|ti amo|te quiero|miss you|mi manchi");
  function mode(t) {
    /* interruption and refusal win over generic call/phone words and
       over the other twists; an explicit answer stays an answer */
    if (ENDED.test(t) || NO.test(t)) return "no";
    if (BLOCK.test(t)) return "block";
    if (HES.test(t)) return "hes";
    if (MAD.test(t)) return "mad";
    if (HUSH.test(t)) return "hush";
    if (DEL.test(t)) return "del";
    if (FAIL.test(t)) return "fail";
    if (ANSWER.test(t)) return "yes";
    if (CALL.test(t)) return ALONE.test(t) ? "missed" : "yes";
    return ALONE.test(t) ? "alone" : null;
  }

  function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path pathLength="1" d="' + d + '"/></svg>'; }
  var PHONE = svg("M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z");
  var css = document.createElement("style");
  css.textContent = ".cl{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh;height:70vh;text-align:center}" +
    ".cl-av{position:relative;width:15vh;height:15vh;border-radius:50%;background:linear-gradient(150deg,var(--accent),#333);display:grid;place-items:center;font-size:7vh}" +
    ".cl-av i{position:absolute;inset:0;border-radius:50%;border:.4vh solid var(--accent);animation:cl-ring 2.1s cubic-bezier(.2,.6,.3,1) infinite}.cl-av i+i{animation-delay:.7s}.cl-av i+i+i{animation-delay:1.4s}" +
    "@keyframes cl-ring{from{transform:scale(1);opacity:.8}to{transform:scale(2.1);opacity:0}}" +
    ".cl-wave{display:flex;gap:1vh;height:6vh;align-items:center;opacity:0}.cl-wave span{width:.9vh;height:100%;border-radius:1vh;background:#25c45a;animation:cl-wave .9s ease-in-out infinite alternate}@keyframes cl-wave{from{transform:scaleY(.2)}to{transform:scaleY(1)}}" +
    ".cl-av{width:24vh!important;height:24vh!important;box-shadow:0 0 8vh color-mix(in srgb,var(--accent) 70%,transparent),inset 0 .4vh 1vh rgba(255,255,255,.45)}" +
    ".cl-av svg{width:52%;height:52%;animation:cl-buzz 2.1s ease-in-out infinite}@keyframes cl-buzz{0%,40%,100%{transform:none}8%,24%{transform:rotate(-14deg)}16%,32%{transform:rotate(14deg)}}" +
    ".cl-av.bell svg{transform-origin:50% 8%}.cl-av.heart svg{animation:cl-beat 1.1s ease-in-out infinite}.cl-av.mail svg,.cl-av.photo svg{animation:cl-rise 2.4s ease-in-out infinite alternate}" +
    "@keyframes cl-beat{15%{transform:scale(1.22)}30%{transform:scale(1)}45%{transform:scale(1.14)}60%{transform:scale(1)}}@keyframes cl-rise{from{transform:translateY(4%) rotate(-4deg)}to{transform:translateY(-6%) rotate(4deg)}}" +
    ".cl-text{font-size:min(5vw,8vh);font-weight:800;max-width:80%;line-height:1.15}.cl-text span{display:inline-block;margin:0 .14em}" +
    ".cl-st{display:grid;font-size:2.8vh;opacity:.8}.cl-st span{grid-area:1/1}" +
    ".cl-track{position:relative;width:46vh;height:9vh;border-radius:9vh;background:rgba(255,255,255,.14);overflow:hidden}" +
    ".cl-fill{position:absolute;inset:0;background:#25c45a;opacity:0}.cl-fill.no{background:#e5383b}" +
    ".cl-knob{position:absolute;top:.7vh;left:19.2vh;width:7.6vh;height:7.6vh;border-radius:50%;background:#fff;color:#111;display:grid;place-items:center;font-size:3.6vh}" +
    
    ".fx-badge{position:absolute;right:-.6em;top:-.6em;width:1.3em;height:1.3em;border-radius:50%;background:#e5383b;display:grid;place-items:center;font-size:.8em}" +
    ".fx-note{position:absolute;right:.2em;bottom:-1.6em;font-size:.45em;white-space:nowrap;color:#ff9a9c}";
  document.head.appendChild(css);

  var pick = plusPickRegia, build = plusBuild, fit = plusFit, count = 0, last = -99, chatSong = null, chats = 0;
  function songOk(text) { /* at most one messaging scene per song */
    if (chatSong !== S.lyrics.trackUri) { chatSong = S.lyrics.trackUri; chats = 0; }
    return chats < 1 && !!mode(text);
  }
  plusPickRegia = function (text, spanMs, withArt) {
    count++;
    if (settings.stageRegie && !withArt && !reducedMotionQuery.matches && spanMs > 2400 && text.split(/\s+/).length <= 14 && songOk(text) && count - last > 14 /* same long cooldown as chat: one messaging memory */) {
      var m = mode(text);
      if (m) { last = count; chats++; return m === "yes" || m === "no" || m === "missed" ? "call" : "chat"; }
    }
    return pick(text, spanMs, withArt);
  };
  plusFit = function (line) { if (line.dataset.regia !== "call") fit(line); };

  plusBuild = function (kind, text, spanMs, holder, mind) {
    var m = mode(text);
    if (kind === "call") {
      var song = S.lyrics.lines.map(function (l) { return l.text; }).join(" ").toLowerCase();
      var sad = (song.match(/sorry|goodbye|heartbr\w*|broke\w*|thousand times|tried|cry\w*|hurts?|addio|scusa|perdon\w*|lo siento|adi[oó]s/g) || []);
      /* a sad song may turn a generic call into a refusal, but never
         an explicitly answered one */
      if (m === "yes" && !ANSWER.test(text) && new Set(sad).size >= 2) m = "no";
      return call(text, spanMs, holder, m || "yes");
    }
    var line = build(kind, text, spanMs, holder, mind);
    if (kind === "chat" && (m || LOVE.test(text))) extra(line, m || "love", spanMs);
    return line;
  };

  function extra(line, m, spanMs) {
    if (m === "del" || m === "fail" || m === "alone") return twist(line, m, spanMs);
    var bubbles = line.querySelectorAll(".fxx-b"), b = bubbles[bubbles.length - 1], at = Math.max(900, spanMs - 1700);
    if (m === "love" || m === "block") {
      var badge = el("fx-badge", m === "love" ? "❤️" : "🚫");
      badge.style.background = "rgba(255,255,255,.16)"; b.appendChild(badge);
      play(badge, [{ opacity: 0, transform: "scale(0)" }, { opacity: 1, transform: "scale(1.45)", offset: .65 }, { opacity: 1, transform: "none" }], { duration: 750, delay: at, easing: SOFT });
      if (m === "block") play(b, [{ filter: "grayscale(0)" }, { filter: "grayscale(1)" }], { duration: 600, delay: at + 300, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)" });
    } else if (m === "mad") {
      bubbles.forEach(function (x, i) {
        play(x, [0, -1, .9, -.7, .5, -.3, 0].map(function (v) { return { translate: v + "vw" }; }), { duration: 700, delay: at + i * 90, fill: "none" });
      });
    } else if (m === "hush") {
      bubbles.forEach(function (x, i) {
        x.querySelectorAll(".fxx-word").forEach(function (w, j) {
          play(w, [{ filter: "blur(.22em)" }, { filter: "blur(0px)" }], { duration: 900, delay: 700 + i * 500 + j * 180, easing: "cubic-bezier(0.45, 0.2, 0.55, 0.8)" });
        });
      });
    } else {
      /* esitazione: l'ultimo messaggio resta incerto, avanti e indietro */
      play(b, [{ scale: "1" }, { scale: ".94" }, { scale: "1" }, { scale: ".96" }, { scale: "1" }], { duration: 1500, delay: at, easing: SOFT, fill: "none" });
    }
  }

  function twist(line, m, spanMs) {
    var rows = line.querySelectorAll(".fxx-row");
    rows.forEach(function (r) { r.classList.add("me"); r.firstChild.style.transformOrigin = "100% 100%"; });
    var b = rows[rows.length - 1].firstChild, at = Math.max(900, spanMs - 1700);
    var read = b.querySelector(".fxx-read");
    if (read && m !== "alone") {
      var readOut = play(read, [{ opacity: .85 }, { opacity: 0 }], { duration: 420, delay: at, easing: SOFT, fill: "forwards" }); /* current value, no +15% pop */
      readOut.onfinish = function () { read.remove(); }; /* cleanup only once invisible */
    }
    var note = el("fx-note", m === "del" ? "Messaggio eliminato" : m === "fail" ? "Non inviato" : "Consegnato · nessuna risposta");
    b.appendChild(note);
    play(note, [{ opacity: 0, transform: "translateY(-.6em)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: at + 400, easing: GLIDE });
    if (m === "alone") return;
    var badge = el("fx-badge", m === "del" ? "✕" : "!");
    b.appendChild(badge);
    play(badge, [{ opacity: 0, transform: "scale(2.4)" }, { opacity: 1, transform: "scale(.9)", offset: .7 }, { opacity: 1, transform: "none" }], { duration: 560, delay: at, easing: GLIDE });
    var bShake = [];
    for (var bs = 0; bs <= 40; bs++) { var bu = bs / 40;
      bShake.push({ translate: (Math.sin(bu * 12.566) * Math.pow(1 - bu, 2) * -1.2).toFixed(3) + "vw", offset: bu }); }
    play(b, bShake, { duration: 600, delay: at + 200, easing: "linear", fill: "none" });
    if (m === "del") line.querySelectorAll(".fxx-word").forEach(function (w, i) {
      play(w, [{ opacity: 1, translate: "0 0" }, { opacity: .12, translate: "0 .25em" }], { duration: 500, delay: at + 350 + i * 70, fill: "forwards" });
    });
  }

  function call(text, spanMs, holder, m) {
    var line = document.createElement("div"), box = el("cl"), words = text.trim().split(/\s+/), times = plusTiming(words, spanMs);
    line.className = "st-line pl pl-call"; line.dataset.regia = line.dataset.fx = "call";
    line.dataset.callMode = m;
    var av = el("cl-av"); av.innerHTML = PHONE; av.appendChild(document.createElement("i")); av.appendChild(document.createElement("i")); av.appendChild(document.createElement("i"));
    var words_ = el("cl-text"), wave = el("cl-wave");
    for (var n = 0; n < 9; n++) { var bar = el(""); bar.style.animationDelay = -n * .13 + "s"; wave.appendChild(bar); }
    words.forEach(function (w, i) {
      var s = el("", w); words_.appendChild(s);
      play(s, [{ opacity: 0, transform: "translateY(.5em)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: times[i].from, easing: GLIDE });
    });
    var track = el("cl-track"), fill = el("cl-fill" + (m === "yes" ? "" : " no")), knob = el("cl-knob", "📞");
    track.appendChild(fill); track.appendChild(knob);
    [av, words_, wave, track].forEach(function (x) { box.appendChild(x); });
    line.appendChild(box); holder.appendChild(line);
    var at = Math.max(1100, Math.min(spanMs - 1600, spanMs * .6));
    var to = m === "yes" ? 20.5 : m === "no" ? -20.5 : 0; /* knob reaches the track edge */
    /* One sampled trajectory for invite + slide: the old pair ended the
       invite at full sideways velocity and started the slide from rest,
       so the knob visibly checked at the handover, and the red fill
       simply faded in over the whole track. Now a Hermite slide carries
       the invite velocity through, the handset rotation rides the same
       frames, and the fill grows from the side the knob travels to. */
    var inviteCycles = Math.max(1, Math.round(at / 1200));
    var slideMs = 900, totalMs = at + slideMs;
    var v0 = -6.283185 * inviteCycles / at; /* invite velocity at handover, vh/ms */
    var rotTo = m === "no" ? 135 : m === "missed" ? 55 : 0;
    var knobFrames = [], fillFrames = [];
    fill.style.transformOrigin = m === "no" ? "100% 50%" : m === "yes" ? "0% 50%" : "50% 50%";
    for (var kf = 0; kf <= 120; kf++) {
      var ms = totalMs * kf / 120, x, rot = 0, op = 1;
      if (ms <= at) x = -Math.sin(ms / at * inviteCycles * 6.283185);
      else {
        var u = Math.min(1, (ms - at) / slideMs), u2 = u * u, u3 = u2 * u;
        x = (u3 - 2 * u2 + u) * v0 * slideMs + (-2 * u3 + 3 * u2) * to;
        var ru = u * u * u * (u * (u * 6 - 15) + 10);
        rot = rotTo * ru;
        if (m === "missed") op = 1 - 0.45 * ru;
      }
      knobFrames.push({ transform: "translateX(" + x.toFixed(3) + "vh) rotate(" + rot.toFixed(2) + "deg)",
        opacity: op.toFixed(3), offset: kf / 120 });
      var fillK = m === "missed" ? Math.min(1, Math.max(0, (ms - at) / slideMs)) * 0.55
        : Math.min(1, Math.abs(x) / 20.5);
      fillFrames.push({ transform: "scaleX(" + fillK.toFixed(4) + ")", opacity: 0.85, offset: kf / 120 });
    }
    play(knob, knobFrames, { duration: totalMs, easing: "linear" });
    play(fill, fillFrames, { duration: totalMs, easing: "linear" });
    if (m === "yes") play(wave, [{ opacity: 0, transform: "scaleX(.3)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: at + 700, easing: GLIDE });
    if (m !== "yes") { var shake = [];
      for (var sh = 0; sh <= 42; sh++) { var su2 = sh / 42;
        shake.push({ filter: "grayscale(" + (su2 * su2 * su2 * (su2 * (su2 * 6 - 15) + 10)).toFixed(3) + ")",
          translate: (Math.sin(su2 * 12.566) * Math.pow(Math.sin(Math.PI * su2), 2) * -1).toFixed(3) + "vw", offset: su2 }); }
      play(av, shake, { duration: 700, delay: at + 800, easing: "linear", fill: "both" }); }
    var callK = Math.min(1, (line.clientHeight * .86) / Math.max(1, box.scrollHeight), (line.clientWidth * .94) / Math.max(1, box.scrollWidth));
    if (callK < 1) { box.style.scale = callK.toFixed(3); box.style.transformOrigin = "50% 50%"; }
    return line;
  }

  /* sveglia, cuore, lettera, foto: icona grande viva e parole a tempo */
  function scene(re, cls, d) { return { re: new RegExp("(^|[^a-zà-ù])(?:" + re + ")(?![a-zà-ù])", "i"), cls: cls, d: d }; }
  var SCENE = [
    scene("wake( me)? up|alarm|o'clock|sveglia\\w*|svegli\\w+|despiert\\w+", "bell", "M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"),
    scene("letters?|wrote|lettera|carta", "mail", "M3 6h18v12H3zM3 7l9 7 9-7"),
    scene("pictures?|photos?|photograph|foto\\w*", "photo", "M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 100 7 3.500 3.500 0 000-7z")
  ];
  var pick2 = plusPickRegia, build2 = plusBuild, n2 = 0, last2 = -9;
  plusPickRegia = function (text, spanMs, withArt) {
    var r = pick2(text, spanMs, withArt); n2++;
    if (r === "chat" || r === "call" || !settings.stageRegie || withArt || reducedMotionQuery.matches) return r;
    if (spanMs > 2200 && text.split(/\s+/).length <= 12 && n2 - last2 > 14 && SCENE.some(function (x) { return x.re.test(text); })) { last2 = n2; return "icona"; }
    return r;
  };
  plusBuild = function (kind, text, spanMs, holder, mind) {
    if (kind !== "icona") return build2(kind, text, spanMs, holder, mind);
    var found = SCENE.find(function (x) { return x.re.test(text); }) || SCENE[0];
    var line = document.createElement("div"), box = el("cl"), av = el("cl-av " + found.cls), words = el("cl-text");
    line.className = "st-line pl pl-call"; line.dataset.regia = line.dataset.fx = "call";
    av.innerHTML = svg(found.d);
    for (var i = 0; i < 3; i++) av.appendChild(document.createElement("i"));
    var list = text.trim().split(/\s+/), times = plusTiming(list, spanMs);
    list.forEach(function (w, i) {
      var s = el("", w); words.appendChild(s);
      play(s, [{ opacity: 0, transform: "translateY(.6em) scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: times[i].from, easing: GLIDE });
    });
    box.appendChild(av); box.appendChild(words); line.appendChild(box); holder.appendChild(line);
    play(av, [{ opacity: 0, scale: ".4" }, { opacity: 1, scale: "1" }], { duration: 800, easing: GLIDE });
    return line;
  };
})();

/* Finitura di chiamata e scene: vetro, luce diffusa, tratti che si disegnano */
(function () {
  var css = document.createElement("style");
  css.textContent =
    ".cl{gap:4vh}" +
    /* sfera di vetro con riflesso */
    ".cl-av{background:radial-gradient(circle at 32% 24%,rgba(255,255,255,.55),rgba(255,255,255,.08) 34%,transparent 55%),linear-gradient(155deg,color-mix(in srgb,var(--accent) 55%,rgba(255,255,255,.12)),rgba(12,12,20,.72) 78%);" +
    "box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 -2vh 4vh rgba(0,0,0,.35),0 3vh 6vh rgba(0,0,0,.45),0 0 12vh color-mix(in srgb,var(--accent) 45%,transparent);animation:cl-float 5s ease-in-out infinite alternate}" +
    ".cl-av::before{content:'';position:absolute;inset:-70%;border-radius:50%;z-index:-1;background:radial-gradient(circle,color-mix(in srgb,var(--accent) 38%,transparent),transparent 62%);animation:cl-aura 4.2s ease-in-out infinite alternate}" +
    ".cl-av i{border:1px solid rgba(255,255,255,.55);box-shadow:0 0 3vh var(--accent),inset 0 0 3vh color-mix(in srgb,var(--accent) 60%,transparent);animation:cl-ring 3.9s cubic-bezier(.25,.5,.35,1) infinite backwards}" +
    ".cl-av i+i{animation-delay:1.3s}.cl-av i+i+i{animation-delay:2.6s}" +
    ".cl-av svg{position:relative;stroke-width:1.15;filter:drop-shadow(0 .6vh 1.2vh rgba(0,0,0,.4))}" +
    ".cl-av path{stroke-dasharray:1;animation:cl-draw 1.6s cubic-bezier(.6,0,.2,1) both}" +
    ".cl-text{font-weight:750;letter-spacing:-.015em}.cl-text span{text-shadow:0 .5vh 3vh rgba(0,0,0,.55),0 0 4vh color-mix(in srgb,var(--accent) 45%,transparent)}" +
    /* cursore */
    ".cl-track{width:50vh;background:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,.06));box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),0 2vh 5vh rgba(0,0,0,.35);animation:cl-in .9s cubic-bezier(.16,1,.3,1) .15s backwards}" +
    ".cl-track::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.22) 50%,transparent 62%);animation:cl-shine 2.6s ease-in-out infinite}" +
    ".cl-fill{background:linear-gradient(90deg,#14995a,#43e08a)}.cl-fill.no{background:linear-gradient(90deg,#ff5d62,#b3202f)}" +
    ".cl-knob{left:21.2vh;z-index:1;background:linear-gradient(160deg,#fff,#d7d9e2);box-shadow:0 .8vh 2vh rgba(0,0,0,.4),inset 0 -.3vh .6vh rgba(0,0,0,.12)}" +
    ".cl-wave{gap:.8vh}.cl-wave span{width:.55vh;background:linear-gradient(#b8ffd8,#25c45a);box-shadow:0 0 1.5vh #25c45a}" +
    "@keyframes cl-ring{from{transform:scale(1);opacity:0}15%{opacity:.6}to{transform:scale(2.2);opacity:0}}" +
    "@keyframes cl-float{from{translate:0 -.8vh}to{translate:0 .8vh}}@keyframes cl-aura{from{transform:scale(.85);opacity:.6}to{transform:scale(1.12);opacity:1}}" +
    "@keyframes cl-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes cl-in{from{opacity:0;translate:0 4vh}}" +
    "@keyframes cl-shine{from{transform:translateX(-100%)}60%,to{transform:translateX(100%)}}";
  document.head.appendChild(css);
})();

/* Emoji grande e animata dietro al testo, al posto della sfera con icona */
(function () {
  var css = document.createElement("style");
  css.textContent =
    ".cl{position:relative;isolation:isolate}.cl-text{position:relative;z-index:1;font-size:min(6.4vw,10vh);text-shadow:0 .4vh 1vh rgba(0,0,0,.8),0 0 4vh rgba(0,0,0,.7)}" +
    ".cl-track,.cl-wave{position:relative;z-index:1}" +
    ".cl .cl-av{position:absolute;left:0;right:0;top:0;bottom:0;width:auto!important;height:auto!important;z-index:0;display:grid;place-items:center;background:none;box-shadow:none;border-radius:0;animation:none;pointer-events:none}" +
    ".cl .cl-av::before{inset:5% 25%;animation:cl-aura 3.6s ease-in-out infinite alternate}.cl .cl-av i{display:none}" +
    ".cl-em{grid-area:1/1;font-size:48vh;line-height:1;font-style:normal;opacity:.62;will-change:transform}" +
    ".cl-em.ghost{opacity:.16;animation-delay:.09s!important;animation-fill-mode:backwards}" +
    ".bell .cl-em{transform-origin:50% 60%;animation:em-alarm 1.8s ease-in-out infinite}" +
    ".mail .cl-em{animation:em-mail 3.4s cubic-bezier(.45,0,.55,1) infinite alternate}" +
    ".photo .cl-em{animation:em-photo 2.6s ease-in-out infinite}" +
    ".phone .cl-em{animation:em-alarm 2.1s ease-in-out infinite}" +
    ".phone.declined .cl-em{animation:em-decline 2.6s cubic-bezier(.45,0,.55,1) forwards}" +
    ".phone.missed .cl-em{animation:em-missed 2.8s cubic-bezier(.45,0,.55,1) forwards}" +
    ".phone.declined .cl-em.ghost{animation-name:em-decline-ghost}" +
    ".phone.missed .cl-em.ghost{animation-name:em-missed-ghost}" +
    "@keyframes em-decline-ghost{0%,30%{transform:none;opacity:.16}38%{transform:rotate(-10deg) scale(1.05);opacity:.16}46%{transform:rotate(10deg) scale(1.05);opacity:.15}100%{transform:translateY(7vh) rotate(135deg) scale(.8);opacity:.07}}" +
    "@keyframes em-missed-ghost{0%,38%{transform:none;opacity:.16}48%{transform:rotate(-8deg);opacity:.14}100%{transform:translateY(5vh) rotate(52deg) scale(.88);opacity:.08}}" +
    "@keyframes em-decline{0%,30%{transform:none;opacity:.62}38%{transform:rotate(-10deg) scale(1.05);opacity:.62}46%{transform:rotate(10deg) scale(1.05);opacity:.6}100%{transform:translateY(7vh) rotate(135deg) scale(.8);opacity:.26}}" +
    "@keyframes em-missed{0%,38%{transform:none;opacity:.62}48%{transform:rotate(-8deg);opacity:.55}100%{transform:translateY(5vh) rotate(52deg) scale(.88);opacity:.3}}" +
    ".photo::after{content:'';position:absolute;inset:-20%;background:radial-gradient(circle,#fff,transparent 60%);opacity:0;animation:em-flash 2.6s ease-out infinite}" +
    "@keyframes em-alarm{0%,55%,100%{transform:none}6%{transform:rotate(-13deg) scale(1.06)}12%{transform:rotate(12deg) scale(1.08)}18%{transform:rotate(-10deg) scale(1.07)}24%{transform:rotate(9deg) scale(1.05)}32%{transform:rotate(-5deg)}42%{transform:rotate(2deg)}}" +
    "@keyframes em-mail{from{transform:translate(-5vw,3vh) rotate(-9deg)}to{transform:translate(5vw,-3vh) rotate(8deg)}}" +
    "@keyframes em-photo{0%,100%{transform:scale(1)}40%{transform:scale(.93) rotate(-3deg)}46%{transform:scale(1.1)}70%{transform:scale(1.02) rotate(2deg)}}" +
    "@keyframes em-flash{0%,40%,70%,100%{opacity:0}46%{opacity:.45}}";
  document.head.appendChild(css);

  var build = plusBuild, EMOJI = { bell: "⏰", mail: "✉️", photo: "📸", phone: "📞" };
  plusBuild = function (kind, text, spanMs, holder, mind) {
    var line = build(kind, text, spanMs, holder, mind);
    if (kind !== "call" && kind !== "icona") return line;
    var av = line.querySelector(".cl-av");
    var type = kind === "call" ? "phone" : ["bell", "mail", "photo"].find(function (c) { return av.classList.contains(c); });
    if (kind === "call") {
      av.classList.add("phone");
      if (line.dataset.callMode === "no") av.classList.add("declined");
      if (line.dataset.callMode === "missed") av.classList.add("missed");
    }
    av.textContent = "";
    av.appendChild(el("cl-em ghost", EMOJI[type])); av.appendChild(el("cl-em", EMOJI[type]));
    /* Decline/missed emoji shake starts with the slider slide, not at
       a fixed CSS time from build (long lines desynced by seconds). */
    if (kind === "call" && (line.dataset.callMode === "no" || line.dataset.callMode === "missed")) {
      var callAt = Math.max(1100, Math.min(spanMs - 1600, spanMs * .6));
      var holdMs = line.dataset.callMode === "no" ? 780 : 1064;
      av.querySelectorAll(".cl-em").forEach(function (node, j) {
        node.style.setProperty("animation-delay", Math.max(0, callAt - holdMs + j * 90) + "ms", "important");
      });
    }
    return line;
  };
})();

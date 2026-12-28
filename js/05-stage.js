"use strict";
    /* ---------------- Scena: kinetic lyrics ----------------
       Each line gets the next effect from a shuffled deck. Words enter in
       time with the estimated singing; the animations follow the playback
       position, so pause and seek work. No flashing effects. */
    var stage = { key: "", el: null, anims: [], startMs: 0, deck: [], last: "", fx: 0, parts: [], raf: 0, lastTs: 0 };
    var OUT = "cubic-bezier(0.16, 1, 0.3, 1)", POP = OUT;
    function rnd(a, b) { return a + Math.random() * (b - a); }

    /* unit: what moves (word or letter). from(i, n): starting frame. */
    var STAGE_FX = {
      nebbia:   { unit: "word", dur: 900, from: function () { return { opacity: 0, filter: "blur(28px)", transform: "scale(1.35)" }; } },
      gravita:  { unit: "ch", dur: 800, ease: POP, stagger: 28, from: function () { return { opacity: 0, transform: "translateY(-1.6em) rotate(" + rnd(-35, 35) + "deg)" }; } },
      abisso:   { unit: "word", dur: 1000, from: function () { return { opacity: 0, transform: "translateZ(-1400px)" }; } },
      ribalta:  { unit: "ch", dur: 750, stagger: 30, from: function () { return { opacity: 0, transform: "rotateX(-100deg) translateY(0.4em)" }; } },
      incrocio: { unit: "word", dur: 850, from: function (i) { return { opacity: 0, filter: "blur(10px)", transform: "translateX(" + (i % 2 ? 45 : -45) + "vw) skewX(" + (i % 2 ? -22 : 22) + "deg)" }; } },
      esplosa:  { unit: "ch", dur: 1300, stagger: 10, from: function () { return { opacity: 0, transform: "translate(" + rnd(-2.5, 2.5) + "em," + rnd(-2, 2) + "em) rotate(" + rnd(-20, 20) + "deg) scale(" + rnd(0.5, 1.6) + ")" }; } },
      onda:     { unit: "ch", dur: 700, stagger: 35, wave: true, from: function () { return { opacity: 0, transform: "translateY(1em) scale(0.6)" }; } },
      macchina: { unit: "ch", dur: 60, stagger: 45, ease: "steps(1)", from: function () { return { opacity: 0 }; } },
      contorno: { unit: "word", dur: 900, cls: "st-outline", from: function () { return { opacity: 0, transform: "scale(1.2, 0.9)" }; } },
      neon:     { unit: "ch", dur: 650, stagger: 40, cls: "st-neon", from: function () { return { opacity: 0, filter: "brightness(0.3) blur(6px)" }; } },
      vortice:  { unit: "word", dur: 1300, from: function (i) { return { opacity: 0, filter: "blur(10px)", transform: "translateY(" + (i % 2 ? 0.8 : -0.8) + "em) rotate(" + (i % 2 ? 10 : -10) + "deg) scale(0.6)" }; } },
      manifesto:{ unit: "word", dur: 650, ease: POP, cls: "st-stack", from: function (i) { return { opacity: 0, transform: "translateX(" + (i % 2 ? 1 : -1) + "em) scale(1.8)" }; } },
      elastico: { unit: "word", dur: 1300, from: function () { return { opacity: 0, transform: "scale(0.7,1.3)" }; } },
      pioggia:  { unit: "ch", dur: 900, stagger: 8, from: function () { return { opacity: 0, filter: "blur(6px)", transform: "translateY(" + rnd(-5, -2) + "em) scaleY(2.2)" }; } },
      domino:   { unit: "ch", dur: 850, ease: POP, stagger: 40, from: function () { return { opacity: 0, transformOrigin: "50% 100%", transform: "rotate(-90deg)" }; } },
      impatto:  { unit: "word", dur: 600, from: function () { return { opacity: 0, filter: "blur(14px)", transform: "scale(4)" }; } },
      elica:    { unit: "ch", dur: 1100, stagger: 30, from: function () { return { opacity: 0, transform: "rotateY(70deg) translateY(-0.6em)" }; } },
      sipario:  { unit: "word", dur: 900, from: function () { return { opacity: 1, clipPath: "inset(-20% 100% -20% -5%)" }; }, to: { clipPath: "inset(-20% -5% -20% -5%)" } },
      emersione:{ unit: "word", dur: 900, from: function () { return { opacity: 1, clipPath: "inset(-20% -10% 120% -10%)", transform: "translateY(1.1em)" }; }, to: { clipPath: "inset(-20% -10% -20% -10%)" } },
      diagonale:{ unit: "ch", dur: 800, stagger: 24, from: function () { return { opacity: 0, transform: "translate(-1.5em, 1.5em) rotate(-25deg)" }; } },
      fisarmonica: { unit: "word", dur: 900, ease: POP, from: function () { return { opacity: 0, transform: "scaleX(0) skewX(35deg)" }; } },
      pendolo:  { unit: "word", dur: 1500, from: function () { return { opacity: 0, transformOrigin: "50% -80%", transform: "rotate(18deg)" }; }, to: { transformOrigin: "50% -80%" } },
      eco:      { unit: "word", dur: 900, cls: "st-eco", from: function () { return { opacity: 0, transform: "translate(-0.6em, -0.6em) scale(1.2)" }; } },
      tramonto: { unit: "ch", dur: 900, stagger: 30, cls: "st-sfumato", from: function () { return { opacity: 0, transform: "translateY(0.7em) rotateX(60deg)" }; } },
      targhe:   { unit: "word", dur: 700, ease: POP, cls: "st-targhe", from: function (i) { return { opacity: 0, transform: "translateY(0.8em) rotate(" + (i % 2 ? 14 : -14) + "deg) scale(0.6)" }; } },
      poesia:   { unit: "ch", dur: 1300, stagger: 45, cls: "st-corsivo", from: function () { return { opacity: 0, filter: "blur(10px)", transform: "translate(0.3em, 0.15em)" }; } },
      galleggia:{ unit: "ch", dur: 1100, stagger: 25, wave: true, cls: "st-sfumato", from: function () { return { opacity: 0, transform: "translate(" + rnd(-1, 1) + "em," + rnd(0.5, 2) + "em)" }; } },
      zigzag:   { unit: "word", dur: 1000, from: function (i) { return { opacity: 0, filter: "blur(8px)", transform: "translate(" + (i % 2 ? 1.6 : -1.6) + "em," + (i % 2 ? -0.7 : 0.7) + "em)" }; } },
      marcia:   { unit: "word", dur: 1100, from: function () { return { opacity: 0, filter: "blur(8px)", transform: "translateX(1.6em)" }; } },
      cerniera: { unit: "ch", dur: 850, stagger: 18, from: function (i) { return { opacity: 0, transform: "translateY(" + (i % 2 ? 1.3 : -1.3) + "em)" }; } },
      affiora:  { unit: "ch", dur: 1100, stagger: 22, from: function () { return { opacity: 0, filter: "blur(10px)", transform: "translateZ(-500px) translateY(0.5em)" }; } },
      sfoglia:  { unit: "word", dur: 1100, from: function () { return { opacity: 0, transformOrigin: "50% 0%", transform: "rotateX(-95deg)" }; }, to: { transformOrigin: "50% 0%" } },
      /* Blinking family. Each element blinks well under 3 times a second. */
      faro:     { unit: "word", dur: 700, from: function () { return { opacity: 0, transform: "translateY(0.4em)" }; },
        loop: function (k, i, n) { return [[{ opacity: 1, scale: "1" }, { opacity: 0.7, scale: "1", offset: 0.2 }, { opacity: 1, scale: "1.14", offset: 0.5 }, { opacity: 0.7, scale: "1", offset: 0.8 }, { opacity: 1, scale: "1" }], { duration: 2200, delay: i * 450, easing: "ease-in-out" }]; } },
      corsa:    { unit: "ch", dur: 500, stagger: 20, from: function () { return { opacity: 0, transform: "scale(0.6)" }; },
        loop: function (k) { return [[{ color: "#fff", translate: "0 0" }, { color: "var(--accent)", translate: "0 -0.1em", offset: 0.1 }, { color: "#fff", translate: "0 0", offset: 0.26 }, { color: "#fff", translate: "0 0" }], { duration: 2000, delay: k * 60 }]; } },
      battito:  { unit: "word", dur: 700, ease: POP, from: function () { return { opacity: 0, transform: "scale(0.4)" }; },
        loop: function () { return [[{ scale: "1" }, { scale: "1.13", offset: 0.1 }, { scale: "1", offset: 0.2 }, { scale: "1.08", offset: 0.3 }, { scale: "1", offset: 0.45 }, { scale: "1" }], { duration: 1100 }]; } },
      interferenza: { unit: "word", dur: 900, from: function (i) { return { opacity: 0, filter: "blur(8px)", transform: "translateX(" + (i % 2 ? 0.5 : -0.5) + "em) skewX(24deg)" }; },
        loop: function () {
          var off = "0 0 0 rgba(255,45,117,0), 0 0 0 rgba(45,226,255,0)", on = "-0.06em 0 0 rgba(255,45,117,0.95), 0.06em 0 0 rgba(45,226,255,0.95)";
          return [[{ textShadow: off, translate: "0 0" }, { textShadow: on, translate: "0.035em 0", offset: 0.3 }, { textShadow: on, translate: "-0.035em 0", offset: 0.55 }, { textShadow: off, translate: "0 0", offset: 0.85 }, { textShadow: off, translate: "0 0" }],
            { duration: rnd(2200, 3600), delay: rnd(0, 800), easing: "ease-in-out" }]; } },
      alternanza: { unit: "word", dur: 500, from: function () { return { opacity: 0, transform: "scale(1.3)" }; },
        loop: function (k, i) { return [[{ color: "#fff" }, { color: "var(--accent)" }, { color: "#fff" }], { duration: 1800, delay: (i % 2) * 900 }]; } },
      copertina: { unit: "word", dur: 1100, cls: "st-copertina", from: function () { return { opacity: 0, filter: "blur(14px)", transform: "scale(1.25)" }; } },
      respiroluce: { unit: "word", dur: 700, cls: "st-neon", from: function () { return { opacity: 0, filter: "blur(16px)" }; },
        loop: function (k, i) { return [[{ opacity: 1 }, { opacity: 0.65 }, { opacity: 1 }], { duration: 1400, delay: i * 260, easing: "ease-in-out" }]; } },
      ventaglio:{ unit: "ch", dur: 900, stagger: 22, from: function () { return { opacity: 0, transformOrigin: "0% 50%", transform: "translateZ(-200px) rotateY(100deg)" }; }, to: { transformOrigin: "0% 50%" } },
      iperspazio: { unit: "ch", dur: 900, stagger: 14, from: function () { return { opacity: 0, filter: "blur(8px)", transform: "translateZ(700px) translate(" + rnd(-2, 2) + "em," + rnd(-1, 1) + "em)" }; } },
      rilievo:  { unit: "word", dur: 900, cls: "st-rilievo", from: function () { return { opacity: 0, transform: "translateZ(-500px) rotateX(40deg)" }; } },
      zoomlento: { unit: "word", dur: 1600, from: function () { return { opacity: 0, transform: "scale(0.45)" }; } },
      zoomdentro: { unit: "word", dur: 1400, from: function () { return { opacity: 0, filter: "blur(10px)", transform: "scale(2.2)" }; } },
      zoomfuoco: { unit: "ch", dur: 1100, stagger: 18, from: function () { return { opacity: 0, filter: "blur(12px)", transform: "scale(1.8)" }; } },
      svanisci: { unit: "ch", dur: 800, stagger: 20, from: function () { return { opacity: 0, transform: "translateY(0.4em)" }; },
        loop: function () { return [[{ opacity: 1, filter: "blur(0px)" }, { opacity: 0.5, filter: "blur(3px)", offset: 0.2 }, { opacity: 1, filter: "blur(0px)", offset: 0.42 }, { opacity: 1, filter: "blur(0px)" }], { duration: rnd(2000, 3800), delay: rnd(0, 1500), easing: "ease-in-out" }]; } },
      fantasmi: { unit: "word", dur: 900, from: function () { return { opacity: 0, filter: "blur(16px)" }; },
        loop: function (k, i, n) { return [[{ opacity: 1, filter: "blur(0px)", translate: "0 0" }, { opacity: 0.5, filter: "blur(4px)", translate: "0 -0.2em", offset: 0.18 }, { opacity: 1, filter: "blur(0px)", translate: "0 0", offset: 0.38 }, { opacity: 1, filter: "blur(0px)", translate: "0 0" }], { duration: Math.max(2600, n * 500), delay: i * 500, easing: "ease-in-out" }]; } },
      decollo:  { unit: "word", dur: 1200, from: function () { return { opacity: 0, filter: "blur(8px)", transform: "translateY(2.2em) scale(0.8)" }; } },
      fontana:  { unit: "ch", dur: 1100, stagger: 22, from: function () { return { opacity: 0, transform: "translateY(2em) rotate(" + rnd(-14, 14) + "deg)" }; } },
      apertura: { unit: "word", dur: 1100, from: function () { return { opacity: 1, clipPath: "inset(-20% 50% -20% 50%)" }; }, to: { clipPath: "inset(-20% -10% -20% -10%)" } },
      nastro:   { unit: "ch", dur: 1000, stagger: 26, from: function (k) { return { opacity: 0, transform: "translate(1.2em," + (Math.sin(k * 0.9) * 0.9).toFixed(2) + "em)" }; } },
      marea:    { unit: "ch", dur: 1500, stagger: 30, from: function (k) { return { opacity: 0, filter: "blur(6px)", transform: "translateY(" + (Math.sin(k * 0.6) * 1.2).toFixed(2) + "em)" }; } },
      prisma:   { unit: "word", dur: 1500, from: function () { return { opacity: 0, filter: "blur(14px) hue-rotate(180deg) saturate(3)", transform: "scale(1.3)" }; }, to: { filter: "blur(0px) hue-rotate(0deg) saturate(1)" } },
      ventata:  { unit: "ch", dur: 1400, stagger: 24, from: function () { return { opacity: 0, filter: "blur(10px)", transform: "translateX(2.5em) skewX(-25deg)" }; } },
      orizzonte:{ unit: "word", dur: 1500, from: function () { return { opacity: 0, transformOrigin: "50% 100%", transform: "rotateX(88deg)" }; }, to: { transformOrigin: "50% 100%" } },
      bolla:    { unit: "word", dur: 1600, from: function () { return { opacity: 0, filter: "blur(20px)", transform: "translateY(0.6em) scale(0.3)" }; } },
      velluto:  { unit: "ch", dur: 1800, stagger: 35, from: function () { return { opacity: 0, filter: "blur(16px)" }; } },
      sfocatura: { unit: "word", dur: 1500, from: function () { return { opacity: 0, filter: "blur(30px)" }; } },
      salita:    { unit: "word", dur: 1400, from: function () { return { opacity: 0, filter: "blur(22px)", transform: "translateY(0.7em)" }; } },
      discesa:   { unit: "word", dur: 1400, from: function () { return { opacity: 0, filter: "blur(22px)", transform: "translateY(-0.7em)" }; } },
      lente:     { unit: "word", dur: 1500, from: function () { return { opacity: 0, filter: "blur(26px)", transform: "scale(1.45)" }; } },
      foschia:   { unit: "ch", dur: 1300, stagger: 30, from: function () { return { opacity: 0, filter: "blur(20px)", transform: "translateX(0.4em)" }; } },
      /* cascades: one word (or letter) clearly after the other */
      cascata:  { unit: "word", dur: 850, cascade: 190, from: function () { return { opacity: 0, transformOrigin: "50% 0%", transform: "translateY(-1.5em) rotateX(75deg)" }; }, to: { transformOrigin: "50% 0%" } },
      cascatalettere: { unit: "ch", dur: 800, stagger: 48, from: function () { return { opacity: 0, transform: "translateY(-1.8em) scale(0.8)" }; } },
      cascataluce: { unit: "word", dur: 900, cascade: 210, cls: "st-bagliore", from: function () { return { opacity: 0, filter: "brightness(3) blur(12px)", transform: "translateY(-1em)" }; } },
      gradini:  { unit: "word", dur: 800, cascade: 180, from: function () { return { opacity: 0, transform: "translate(-1.2em, -0.9em) rotate(-10deg)" }; } },
      risalita: { unit: "word", dur: 850, cascade: 180, cls: "st-rilievo", from: function () { return { opacity: 0, transform: "translateY(1.4em) rotateX(-75deg)" }; } },
      /* light: soft pulses, never switching off */
      insegna:  { unit: "ch", dur: 500, stagger: 34, cls: "st-insegna", from: function () { return { opacity: 0, filter: "brightness(2.4)" }; },
        loop: function () { return [[{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0.6, offset: 0.82 }, { opacity: 1 }], { duration: rnd(2600, 4600), delay: rnd(0, 1500), easing: "ease-in-out" }]; } },
      lucciole: { unit: "ch", dur: 800, stagger: 28, cls: "st-lucciole", from: function () { return { opacity: 0, filter: "blur(8px)" }; },
        loop: function () { return [[{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], { duration: rnd(1600, 2800), delay: rnd(0, 1800), easing: "ease-in-out" }]; } },
      scintillio: { unit: "ch", dur: 650, stagger: 22, cls: "st-bagliore", from: function () { return { opacity: 0, transform: "scale(1.6)" }; },
        loop: function () { return [[{ color: "#fff" }, { color: "#fff", offset: 0.6 }, { color: "var(--accent)", offset: 0.8 }, { color: "#fff" }], { duration: rnd(1800, 3200), delay: rnd(0, 1200), easing: "ease-in-out" }]; } },
      bagliore: { unit: "word", dur: 1100, cascade: 150, cls: "st-bagliore", from: function () { return { opacity: 0, filter: "brightness(3.5) blur(18px)", transform: "scale(1.2)" }; },
        loop: function (k, i) { return [[{ filter: "brightness(1)" }, { filter: "brightness(1.5)" }, { filter: "brightness(1)" }], { duration: 2400, delay: i * 220, easing: "ease-in-out" }]; } },
      /* masks: the text is uncovered by a moving shape */
      iride:    { unit: "word", dur: 1100, cascade: 170, from: function () { return { opacity: 1, clipPath: "circle(0% at 50% 55%)", transform: "scale(1.12)" }; }, to: { clipPath: "circle(150% at 50% 55%)" } },
      lama:     { unit: "word", dur: 950, cascade: 160, from: function () { return { opacity: 1, clipPath: "polygon(-40% -40%, -40% -40%, -70% 140%, -70% 140%)", transform: "translateX(-0.35em)" }; }, to: { clipPath: "polygon(-40% -40%, 170% -40%, 140% 140%, -70% 140%)" } },
      saracinesca: { unit: "ch", dur: 750, stagger: 38, from: function () { return { opacity: 1, clipPath: "inset(-40% -40% 140% -40%)", transform: "translateY(-0.45em)" }; }, to: { clipPath: "inset(-40% -40% -40% -40%)" } },
      rombo:    { unit: "word", dur: 1200, cascade: 180, from: function () { return { opacity: 1, clipPath: "polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)", transform: "scale(0.9)" }; }, to: { clipPath: "polygon(50% -200%, 200% 50%, 50% 300%, -100% 50%)" } },
      /* soft and slow to settle */
      aurora:   { unit: "word", dur: 1300, cascade: 140, ease: "cubic-bezier(0.32, 0.72, 0, 1)", from: function () { return { opacity: 0, filter: "blur(18px)", transform: "translateY(0.55em) scale(1.14)" }; } },
      sollevo:  { unit: "ch", dur: 1100, stagger: 26, ease: "cubic-bezier(0.32, 0.72, 0, 1)", from: function () { return { opacity: 0, filter: "blur(9px)", transform: "translateY(0.55em)" }; } },
      profondo: { unit: "word", dur: 1400, cascade: 170, ease: "cubic-bezier(0.32, 0.72, 0, 1)", from: function () { return { opacity: 0, filter: "blur(16px)", transform: "scale(0.55)" }; } },
      raccolta: { unit: "ch", dur: 1300, stagger: 14, ease: "cubic-bezier(0.32, 0.72, 0, 1)", from: function (k) { return { opacity: 0, filter: "blur(8px)", transform: "translateX(" + (((k % 7) - 3) * 0.28).toFixed(2) + "em) scale(1.15)" }; } },
      planata:  { unit: "word", dur: 1300, cascade: 150, ease: "cubic-bezier(0.32, 0.72, 0, 1)", from: function (i) { return { opacity: 0, filter: "blur(10px)", transform: "translate(" + (i % 2 ? 0.5 : -0.5) + "em, 0.9em) rotate(" + (i % 2 ? 6 : -6) + "deg)" }; } },
      sboccio:  { unit: "ch", dur: 1000, stagger: 30, ease: "cubic-bezier(0.34, 1.4, 0.5, 1)", from: function () { return { opacity: 0, transform: "translateY(0.3em) scale(0.2)" }; } },
      polaroid: { unit: "word", dur: 900, from: function () { return { opacity: 0, filter: "brightness(3) blur(12px)", transform: "scale(1.15)" }; } },
      /* new family: matter and light */
      inchiostro:{ unit: "ch", dur: 1400, stagger: 26, cls: "st-inchiostro", from: function () { return { opacity: 0, filter: "blur(10px)", transform: "scale(0.4) translateY(0.35em)" }; } },
      riflesso: { unit: "word", dur: 1300, cls: "st-acqua", from: function () { return { opacity: 0, filter: "blur(8px)", transform: "translateY(0.7em) scaleY(1.5)" }; } },
      fiamma:   { unit: "ch", dur: 900, stagger: 18, cls: "st-fuoco", from: function () { return { opacity: 0, filter: "blur(6px) brightness(1.8)", transform: "translateY(0.55em) scaleY(1.6)" }; },
        loop: function (k) { return [[{ translate: "0 0" }, { translate: "0.02em -0.05em" }, { translate: "-0.02em -0.02em" }, { translate: "0 0" }], { duration: 900, delay: k * 55, easing: "ease-in-out" }]; } },
      specchio: { unit: "word", dur: 1200, cls: "st-specchio", from: function () { return { opacity: 0, transformOrigin: "50% 100%", transform: "rotateX(-72deg) translateY(0.4em)" }; } },
      costellazione:{ unit: "ch", dur: 1200, stagger: 30, cls: "st-costellazione", from: function () { return { opacity: 0, transform: "translate(" + rnd(-1.6,1.6) + "em," + rnd(-1.2,1.2) + "em) scale(0.2)" }; } },
      glitch:   { unit: "ch", dur: 650, stagger: 14, cls: "st-glitch", from: function () { return { opacity: 0, transform: "translateX(" + rnd(-0.5,0.5) + "em) skewX(" + rnd(-28,28) + "deg)" }; } },
      pioggialettere:{ unit: "ch", dur: 1100, stagger: 16, from: function () { return { opacity: 0, filter: "blur(4px)", transform: "translateY(-2.6em) scaleY(1.7)" }; } },
      ondaurto: { unit: "word", dur: 800, ease: POP, from: function (i, n) { var d = (i - (n - 1) / 2); return { opacity: 0, transform: "translateX(" + (d * 0.55) + "em) scale(0.5)" }; } },
      turbine:  { unit: "word", dur: 1300, from: function (i) { return { opacity: 0, filter: "blur(8px)", transform: "translateY(" + (i % 2 ? 0.9 : -0.9) + "em) scale(0.3)" }; } },
      vetro:    { unit: "word", dur: 1100, cascade: 130, from: function () { return { opacity: 0, filter: "blur(10px) brightness(1.7)", transform: "scale(1.35) rotate(-3deg)" }; } },
      eclissi:  { unit: "word", dur: 1500, cls: "st-outline", from: function () { return { opacity: 0, filter: "brightness(0.4)", transform: "scale(1.5)" }; } },
      /* masks and layers: things pass over and under the text, smoothly */
      maschera: { unit: "word", dur: 1300, cascade: 120, cls: "st-maschera", from: function () { return { opacity: 0, filter: "blur(8px)", transform: "translateY(0.35em)" }; } },
      strati:   { unit: "word", dur: 1200, cascade: 140, cls: "st-strati", from: function () { return { opacity: 0, transform: "translateY(-0.55em)" }; } },
      velo:     { unit: "ch", dur: 1500, stagger: 24, cls: "st-velo", from: function () { return { opacity: 0, filter: "blur(10px)", transform: "translateY(0.5em) scaleY(1.35)" }; } },
      persiane: { unit: "word", dur: 1100, cascade: 150, from: function () { return { opacity: 1, clipPath: "inset(-15% -5% 100% -5%)", transform: "translateY(-0.25em)" }; }, to: { clipPath: "inset(-15% -5% -15% -5%)" } },
      sottopassaggio:{ unit: "word", dur: 1400, cascade: 160, from: function (i) { return { opacity: 0, filter: "blur(6px)", transform: "translateX(" + (i % 2 ? 1.4 : -1.4) + "em) translateZ(-420px) rotateY(" + (i % 2 ? -38 : 38) + "deg)" }; } },
      sipariodoppio:{ unit: "word", dur: 1300, cascade: 130, from: function (i) { return { opacity: 1, clipPath: i % 2 ? "inset(-15% 100% -15% -5%)" : "inset(-15% -5% -15% 100%)" }; }, to: { clipPath: "inset(-15% -5% -15% -5%)" } },
      intarsio: { unit: "ch", dur: 1200, stagger: 20, cls: "st-copertina", from: function () { return { opacity: 0, transform: "translateY(0.8em) rotateX(55deg)" }; } },
      galassia: { unit: "word", dur: 1500, cls: "st-costellazione", from: function (i, n) { var a = i / Math.max(n,1) * 6.283; return { opacity: 0, filter: "blur(8px)", transform: "translate(" + (Math.cos(a)*1.8).toFixed(2) + "em," + (Math.sin(a)*1.1).toFixed(2) + "em) scale(0.4)" }; } }
    };
    var STAGE_EXITS = [
      { opacity: 0, filter: "blur(22px)", transform: "scale(1.5)" },
      { opacity: 0, filter: "blur(12px)", transform: "translateY(-40%)" },
      { opacity: 0, transform: "translateZ(-900px) rotateX(35deg)" },
      { opacity: 0, filter: "blur(10px)", transform: "translateX(-40%) skewX(18deg)" },
      { opacity: 0, transform: "scale(0.3) rotate(-12deg)" }
    ];
    var STAGE_BG = ["polvere", "stelle", "bolle", "scintille", "anelli", "onde", "meteore", "coriandoli", "bokeh", "tunnel", "aurora", "costellazioni", "raggi", "griglia", "spirale", "solidi", "neve", "vortice", "equalizzatore", "laser", "bagliori", "scie", "cerchi", "pioggialuce", "lucciolebg", "ondeconcentriche", "campo", "fiamme", "foglie", "fulmini", "cuori", "mareggiata", "tramonto", "nebulosa", "magnetico", "radio"];

    /* Words that call up a picture (Italian, English, a little Spanish).
       [emoji, how they move, whole words without accents] */
    var STAGE_THEMES = [
      ["❤️ 💖 💕", "sale", "amore amo ami ama amarti amami cuore cuori love loved heart corazon innamorato innamorata"],
      ["💔", "cade", "addio perso persa perdo finita broken goodbye lasciami lasciato"],
      ["💋", "sale", "bacio baci baciami kiss kisses beso labbra lips"],
      ["🌊 🐚 🐠", "onda", "mare onda onde oceano sea ocean wave waves spiaggia beach"],
      ["☀️ 🌞", "galleggia", "sole sun sunshine estate summer sol caldo"],
      ["🌙 ⭐", "galleggia", "luna moon notte notti night tonight noche sera"],
      ["✨ ⭐ 🌟", "galleggia", "stella stelle star stars magia magic brilla shine luce luci light lights"],
      ["💧 🌧️", "cade", "pioggia piove rain lacrime lacrima piango piangi piangere cry tears"],
      ["❄️", "cade", "neve freddo snow cold inverno winter ghiaccio ice natale christmas"],
      ["🔥", "sale", "fuoco fiamma fiamme fire brucia bruciare burn burning fuego"],
      ["🌸 🌹 🌺", "cade", "fiore fiori rosa rose flower flowers primavera"],
      ["🍂 🍃", "cade", "vento wind foglie autunno aria"],
      ["☁️", "vola", "cielo nuvole nuvola sky cloud clouds"],
      ["🕊️ 🦋", "vola", "volare volo vola fly flying ali wings libero libera liberta free"],
      ["🚗 💨", "vola", "macchina auto strada guido correre corri road drive car run"],
      ["✈️ 🌍", "vola", "aereo viaggio viaggiare mondo world lontano travel"],
      ["🎵 🎶", "sale", "musica music canzone canta cantare song sing ritmo"],
      ["💃 🕺 🎉", "scoppia", "ballo balla ballare dance dancing festa party"],
      ["🏠", "galleggia", "casa home house"],
      ["⏰ ⏳", "galleggia", "tempo ora ore time domani ieri sempre forever"],
      ["👀", "galleggia", "occhi guarda guardami eyes sguardo"],
      ["💭 🌈", "sale", "sogno sogni sognare dream dreams"],
      ["😊 🌈", "scoppia", "felice sorriso ridere ridi happy smile gioia"],
      ["💸 💰", "cade", "soldi money cash ricco oro gold"],
      ["📱 💬", "sale", "telefono chiamami chiama messaggio phone call"],
      ["🍷 🥂", "sale", "vino bere beviamo drink bicchiere champagne"],
      ["👑", "cade", "re regina king queen corona"],
      ["🌅 ☀️", "sale", "alba mattina mattino giorno giorni morning day tramonto sunset"],
      ["🌈", "galleggia", "arcobaleno colori colore color colors rainbow"],
      ["🌃 🏙️", "sale", "citta city milano roma strade"],
      ["⛰️ 🌲", "galleggia", "montagna montagne bosco albero alberi mountain tree"],
      ["🏖️ 🐚", "onda", "sabbia sand barca nave boat vela"],
      ["😇 🪽", "vola", "angelo angeli angel paradiso heaven"],
      ["😈 🔥", "sale", "diavolo inferno devil hell"],
      ["🤝 ✋", "galleggia", "mano mani hand hands insieme together"],
      ["🗣️ 💬", "sale", "voce parola parole dire dimmi word words voice say"],
      ["👶 🧸", "galleggia", "bambino bambina baby mamma papa madre padre mother father"],
      ["🕊️ ☮️", "vola", "pace peace calma silenzio silence"],
      ["💎 ✨", "scoppia", "diamante diamanti diamond diamonds prezioso"],
      ["🚀 🪐", "vola", "spazio universo pianeta space universe rocket"],
      ["🚂 🛤️", "vola", "treno stazione train"],
      ["☕", "sale", "caffe coffee"],
      ["🎁 🎄", "scoppia", "regalo regali gift babbo"],
      ["🔑 🚪", "cade", "chiave porta key door"],
      ["📸 🖼️", "galleggia", "foto ricordo ricordi memory memories picture"],
      ["🐺 🌕", "galleggia", "lupo wolf"],
      ["💪 ⚡", "scoppia", "forte forza vinci vincere strong power energia"]
    ];
    var STAGE_WORDS = {};
    STAGE_THEMES.forEach(function (t) {
      t[2].split(" ").forEach(function (w) { STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1] }; });
    });
    /* Croatian has its own list, used only for Croatian songs: words such as
       "more" (sea), "dan" (day) or "san" (dream) mean something else elsewhere. */
    var STAGE_THEMES_EXTRA = [
      ["❤️‍🔥 💘 💞", "sale", "adoro adorarti passione desiderio baciarti stringerti abbraccio abbracciami vicino vicina pelle corpo anima gemella destino eterno eterna per sempre insieme noi due"],
      ["💔 🥀 😢", "cade", "dolore soffro soffrire ferita cicatrice vuoto assenza manchi manca mancarmi nostalgia rimpianto delusione tradimento bugia bugie falso falsa"],
      ["😍 🤩 ✨", "scoppia", "bellissima bellissimo bella bello meraviglia stupenda incanto incantato magia magico splendida splendido affascinante"],
      ["🌊 🫧 🐬", "onda", "profondo profonda abissi corrente marea risacca schiuma salata salato azzurro turchese sirena delfino balena faro porto isola isole"],
      ["☀️ 🌻 🍋", "galleggia", "girasole limone arancia giallo dorata dorato raggio raggi calore luminoso luminosa estate mare sole spiaggia"],
      ["🌙 🦉 🌌", "galleggia", "mezzanotte buio oscurita ombre ombra gufo civetta via lattea costellazione orione venere marte"],
      ["🌧️ ⛈️ 🌩️", "cade", "temporale tuono tuoni fulmine fulmini lampo lampi burrasca tempesta grandine pozzanghere ombrello bagnato"],
      ["❄️ ⛄ 🎿", "cade", "fiocchi pupazzo sci sciare montagna bianca bianco gelo brina cristallo"],
      ["🔥 🌋 🕯️", "sale", "vulcano lava cenere brace scintilla scintille candela fiammifero incendio ardente bollente"],
      ["🌹 🌷 🌻", "cade", "tulipano tulipani margherita margherite girasoli orchidea viole petali petalo profumo giardino prato erba"],
      ["🍁 🍂 🌰", "cade", "foglia castagne zucca ottobre novembre arancione marrone"],
      ["🦋 🐝 🐞", "vola", "farfalla farfalle ape api coccinella libellula insetto"],
      ["🐦 🕊️ 🦅", "vola", "uccello uccelli passero rondine aquila gabbiano piccione colomba nido"],
      ["🐶 🐱 🐾", "galleggia", "cane gatto cucciolo zampa zampe fido micio"],
      ["🚗 🛣️ ⛽", "vola", "autostrada benzina motore ruote volante viaggio strada statale curva curve tunnel ponte"],
      ["✈️ 🧳 🗺️", "vola", "valigia passaporto aeroporto volo voli decollo atterraggio mappa bussola avventura esplorare"],
      ["🎸 🎹 🥁", "scoppia", "chitarra pianoforte batteria violino tromba basso tastiera concerto palco microfono applausi"],
      ["💃 🪩 🕺", "scoppia", "discoteca pista luci stroboscopiche sabato notte club dj remix"],
      ["🏡 🌳 🪟", "galleggia", "finestra finestre tetto giardino cortile balcone stanza cucina camera letto divano"],
      ["⏳ 🕰️ 📅", "galleggia", "secondi minuti attimo istante eternita passato futuro presente adesso ora mai sempre ancora"],
      ["👁️ 👁️‍🗨️ 🔮", "galleggia", "sguardo occhi azzurri verdi castani pupille ciglia lacrima"],
      ["💭 🌙 💤", "sale", "incubo incubi addormentarmi svegliarmi risveglio sonno dormire dormo letto cuscino"],
      ["😂 🤣 😄", "scoppia", "risata risate sorrisi sorridi sorridere allegria allegro allegra festa gioioso"],
      ["😭 💧 🥺", "cade", "triste tristezza pianti singhiozzo malinconia depresso sola solo solitudine"],
      ["💰 🏦 💳", "cade", "euro dollari banca conto stipendio lavoro affari successo carriera"],
      ["📱 📞 💬", "sale", "cellulare smartphone whatsapp instagram messaggio messaggi chiamata chiamate numero"],
      ["🍺 🍷 🍾", "sale", "birra birre whisky vodka cocktail brindisi brindiamo ubriaco bar pub"],
      ["👑 🏆 🥇", "scoppia", "campione campioni vittoria trofeo medaglia primo prima vincitore regno trono"],
      ["🌅 🌄 🌇", "sale", "orizzonte collina colline valle valli campagna campi campo grano"],
      ["🌈 🎨 🖌️", "galleggia", "rosso blu verde viola rosa arancione giallo nero bianco grigio colori dipingere pittura quadro arte artista"],
      ["🏙️ 🌆 🚦", "sale", "palazzo palazzi grattacielo semaforo traffico metropolitana metro stazione piazza piazze quartiere periferia"],
      ["⛰️ 🏔️ 🧗", "galleggia", "vetta cima cime roccia rocce sentiero rifugio scalare arrampicare"],
      ["🏖️ ⛱️ 🩴", "onda", "ombrellone sdraio costume abbronzatura gelato granite"],
      ["😇 👼 🪽", "vola", "santo santa preghiera pregare dio gesu madonna chiesa croce fede anima spirito"],
      ["😈 👹 🖤", "sale", "demone demoni peccato peccati tentazione oscuro oscura nero nera"],
      ["🤲 🫂 ❤️", "galleggia", "abbracci abbracciare stringere stringimi toccare tocco carezza carezze baci"],
      ["🗣️ 📣 🎤", "sale", "gridare grido urlo urlare sussurro sussurri silenzio parlare parli parlo ascoltare ascolta ascolti"],
      ["👶 🍼 🧸", "galleggia", "neonato neonata figlio figlia figli bambini infanzia giocattolo"],
      ["🕊️ ✌️ 🌿", "vola", "liberta pace serenita tranquillo tranquilla respiro respirare aria fresca"],
      ["💎 👑 ✨", "scoppia", "gioiello gioielli collana anello orecchini brillante brillanti perla perle"],
      ["🚀 🌕 🪐", "vola", "astronauta luna marte giove saturno galassia stelle universo infinito cosmo"],
      ["🚂 🚉 🛤️", "vola", "binario binari vagone locomotiva viaggio treno stazione partenze arrivi"],
      ["☕ 🥐 🍰", "sale", "colazione cappuccino cornetto brioche torta dolce dolci zucchero miele cioccolato"],
      ["🎁 🎂 🎈", "scoppia", "compleanno auguri torta candeline palloncini sorpresa regalo festa"],
      ["🔑 🔓 🚪", "cade", "serratura lucchetto aprire chiudere entrata uscita soglia"],
      ["📸 🎞️ 🖼️", "galleggia", "fotografia fotografie album polaroid ricordo ricordi memoria nostalgico"],
      ["🐺 🦊 🦁", "galleggia", "volpe leone tigre orso cervo cavallo cavalli aquila serpente drago"],
      ["💪 🔥 ⚡", "scoppia", "muscoli allenamento palestra correre maratona campione energia potenza forte fortissimo"],
      ["❤️ 💖 💕", "sale", "amor amarte quererte corazon enamorado enamorada beso besarte abrazarte contigo siempre alma vida carino"],
      ["💔 😢 🌧️", "cade", "dolor triste tristeza llorar lagrimas adios perdido perdida soledad vacio extrano"],
      ["🌊 ☀️ 🌙", "onda", "mar olas oceano playa sol luna noche estrella estrellas cielo viento lluvia fuego"],
      ["🎵 💃 🎉", "scoppia", "musica cancion cantar bailar baile fiesta ritmo guitarra"],
      ["❤️ 💖 💕", "sale", "amour aimer coeur baiser embrasser toujours ensemble ame vie cherie"],
      ["💔 😢 🌧️", "cade", "douleur tristesse pleurer larmes adieu perdu seule solitude vide"],
      ["🌊 ☀️ 🌙", "onda", "mer vagues ocean plage soleil lune nuit etoile etoiles ciel vent pluie feu"],
      ["🎵 💃 🎉", "scoppia", "musique chanson chanter danser danse fete rythme guitare"],
      ["❤️ 💖 💕", "sale", "liebe lieben herz kuss kussen umarmen immer zusammen seele leben schatz"],
      ["💔 😢 🌧️", "cade", "schmerz traurig weinen tranen abschied verloren allein einsamkeit leer"],
      ["🌊 ☀️ 🌙", "onda", "meer wellen ozean strand sonne mond nacht stern sterne himmel wind regen feuer"],
      ["🎵 💃 🎉", "scoppia", "musik lied singen tanzen tanz fest rhythmus gitarre"],
      ["❤️ 💖 💕", "sale", "amor amar coracao beijo beijar abracar sempre juntos alma vida querido querida"],
      ["💔 😢 🌧️", "cade", "dor triste tristeza chorar lagrimas adeus perdido perdida solidao vazio saudade"],
      ["🌊 ☀️ 🌙", "onda", "mar ondas oceano praia sol lua noite estrela estrelas ceu vento chuva fogo"],
      ["🎵 💃 🎉", "scoppia", "musica cancao cantar dancar danca festa ritmo violao"]
    ];
    STAGE_THEMES.push.apply(STAGE_THEMES, STAGE_THEMES_EXTRA);
    STAGE_THEMES.forEach(function (t) {
      t[2].split(" ").forEach(function (w) { STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1], fx: t[3] || null, bg: t[4] || null }; });
    });

    /* Mega lexicon: every emoji family that can appear in a song, tied to
       its words and to the staging that belongs to it (effect + scene). */
    var STAGE_THEMES_MEGA = [
      ["😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🤔 🫡 🤐 🤨 😐 😑 😶 🫥 😶‍🌫️ 😏 😒 🙄 😬 😮‍💨 🤥 🫨 🙂‍↔️ 🙂‍↕️", "scoppia", "felice felicita gioia ridere risata sorriso sorridere allegria contento contenta happy happiness joy laugh laughing smile smiling glad cheerful", "sboccio", "bagliori"],
      ["😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 😵‍💫 🤯 🤠 🥳 🥸 😎 🤓 🧐", "galleggia", "stanco stanca sonno dormire malato malata febbre ubriaco ubriaca festa compleanno occhiali tired sleep sleeping sick fever drunk party birthday", "velluto", "bokeh"],
      ["😕 🫤 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 🥹 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️", "cade", "triste tristezza paura spaventato spaventata ansia rabbia arrabbiato arrabbiata odio odiare morte morto morta sad sadness fear scared anxiety anger angry hate death dead", "nebbia", "pioggialuce"],
      ["👋 🤚 🖐️ ✋ 🖖 🫱 🫲 🫳 🫴 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 🖕 👇 ☝️ 🫵 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 👐 🤲 🤝 🙏 ✍️ 💅 🤳 💪 🦾 🦿 🦵 🦶 👂 🦻 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 🫦", "sale", "mano mani dito dita braccio braccia gamba gambe piede piedi orecchio naso cervello cuore polmoni dente denti osso ossa occhi occhio lingua labbra bocca hand hands finger fingers arm arms leg legs foot feet ear nose brain lungs tooth teeth bone bones eye tongue lips mouth", "strati", "campo"],
      ["👶 🧒 👦 👧 🧑 👱 👨 🧔 👨‍🦰 👨‍🦱 👨‍🦳 👨‍🦲 👩 👩‍🦰 🧑‍🦰 👩‍🦱 🧑‍🦱 👩‍🦳 🧑‍🦳 👩‍🦲 🧑‍🦲 👱‍♀️ 👱‍♂️ 🧓 👴 👵 🙍 🙍‍♂️ 🙍‍♀️ 🙎 🙎‍♂️ 🙎‍♀️ 🙅 🙅‍♂️ 🙅‍♀️ 🙆 🙆‍♂️ 🙆‍♀️ 💁 💁‍♂️ 💁‍♀️ 🙋 🙋‍♂️ 🙋‍♀️ 🧏 🧏‍♂️ 🧏‍♀️ 🙇 🙇‍♂️ 🙇‍♀️ 🤦 🤦‍♂️ 🤦‍♀️ 🤷 🤷‍♂️ 🤷‍♀️", "galleggia", "bambino bambina ragazzo ragazza uomo donna uomini donne vecchio vecchia nonno nonna mamma papa madre padre figlio figlia fratello sorella amico amica amici baby child boy girl man woman men women old grandfather grandmother mother father son daughter brother sister friend friends", "poesia", "bokeh"],
      ["👮 🕵️ 💂 🥷 👷 🫅 🤴 👸 👳 👲 🧕 🤵 👰 🤰 🫃 🫄 🤱 👩‍🍼 👨‍🍼 🧑‍🍼 👼 🎅 🤶 🧑‍🎄 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 🧌", "scoppia", "poliziotto detective guardia ninja operaio re regina sposo sposa incinta angelo babbo natale supereroe mago fata vampiro sirena elfo genio zombie police detective guard worker king queen groom bride pregnant angel santa hero wizard fairy vampire mermaid elf genie", "manifesto", "scintille"],
      ["🙈 🙉 🙊 💌 💘 💝 💖 💗 💓 💞 💕 💟 ❣️ 💔 ❤️‍🔥 ❤️‍🩹 ❤️ 🩷 🧡 💛 💚 💙 🩵 💜 🤎 🖤 🩶 🤍 💋 💯 💢 💥 💫 💦 💨 🕳️ 💬 👁️‍🗨️ 🗨️ 🗯️ 💭 💤", "sale", "amore cuore bacio lettera passione desiderio sogno sogni pensiero pensieri dormire love heart kiss letter passion desire dream dreams thought thoughts sleep", "battito", "cuori"],
      ["🐵 🐒 🦍 🦧 🐶 🐕 🦮 🐕‍🦺 🐩 🐺 🦊 🦝 🐱 🐈 🐈‍⬛ 🦁 🐯 🐅 🐆 🐴 🫎 🫏 🐎 🦄 🦓 🦌 🦬 🐮 🐂 🐃 🐄 🐷 🐖 🐗 🐽 🐏 🐑 🐐 🐪 🐫 🦙 🦒 🐘 🦣 🦏 🦛 🐭 🐁 🐀 🐹 🐰 🐇 🐿️ 🦫 🦔 🦇 🐻 🐻‍❄️ 🐨 🐼 🦥 🦦 🦨 🦘 🦡 🐾", "galleggia", "scimmia cane lupo volpe gatto leone tigre cavallo unicorno zebra cervo mucca maiale pecora capra cammello giraffa elefante rinoceronte ippopotamo topo criceto coniglio scoiattolo riccio pipistrello orso koala panda bradipo lontra canguro monkey dog wolf fox cat lion tiger horse unicorn zebra deer cow pig sheep goat camel giraffe elephant rhino hippo mouse hamster rabbit squirrel hedgehog bat bear sloth otter kangaroo", "planata", "foglie"],
      ["🦃 🐔 🐓 🐣 🐤 🐥 🐦 🐧 🕊️ 🦅 🦆 🦢 🦉 🦤 🪶 🦩 🦚 🦜 🪽 🐦‍⬛ 🪿", "vola", "tacchino gallina gallo pulcino uccello pinguino colomba aquila anatra cigno gufo fenicottero pavone pappagallo corvo oca turkey hen rooster chick bird penguin dove eagle duck swan owl flamingo peacock parrot crow goose", "decollo", "scie"],
      ["🐸 🐊 🐢 🦎 🐍 🐲 🐉 🦕 🦖", "galleggia", "rana coccodrillo tartaruga lucertola serpente drago dinosauro frog crocodile turtle lizard snake dragon dinosaur", "galassia", "nebulosa"],
      ["🐳 🐋 🐬 🦭 🐟 🐠 🐡 🦈 🐙 🐚 🪸 🪼 🦀 🦞 🦐 🦑 🦪", "onda", "balena delfino foca pesce pesci squalo polpo conchiglia corallo medusa granchio aragosta gambero calamaro ostrica whale dolphin seal fish shark octopus shell coral jellyfish crab lobster shrimp squid oyster", "riflesso", "mareggiata"],
      ["🐌 🦋 🐛 🐜 🐝 🪲 🐞 🦗 🪳 🕷️ 🕸️ 🦂 🦟 🪰 🪱 🦠", "vola", "lumaca farfalla bruco formica ape scarabeo coccinella grillo ragno scorpione zanzara mosca verme snail butterfly caterpillar ant bee beetle ladybug cricket spider scorpion mosquito fly worm", "sboccio", "lucciolebg"],
      ["💐 🌸 💮 🪷 🏵️ 🌹 🥀 🌺 🌻 🌼 🌷 🪻 🌱 🪴 🌲 🌳 🌴 🌵 🌾 🌿 ☘️ 🍀 🍁 🍂 🍃 🪹 🪺 🍄 🍄‍🟫", "cade", "fiori fiore rosa rose girasole margherita tulipano lavanda pianta piante pino albero alberi palma cactus grano erba trifoglio foglia foglie fungo funghi flowers flower sunflower daisy tulip lavender plant plants pine tree trees palm wheat grass clover leaf leaves mushroom mushrooms", "poesia", "foglie"],
      ["🍇 🍈 🍉 🍊 🍋 🍋‍🟩 🍌 🍍 🥭 🍎 🍏 🍐 🍑 🍒 🍓 🫐 🥝 🍅 🫒 🥥 🥑 🍆 🥔 🥕 🌽 🌶️ 🫑 🥒 🥬 🥦 🧄 🧅 🥜 🫘 🌰 🫚 🫛 🍄‍🟫", "cade", "uva melone anguria arancia limone banana ananas mango mela pera pesca ciliegia fragola mirtillo kiwi pomodoro oliva cocco avocado melanzana patata carota mais peperoncino cetriolo lattuga broccoli aglio cipolla arachide castagna grape melon watermelon orange lemon pineapple apple pear peach cherry strawberry blueberry tomato olive coconut eggplant potato carrot corn pepper cucumber lettuce garlic onion peanut chestnut", "targhe", "bolle"],
      ["🍞 🥐 🥖 🫓 🥨 🥯 🥞 🧇 🧀 🍖 🍗 🥩 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🫔 🥙 🧆 🥚 🍳 🥘 🍲 🫕 🥣 🥗 🍿 🧈 🧂 🥫", "scoppia", "pane cornetto baguette pretzel pancake waffle formaggio carne pollo bistecca pancetta hamburger patatine pizza hotdog panino taco burrito kebab falafel uovo uova padella zuppa insalata popcorn burro sale bread croissant cheese meat chicken steak bacon burger fries sandwich egg eggs soup salad butter salt", "targhe", "coriandoli"],
      ["🍱 🍘 🍙 🍚 🍛 🍜 🍝 🍠 🍢 🍣 🍤 🍥 🥮 🍡 🥟 🥠 🥡 🦀 🦞 🦐 🦑 🦪 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🥧 🍫 🍬 🍭 🍮 🍯", "scoppia", "sushi riso curry ramen pasta spaghetti patata dolce spiedini gamberi torta gelato ciambella biscotto biscotti cupcake crostata cioccolato caramella lecca miele rice noodles sweet potato cake icecream donut cookie cookies chocolate candy lollipop honey", "sboccio", "coriandoli"],
      ["🍼 🥛 ☕ 🫖 🍵 🍶 🍾 🍷 🍸 🍹 🍺 🍻 🥂 🥃 🫗 🥤 🧋 🧃 🧉 🧊 🥢 🍽️ 🍴 🥄 🔪 🫙 🏺", "sale", "latte caffe te sake champagne vino cocktail birra brindisi whisky acqua succo ghiaccio piatto forchetta cucchiaio coltello milk coffee tea wine beer toast whiskey water juice ice plate fork spoon knife", "galleggia", "bolle"],
      ["🌍 🌎 🌏 🌐 🗺️ 🗾 🧭 🏔️ ⛰️ 🌋 🗻 🏕️ 🏖️ 🏜️ 🏝️ 🏞️ 🏟️ 🏛️ 🏗️ 🧱 🪨 🪵 🛖 🏘️ 🏚️ 🏠 🏡 🏢 🏣 🏤 🏥 🏦 🏨 🏩 🏪 🏫 🏬 🏭 🏯 🏰 💒 🗼 🗽 ⛪ 🕌 🛕 🕍 ⛩️ 🕋 ⛲ ⛺ 🌁 🌃 🏙️ 🌄 🌅 🌆 🌇 🌉 ♨️ 🎠 🛝 🎡 🎢 💈 🎪", "galleggia", "terra mondo mappa bussola montagna vulcano campeggio spiaggia deserto isola parco stadio museo cantiere mattone roccia legno capanna casa case edificio posta ospedale banca hotel negozio scuola fabbrica castello matrimonio torre liberta chiesa moschea tempio sinagoga fontana tenda citta alba tramonto ponte terme giostra ruota circo earth world map compass mountain volcano camping beach desert island park stadium museum rock wood house houses building hospital bank shop school factory castle wedding tower freedom church mosque temple fountain tent city sunrise sunset bridge circus", "lente", "bokeh"],
      ["🚂 🚃 🚄 🚅 🚆 🚇 🚈 🚉 🚊 🚝 🚞 🚋 🚌 🚍 🚎 🚐 🚑 🚒 🚓 🚔 🚕 🚖 🚗 🚘 🚙 🛻 🚚 🚛 🚜 🏎️ 🏍️ 🛵 🦽 🦼 🛺 🚲 🛴 🛹 🛼 🚏 🛣️ 🛤️ 🛢️ ⛽ 🛞 🚨 🚥 🚦 🛑 🚧 ⚓ 🛟 ⛵ 🛶 🚤 🛳️ ⛴️ 🛥️ 🚢 ✈️ 🛩️ 🛫 🛬 🪂 💺 🚁 🚟 🚠 🚡 🛰️ 🚀 🛸 🛎️ 🧳", "vola", "treno metropolitana autobus ambulanza pompieri polizia taxi macchina auto camion trattore moto scooter bicicletta skate pattini strada autostrada benzina ruota sirena semaforo stop ancora barca vela canoa nave aereo aeroporto paracadute elicottero funivia satellite razzo ufo valigia train subway bus ambulance police taxi car truck tractor motorcycle bike skateboard road highway fuel wheel siren traffic anchor boat sail canoe ship plane airport parachute helicopter cablecar satellite rocket suitcase", "incrocio", "meteore"],
      ["⌚ 📱 📲 💻 ⌨️ 🖥️ 🖨️ 🖱️ 🖲️ 🕹️ 🗜️ 💽 💾 💿 📀 🧮 🎥 🎞️ 📽️ 🎬 📺 📷 📸 📹 📼 🔍 🔎 🕯️ 💡 🔦 🏮 🪔 📔 📕 📖 📗 📘 📙 📚 📓 📒 📃 📜 📄 📰 🗞️ 📑 🔖 🏷️ 💰 🪙 💴 💵 💶 💷 💸 💳 🧾 💹 ✉️ 📧 📨 📩 📤 📥 📦 📫 📪 📬 📭 📮 🗳️ ✏️ ✒️ 🖋️ 🖊️ 🖌️ 🖍️ 📝 💼 📁 📂 🗂️ 📅 📆 🗒️ 🗓️ 📇 📈 📉 📊 📋 📌 📍 📎 🖇️ 📏 📐 ✂️ 🗃️ 🗄️ 🗑️", "galleggia", "orologio telefono cellulare computer tastiera schermo stampante mouse joystick disco videocamera film televisione televisore macchina fotografica foto lente candela lampada torcia libro libri giornale soldi moneta banconota carta credito email pacco posta lettera penna matita valigetta cartella calendario grafico forbici watch phone smartphone keyboard screen printer camera movie television photo candle lamp torch book books newspaper money coin banknote credit card package mail letter pen pencil folder calendar chart scissors", "macchina", "griglia"],
      ["🔒 🔓 🔏 🔐 🔑 🗝️ 🔨 🪓 ⛏️ ⚒️ 🛠️ 🗡️ ⚔️ 💣 🪃 🏹 🛡️ 🪚 🔧 🪛 🔩 ⚙️ 🗜️ ⚖️ 🦯 🔗 ⛓️‍💥 ⛓️ 🪝 🧰 🧲 🪜 ⚗️ 🧪 🧫 🧬 🔬 🔭 📡 💉 🩸 💊 🩹 🩼 🩺 🩻 🚪 🛗 🪞 🪟 🛏️ 🛋️ 🪑 🚽 🪠 🚿 🛁 🪤 🪒 🧴 🧷 🧹 🧺 🧻 🪣 🧼 🫧 🪥 🧽 🧯 🛒", "cade", "lucchetto chiave martello ascia piccone spada bomba arco scudo sega chiave inglese vite ingranaggio bilancia catena gancio cassetta attrezzi magnete scala provetta dna microscopio telescopio antenna siringa sangue pillola cerotto stetoscopio porta ascensore specchio finestra letto divano sedia bagno doccia vasca rasoio sapone scopa cestino carta igienica secchio spugna estintore carrello lock key hammer axe pickaxe sword bomb bow shield saw wrench screw gear scale chain hook toolbox magnet ladder dna microscope telescope antenna syringe blood pill bandage door elevator mirror window bed sofa chair bathroom shower bathtub razor soap broom basket toilet paper bucket sponge cart", "domino", "campo"],
      ["🚬 ⚰️ 🪦 ⚱️ 🧿 🪬 🗿 🪧 🪪", "galleggia", "sigaretta bara tomba urna occhio malocchio statua cartello documento cigarette coffin grave urn statue sign document", "nebbia", "polvere"],
      ["🏧 🚮 🚰 ♿ 🚹 🚺 🚻 🚼 🚾 🛂 🛃 🛄 🛅 ⚠️ 🚸 ⛔ 🚫 🚳 🚭 🚯 🚱 🚷 📵 🔞 ☢️ ☣️ ⬆️ ↗️ ➡️ ↘️ ⬇️ ↙️ ⬅️ ↖️ ↕️ ↔️ ↩️ ↪️ ⤴️ ⤵️ 🔃 🔄 🔙 🔚 🔛 🔜 🔝 🛐 ⚛️ 🕉️ ✡️ ☸️ ☯️ ✝️ ☦️ ☪️ ☮️ 🕎 🔯 🪯 ♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓ ⛎ 🔀 🔁 🔂 ▶️ ⏩ ⏭️ ⏯️ ◀️ ⏪ ⏮️ 🔼 ⏫ 🔽 ⏬ ⏸️ ⏹️ ⏺️ ⏏️ 🎦 🔅 🔆 📶 📳 📴 ♀️ ♂️ ⚧️ ✖️ ➕ ➖ ➗ 🟰 ♾️ ‼️ ⁉️ ❓ ❔ ❕ ❗ 〰️ 💱 💲 ⚕️ ♻️ ⚜️ 🔱 📛 🔰 ⭕ ✅ ☑️ ✔️ ❌ ❎ ➰ ➿ 〽️ ✳️ ✴️ ❇️ ©️ ®️ ™️", "scoppia", "bancomat spazzatura acqua disabile uomo donna bagno controllo passaporto dogana bagagli attenzione bambini divieto bicicletta fumo rifiuti telefono adulti radiazioni su giu destra sinistra avanti indietro play pausa stop luminosita segnale vibrazione simbolo infinito domanda esclamazione riciclo ancora giglio tridente cerchio controllo croce atm trash water man woman bathroom passport customs luggage warning children forbidden bike smoking phone adults radiation up down right left forward back brightness signal vibration infinity question exclamation recycle anchor", "manifesto", "griglia"],
      ["🔴 🟠 🟡 🟢 🔵 🟣 🟤 ⚫ ⚪ 🟥 🟧 🟨 🟩 🟦 🟪 🟫 ⬛ ⬜ ◼️ ◻️ ◾ ◽ ▪️ ▫️ 🔶 🔷 🔸 🔹 🔺 🔻 💠 🔘 🔳 🔲", "galleggia", "rosso arancione giallo verde blu viola marrone nero bianco quadrato cerchio diamante red orange yellow green blue purple brown black white square circle diamond", "maschera", "nebulosa"],
      ["🏁 🚩 🎌 🏴 🏳️ 🏳️‍🌈 🏳️‍⚧️ 🏴‍☠️ 🇮🇹 🇪🇸 🇫🇷 🇩🇪 🇵🇹 🇭🇷 🇬🇧 🇺🇸 🇧🇷 🇦🇷 🇲🇽 🇯🇵 🇰🇷 🇮🇳 🇨🇳", "vola", "bandiera bandiere italia spagna francia germania portogallo croazia inghilterra america brasile argentina messico giappone corea india cina flag flags italy spain france germany portugal croatia england brazil japan korea china", "ventata", "scie"]
    ];
    var STAGE_THEMES_MORE = [
      ["🌌 ✨ 🔭", "galleggia", "infinito universo cosmo galassia nebulosa pianeti orbita gravita vuoto spazio profondo eternity infinity universe galaxy planets orbit gravity", "galassia", "nebulosa"],
      ["🫀 💓 🩺", "sale", "battito battiti pulsare pulsa vene sangue arterie respiro fiato ansimo heartbeat pulse veins blood breath breathing", "battito", "cuori"],
      ["🧭 🗺️ 🛤️", "vola", "direzione sentiero bivio incrocio destinazione meta arrivo partenza ritornare tornare ritorno direction path crossroads destination arrival departure return", "incrocio", "scie"],
      ["🪞 🫧 💭", "galleggia", "riflesso specchio immagine doppio identita chi sono maschera volto viso mirror reflection image double identity mask face", "specchio", "bokeh"],
      ["⛓️ 🔓 🕊️", "vola", "catene catena prigione gabbia libero libera liberta liberami spezzare chains chain prison cage free freedom break", "ventata", "scie"],
      ["🌡️ 🧊 🔥", "scoppia", "caldo calda freddo fredda gelido bollente temperatura brividi brivido hot cold freezing boiling temperature shiver shivers", "fiamma", "fiamme"],
      ["👑 💎 🏰", "scoppia", "regno trono corona scettro palazzo reale principessa principe kingdom throne crown palace royal princess prince", "manifesto", "bagliori"],
      ["🎭 🎪 🎬", "scoppia", "teatro palco scena attore attrice film cinema regista copione maschere theatre stage actor actress movie director script", "sipariodoppio", "laser"],
      ["📚 ✍️ 🖋️", "galleggia", "poesia poeta versi verso rima strofa ritornello canzone testo parole pagina inchiostro poetry poet verse verses rhyme chorus lyrics page ink", "poesia", "campo"],
      ["⚽ 🏀 🎾", "scoppia", "calcio pallone gol basket canestro tennis racchetta sport partita squadra campione football ball goal basketball tennis racket sport match team champion", "ondaurto", "coriandoli"],
      ["🏊 🚴 🏃", "vola", "nuoto nuotare piscina bicicletta ciclismo corsa correre maratona atleta swimming pool bicycle cycling running marathon athlete", "corsa", "scie"],
      ["🍳 🥘 🍽️", "scoppia", "cucinare cucina ricetta chef piatto piatti cena pranzo colazione cooking kitchen recipe dish dishes dinner lunch breakfast", "targhe", "bolle"],
      ["🧳 ✈️ 🌍", "vola", "viaggio viaggiare valigia passaporto aeroporto partenza arrivo vacanza vacanze turista travel travelling suitcase passport airport holiday holidays tourist", "decollo", "meteore"],
      ["💼 📊 🏢", "galleggia", "lavoro lavorare ufficio riunione progetto carriera successo fallimento work working office meeting project career success failure", "macchina", "griglia"],
      ["🎓 📖 🏫", "galleggia", "scuola universita esame laurea studiare studio lezione maestro professoressa school university exam degree study lesson teacher", "lente", "bokeh"],
      ["🏥 💊 🩺", "galleggia", "ospedale dottore medico medicina cura guarire malattia dolore hospital doctor medicine cure heal illness pain", "velo", "bokeh"],
      ["⛪ 🙏 🕊️", "sale", "chiesa pregare preghiera dio fede anima spirito paradiso inferno church pray prayer god faith soul spirit heaven hell", "aurora", "raggi"],
      ["💒 💍 👰", "sale", "matrimonio sposa sposo nozze anello promessa giuramento wedding bride groom ring promise vow", "sboccio", "cuori"],
      ["👶 🍼 🧸", "galleggia", "bambino bambina neonato nascita culla figlio figlia infanzia baby newborn birth cradle son daughter childhood", "poesia", "bolle"],
      ["⚔️ 🛡️ 🏹", "scoppia", "guerra battaglia soldato nemico armi spada scudo arco vittoria sconfitta war battle soldier enemy weapons sword shield bow victory defeat", "impatto", "scintille"]
    ];
    STAGE_THEMES_MORE.forEach(function (t) {
      t[2].split(" ").forEach(function (w) { if (!STAGE_WORDS[w]) STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1], fx: t[3] || null, bg: t[4] || null }; });
    });
    var STAGE_THEMES_SONG = [
      ["🌙 🌌 🦉", "galleggia", "night midnight tonight darkness dark shadow shadows moonlight starlight late later evening dusk", "eclissi", "costellazioni"],
      ["☀️ 🌅 🌞", "sale", "morning daylight sunrise sunshine bright brightness dawn awake waking", "aurora", "raggi"],
      ["💔 🥀 😢", "cade", "heartbreak broken lonely loneliness alone empty emptiness goodbye leaving left gone missing miss tears crying cry hurt hurting pain painful sorry regret", "nebbia", "pioggialuce"],
      ["❤️ 💘 💞", "sale", "love loving loved lover lovers heart hearts kiss kissing hug holding forever together yours mine darling baby honey sweetheart", "battito", "cuori"],
      ["🔥 ⚡ 💥", "scoppia", "fire burning burn flames wild crazy mad insane alive energy power strong stronger fight fighting warrior", "fiamma", "fiamme"],
      ["🌊 🫧 🐚", "onda", "ocean sea waves wave water river lake rain raining storm thunder lightning flood drowning swim swimming", "riflesso", "mareggiata"],
      ["🕊️ 🪽 ☁️", "vola", "fly flying wings wing sky clouds cloud heaven angel angels free freedom falling fall rising rise", "decollo", "scie"],
      ["🛣️ 🚗 🌃", "vola", "road roads street streets city town driving drive car cars highway home hometown leaving running run chase", "incrocio", "meteore"],
      ["⏳ 🕰️ 📸", "galleggia", "time times yesterday tomorrow forever memories memory remember remembering forget forgotten past future moment moments", "pendolo", "spirale"],
      ["🎵 🎤 🎸", "scoppia", "music song songs sing singing voice voices melody rhythm beat beats dance dancing party tonight", "manifesto", "equalizzatore"],
      ["🌸 🌹 🌻", "cade", "flower flowers rose roses garden spring summer autumn winter leaves leaf snow snowing cold freezing", "poesia", "foglie"],
      ["💭 🌈 ✨", "sale", "dream dreams dreaming nightmare wish wishes hoping hope believe believing faith miracle magic magical", "galassia", "nebulosa"],
      ["👀 💋 🫦", "sale", "eyes eye look looking stare lips mouth smile smiling face faces body skin touch touching", "maschera", "bagliori"],
      ["🏠 🪟 🌳", "galleggia", "home house room rooms door doors window windows wall walls bed kitchen garden", "lente", "bokeh"],
      ["💰 👑 💎", "scoppia", "money gold golden diamond diamonds crown king queen rich fame famous glory winner winning", "bagliore", "scintille"]
    ];
    var DIRECTIONS = { right:"➡️", left:"⬅️", up:"⬆️", down:"⬇️", destra:"➡️", sinistra:"⬅️", sopra:"⬆️", sotto:"⬇️", avanti:"⏩", indietro:"⏪" };
    Object.keys(DIRECTIONS).forEach(function (w) { STAGE_WORDS[w] = { icons: [DIRECTIONS[w]], move: "vola", fx: "incrocio", bg: "scie" }; });
    STAGE_THEMES_SONG.forEach(function (t) {
      t[2].split(" ").forEach(function (w) { STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1], fx: t[3] || null, bg: t[4] || null }; });
    });
    var STAGE_THEMES_WIDE = [
      ["🌠 🌌 ✨", "galleggia", "shooting starlight moonbeam twilight dusk dawn horizon skyline universe infinite eternity", "costellazione", "costellazioni"],
      ["🫂 ❤️ 🤲", "sale", "embrace embracing holding hold held close closer nearest beside alongside around arms", "strati", "cuori"],
      ["🚶 🌫️ 🌃", "galleggia", "walking walk walked wandering wander lost losing direction nowhere somewhere anywhere everywhere", "nebbia", "polvere"],
      ["🏃 💨 ⚡", "vola", "running run chase chasing escape escaping hurry rushing faster speed thunder lightning", "corsa", "meteore"],
      ["🪟 🌧️ ☕", "galleggia", "window windowsill rainy indoors inside outside doorway threshold hallway staircase", "velo", "pioggialuce"],
      ["🎤 🎶 🎧", "scoppia", "microphone headphones speakers stereo radio record records vinyl album albums concert concerts stage", "manifesto", "equalizzatore"],
      ["🍷 🌙 🕯️", "sale", "candle candles wineglass bottle bottles drunk drinking cheers toast midnight party parties", "galleggia", "bagliori"],
      ["🌻 ☀️ 🍋", "galleggia", "sunflower sunflowers lemonade summertime beachside seaside shoreline coast coastal island islands", "sboccio", "tramonto"],
      ["❄️ 🧣 ☕", "cade", "snowfall snowflakes wintertime fireplace blanket blankets sweater sweaters freezing frost frosty", "foschia", "neve"],
      ["🫀 💓 🌡️", "sale", "heartbeat heartbeats pulse pulses fever fevers burning desire desires passion passions craving", "battito", "fiamme"],
      ["🌌 🪐 🚀", "vola", "galaxy galaxies planet planets rocket rockets astronaut astronauts orbit orbits gravity cosmic", "galassia", "nebulosa"],
      ["🕊️ 🌿 ☮️", "vola", "peaceful peace calm calming silence silent quiet quietly gentle gently softly tender tenderly", "velo", "campo"],
      ["⚔️ 🛡️ 🔥", "scoppia", "battle battles warrior warriors soldier soldiers enemy enemies victory victories defeat defeated", "impatto", "scintille"],
      ["📸 🎞️ 🕰️", "galleggia", "photograph photographs picture pictures snapshot snapshots memory memories remembering yesterday yesterdays", "polaroid", "bokeh"],
      ["🏡 🌳 🪟", "galleggia", "hometown homecoming doorstep backyard garden gardens kitchen kitchens bedroom bedrooms rooftop rooftops", "lente", "bokeh"],
      ["🌊 🐚 🏖️", "onda", "seashell seashells shoreline tide tides current currents deep deeper deepest shallow surface surfaces", "marea", "mareggiata"],
      ["🎭 🎬 🎪", "scoppia", "theatre theater actor actors actress actresses movie movies cinema circus carnival festival festivals", "sipariodoppio", "laser"],
      ["💎 👑 ✨", "scoppia", "diamond diamonds jewel jewels treasure treasures golden crown crowns royal royalty kingdom kingdoms", "bagliore", "scintille"],
      ["🧭 🗺️ 🛤️", "vola", "journey journeys travelling traveling traveler travelers adventure adventures destination destinations compass", "incrocio", "scie"],
      ["🪞 💭 🌫️", "galleggia", "mirror mirrors reflection reflections shadow shadows ghost ghosts haunted haunting phantom phantoms", "specchio", "nebulosa"]
    ];
    STAGE_THEMES_WIDE.forEach(function (t) {
      t[2].split(" ").forEach(function (w) { if (!STAGE_WORDS[w]) STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1], fx: t[3] || null, bg: t[4] || null }; });
    });
    STAGE_THEMES_MEGA.forEach(function (t) {
      if (t[0].indexOf("🏧") >= 0) return; /* signage symbols are not lyric imagery */
      t[2].split(" ").forEach(function (w) { if (!STAGE_WORDS[w]) STAGE_WORDS[w] = { icons: t[0].split(" "), move: t[1], fx: t[3] || null, bg: t[4] || null }; });
    });
    var STAGE_THEMES_HR = [
      ["❤️ 💖 💕", "sale", "ljubav ljubavi volim voli volis volimo voljeti srce srca srcu zaljubljen zaljubljena draga dragi ljubavlju ljubavni ljubim voljela volio srcem srcima"],
      ["💔", "cade", "zbogom izgubljen izgubljena izgubio izgubila kraj ostavi ostavila ostavio slomljeno odlazim odlazis odlazi nestajem nestajes nestaje tuga tuge tuzan tuzna bol boli"],
      ["💋", "sale", "poljubac poljupci poljubi ljubim usne"],
      ["🌊 🐚 🐠", "onda", "more mora moru val valovi ocean plaza kap kapi valovima dubina"],
      ["☀️ 🌞", "galleggia", "sunce sunca suncu ljeto ljeta toplo"],
      ["🌙 ⭐", "galleggia", "mjesec mjeseca noc noci nocas veceras vecer nocima san"],
      ["✨ ⭐ 🌟", "galleggia", "zvijezda zvijezde zvijezdo zvjezdica sjaj sja sjaji svjetlo svjetla carolija svjetlost sjajis mrak tama"],
      ["💧 🌧️", "cade", "kisa kise kisi suza suze suzama plac placem plakati places"],
      ["❄️", "cade", "snijeg snijega zima zime hladno led bozic bozicu bozicna"],
      ["🔥", "sale", "vatra vatre vatri plamen gori gorim izgaram dim pepeo izgorjeh izgorio gore zar"],
      ["🌸 🌹 🌺", "cade", "cvijet cvijece ruza ruze proljece"],
      ["🍂 🍃", "cade", "vjetar vjetra vjetru lisce jesen"],
      ["☁️", "vola", "nebo neba nebu nebom oblak oblaci nebeski oblacima visine visinama"],
      ["🕊️ 🦋", "vola", "letim leti letjeti let krila slobodan slobodna sloboda poleti poletjeti poletim ptica ptico ptice ptici leptir leptiru krilima slobodno"],
      ["🚗 💨", "vola", "auto cesta ceste cestom vozim trci trcim"],
      ["✈️ 🌍", "vola", "avion putovanje putujem svijet svijeta daleko"],
      ["🎵 🎶", "sale", "glazba muzika pjesma pjesmu pjesme pjevaj pjevam pjevati ritam"],
      ["💃 🕺 🎉", "scoppia", "ples plesi plesem plesati zabava slavlje"],
      ["🏠", "galleggia", "dom doma kuca kuci krov krova prozor"],
      ["⏰ ⏳", "galleggia", "vrijeme vremena sat sutra jucer zauvijek uvijek"],
      ["👀", "galleggia", "oci ocima oko pogled pogledaj gledaj"],
      ["💭 🌈", "sale", "san sna snovi snova sanjam sanjati sanjas sanja budan budna budis budi probudi probudim"],
      ["😊 🌈", "scoppia", "sretan sretna sreca srece osmijeh smijeh smijem sretni radost radosti smije"],
      ["💸 💰", "cade", "novac novci pare zlato zlatna bogat"],
      ["📱 💬", "sale", "telefon mobitel nazovi zovi poruka"],
      ["🍷 🥂", "sale", "vino vina pijem pijemo casa casu sampanjac rakija"],
      ["👑", "cade", "kralj kraljica kruna"],
      ["🌅 ☀️", "sale", "zora jutro jutra dan dani dana danima"],
      ["🌈", "galleggia", "duga boje boja"],
      ["🌃 🏙️", "sale", "grad grada gradu gradom zagreb split ulica ulice ulicama"],
      ["⛰️ 🌲", "galleggia", "planina planine suma stablo drvo"],
      ["🏖️ 🐚", "onda", "pijesak brod barka jedro otok obala"],
      ["😇 🪽", "vola", "andeo andele andeli raj"],
      ["😈 🔥", "sale", "vrag davao pakao"],
      ["🤝 ✋", "galleggia", "ruka ruke ruku rukama zajedno zagrli zagrljaj zagrljaju dodir dodiri"],
      ["🗣️ 💬", "sale", "glas rijec rijeci reci kazi slova rijecima pisem pricaj price prica krik"],
      ["👶 🧸", "galleggia", "beba dijete djeca mama tata majka majko otac"],
      ["🕊️ ☮️", "vola", "mir mira tisina tisini tisinu"],
      ["💎 ✨", "scoppia", "dijamant biser dragulj"],
      ["🚀 🪐", "vola", "svemir planet raketa planeta"],
      ["🚂 🛤️", "vola", "vlak kolodvor"],
      ["☕", "sale", "kava kavu kave"],
      ["🎁 🎄", "scoppia", "dar darovi poklon pokloni"],
      ["🔑 🚪", "cade", "kljuc vrata"],
      ["📸 🖼️", "galleggia", "slika sjecanje sjecanja uspomene sjecas pamtim"],
      ["🐺 🌕", "galleggia", "vuk vukovi"],
      ["💪 ⚡", "scoppia", "snaga jak jaka pobjeda"]
    ];
    var STAGE_WORDS_HR = {};
    STAGE_THEMES_HR.forEach(function (t) {
      var theme = { icons: t[0].split(" "), move: t[1] };
      t[2].split(" ").forEach(function (w) { STAGE_WORDS_HR[w] = theme; });
    });
    var hrSeen = { lines: null, yes: false };
    var HR_ARTISTS = /kutli[c\u0107]|pravila igre/i;
    function songIsCroatian() {
      if (S.playback && HR_ARTISTS.test((S.playback.artists || []).join(" "))) return true;
      var lines = S.lyrics.lines;
      if (hrSeen.lines !== lines) {
        var text = lines.map(function (l) { return l.text || ""; }).join(" ").toLowerCase();
        var words = text.split(/[^a-z\u010d\u0107\u0111\u0161\u017e]+/).filter(Boolean);
        var marks = /^(\u0161to|sam|nisam|ljubav|tebe|mene|jer|kao|jo\u0161|sve|\u0107u|ne\u0107u|kad|samo|srce|tvoje|moje|volim|gdje|nije)$/;
        var hits = words.filter(function (w) { return marks.test(w); }).length;
        hrSeen = { lines: lines, yes: hits >= 3 && hits >= words.length * 0.05 };
      }
      return hrSeen.yes;
    }
    /* Exact emoji for words whose family icon would be wrong, and
       phrase context for homonyms: the neighbours decide the meaning. */
    var WORD_EMOJI = { sole:"☀️", luna:"🌙", cuore:"❤️", amore:"❤️", bacio:"💋", mare:"🌊", fuoco:"🔥",
      neve:"❄️", pioggia:"🌧️", stella:"⭐", stelle:"✨", fiore:"🌸", rosa:"🌹", cane:"🐶", gatto:"🐱",
      casa:"🏠", macchina:"🚗", aereo:"✈️", treno:"🚂", chitarra:"🎸", pianoforte:"🎹", batteria:"🥁",
      caffe:"☕", vino:"🍷", birra:"🍺", pizza:"🍕", torta:"🎂", regalo:"🎁", chiave:"🔑", porta:"🚪",
      telefono:"📱", computer:"💻", libro:"📖", foto:"📸", occhio:"👁️", occhi:"👀", mano:"✋", mani:"🙌",
      angelo:"😇", diavolo:"😈", re:"👑", regina:"👑", diamante:"💎", razzo:"🚀", lupo:"🐺", farfalla:"🦋",
      uccello:"🐦", pesce:"🐟", cavallo:"🐴", leone:"🦁", tigre:"🐯", orso:"🐻", coniglio:"🐰", ape:"🐝",
      albero:"🌳", montagna:"⛰️", citta:"🏙️", strada:"🛣️", ponte:"🌉", isola:"🏝️", spiaggia:"🏖️",
      sole2:"☀️", notte:"🌙", giorno:"☀️", alba:"🌅", tramonto:"🌇", arcobaleno:"🌈", fulmine:"⚡",
      tuono:"🌩️", vento:"🍃", foglia:"🍂", foglie:"🍂", mela:"🍎", banana:"🍌", fragola:"🍓", uva:"🍇",
      limone:"🍋", arancia:"🍊", ciliegia:"🍒", pesca:"🍑", anguria:"🍉", ananas:"🍍", cocco:"🥥" };
    var PHRASE_CONTEXT = [
      { words:"pesca pescare pescatore rete amo fiume lago mare barca", theme:["🎣 🐟 🌊","onda","pesca"] },
      { words:"rosa rosse rosso colore vestito labbra guance", theme:["🌹 🩷","cade","rosa"] },
      { words:"sole sola solo soli sole2", theme:["🌙 💔","cade","sole"] },
      { words:"canto cantare canzone voce coro musica", theme:["🎤 🎵","sale","canto"] },
      { words:"banco banca soldi conto euro", theme:["🏦 💶","cade","banco"] },
      { words:"foglio fogli carta scrivere lettera pagina", theme:["📄 ✍️","galleggia","foglio"] },
      { words:"vite viti bullone cacciavite", theme:["🔩 🪛","cade","vite"] },
      { words:"calcio pallone gol stadio partita squadra", theme:["⚽ 🏟️","scoppia","calcio"] },
      { words:"tennis racchetta campo rete", theme:["🎾","scoppia","tennis"] },
      { words:"nuoto nuotare piscina vasca tuffo", theme:["🏊 💦","onda","nuoto"] },
      { words:"corsa correre maratona atleta scarpe", theme:["🏃 👟","vola","corsa"] },
      { words:"danza ballare balletto palco teatro", theme:["🩰 🎭","scoppia","danza"] },
      { words:"scuola universita esame libro studiare lezione", theme:["🎓 📚","galleggia","scuola"] },
      { words:"lavoro ufficio riunione capo stipendio", theme:["💼 🏢","galleggia","lavoro"] },
      { words:"ospedale dottore medico medicina malato", theme:["🏥 🩺","galleggia","ospedale"] },
      { words:"chiesa pregare dio fede messa", theme:["⛪ 🙏","sale","chiesa"] },
      { words:"matrimonio sposa sposo anello nozze", theme:["💒 💍","sale","matrimonio"] },
      { words:"bambino nascita neonato culla", theme:["👶 🍼","galleggia","bambino"] },
      { words:"guerra soldato battaglia nemico armi", theme:["⚔️ 🛡️","scoppia","guerra"] },
      { words:"pace tregua abbraccio insieme", theme:["🕊️ ☮️","vola","pace"] }
    ];
    function stagePhraseThemes(text) {
      var clean = " " + text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ") + " ";
      var hits = [];
      PHRASE_CONTEXT.forEach(function (c) {
        var n = c.words.split(" ").filter(function (w) { return clean.indexOf(" " + w + " ") >= 0; }).length;
        if (n >= 2) hits.push({ icons: c.theme[0].split(" "), move: c.theme[1], score: n });
      });
      /* negation flips the mood: "non ti amo" is not a love line */
      var negated = /\b(non|mai|niente|nessuno|nessuna|senza|no|never|not|dont|cant|wont)\b/.test(clean);
      var love = /\b(amore|amo|ama|cuore|love|heart)\b/.test(clean);
      if (negated && love) hits.push({ icons: ["💔","🥀"], move: "cade", score: 3 });
      return hits.sort(function (a, b) { return b.score - a.score; });
    }
    function stageStem(key) {
      var suffixes = ["amente","ando","endo","erei","erai","era","ano","ono","are","ere","ire","ato","uto","ita","ito","ata","ate","ati","ete","ete","avo","eva","iva","erei","erebbe","iamoci","iamolo","iamola","armi","arti","arsi","erlo","erla","erli","erle","ando","endo","erei","eresti","ereste","arono","erono","irono","ammo","emmo","immo","ate","ete","ite","ano","ono","are","ere","ire","a","e","i","o"];
      for (var i = 0; i < suffixes.length; i++) {
        var suf = suffixes[i];
        if (key.length > suf.length + 2 && key.slice(-suf.length) === suf) return key.slice(0, -suf.length);
      }
      return key;
    }
    /* Language sense: an English line must not read "can" as the Italian
       dog, nor "be" as an insect. Stopwords never carry an emoji, short
       words match exactly only, and Italian homonyms are blocked in
       English lines (and the reverse). */
    var STAGE_STOP = {};
    ("the a an and or but if then else when while of at by for with about into through after over between out against during without before under around among it its this that these those i you he she we they me him her us them my your his our their mine yours am is are was were be been being have has had do does did will would shall should can could may might must not no yes so too very just as to in on off up down here there all any both each few more most other some such only own same than now il lo la i gli le un uno una di a da in con su per tra fra e o ma se che non mi ti ci vi si ne del dello della dei degli delle al allo alla ai agli alle dal dallo dalla nel nello nella sul sullo sulla e sono sei siamo siete era erano ho hai ha abbiamo avete hanno io tu lui lei noi voi loro mio tuo suo nostro vostro questo questa quello quella qui qua li dove quando come perche anche ancora gia sempre mai piu meno molto poco tutto tutta tutti tutte altro altra altri altre stesso stessa").split(" ").forEach(function (w) { STAGE_STOP[w] = 1; });
    var IT_IN_ENGLISH = {};
    ("can cane come mare sole luna casa porta rosa pesca canto banco foglio vite sole2 come2 ora ore aria alma vita morte notte giorno amore cuore bacio fiore neve pioggia vento cielo terra acqua fuoco luce ombra sogno tempo strada citta mondo vita").split(" ").forEach(function (w) { IT_IN_ENGLISH[w] = 1; });
    function wordSet(s) { var o = Object.create(null); s.split(" ").forEach(function (w) { o[w] = 1; }); return o; }
    var LANG_WORDS = {
      en: wordSet("the and you your with that this have from they know want been good much some time very when here just like long make many more only over such take than them well were what will would it can be to at night love im dont cant wont youre ive ill is are was my me we she he her his our their of on for but so if all out up oh yeah baby never ever got gonna wanna one day away heart feel let now how why who"),
      it: wordSet("che non sono come della delle nella questo questa quello anche ancora amore cuore notte giorno vita tempo sempre mai piu molto tutto io tu noi voi loro mio tuo suo il lo la le gli di da nel con per una un se ma mi ti ci vi sei sto sta era fra tra del alla dal sul mia tua sua sole senza quando dove perche cosi solo gia poi qui ora"),
      es: wordSet("el los las que yo tu pero porque quiero corazon contigo conmigo estoy eres para por una un mas muy nunca siempre noche vida cuando donde como tengo quien ahora eso esta este mi te del al y es son voy bien sin")
    };
    function stageLineLanguage(text) {
      var words = text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019](?=(t|s|re|ll|ve|m|d)\b)/g, "").replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
      var best = null, top = 0, tie = false;
      ["it", "en", "es"].forEach(function (l) {
        var n = words.filter(function (w) { return LANG_WORDS[l][w]; }).length;
        if (n > top) { top = n; best = l; tie = false; } else if (n && n === top) tie = true;
      });
      return tie ? null : best;
    }
    var stageLang = { lines: null, lang: null, profile: null };
    function stageSongProfile() {
      var lines = S.lyrics.lines;
      if (stageLang.lines === lines) return stageLang;
      var text = lines.map(function (l) { return l.text || ""; }).join(" ");
      var lang = stageLineLanguage(text);
      var counts = {};
      text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ").split(/\s+/).forEach(function (w) {
        if (w.length < 3 || STAGE_STOP[w]) return;
        var t = STAGE_WORDS[w];
        if (t && t.bg) counts[t.bg] = (counts[t.bg] || 0) + 1;
      });
      var top = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 4);
      stageLang = { lines: lines, lang: lang, profile: top };
      return stageLang;
    }
    function stageTheme(word, lineText) {
      var key = word.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0111/g, "d").replace(/[\u2018\u2019\u00b4`]/g, "'")
        .replace(/^[^a-z]+/, "").replace(/^(l|d|un|nell|dell|sull|all|dall|quell|quest|bell|sant|m|t|c|s|n)'/, "").replace(/[^a-z].*$/, "");
      if (key.length < 3 || STAGE_STOP[key]) return null;
      var lang = lineText && stageLineLanguage(lineText) || stageSongProfile().lang;
      if (lang === "en" && IT_IN_ENGLISH[key]) return null;
      if (songIsCroatian()) return Object.prototype.hasOwnProperty.call(STAGE_WORDS_HR, key) ? STAGE_WORDS_HR[key] : null;
      var has = function (k) { return Object.prototype.hasOwnProperty.call(STAGE_WORDS, k); };
      if (!has(key) && key.length > 3 && /s$/.test(key)) key = key.slice(0, -1);
      if (!has(key) && key.length > 4 && lang !== "en") {
        var stem = stageStem(key);
        var candidates = [stem, stem + "a", stem + "e", stem + "i", stem + "o", stem + "are", stem + "ere", stem + "ire", stem + "ato", stem + "ita"];
        for (var ci = 0; ci < candidates.length; ci++) if (has(candidates[ci])) { key = candidates[ci]; break; }
      }
      if (!has(key)) return null;
      var theme = STAGE_WORDS[key];
      if (WORD_EMOJI[key]) return { icons: [WORD_EMOJI[key]].concat(theme.icons), move: theme.move, fx: theme.fx, bg: theme.bg };
      return theme;
    }
    /* Colour emoji are slow to draw as text, especially on TV browsers:
       paint each one once and then only move the bitmap. */
    var emojiSprites = {};
    /* The system's own emoji (3D where the device has them), painted once
       into a bitmap: moving a bitmap is far cheaper than redrawing the glyph.
       Twemoji images only if the device has no colour emoji font at all. */
    var TWEMOJI = "https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/72x72/";
    function emojiPaint(icon) {
      var c = document.createElement("canvas");
      c.width = c.height = 192;
      var g = c.getContext("2d");
      g.font = '150px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
      g.fillText(icon, 96, 104);
      return c;
    }
    var emojiNative = null;
    function hasColourEmoji() {
      if (emojiNative !== null) return emojiNative;
      var d = emojiPaint("\u2764\ufe0f").getContext("2d").getImageData(0, 0, 192, 192).data;
      for (var i = 0; i < d.length; i += 16) if (d[i + 3] > 200 && d[i] - d[i + 1] > 60) return (emojiNative = true);
      return (emojiNative = false);
    }
    function emojiCode(icon) {
      var codes = Array.from(icon).map(function (c) { return c.codePointAt(0).toString(16); });
      if (codes.indexOf("200d") < 0) codes = codes.filter(function (c) { return c !== "fe0f"; });
      return codes.join("-");
    }
    function emojiSprite(icon) {
      if (emojiSprites[icon]) return emojiSprites[icon];
      if (hasColourEmoji()) return (emojiSprites[icon] = emojiPaint(icon));
      var img = new Image();
      img.onerror = function () { emojiSprites[icon] = emojiPaint(icon); };
      img.src = TWEMOJI + emojiCode(icon) + ".png";
      return (emojiSprites[icon] = img);
    }
    function emojiInline(icon) {
      if (!hasColourEmoji()) {
        var img = document.createElement("img");
        img.alt = icon; img.src = TWEMOJI + emojiCode(icon) + ".png";
        return img;
      }
      var c = document.createElement("canvas");
      c.width = c.height = 192;
      c.getContext("2d").drawImage(emojiSprite(icon), 0, 0);
      return c;
    }
    function stageEmojiRain(theme) {
      if (reducedMotionQuery.matches) return;
      var canvas = $("stageFx"), w = canvas.clientWidth, h = canvas.clientHeight, move = theme.move;
      var room = 14 - stage.parts.filter(function (q) { return q.kind === "emoji"; }).length;
      for (var i = 0; i < Math.min(8, room); i++) {
        var p = { kind: "emoji", icon: theme.icons[i % theme.icons.length], move: move, age: -rnd(0, 0.9), life: rnd(2.6, 4.5),
          x: rnd(w * 0.1, w * 0.9), y: rnd(h * 0.2, h * 0.8), vx: rnd(-20, 20), vy: rnd(-20, 20), r: rnd(h * 0.035, h * 0.085), phase: rnd(0, 6.283) };
        if (move === "sale") { p.y = rnd(h * 0.7, h * 0.95); p.vy = -rnd(60, 160); }
        if (move === "cade") { p.y = rnd(h * 0.05, h * 0.3); p.vy = rnd(70, 180); }
        if (move === "vola" || move === "onda") { p.x = rnd(w * 0.02, w * 0.35); p.vx = rnd(120, 260); p.vy = move === "vola" ? -rnd(10, 60) : 0; }
        if (move === "onda") p.y = rnd(h * 0.65, h * 0.85);
        if (move === "scoppia") { var a = rnd(0, 6.283), s = rnd(140, 420); p.x = w / 2; p.y = h / 2; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s * 0.6; }
        stage.parts.push(p);
      }
    }

    /* Line-to-line transitions, in pairs so the two move the same way.
       Only translate / scale / rotate, which add to the camera drift. */
    var STAGE_TURNS = [
      /* up and away, blurring: the main family */
      { w: 3, out: { translate: "0 -38% 0", scale: "0.72" }, in: { translate: "0 42% 0", scale: "1.16" } },
      { w: 3, out: { translate: "0 -52% 0", scale: "0.56" }, in: { translate: "0 24% 0", scale: "1.28" } },
      { w: 3, out: { translate: "0 -30% 0", scale: "0.8" }, in: { translate: "0 48% 0", scale: "0.84" } },
      { w: 2, out: { translate: "0 -18% 0", scale: "0.66" }, in: { translate: "0 14% 0", scale: "1.14" } },
      /* and now and then something else, without turning panels */
      { w: 1, out: { translate: "0 -12% 0", scale: "0.82" }, in: { translate: "0 14% 0", scale: "1.06" } },
      { w: 1, out: { translate: "0 0 0", scale: "1.35" }, in: { translate: "0 0 0", scale: "0.6" } },
      /* dive through the old line, the new one surfaces from far away */
      { w: 2, out: { translate: "0 0 0", scale: "2.6" }, in: { translate: "0 0 0", scale: "0.3" } },
      /* side glides and diagonals */
      { w: 2, out: { translate: "-26% -6% 0", scale: "0.84" }, in: { translate: "26% 8% 0", scale: "0.94" } },
      { w: 2, out: { translate: "26% -6% 0", scale: "0.84" }, in: { translate: "-26% 8% 0", scale: "0.94" } },
      { w: 1, out: { translate: "-16% -30% 0", scale: "0.72", rotate: "0 0 1 -5deg" }, in: { translate: "14% 30% 0", scale: "1.1", rotate: "0 0 1 4deg" } },
      /* rise and settle */
      { w: 1, out: { translate: "0 -22% 0", scale: "0.9" }, in: { translate: "0 30% 0", scale: "0.9" } }
    ];
    var turnDeck = [];
    function nextTurn() {
      if (!turnDeck.length) {
        STAGE_TURNS.forEach(function (t) { for (var n = 0; n < t.w; n++) turnDeck.push(t); });
        turnDeck.sort(function () { return Math.random() - 0.5; });
      }
      return turnDeck.pop();
    }

    /* Moves for a line that stays on screen: a new one every few seconds. */
    var STAGE_HOLDS = {
      cascata: { dur: 1500, step: 170, words: true, frames: [{ translate: "0 0" }, { translate: "0 0.2em" }, { translate: "0 0" }] },
      increspatura: { dur: 1500, step: 45, frames: [{ translate: "0 0", scale: "1" }, { translate: "0 -0.14em", scale: "1.14" }, { translate: "0 0", scale: "1" }] },
      altalena: { dur: 2200, step: 180, words: true, frames: [{ rotate: "0 0 1 0deg", translate: "0 0" }, { rotate: "0 0 1 -5deg", translate: "0 -0.12em" }, { rotate: "0 0 1 3deg", translate: "0 0.04em" }, { rotate: "0 0 1 0deg", translate: "0 0" }] },
      luce:    { dur: 1700, step: 190, words: true, frames: [{ filter: "brightness(1)" }, { filter: "brightness(1.7) drop-shadow(0 0 0.3em var(--accent))" }, { filter: "brightness(1)" }] },
      zoom:    { dur: 3200, whole: true, frames: [{ scale: "1" }, { scale: "1.07" }, { scale: "1" }] },
      ola:     { dur: 2200, step: 60, frames: [{ translate: "0 0 0" }, { translate: "0 -0.12em 60px" }, { translate: "0 0 0" }] },
      salto:   { dur: 2000, step: 50, frames: [{ translate: "0 0" }, { translate: "0 -0.16em" }, { translate: "0 0" }] },
      affondo: { dur: 2600, step: 40, frames: [{ translate: "0 0 0" }, { translate: "0 0 60px" }, { translate: "0 0 0" }] },
      dondolo: { dur: 2600, step: 40, frames: [{ rotate: "0 0 1 0deg" }, { rotate: "0 0 1 6deg" }, { rotate: "0 0 1 -4deg" }, { rotate: "0 0 1 0deg" }] },
      colore:  { dur: 2600, step: 140, words: true, frames: [{ filter: "brightness(1)" }, { filter: "brightness(1.6) drop-shadow(0 0 0.25em var(--accent))" }, { filter: "brightness(1)" }] },
      parole:  { dur: 1800, step: 260, words: true, frames: [{ scale: "1" }, { scale: "1.16" }, { scale: "1" }] },
      /* k = position, n = how many, row = visual line of a long phrase */
      contromarcia: { dur: 2800, step: 30, words: true, long: true, frames: function (k, n, row) { var x = (row % 2 ? -0.22 : 0.22) + "em 0"; return [{ translate: "0 0" }, { translate: x }, { translate: "0 0" }]; } },
      righe:   { dur: 2200, step: 0, words: true, long: true, rows: 260, frames: [{ translate: "0 0" }, { translate: "0 -0.12em" }, { translate: "0 0" }] },
      respiro: { dur: 3000, step: 0, words: true, frames: function (k, n) { var u = n > 1 ? k / (n - 1) - 0.5 : 0; return [{ translate: "0 0" }, { translate: (u * 0.7).toFixed(3) + "em 0" }, { translate: "0 0" }]; } },
      ventaglio: { dur: 2600, step: 40, words: true, frames: function (k, n) { var u = n > 1 ? k / (n - 1) - 0.5 : 0; return [{ rotate: "0 0 1 0deg", translate: "0 0" }, { rotate: "0 0 1 " + (u * 14).toFixed(1) + "deg", translate: "0 " + (u * u * 0.6).toFixed(3) + "em" }, { rotate: "0 0 1 0deg", translate: "0 0" }]; } },
      zigzag:  { dur: 2000, step: 90, words: true, frames: function (k) { return [{ translate: "0 0" }, { translate: "0 " + (k % 2 ? "0.18em" : "-0.18em") }, { translate: "0 0" }]; } },
      molla:   { dur: 1700, step: 110, words: true, frames: [{ scale: "1 1" }, { scale: "1.12 0.9" }, { scale: "0.95 1.1" }, { scale: "1 1" }] },
      serpente: { dur: 2400, step: 55, long: true, frames: [{ translate: "0 0", rotate: "0 0 1 0deg" }, { translate: "0 -0.16em", rotate: "0 0 1 -9deg" }, { translate: "0 0.08em", rotate: "0 0 1 7deg" }, { translate: "0 0", rotate: "0 0 1 0deg" }] },
      riflettore: { dur: 1500, step: 200, words: true, long: true, frames: [{ filter: "brightness(1)", scale: "1" }, { filter: "brightness(1.6) drop-shadow(0 0 0.35em var(--accent))", scale: "1.08" }, { filter: "brightness(1)", scale: "1" }] },
      spariscilettere: { dur: 1500, step: 70, blink: true, frames: [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0.45, filter: "blur(3px)" }, { opacity: 1, filter: "blur(0px)" }] },
      spariscparole: { dur: 1600, step: 320, words: true, blink: true, frames: [{ opacity: 1, filter: "blur(0px)" }, { opacity: 0.45, filter: "blur(3px)" }, { opacity: 1, filter: "blur(0px)" }] },
    };
    /* Huge blurs and over-bright frames are what flashes on TV browsers. */
    function gentle(f) {
      if (f.filter) f.filter = f.filter
        .replace(/blur\(([\d.]+)px\)/, function (m, n) { return "blur(" + Math.min(Number(n), 12) + "px)"; })
        .replace(/brightness\(([\d.]+)\)/, function (m, n) { return "brightness(" + Math.min(Math.max(Number(n), 0.6), 1.8) + ")"; });
      return f;
    }
    function soft(frames) {
      return frames.map(function (f) { return Object.assign({ easing: "cubic-bezier(0.45, 0, 0.55, 1)" }, f); });
    }
    var holdDeck = [], holdsSinceBlink = 0, lastHold = "";
    function stageHolds(line, fromMs, spanMs, looping) {
      var words = Array.from(line.querySelectorAll(".st-word"));
      var letters = Array.from(line.querySelectorAll(".st-ch"));
      /* a long phrase gets moves closer together, two of them overlapping */
      var long = words.length >= 7 || letters.length >= 34 || spanMs >= 7000;
      var tops = [];
      var rows = words.map(function (w) {
        var y = inLine(w, line).y, r = tops.findIndex(function (t) { return Math.abs(t - y) < w.offsetHeight / 2; });
        return r < 0 ? tops.push(y) - 1 : r;
      });
      var busy = 0, count = 0;
      for (var at = fromMs + (long ? 80 : 250); at + 1300 < spanMs && at < fromMs + 40000; at += busy) {
        if (!holdDeck.length) holdDeck = Object.keys(STAGE_HOLDS).filter(function (k) { return !STAGE_HOLDS[k].blink; }).sort(function () { return Math.random() - 0.5; });
        /* long lines draw their own moves first, never the same twice running */
        var pick = holdDeck.length - 1;
        for (var i = pick; i >= 0; i--) {
          var cand = STAGE_HOLDS[holdDeck[i]];
          if (holdDeck[i] !== lastHold && (long ? (cand.long || count % 2) : !cand.long) && !(cand.rows && tops.length < 2)) { pick = i; break; }
        }
        lastHold = holdDeck.splice(pick, 1)[0];
        var hold = STAGE_HOLDS[lastHold];
        /* a blinking move only once in a long while, never on top of a looping effect */
        if (++holdsSinceBlink >= 14 && !looping) { hold = STAGE_HOLDS.spariscparole; holdsSinceBlink = 0; }
        var targets = hold.whole ? [line] : hold.words ? words : letters;
        var step = Math.min(hold.step || 0, 1400 / Math.max(targets.length, 1));
        targets.forEach(function (el, k) {
          var row = hold.words ? rows[k] : 0;
          var frames = typeof hold.frames === "function" ? hold.frames(k, targets.length, row) : hold.frames.map(function (f) { return Object.assign({}, f); });
          var options = { duration: hold.dur * 1.25, delay: at + k * step + (hold.rows ? row * hold.rows : 0) };
          if (!hold.blink) options.composite = "add";
          /* the whole line already has its camera drift: add to it */
          stage.anims.push(el.animate(soft(frames), options));
          if (hold.words && !hold.blink && frames.some(function (f) { return f.scale && f.scale !== "1"; })) lift(el, options.delay + options.duration * 0.2, options.duration * 0.6);
        });
        count++;
        var length = hold.dur * 1.25 + step * targets.length + (hold.rows ? hold.rows * tops.length : 0);
        busy = long ? Math.max(2000, length * 0.8) : Math.max(3200, length) + 500;
        /* and a slow swell of the whole block underneath, always centred */
        if (long && count % 2) {
          var side = count % 4 === 1 ? 1 : -1;
          stage.anims.push(line.animate(soft([{ translate: "0 0", scale: "1", rotate: "0 0 1 0deg" },
            { translate: "0 0", scale: "1.04", rotate: "0 0 1 " + side * 1.1 + "deg" },
            { translate: "0 0", scale: "1", rotate: "0 0 1 0deg" }]), { duration: 3600, delay: at, composite: "add" }));
        }
      }
    }

    /* The line and its words are never at rest: closed loops sampled from
       sines, played linearly, so there is no point where the speed drops to
       zero and no seam when they repeat. They add to every other move. */
    function loopFrames(fn) {
      var frames = [];
      for (var i = 0; i <= 32; i++) frames.push(fn(i / 32 * 6.283185));
      return frames;
    }
    function stageAlive(line, wordEls) {
      if (reducedMotionQuery.matches) return;
      var amp = (0.45 + settings.stageIntensity * 0.55) * (settings.stageStyle === "calma" ? 0.6 : settings.stageStyle === "concerto" ? 1.3 : 1);
      var side = Math.random() < 0.5 ? -1 : 1;
      stage.anims.push(line.animate(loopFrames(function (a) {
        return { translate: (Math.sin(a) * 0.07 * amp * side).toFixed(4) + "em " + (Math.sin(2 * a) * 0.035 * amp).toFixed(4) + "em",
          scale: (1 + (1 - Math.cos(a)) * 0.016 * amp).toFixed(4),
          rotate: "0 0 1 " + (Math.sin(a) * 0.3 * amp * side).toFixed(3) + "deg" };
      }), { duration: 9000 + Math.random() * 2000, iterations: Infinity, composite: "add" }));
      wordEls.forEach(function (w, i) {
        stage.anims.push(w.animate(loopFrames(function (a) {
          return { translate: "0 " + (Math.sin(a) * 0.028 * amp).toFixed(4) + "em" };
        }), { duration: 4200, iterations: Infinity, iterationStart: (i * 0.13) % 1, composite: "add" }));
      });
    }

    /* The camera never restarts: each shot only moves the goal, and a
       damped spring carries position AND speed over from the previous one. */
    var cam = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0 }, camV = { x: 0, y: 0, s: 0, rx: 0, ry: 0, rz: 0 };
    var CAM_SHOTS = ["sinistra", "destra", "avanti", "indietro", "carrellata", "angoloSx", "angoloDx", "dalbasso", "rollio", "tuffoLento", "vertigine"];
    var camShot = "avanti", camAge = 0, camDeck = [];
    function camNext() {
      if (!camDeck.length) camDeck = CAM_SHOTS.slice().sort(function () { return Math.random() - 0.5; });
      if (camDeck[camDeck.length - 1] === camShot) camDeck.unshift(camDeck.pop());
      camShot = camDeck.pop();
      camAge = 0;
    }
    function camStep(dt, playing) {
      var el = $("stageText");
      if (reducedMotionQuery.matches) { el.style.transform = ""; return; }
      /* in pause the camera slows down to a calm idle float, it never stops dead */
      cam.flow = (cam.flow == null ? 1 : cam.flow) + ((playing ? 1 : 0.3) - (cam.flow == null ? 1 : cam.flow)) * (1 - Math.exp(-dt * 1.8));
      cam.clock = (cam.clock || 0) + dt * cam.flow;
      if (playing) camAge += dt;
      if (camAge > 6) camNext();
      var w = el.clientWidth, h = el.clientHeight, k = Math.min(1, camAge / 6);
      var goal = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0 };
      if (!$("stageArt").classList.contains("on")) {
        if (camShot === "sinistra") { goal.s = 1.08; goal.x = w * 0.022; goal.ry = -7; }
        else if (camShot === "destra") { goal.s = 1.08; goal.x = -w * 0.022; goal.ry = 7; }
        else if (camShot === "avanti") { goal.s = 0.99 + k * 0.11; }
        else if (camShot === "indietro") { goal.s = 1.1 - k * 0.16; }
        else if (camShot === "carrellata") { goal.s = 1.05; goal.x = w * (0.02 - k * 0.04); }
        else if (camShot === "angoloSx") { goal.s = 1.04; goal.x = w * 0.015; goal.y = h * 0.015; goal.rx = 4; goal.ry = -8; }
        else if (camShot === "angoloDx") { goal.s = 1.04; goal.x = -w * 0.015; goal.y = -h * 0.015; goal.rx = -3.5; goal.ry = 8; }
        else if (camShot === "rollio") { goal.s = 1.03; goal.rz = 2.6 - k * 5.2; }
        else if (camShot === "tuffoLento") { goal.s = 0.94 + k * k * 0.2; goal.rx = 5 - k * 8; }
        else if (camShot === "vertigine") { goal.s = 1.11 - k * 0.14; goal.rz = -1.8 + k * 3.6; goal.ry = -4 + k * 8; }
        else { goal.s = 1.04; goal.rx = 11; goal.y = -h * 0.012; }
      }
      goal.x = 0; goal.ry *= 0.45;
      /* a float underneath every shot, made of periods that never line up:
         the camera is still travelling when the next shot takes over */
      var ct = cam.clock, calm = $("stageArt").classList.contains("on") ? 0.35 : 1;
      goal.rx += Math.sin(ct * 0.47) * 1.5 * calm;
      goal.ry += Math.sin(ct * 0.31 + 1.7) * 2.4 * calm;
      goal.rz += Math.sin(ct * 0.23 + 0.6) * 0.3 * calm;
      goal.y += Math.sin(ct * 0.39 + 2.4) * h * 0.007 * calm;
      goal.s = Math.min(goal.s, 1.06) + Math.sin(ct * 0.29) * 0.012 * calm;
      var amp = (0.35 + settings.stageIntensity * 1.1) * (0.55 + (stage.arc == null ? 0.55 : stage.arc) * 0.8) * (settings.stageStyle === "calma" ? 0.55 : settings.stageStyle === "concerto" ? 1.3 : settings.stageStyle === "cinema" ? 0.8 : 1);
      goal.x *= amp; goal.y *= amp; goal.rx *= amp; goal.ry *= amp; goal.rz *= amp; goal.s = Math.min(1.09, 1 + (goal.s - 1) * amp);
      var omega = 0.9, decay = Math.exp(-omega * dt); /* slower spring: no opposite-side snap */
      for (var key in camV) {
        var d = cam[key] - goal[key], j = (camV[key] + omega * d) * dt;
        camV[key] = Math.max(-2.5, Math.min(2.5, (camV[key] - omega * j) * decay));
        cam[key] = goal[key] + (d + j) * decay;
      }
      el.style.transform = "perspective(1400px) translate3d(" + cam.x.toFixed(2) + "px," + cam.y.toFixed(2) + "px,0) rotateX(" +
        cam.rx.toFixed(3) + "deg) rotateY(" + cam.ry.toFixed(3) + "deg) rotateZ(" + cam.rz.toFixed(3) + "deg) scale(" + cam.s.toFixed(4) + ")";
    }

    /* The highlighted word itself grows towards the centre and comes back:
       no copy, so at rest its transform is empty and it is exactly in place. */
    var HERO_MOVES = ["tuffo", "orbita", "respiro", "onda"], heroDeck = [];
    function smooth(x) { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }
    function heroStart(plan) {
      heroDrop();
      if (!heroDeck.length) heroDeck = HERO_MOVES.slice().sort(function () { return Math.random() - 0.5; });
      stage.hero = Object.assign({ move: heroDeck.pop(), t: displayProgressMs() - stage.startMs,
        line: plan.word.parentNode, others: [], e: 0, v: 0, waved: false, burst: false,
        glint: !/st-(sfumato|outline|copertina|targhe)/.test(plan.word.parentNode.className) }, plan);
      stage.hero.others = Array.prototype.filter.call(stage.hero.line.querySelectorAll(".st-word"),
        function (w) { return w.parentNode !== plan.word; });
    }
    /* On a line change the word is left where it is and leaves with its line. */
    function heroDrop() { stage.hero = null; stage.focus = null; }
    function heroRest(h) {
      h.word.style.transform = h.word.style.zIndex = "";
      h.others.forEach(function (w) { w.style.filter = ""; w.style.scale = ""; });
      Array.prototype.forEach.call(h.word.querySelectorAll(".st-ch"), function (c) { c.style.translate = ""; c.style.color = ""; });
    }
    function heroStep(dt, playing) {
      var h = stage.hero;
      if (!h) return;
      if (!h.word.isConnected) { stage.hero = null; return; }
      /* Follows the song, but absorbs the small corrections of its clock. */
      var song = displayProgressMs() - stage.startMs;
      if (playing) {
        h.t += dt * 1000;
        if (Math.abs(song - h.t) > 700) h.t = song;
        else h.t += (song - h.t) * Math.min(1, dt * 3);
      } else h.t = song;
      var t = h.t, out = h.peak + h.hold;
      if (t < h.from - 300) { heroRest(h); stage.hero = null; return; }
      /* A spring, not a fixed curve: it overshoots a little going up and
         lands without bouncing, keeping its speed when it turns back. */
      var up = t < out, goal = up ? 1 : 0, om = up ? 8.2 : 7, zeta = 1;
      var steps = Math.max(1, Math.ceil(dt / 0.008));
      for (var n = 0; playing && n < steps; n++) {
        h.v += (om * om * (goal - h.e) - 2 * zeta * om * h.v) * dt / steps;
        h.e += h.v * dt / steps;
      }
      if (!up && !h.waved) { h.waved = true; heroWave(h); }
      if (!up && h.e < 0.002 && Math.abs(h.v) < 0.02) { heroRest(h); stage.hero = null; return; }
      var e = h.e, seen = clamp(e, 0, 1);
      var el = h.word, line = h.line, w = el.offsetWidth, hh = el.offsetHeight;
      var dx = line.clientWidth / 2 - (el.offsetLeft + w / 2), dy = line.clientHeight / 2 - (el.offsetTop + hh / 2);
      var big = Math.max(1.12, Math.min(line.clientWidth * 0.8 / w, line.clientHeight * 0.5 / hh, 3));
      big = Math.min(big, Math.max(1.05, line.clientWidth * 0.92 / (w * 1.25)));
      var q = clamp((t - h.from) / (out + h.fall - h.from), 0, 1), rx = 0, ry = 0;
      /* keeps easing closer for as long as it is held */
      var s = (1 + (big - 1) * e) * (1 + 0.09 * smooth(q) * seen);
      var floatY = Math.sin((t - h.from) / 420) * hh * 0.035 * seen;
      if (h.move === "tuffo") {
        /* short dive past the edges of the screen, on the sung word */
        var bump = Math.exp(-Math.pow((t - (h.peak + 120)) / 300, 2)) * seen;
        s *= 1 + bump * 0.5; rx = bump * 7; ry = Math.sin(q * 6.283) * 9 * e;
      }
      if (h.move === "orbita") { ry = Math.sin(q * 6.283) * 9 * e; rx = Math.sin(q * 3.1416) * 4 * e; s *= 1 + Math.sin(q * 3.1416) * 0.07 * e; }
      if (h.move === "respiro") s *= 1 + Math.sin(q * 3.1416) * 0.09 * e;
      /* traiettorie aggiuntive: partono e tornano a zero */
      var floatX = 0, roll = 0, env = Math.sin(q * Math.PI) * seen, ww = line.clientWidth;
      if (h.move === "marea") { floatX = Math.sin(q * 6.283) * ww * 0.05 * env; floatY += Math.sin(q * 12.566) * hh * 0.09 * env; }
      if (h.move === "altalena") { roll = Math.sin(q * 9.425) * 5 * env; floatX = Math.sin(q * 9.425) * ww * 0.025 * env; }
      if (h.move === "avvicina") { s *= 1 + 0.22 * env * env; rx = -12 * env; }
      if (h.move === "arco") { floatX = -Math.cos(q * Math.PI) * ww * 0.07 * env; floatY -= env * hh * 0.28; roll = -Math.cos(q * Math.PI) * 4 * env; }
      /* mai oltre i bordi: limita grandezza e spostamento laterale */
      var room = Math.max(0, (line.clientWidth * 0.94 - w * s) / 2);
      floatX = room ? room * Math.tanh(floatX / room) : 0;
      /* The letters trail behind while it moves and straighten when it stops;
         while it is held a glint of light runs across them. */
      var letters = h.letters || (h.letters = el.querySelectorAll(".st-ch:not(.st-emo)")), count = letters.length;
      var speed = clamp(h.v, -7, 7);
      var sweep = ((t - h.peak) / 70) - 2;
      Array.prototype.forEach.call(letters, function (c, i) {
        var bend = 0;
        if (h.move === "onda") bend += Math.sin(t / 260 - i * 0.55) * 0.08 * seen;
        c.style.translate = "0 " + bend.toFixed(4) + "em";
        if (h.glint) c.style.color = t < out && Math.abs(i - sweep) < 1.5 ? "#fff" : "";
      });
      var rz = -speed * 0.12 + roll;
      if (!h.burst && h.e > 0.85) { h.burst = true; stagePulse(); }
      el.style.position = "relative"; el.style.zIndex = "6";
      el.style.transform = "translate3d(" + (dx * e + floatX).toFixed(2) + "px," + (dy * e + floatY).toFixed(2) + "px," + (2 * e).toFixed(2) + "px) perspective(1600px) rotateZ(" + rz.toFixed(3) + "deg) rotateX(" + rx.toFixed(3) + "deg) rotateY(" + ry.toFixed(3) + "deg) scale(" + s.toFixed(4) + ")";
      h.others.forEach(function (o) {
        o.style.filter = "opacity(" + (1 - 0.86 * seen).toFixed(3) + ")";
        o.style.scale = (1 - 0.1 * seen).toFixed(4);
      });
    }

    /* Follows the voice: the word being sung grows and lights up, the others
       blur. The lyrics only time whole lines, so each word's moment is
       estimated from its syllables. */
    function focusStart(wordEls, words, spanMs) {
      var weights = words.map(sungWeight);
      var total = weights.reduce(function (a, b) { return a + b; }, 0);
      var singing = Math.min(spanMs * 0.9, Math.max(1200, total * 330));
      var at = 0;
      stage.focus = { end: singing + 350, items: wordEls.map(function (word, i) {
        /* a wrapper, so this never fights the word's own animations */
        var box = document.createElement("span");
        box.className = "st-lift";
        word.parentNode.insertBefore(box, word);
        box.appendChild(word);
        var item = { box: box, from: at / total * singing, e: 0, dim: 0 };
        at += weights[i];
        return item;
      }) };
    }
    function focusStep(dt, playing) {
      var f = stage.focus;
      if (!f || !playing) return;
      var t = displayProgressMs() - stage.startMs + 120;
      var live = t < f.end, now = -1;
      if (live) f.items.forEach(function (it, i) { if (t >= it.from) now = i; });
      var k = 1 - Math.exp(-dt * 10);
      f.items.forEach(function (it, i) {
        it.e += ((i === now ? 1 : 0) - it.e) * k;
        it.dim += ((now >= 0 && i !== now ? 1 : 0) - it.dim) * k;
        var st = it.box.style;
        if (!live && it.e < 0.003 && it.dim < 0.003) { st.scale = st.translate = st.filter = st.zIndex = st.position = ""; return; }
        st.position = "relative";
        st.zIndex = i === now ? "2" : "1";
        var sig = it.e.toFixed(3) + "|" + it.dim.toFixed(3) + "|" + now;
        if (sig === it.sig) return;
        it.sig = sig;
        st.scale = (1 + 0.12 * it.e - 0.05 * it.dim).toFixed(4);
        st.translate = "0 " + (-0.07 * it.e).toFixed(4) + "em";
        /* blurring words is the costliest part: dim only on a slow computer */
        st.filter = quality.level ? "opacity(" + (1 - 0.5 * it.dim).toFixed(3) + ")" : "blur(" + (Math.round(20 * it.dim) / 4) + "px) opacity(" + (1 - 0.45 * it.dim).toFixed(3) + ") drop-shadow(0 0 " +
          (0.28 * it.e).toFixed(3) + "em var(--accent))";
      });
    }

    /* As the word lands, a soft wave spreads from it through the line. */
    function heroWave(h) {
      var words = Array.from(h.line.querySelectorAll(".st-word"));
      var home = words.indexOf(h.word.firstChild);
      var ease = "cubic-bezier(0.33, 0, 0.2, 1)";
      words.forEach(function (w, i) {
        w.animate([
          { translate: "0 0", scale: "1", easing: ease },
          { translate: "0 -0.16em", scale: "1.06", offset: 0.32, easing: ease },
          { translate: "0 0.035em", scale: "0.99", offset: 0.66, easing: ease },
          { translate: "0 0", scale: "1" }
        ], { duration: 1300, delay: 220 + Math.abs(i - home) * 85, composite: "add" });
      });
    }

    /* Rough length of a word as sung: its syllables, plus a breath after punctuation. */
    function sungWeight(w) {
      var v = w.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[aeiouy]+/g);
      return (v ? v.length : 1) + 0.35 + (/[,.;:!?]$/.test(w) ? 1 : 0);
    }

    /* Three decks dealt in turn, so cascades and light come back regularly
       and the other effects all get their go. */
    var FX_CASCADE = ["cascata", "cascatalettere", "cascataluce", "gradini", "risalita", "domino", "pioggia"];
    var FX_GLOW = ["neon", "insegna", "lucciole", "scintillio", "respiroluce", "bagliore"];
    var FX_MASK = ["iride", "lama", "saracinesca", "rombo", "sipario", "emersione", "apertura"];
    var FX_SMOOTH = ["aurora", "sollevo", "profondo", "raccolta", "planata", "sboccio", "lente", "salita", "velluto"];
    var fxDecks = {};
    /* Semantic direction: the words choose the staging. Each theme maps
       lyric vocabulary (IT/EN) to effects and a background scene. */
    var STAGE_SEMANTIC = [
      { words:"mare onda onde oceano acqua pioggia lacrime piango fiume lago sea ocean wave rain tears river mar mer meer praia playa spiaggia temporale tuono fulmine", fx:["riflesso","marea","galleggia","pioggia"], bg:"mareggiata" },
      { words:"fuoco fiamma fiamme brucia bruciare caldo sole estate fire burn burning sun summer", fx:["fiamma","bagliore","neon","scintillio"], bg:"fiamme" },
      { words:"notte luna buio ombra stelle stella night moon dark shadow star stars noche nuit nacht noite luna lune mond lua mezzanotte", fx:["costellazione","eclissi","lucciole","fantasmi"], bg:"costellazioni" },
      { words:"luce luci brilla splende alba giorno light lights shine morning", fx:["cascataluce","insegna","bagliore","iride"], bg:"raggi" },
      { words:"volare volo vola ali cielo libero libera vento fly flying wings sky free wind", fx:["decollo","planata","ventata","galleggia"], bg:"scie" },
      { words:"cado cadere giu fondo abisso fall falling down deep", fx:["gravita","abisso","pioggia","discesa"], bg:"tunnel" },
      { words:"amore amo ama cuore bacio innamorato love heart kiss amor amour liebe corazon coeur herz coracao passione desiderio abbraccio", fx:["battito","sboccio","poesia","aurora"], bg:"cuori" },
      { words:"addio perso sola solo vuoto niente mai broken goodbye alone empty never", fx:["nebbia","svanisci","fantasmi","eclissi"], bg:"pioggialuce" },
      { words:"balla ballare festa musica ritmo dance dancing party music rhythm", fx:["battito","corsa","manifesto","ondaurto"], bg:"equalizzatore" },
      { words:"strada viaggio lontano mondo correre corri macchina road travel world run drive", fx:["incrocio","corsa","ventata","diagonale"], bg:"meteore" },
      { words:"tempo sempre ieri domani ricordo ricordi time always yesterday tomorrow memory memories", fx:["pendolo","macchina","nebbia","lente"], bg:"spirale" },
      { words:"neve freddo inverno ghiaccio snow cold winter ice", fx:["pioggia","foschia","velluto","contorno"], bg:"neve" },
      { words:"fiore fiori rosa primavera flower flowers rose spring", fx:["sboccio","poesia","galleggia","aurora"], bg:"bolle" },
      { words:"casa casa mia home house", fx:["salita","aurora","poesia","lente"], bg:"bokeh" }
    ];
    function stageSemantic(text) {
      var clean = " " + text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ") + " ";
      var best = null, score = 0;
      STAGE_SEMANTIC.forEach(function (t) {
        var n = t.words.split(" ").filter(function (w) { return clean.indexOf(" " + w + " ") >= 0; }).length;
        if (n > score) { score = n; best = t; }
      });
      return score ? best : null;
    }
    /* Emotional arc of the whole song, from the lyrics alone: repeated
       lines (chorus), exclamations, semantic charge and position in the
       track shape an intensity curve; intro and outro breathe down. */
    function stageArcValue(index) {
      var lines = (S.lyrics && S.lyrics.lines) || [];
      var sung = lines.filter(function (l) { return l.text; });
      if (!settings.stageArc || sung.length < 6 || index < 0) return 0.55;
      var counts = {};
      sung.forEach(function (l) { var k = l.text.toLowerCase().trim(); counts[k] = (counts[k] || 0) + 1; });
      var pos = index / Math.max(lines.length - 1, 1);
      var shape = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, pos * 1.08));
      var score = function (l) {
        if (!l || !l.text) return 0.3;
        var v = 0.3 + (counts[l.text.toLowerCase().trim()] > 1 ? 0.4 : 0)
          + (/[!?]$/.test(l.text.trim()) ? 0.2 : 0)
          + (stageSemantic(l.text) ? 0.15 : 0)
          + Math.min(l.text.split(/\s+/).length / 14, 0.2);
        return clamp(v, 0, 1);
      };
      var local = (score(lines[index - 1]) + score(lines[index]) * 2 + score(lines[index + 1])) / 4;
      return clamp(shape * 0.55 + local * 0.65, 0.12, 1);
    }
    /* Tempo estimated from lyric line onsets: the median gap between
       lines is usually a whole number of beats. Snap it to a plausible
       BPM; the pulse then runs on the song clock. Honest estimate, not
       audio analysis. */
    function stageTempoBpm() {
      var lines = ((S.lyrics && S.lyrics.lines) || []).filter(function (l) { return l.t != null && l.text; });
      if (lines.length < 8) return 0;
      var gaps = [];
      for (var i = 1; i < lines.length; i++) { var g = lines[i].t - lines[i - 1].t; if (g >= 1.2 && g <= 9) gaps.push(g); }
      if (gaps.length < 6) return 0;
      gaps.sort(function (a, b) { return a - b; });
      var med = gaps[Math.floor(gaps.length / 2)];
      var best = 0, bestErr = 1e9;
      for (var bpm = 62; bpm <= 178; bpm++) {
        var beat = 60 / bpm, beats = Math.max(1, Math.round(med / beat));
        var err = Math.abs(med - beats * beat) / med + (beats > 8 ? 0.2 : 0);
        if (err < bestErr) { bestErr = err; best = bpm; }
      }
      return bestErr < 0.09 ? best : 0;
    }
    var FX_CALMA = ["aurora","sollevo","velluto","lente","salita","poesia","galleggia","riflesso","inchiostro","eclissi","foschia","bolla"];
    var FX_CONCERTO = ["impatto","manifesto","neon","fiamma","glitch","ondaurto","turbine","esplosa","incrocio","battito","cascataluce","bagliore","targhe"];
    var FX_CINEMA = ["zoomlento","zoomdentro","lente","contorno","eclissi","specchio","copertina","aurora","profondo","vetro","costellazione"];
    function stageDraw(energy) {
      stage.turnNo = (stage.turnNo || 0) + 1;
      if (settings.stageStyle !== "auto" || (settings.stageReactive && energy != null && (energy > 0.72 || energy < 0.3))) {
        var pool = settings.stageStyle === "calma" ? FX_CALMA : settings.stageStyle === "concerto" ? FX_CONCERTO
          : settings.stageStyle === "cinema" ? FX_CINEMA : energy > 0.72 ? FX_CONCERTO : FX_CALMA;
        var pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick === stage.last) pick = pool[(pool.indexOf(pick) + 1) % pool.length];
        return (stage.last = pick);
      }
      var kind = ["smooth", "cascade", "mask", "smooth", "glow", "other"][stage.turnNo % 6];
      if (!fxDecks[kind] || !fxDecks[kind].length) {
        fxDecks[kind] = (kind === "cascade" ? FX_CASCADE : kind === "glow" ? FX_GLOW : kind === "mask" ? FX_MASK : kind === "smooth" ? FX_SMOOTH : Object.keys(STAGE_FX).filter(function (n) {
          return FX_CASCADE.indexOf(n) < 0 && FX_GLOW.indexOf(n) < 0 && FX_MASK.indexOf(n) < 0 && FX_SMOOTH.indexOf(n) < 0;
        })).slice().sort(function () { return Math.random() - 0.5; });
      }
      var name = fxDecks[kind].pop();
      stage.sinceBlinky = (stage.sinceBlinky || 0) + 1;
      if (/^(svanisci|fantasmi|interferenza|alternanza)$/.test(name)) {
        if (stage.sinceBlinky < 10) { stage.turnNo--; return stageDraw(); }
        stage.sinceBlinky = 0;
      }
      if (name === stage.last) { stage.turnNo--; return stageDraw(); }
      return (stage.last = name);
    }

    /* Largest size that fits both ways. With the cover on screen the line
       uses the lower 42% (moved there with transform, which glides). */
    function stageFit(line, withArt) {
      if (line.dataset.regia) { plusFit(line); return; }
      var holder = $("stageText");
      var room = line.clientHeight * (withArt ? 0.42 : 1);
      var lo = 16, hi = Math.min(room * (withArt ? 0.7 : 0.5), holder.clientWidth * (withArt ? 0.11 : 0.24));
      var words = Array.from(line.querySelectorAll(".st-word"));
      for (var n = 0; n < 9; n++) {
        var mid = (lo + hi) / 2;
        line.style.fontSize = mid + "px";
        var tops = words.map(function (w) { return inLine(w, line).y; });
        var low = words.map(function (w) { return inLine(w, line).y + w.offsetHeight; });
        var fits = Math.max.apply(null, low) - Math.min.apply(null, tops) <= room + 1 &&
          words.every(function (w) { return w.offsetWidth <= line.clientWidth * 0.96; });
        if (fits) lo = mid; else hi = mid;
      }
      line.style.fontSize = lo + "px";
    }
    /* Resting position of a word inside its line (ignores animations). */
    function inLine(el, line) {
      var x = 0, y = 0;
      while (el && el !== line) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return { x: x, y: y };
    }

    /* A soft light opens behind each word exactly as it arrives. */
    function stageEcho(line, wordEls, delays, withArt) {
      if (reducedMotionQuery.matches || !wordEls.length) return;
      var holder = $("stageText"), box = holder.getBoundingClientRect(), base = $("stageFx").getBoundingClientRect();
      var ox = box.left - base.left + (box.width - holder.offsetWidth) / 2 + line.offsetLeft;
      var oy = box.top - base.top + (box.height - holder.offsetHeight) / 2 + line.offsetTop + (withArt ? line.clientHeight * 0.29 : 0);
      wordEls.forEach(function (w, i) {
        var at = inLine(w, line);
        stage.parts.push({ kind: "alone", age: -delays[i] / 1000, life: 2.2, x: ox + at.x + w.offsetWidth / 2, y: oy + at.y + w.offsetHeight / 2,
          vx: 0, vy: 0, r: Math.max(w.offsetWidth, w.offsetHeight) * 0.8 });
      });
    }

    /* Bridges: one movement that starts far out in the background and ends
       on the words, in the order they are sung. The word answers when the
       light reaches it, and the scene behind swells with it. */
    var BRIDGES = ["scia", "anello", "fascio", "condensa", "onda", "corrente", "gocce"], bridgeDeck = [], bridgeSince = 1;
    function bridgeClear() {
      /* what is still on its way fades out instead of vanishing */
      stage.parts = stage.parts.filter(function (p) {
        if (p.kind.indexOf("ponte") !== 0) return true;
        if (p.age < 0) return false;
        if (!p.kill) { p.kill = 0.45; p.killAge = p.age; }
        return true;
      });
    }
    /* while a word is larger than usual it is painted above its neighbours */
    function lift(el, delay, ms) {
      if (!el.classList.contains("st-word")) return;
      el.style.position = "relative";
      stage.anims.push(el.animate([{ zIndex: 4 }, { zIndex: 4 }], { delay: delay, duration: ms }));
    }
    function bridgeWord(word, delay, strong) {
      lift(word, delay, 1000);
      if (quality.level === 2) {
        stage.anims.push(word.animate(soft([{ scale: "1" }, { scale: strong ? "1.1" : "1.06", offset: 0.3 }, { scale: "1" }]), { duration: 1300, delay: delay, composite: "add" }));
        return;
      }
      stage.anims.push(word.animate(soft([
        { filter: "brightness(1) drop-shadow(0 0 0em " + S.accent + ")", scale: "1" },
        { filter: "brightness(1.5) drop-shadow(0 0 0.4em " + S.accent + ")", scale: strong ? "1.1" : "1.06", offset: 0.3 },
        { filter: "brightness(1) drop-shadow(0 0 0em " + S.accent + ")", scale: "1" }
      ]), { duration: 1300, delay: delay, composite: "add" }));
    }
    function bridgeStart(line, wordEls, words, spanMs) {
      if (reducedMotionQuery.matches || !wordEls.length || spanMs < 1900) return;
      /* two lines in three */
      if (++bridgeSince % 3 === 0) return;
      if (!bridgeDeck.length) bridgeDeck = plusShuffle(BRIDGES.slice());
      var kind = bridgeDeck.pop();
      var holder = $("stageText"), box = holder.getBoundingClientRect(), canvas = $("stageFx"), base = canvas.getBoundingClientRect();
      var W = canvas.clientWidth, H = canvas.clientHeight;
      var ox = box.left - base.left + (box.width - holder.offsetWidth) / 2 + line.offsetLeft;
      var oy = box.top - base.top + (box.height - holder.offsetHeight) / 2 + line.offsetTop;
      var spots = wordEls.map(function (w) {
        var at = inLine(w, line);
        return { el: w, x: ox + at.x + w.offsetWidth / 2, y: oy + at.y + w.offsetHeight / 2, w: w.offsetWidth, h: w.offsetHeight };
      });
      var times = plusTiming(words, spanMs);
      if (FLOW_BRIDGES[kind]) {
        var some = wordEls.slice(0, 16);
        var when = FLOW_BRIDGES[kind](some, times, spanMs, W, H);
        some.forEach(function (w, i) { bridgeWord(w, when(i), false); });
        return;
      }
      function part(p) { p.vx = p.vy = 0; p.x = p.x || 0; p.y = p.y || 0; stage.parts.push(p); }
      if (kind === "scia") {
        /* one comet per word, curving in from the edges of the screen */
        spots.slice(0, 18).forEach(function (s, i) {
          var fly = 0.85, land = Math.max(fly, times[i].from / 1000 + 0.45);
          var left = s.x < W / 2;
          part({ kind: "ponte-scia", age: -(land - fly), life: fly + 0.9, fly: fly, r: Math.max(10, s.h * 0.2),
            x0: left ? -40 : W + 40, y0: i % 2 ? H * 0.95 : H * 0.05,
            cx: left ? W * 0.12 : W * 0.88, cy: s.y, tx: s.x, ty: s.y });
          bridgeWord(s.el, land * 1000, false);
        });
      } else if (kind === "anello") {
        /* rings close in from the whole screen onto the longest word, then
           the light goes back out through the line */
        var key = words.reduce(function (a, b, i) { return b.length > words[a].length ? i : a; }, 0);
        key = Math.min(key, spots.length - 1);
        var c = spots[key], fall = Math.min(1.6, Math.max(1, times[key].from / 1000 + 0.6));
        for (var r = 0; r < 3; r++) part({ kind: "ponte-anello", age: -r * 0.18, life: fall, x: c.x, y: c.y, from: Math.max(W, H) * 0.75, to: c.w * 0.55 });
        spots.forEach(function (s, i) { bridgeWord(s.el, (fall + 0.3) * 1000 + Math.abs(i - key) * 130, i === key); });
        part({ kind: "ponte-fiore", age: -(fall + 0.3), life: 1.7, x: c.x, y: c.y, from: c.w * 0.5, to: Math.max(W, H) * 0.7 });
      } else {
        /* a slanted blade of light crosses the scene and ignites each word */
        var dur = clamp(spanMs / 1000 * 0.45, 1.6, 3.2);
        part({ kind: "ponte-fascio", age: -0.35, life: dur });
        spots.forEach(function (s) {
          var u = (s.x + (s.y - H / 2) * 0.35 + W * 0.25) / (W * 1.5);
          bridgeWord(s.el, (0.35 + clamp(u, 0, 1) * dur - 0.2) * 1000, false);
        });
      }
    }
    function bridgeDraw(ctx, p, W, H) {
      var u = clamp(p.age / p.life, 0, 1);
      var k0 = p.kill ? clamp(1 - (p.age - p.killAge) / p.kill, 0, 1) : 1;
      if (p.draw) { p.draw(ctx, p, W, H, k0); return; }
      if (p.kind === "ponte-scia") {
        var q = clamp(p.age / p.fly, 0, 1), sprite = glowSprite();
        if (q >= 1) {
          /* landed: the light spreads under the word and dies down */
          if (!p.hit) { p.hit = true; scenes.kickGoal = Math.min(1, scenes.kickGoal + 0.35); }
          var a = (p.age - p.fly) / (p.life - p.fly), rr = p.r * (3 + a * 5);
          ctx.globalAlpha = k0 * 0.6 * (1 - a) * (1 - a);
          ctx.drawImage(sprite, p.tx - rr * 1.6, p.ty - rr, rr * 3.2, rr * 2);
          return;
        }
        for (var k = 0; k < 14; k++) {
          var e = smooth(Math.max(0, q - k * 0.022)), m = 1 - e;
          var x = m * m * p.x0 + 2 * m * e * p.cx + e * e * p.tx, y = m * m * p.y0 + 2 * m * e * p.cy + e * e * p.ty;
          var s = p.r * (1 - k / 16) * 1.6;
          ctx.globalAlpha = k0 * Math.min(1, q * 4) * (1 - k / 14) * 0.85;
          ctx.drawImage(sprite, x - s, y - s, s * 2, s * 2);
          if (!k) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, p.r * 0.22, 0, 6.283); ctx.fill(); }
        }
      } else if (p.kind === "ponte-anello" || p.kind === "ponte-fiore") {
        var out = p.kind === "ponte-fiore", g = out ? 1 - Math.pow(1 - u, 3) : u * u * (3 - 2 * u);
        var rad = p.from + (p.to - p.from) * g;
        if (!out && u > 0.9) scenes.kickGoal = 1;
        ctx.strokeStyle = S.accent; ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(1, rad), Math.max(1, rad * 0.55), 0, 0, 6.283);
        ctx.globalAlpha = k0 * (out ? (1 - u) : Math.sin(Math.PI * u)) * 0.16; ctx.lineWidth = 22; ctx.stroke();
        ctx.globalAlpha *= 3.5; ctx.lineWidth = 2; ctx.stroke();
      } else {
        var cx = -W * 0.25 + u * W * 1.5, bw = W * 0.16, lean = H * 0.175;
        var grad = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
        grad.addColorStop(0, S.accent + "00"); grad.addColorStop(0.5, S.accent); grad.addColorStop(1, S.accent + "00");
        ctx.globalAlpha = k0 * Math.sin(Math.PI * u) * 0.34; ctx.fillStyle = grad;
        ctx.save(); ctx.transform(1, 0, -0.35, 1, lean, 0); ctx.fillRect(cx - bw, 0, bw * 2, H); ctx.restore();
        scenes.kickGoal = Math.max(scenes.kickGoal, Math.sin(Math.PI * u) * 0.7);
      }
    }

    /* Background director: a primary scene from the words, a secondary
       layer from the song arc, and a burst that is born from the key word
       itself and joins text and background in one continuous gesture. */
    var BG_SECONDARY = { mareggiata:"bolle", fiamme:"scintille", cuori:"bagliori", pioggialuce:"neve",
      costellazioni:"campo", raggi:"bagliori", scie:"meteore", tunnel:"radio", equalizzatore:"laser",
      meteore:"campo", spirale:"magnetico", neve:"campo", bolle:"lucciolebg", bokeh:"nebulosa" };
    function stageWordBurst(line, wordEls, longest, semantic) {
      if (reducedMotionQuery.matches || !wordEls.length) return;
      var holder = $("stageText"), box = holder.getBoundingClientRect(), base = $("stageFx").getBoundingClientRect();
      var w = wordEls[Math.min(longest, wordEls.length - 1)], at = inLine(w, line);
      var cx = box.left - base.left + (box.width - holder.offsetWidth) / 2 + line.offsetLeft + at.x + w.offsetWidth / 2;
      var cy = box.top - base.top + (box.height - holder.offsetHeight) / 2 + line.offsetTop + at.y + w.offsetHeight / 2;
      var n = Math.round(16 + settings.stageIntensity * 26 + (stage.arc || 0.5) * 18);
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.283 + rnd(-0.12, 0.12), v = rnd(90, 340) * (0.6 + settings.stageIntensity * 0.7);
        stage.parts.push({ kind: "scintille", age: -rnd(0, 0.22), life: rnd(0.9, 1.7), x: cx, y: cy,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.62 - 24, r: rnd(1.4, 3.2) });
      }
      stage.parts.push({ kind: "urto", age: 0, life: 1.25, x: cx, y: cy, vx: 0, vy: 0, r: Math.max(w.offsetWidth, 60) * 0.32 });
      stage.parts.push({ kind: "alone", age: 0, life: 2.4, x: cx, y: cy, vx: 0, vy: 0, r: Math.max(w.offsetWidth, w.offsetHeight) * 1.15 });
    }

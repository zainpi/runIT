/* The Last Echo: dynamic layer (world atmosphere, hero ambience, hero switcher, playable arsenal, scroll micro-interactions) */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- world atmosphere ---------- */
  var WORLDS = ["millpond", "frostveil", "mother"];
  function setWorld(w, save) {
    if (WORLDS.indexOf(w) < 0) w = "millpond";
    root.setAttribute("data-world", w);
    d.querySelectorAll(".world-toggle button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-world") === w));
    });
    if (save) { try { localStorage.setItem("tle_world", w); } catch (e) {} }
    amb.refresh();
  }
  d.querySelectorAll(".world-toggle button").forEach(function (b) {
    b.addEventListener("click", function () { setWorld(b.getAttribute("data-world"), true); });
  });

  /* ---------- hero ambience: floating notes + embers ---------- */
  var amb = (function () {
    var cv = d.querySelector(".hero-amb");
    if (!cv || !cv.getContext) return { refresh: function () {} };
    var ctx = cv.getContext("2d"), hero = cv.parentElement, parts = [], raf = 0, W = 0, H = 0, running = false, visible = true;
    var PAL = {
      millpond: { note: "rgba(230,184,92,", ember: "rgba(140,230,160," },
      frostveil: { note: "rgba(190,235,245,", ember: "rgba(242,179,92," },
      mother: { note: "rgba(240,162,74,", ember: "rgba(232,90,70," }
    };
    function pal() { return PAL[root.getAttribute("data-world")] || PAL.millpond; }
    function size() {
      var r = hero.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function spawn(init) {
      var note = Math.random() < 0.45;
      return { note: note, x: Math.random() * W, y: init ? Math.random() * H : H + 20,
        s: note ? 12 + Math.random() * 12 : 1.5 + Math.random() * 2.5,
        vy: note ? 0.18 + Math.random() * 0.25 : 0.35 + Math.random() * 0.5,
        ph: Math.random() * Math.PI * 2, sw: 0.3 + Math.random() * 0.6, a: 0.25 + Math.random() * 0.45,
        g: Math.random() < 0.5 ? "\u266A" : "\u266B" };
    }
    function reset() { parts = []; var n = W < 700 ? 16 : 30; for (var i = 0; i < n; i++) parts.push(spawn(true)); }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var p = pal();
      for (var i = 0; i < parts.length; i++) {
        var q = parts[i];
        q.y -= q.vy; q.ph += 0.012;
        var x = q.x + Math.sin(q.ph * 2) * 14 * q.sw;
        if (q.y < -30) parts[i] = spawn(false);
        if (q.note) {
          ctx.font = Math.round(q.s) + "px 'Pixel', monospace";
          ctx.fillStyle = p.note + q.a + ")";
          ctx.fillText(q.g, x, q.y);
        } else {
          ctx.beginPath(); ctx.fillStyle = p.ember + (q.a + 0.2) + ")";
          ctx.arc(x, q.y, q.s, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    function loop() { if (!running) return; draw(); raf = requestAnimationFrame(loop); }
    function start() { if (running || reduce || !visible || d.hidden) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    size(); reset(); draw(); start();
    window.addEventListener("resize", function () { size(); reset(); draw(); });
    d.addEventListener("visibilitychange", function () { d.hidden ? stop() : start(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }).observe(hero);
    return { refresh: function () { if (!running) draw(); } };
  })();
  var saved = null; try { saved = localStorage.getItem("tle_world"); } catch (e) {}
  setWorld(saved || "millpond", false);

  /* ---------- hero frame tilt ---------- */
  var frame = d.querySelector(".hero-art .frame"), art = d.querySelector(".hero-art");
  if (frame && art && !reduce && window.matchMedia("(hover: hover)").matches) {
    art.addEventListener("pointermove", function (e) {
      var r = frame.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      frame.classList.add("tilting");
      frame.style.transform = "perspective(900px) rotateY(" + (px * 8).toFixed(2) + "deg) rotateX(" + (-py * 8).toFixed(2) + "deg) translateY(-3px)";
    });
    art.addEventListener("pointerleave", function () { frame.classList.remove("tilting"); frame.style.transform = ""; });
  }

  /* ---------- hero switcher ---------- */
  var tabs = [].slice.call(d.querySelectorAll(".hero-tabs button"));
  function pickHero(key, focus) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-hero") === key;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    d.querySelectorAll(".hero-panel").forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-hero") === key); });
    d.querySelectorAll(".heroes .hart img").forEach(function (im) { im.classList.toggle("on", im.getAttribute("data-hero") === key); });
    var sw = d.querySelector(".hero-switch"); if (sw) sw.setAttribute("data-active", key);
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pickHero(t.getAttribute("data-hero")); });
    t.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); var n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]; pickHero(n.getAttribute("data-hero"), true); }
    });
  });
  if (tabs.length) pickHero("echo");

  /* ---------- playable arsenal (Web Audio, no audio files) ---------- */
  var AC = null;
  function ac() { if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC && AC.state === "suspended") AC.resume(); return AC; }
  var INST = {
    brass:      { wave: "sawtooth", f: 233.08, chord: [1, 1.26, 1.5], lp: 1400, a: 0.06, r: 0.9, g: 0.16 },
    keys:       { wave: "triangle", f: 523.25, chord: [1, 1.25, 1.5, 2], lp: 5000, a: 0.005, r: 1.4, g: 0.2 },
    percussion: { wave: "sine", f: 110, chord: [1], lp: 800, a: 0.002, r: 0.45, g: 0.5, drum: true },
    strings:    { wave: "sawtooth", f: 392.0, chord: [1, 1.5], lp: 2600, a: 0.12, r: 1.2, g: 0.12, vib: true },
    woodwind:   { wave: "sine", f: 659.25, chord: [1], lp: 3000, a: 0.08, r: 0.8, g: 0.28, vib: true, breath: true }
  };
  function noise(c, dur) { var b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), ch = b.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1; var s = c.createBufferSource(); s.buffer = b; return s; }
  function playInstrument(kind, chord) {
    var c = ac(); if (!c) return false;
    var I = INST[kind] || INST.keys, t = c.currentTime, shift = chord ? 1.122 : 1;
    var master = c.createGain(); master.gain.value = I.g; master.connect(c.destination);
    var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = I.lp; lp.connect(master);
    if (I.drum) {
      var o = c.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
      var g = c.createGain(); g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + I.r);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + I.r + 0.05);
      var n = noise(c, 0.2), ng = c.createGain(); ng.gain.setValueAtTime(0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      var hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1800;
      n.connect(hp); hp.connect(ng); ng.connect(c.destination); n.start(t);
      return true;
    }
    I.chord.forEach(function (m, i) {
      var o = c.createOscillator(); o.type = I.wave; o.frequency.value = I.f * m * shift;
      o.detune.value = (i % 2 ? 4 : -4);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1 / I.chord.length, t + I.a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + I.a + I.r);
      if (I.vib) { var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + I.a + I.r + 0.1); }
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + I.a + I.r + 0.1);
    });
    if (I.breath) { var bn = noise(c, 0.5), bg = c.createGain(), bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = I.f * 2; bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.05, t + 0.05); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); bn.connect(bp); bp.connect(bg); bg.connect(c.destination); bn.start(t); }
    return true;
  }
  window.tlePlayInstrument = playInstrument;
  var NOTES = ["\u266A", "\u266B", "\u2669", "\u266C"];
  function pop(el) {
    if (reduce) return;
    var r = el.getBoundingClientRect();
    for (var i = 0; i < 3; i++) {
      var n = d.createElement("span"); n.className = "note-pop"; n.setAttribute("aria-hidden", "true");
      n.textContent = NOTES[(Math.random() * NOTES.length) | 0];
      n.style.left = (r.left + r.width / 2 + (i - 1) * 18) + "px"; n.style.top = (r.top + 18) + "px";
      n.style.setProperty("--dx", ((i - 1) * 26) + "px"); n.style.setProperty("--rot", ((i - 1) * 18) + "deg");
      n.style.animationDelay = (i * 0.07) + "s";
      d.body.appendChild(n); (function (x) { setTimeout(function () { x.remove(); }, 1300); })(n);
    }
  }
  d.querySelectorAll(".wcard").forEach(function (card) {
    var src = card.querySelector("img").getAttribute("src");
    var kind = (src.match(/-(brass|keys|percussion|strings|woodwind)-/) || [])[1] || "keys";
    var chord = /chordbreaker/.test(src);
    card.setAttribute("tabindex", "0"); card.setAttribute("role", "button");
    var label = card.querySelector("b").textContent + " \u00B7 " + card.querySelector(".cls").textContent;
    card.setAttribute("aria-label", label + " \u2013 " + (card.getAttribute("data-play-label") || "play note"));
    function go() {
      playInstrument(kind, chord);
      card.classList.remove("hit"); void card.offsetWidth; card.classList.add("hit");
      pop(card);
      try { (window.tleEvents = window.tleEvents || []).push({ cta: "arsenal:play", pick: kind, t: Date.now() }); } catch (e) {}
    }
    card.addEventListener("click", go);
    card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });

  /* ---------- arsenal filters ---------- */
  var ars = d.querySelector(".arsenal");
  d.querySelectorAll(".arsenal-bar .pills button").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      d.querySelectorAll(".arsenal-bar .pills button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      ars.classList.remove("f-all", "f-weapons", "f-bosses"); ars.classList.add("f-" + f);
    });
  });

  /* ---------- scroll micro-interactions: only hide elements still below the fold ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    var els = [].slice.call(d.querySelectorAll(".motion-bento > *, .motion-side > *, .heroes .hwrap > *, .weapons .wcard, .bosses .bcard, .hub-grid > *, .cta-box"));
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.remove("rv-pre"); en.target.classList.add("rv-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach(function (el, i) {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.95) {
        el.classList.add("rv", "rv-pre");
        el.style.setProperty("--rvd", ((i % 4) * 0.06) + "s");
        io.observe(el);
      }
    });
    window.addEventListener("load", function () {
      setTimeout(function () { d.querySelectorAll(".rv-pre").forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.remove("rv-pre"); }); }, 3000);
    });
  }
})();

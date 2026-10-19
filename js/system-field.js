(function () {
  'use strict';

  /* Live system field: a faint node graph that drifts behind hero and section
     backgrounds, with a signal pulse crossing one edge every 1.8 s. On the
     homepage hero, every 9 s five nodes form a Question -> Data -> Logic ->
     AI -> Decision chain, a signal runs down it, it holds, then dissolves.
     Decorative only: aria-hidden, pointer-events none, paused off-screen and in
     hidden tabs, and a single still frame under prefers-reduced-motion. */

  if (!window.HTMLCanvasElement || window.__systemField) return;
  window.__systemField = true;

  var V = { area: 18000, reach: 150, edgeAlpha: 0.12, drift: 6, pulseEvery: 1800, pulseDur: 900,
    cycle: 9000, form: 1200, stagger: 120, hop: 900, hold: 2400, release: 1200, dprCap: 2, minBand: 64 };
  var FORM_END = V.form + V.stagger * 4;
  var SIGNAL_END = FORM_END + V.hop * 4;
  var HOLD_END = SIGNAL_END + V.hold;
  var RELEASE_END = HOLD_END + V.release;
  var LABELS = ['Question', 'Data', 'Logic', 'AI', 'Decision'];
  var reducedQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function bezier(x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    function sx(t) { return ((ax * t + bx) * t + cx) * t; }
    function sy(t) { return ((ay * t + by) * t + cy) * t; }
    return function (x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      var lo = 0, hi = 1, t = x;
      for (var i = 0; i < 22; i += 1) { t = (lo + hi) / 2; if (sx(t) < x) lo = t; else hi = t; }
      return sy(t);
    };
  }
  var ease = bezier(0.22, 1, 0.36, 1);
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function rng(seed) {
    return function () {
      seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var palette = {};
  function readPalette() {
    var cs = getComputedStyle(document.documentElement);
    palette.accent = cs.getPropertyValue('--accent').trim() || '#6657f2';
    palette.muted = cs.getPropertyValue('--text-muted').trim() || '#696d74';
    palette.text = cs.getPropertyValue('--text').trim() || '#141518';
    palette.mint = cs.getPropertyValue('--mint').trim() || '#0f9f8f';
    palette.bg = cs.getPropertyValue('--canvas').trim() || '#f4f4ef';
  }
  function rgba(hex, a) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h.slice(0, 6), 16);
    if (isNaN(n)) return 'rgba(102,87,242,' + a + ')';
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  var fields = [];

  function Field(host, opts) {
    this.host = host;
    this.opts = opts;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'system-field-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.classList.add('has-system-field');
    host.insertBefore(this.canvas, host.firstChild);
    this.ctx = this.canvas.getContext('2d');
    this.visible = true;
    this.cycleT = 0;
    this.sincePulse = 0;
    this.pulses = [];
    this.captured = [];
    this.slots = null;
    this.resize();
  }

  Field.prototype.bounds = function () {
    var area = this.opts.area ? this.opts.area() : null;
    var r = this.host.getBoundingClientRect();
    return { w: Math.max(1, r.width), h: Math.max(1, area ? area.height : r.height) };
  };

  Field.prototype.resize = function () {
    var b = this.bounds();
    this.w = b.w; this.h = b.h;
    this.canvas.style.height = this.h + 'px';
    var dpr = Math.min(V.dprCap, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.rand = rng(this.opts.seed || 11);
    var count = Math.max(10, Math.round(this.w * this.h / V.area));
    this.nodes = [];
    for (var i = 0; i < count; i += 1) {
      var ang = this.rand() * Math.PI * 2, sp = 2 + this.rand() * (V.drift - 2.2);
      this.nodes.push({ x: this.rand() * this.w, y: this.rand() * this.h, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, slot: -1 });
    }
    this.slots = this.opts.slots ? this.opts.slots(this.w, this.h) : null;
    this.pulses = [];
    this.cycleT = 0;
    this.capture();
  };

  Field.prototype.capture = function () {
    this.nodes.forEach(function (n) { n.slot = -1; });
    this.captured = [];
    if (!this.slots) return;
    var used = {};
    this.captured = this.slots.map(function (s, k) {
      var best = 0, bd = Infinity;
      this.nodes.forEach(function (n, i) {
        if (used[i]) return;
        var d = (n.x - s.x) * (n.x - s.x) + (n.y - s.y) * (n.y - s.y);
        if (d < bd) { bd = d; best = i; }
      });
      used[best] = true;
      var node = this.nodes[best];
      node.slot = k; node.hx = node.x; node.hy = node.y;
      return node;
    }, this);
  };

  Field.prototype.chainPos = function (node, t) {
    var s = this.slots[node.slot], p;
    if (t < FORM_END) p = ease(clamp((t - node.slot * V.stagger) / V.form));
    else if (t < HOLD_END) p = 1;
    else if (t < RELEASE_END) p = 1 - ease(clamp((t - HOLD_END) / V.release));
    else p = 0;
    return { x: node.hx + (s.x - node.hx) * p, y: node.hy + (s.y - node.hy) * p, p: p };
  };

  Field.prototype.step = function (dt) {
    var w = this.w, h = this.h, s = dt / 1000;
    this.nodes.forEach(function (n) {
      if (n.slot >= 0) return;
      n.x += n.vx * s; n.y += n.vy * s;
      if (n.x < -20) n.x = w + 20; else if (n.x > w + 20) n.x = -20;
      if (n.y < -20) n.y = h + 20; else if (n.y > h + 20) n.y = -20;
    });
    this.sincePulse += dt;
    if (this.sincePulse >= V.pulseEvery) {
      this.sincePulse -= V.pulseEvery;
      for (var tries = 0; tries < 40; tries += 1) {
        var a = this.nodes[Math.floor(this.rand() * this.nodes.length)];
        var b = this.nodes[Math.floor(this.rand() * this.nodes.length)];
        if (a === b || a.slot >= 0 || b.slot >= 0) continue;
        var d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 40 && d < V.reach) { this.pulses.push({ a: a, b: b, t: 0 }); break; }
      }
    }
    this.pulses.forEach(function (p) { p.t += dt; });
    this.pulses = this.pulses.filter(function (p) { return p.t < V.pulseDur + 500; });
    if (this.slots) {
      var prev = this.cycleT;
      this.cycleT = (this.cycleT + dt) % V.cycle;
      if (this.cycleT < prev) this.capture();
    }
  };

  Field.prototype.draw = function () {
    var ctx = this.ctx, self = this, t = this.cycleT, nodes = this.nodes;
    ctx.clearRect(0, 0, this.w, this.h);
    var pos = nodes.map(function (n) {
      return n.slot >= 0 && self.slots ? self.chainPos(n, t) : { x: n.x, y: n.y };
    });
    ctx.lineWidth = 1;
    for (var i = 0; i < nodes.length; i += 1) {
      for (var j = i + 1; j < nodes.length; j += 1) {
        var dx = pos[i].x - pos[j].x, dy = pos[i].y - pos[j].y;
        if (dx > V.reach || dx < -V.reach || dy > V.reach || dy < -V.reach) continue;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d >= V.reach) continue;
        ctx.strokeStyle = rgba(palette.accent, V.edgeAlpha * (1 - d / V.reach));
        ctx.beginPath(); ctx.moveTo(pos[i].x, pos[i].y); ctx.lineTo(pos[j].x, pos[j].y); ctx.stroke();
      }
    }
    ctx.fillStyle = rgba(palette.muted, 0.5);
    pos.forEach(function (p) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2); ctx.fill(); });
    this.pulses.forEach(function (p) {
      var e = ease(clamp(p.t / V.pulseDur)), fade = p.t > V.pulseDur ? 1 - (p.t - V.pulseDur) / 500 : 1;
      var x = p.a.x + (p.b.x - p.a.x) * e, y = p.a.y + (p.b.y - p.a.y) * e;
      ctx.strokeStyle = rgba(palette.accent, 0.5 * fade);
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(p.a.x, p.a.y); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = rgba(palette.accent, fade);
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    if (this.slots && this.captured.length) this.drawChain(t);
  };

  Field.prototype.drawChain = function (t) {
    var ctx = this.ctx, self = this;
    var pts = this.captured.map(function (n) { return self.chainPos(n, t); });
    var formed = Math.min.apply(null, pts.map(function (p) { return p.p; }));
    var hopT = t - FORM_END;
    var reached = t < FORM_END ? 0 : t >= SIGNAL_END ? 5 : 1 + Math.floor(hopT / V.hop);
    ctx.lineWidth = 1.5;
    for (var k = 0; k < 4; k += 1) {
      ctx.strokeStyle = rgba(palette.accent, (k < reached - 1 ? 0.9 : 0.4) * formed);
      ctx.beginPath(); ctx.moveTo(pts[k].x, pts[k].y); ctx.lineTo(pts[k + 1].x, pts[k + 1].y); ctx.stroke();
    }
    if (t >= FORM_END && t < SIGNAL_END) {
      var h = Math.min(3, Math.floor(hopT / V.hop)), e = ease((hopT % V.hop) / V.hop);
      ctx.fillStyle = palette.mint;
      ctx.beginPath();
      ctx.arc(pts[h].x + (pts[h + 1].x - pts[h].x) * e, pts[h].y + (pts[h + 1].y - pts[h].y) * e, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '600 10px "SFMono-Regular", Consolas, "Liberation Mono", monospace';
    ctx.textAlign = 'center';
    pts.forEach(function (p, i) {
      var lit = i < reached;
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = rgba(palette.accent, 0.4 + 0.6 * p.p);
      ctx.fillStyle = lit ? (i === 4 ? palette.accent : rgba(palette.accent, 0.85)) : palette.bg;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 + 4.4 * p.p, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (p.p > 0.02) {
        ctx.fillStyle = rgba(lit ? palette.text : palette.muted, p.p * (lit ? 0.9 : 0.75));
        ctx.fillText(LABELS[i].toUpperCase(), p.x, p.y - 15);
      }
    });
  };

  Field.prototype.still = function () {
    this.pulses = [];
    if (this.slots) { this.capture(); this.cycleT = SIGNAL_END + 600; }
    this.draw();
  };

  function heroSlots(hero) {
    return function (w) {
      var grid = hero.querySelector('.hero-grid');
      var copy = hero.querySelector('.hero-copy');
      if (!grid || !copy) return null;
      var hr = hero.getBoundingClientRect(), gr = grid.getBoundingClientRect(), cr = copy.getBoundingClientRect();
      var bandTop = gr.top - hr.top, bandBottom = cr.top - hr.top;
      if (bandBottom - bandTop < V.minBand || w < 720) return null;
      var y = bandTop + (bandBottom - bandTop) / 2 + 9;
      var left = cr.left - hr.left, span = Math.min(cr.width, 700);
      return LABELS.map(function (_, k) { return { x: left + 14 + k * (span - 28) / 4, y: y }; });
    };
  }

  function attach() {
    var hero = document.querySelector('.hero');
    if (hero && hero.querySelector('.hero-grid')) {
      fields.push(new Field(hero, {
        seed: 7,
        area: function () { return hero.querySelector('.hero-grid').getBoundingClientRect(); },
        slots: heroSlots(hero)
      }));
    }
    var contact = document.querySelector('.section-contact');
    if (contact) fields.push(new Field(contact, { seed: 23 }));

    var caseMain = document.querySelector('main.case-study-wrap');
    if (caseMain && !document.querySelector('.page-field')) {
      var band = document.createElement('div');
      band.className = 'page-field';
      band.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(band, document.body.firstChild);
      fields.push(new Field(band, { seed: 31 }));
    }
  }

  var paused = false;
  var last = 0;
  function frame(now) {
    var dt = last ? Math.min(64, now - last) : 16;
    last = now;
    if (!paused && !document.hidden && !(reducedQuery && reducedQuery.matches)) {
      fields.forEach(function (f) { if (f.visible) { f.step(dt); f.draw(); } });
    }
    window.requestAnimationFrame(frame);
  }

  function boot() {
    readPalette();
    attach();
    if (!fields.length) return;
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          fields.forEach(function (f) { if (f.host === e.target) f.visible = e.isIntersecting; });
        });
      }, { threshold: 0 });
      fields.forEach(function (f) { io.observe(f.host); });
    }
    var resizeTimer = null;
    function relayout() {
      fields.forEach(function (f) { f.resize(); if (reducedQuery && reducedQuery.matches) f.still(); else f.draw(); });
    }
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(relayout, 150);
    }, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    function retheme() { readPalette(); fields.forEach(function (f) { f.draw(); }); }
    new MutationObserver(retheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (reducedQuery) {
      var onReduced = function () { if (reducedQuery.matches) fields.forEach(function (f) { f.still(); }); };
      if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', onReduced);
    }
    if (reducedQuery && reducedQuery.matches) fields.forEach(function (f) { f.still(); });
    else fields.forEach(function (f) { f.draw(); });
    window.requestAnimationFrame(frame);
  }

  window.SystemField = { pause: function () { paused = true; }, play: function () { paused = false; }, fields: fields };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

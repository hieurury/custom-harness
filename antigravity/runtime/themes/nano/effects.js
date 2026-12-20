/* ==========================================================================
 * Nano Tech v4.0 — Hyper-Intelligent Nano Entity & Live Working-UI Conduit
 * Antigravity Harness Theme
 *
 * Architecture invariants:
 *  - ONE <canvas> + ONE requestAnimationFrame in <html>, outside React tree.
 *  - Native DOM is NEVER replaced, cloned, or deleted.
 *  - Scenes (intro / overload) use reversible clip-path on <body> + failsafe timer.
 *  - Empty-state AGY logo & greeting use reversible attribute suppression.
 *  - Streamed text uses 4-stage CSS Custom Highlight API; text nodes stay intact.
 *  - Composer hiding uses marker attribute + inert; drafts/attachments untouched.
 *  - Hooks into __hxBus read-only; __hxWorld / __hxStore are never mutated.
 *  - ZERO fake/demo/random HUD telemetry: only real operational streams & progress.
 * ======================================================================== */
(function (cfg) {
  'use strict';

  var root = document.documentElement;
  var o = (cfg && cfg.options) || {};
  var C = (cfg && cfg.colors) || {};
  var TAU = Math.PI * 2;
  var PI = Math.PI;

  var sysReduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var motion = sysReduce ? 'off' : (o.motion || 'full');
  var animated = motion !== 'off';
  var full = motion === 'full';
  var speed = motion === 'reduced' ? 0.42 : 1;
  var on = function (k) { return o[k] !== false; };

  var QS = {
    low:    { n: 440,  swarm: 44,  flow: 5,  fl: 42,  shards: 90,   glyphs: 24,  links: 18, dpr: 1 },
    medium: { n: 780,  swarm: 84,  flow: 8,  fl: 78,  shards: 220,  glyphs: 56,  links: 32, dpr: 1.35 },
    high:   { n: 1160, swarm: 136, flow: 12, fl: 124, shards: 520,  glyphs: 96,  links: 46, dpr: 1.65 },
    hell:   { n: 1620, swarm: 220, flow: 16, fl: 190, shards: 1100, glyphs: 150, links: 64, dpr: 2 }
  };
  var Q = QS[o.graphics] || QS.medium;

  /* ---------- math & color helpers ---------- */
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var mixn = function (a, b, t) { return a + (b - a) * t; };
  var easeOut = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  var easeInOut = function (t) { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var hash = function (k) { var s = Math.sin(k * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
  var hexRgb = function (h) {
    h = String(h || '#5ef2c2').replace('#', '');
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  var rgba = function (c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a.toFixed(3) + ')'; };
  var rgbStr = function (c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; };
  var lerpRgb = function (a, b, t) { return [mixn(a[0], b[0], t), mixn(a[1], b[1], t), mixn(a[2], b[2], t)]; };

  var bg = hexRgb(C.bg || '#070b0e');
  var accent = hexRgb(C.accent || '#5ef2c2');
  var fg = hexRgb(C.fg || '#e4eeec');
  var SIG = {
    graphite: [110, 232, 255],
    ion:      [148, 178, 255],
    amethyst: [244, 152, 236],
    solar:    [255, 118, 84]
  };
  var second = SIG[o.palette] || lerpRgb(accent, fg, 0.45);
  var WARM = [255, 176, 62];
  var HOT = [255, 68, 44];
  var WHITE = [245, 252, 255];
  var accentS = rgbStr(accent), secondS = rgbStr(second), hotS = rgbStr(HOT);

  /* ---------- pre-baked offscreen glow sprites ---------- */
  function makeParticleSprite(rgb, size) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var mid = size * 0.5;
    var grad = g.createRadialGradient(mid, mid, 0, mid, mid, mid);
    grad.addColorStop(0.00, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, rgba(lerpRgb(rgb, WHITE, 0.55), 0.96));
    grad.addColorStop(0.42, rgba(rgb, 0.54));
    grad.addColorStop(0.72, rgba(rgb, 0.14));
    grad.addColorStop(1.00, rgba(rgb, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  function makeHaloSprite(rgb, size) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var mid = size * 0.5;
    var grad = g.createRadialGradient(mid, mid, 0, mid, mid, mid);
    grad.addColorStop(0.00, rgba(lerpRgb(rgb, WHITE, 0.45), 0.48));
    grad.addColorStop(0.24, rgba(rgb, 0.24));
    grad.addColorStop(0.58, rgba(rgb, 0.07));
    grad.addColorStop(1.00, rgba(rgb, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }
  var spAccent  = makeParticleSprite(accent, 32);
  var spSecond  = makeParticleSprite(second, 32);
  var spHot     = makeParticleSprite(HOT, 32);
  var spWarm    = makeParticleSprite(WARM, 32);
  var spWhite   = makeParticleSprite(WHITE, 32);
  var haloNorm  = makeHaloSprite(accent, 128);
  var haloHot   = makeHaloSprite(HOT, 128);

  /* ---------- lifecycle helpers ---------- */
  var cleanups = [];
  var listen = function (t, ev, fn, opt) {
    t.addEventListener(ev, fn, opt);
    cleanups.push(function () { t.removeEventListener(ev, fn, opt); });
  };
  var timers = [];
  var every = function (fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; };
  var qa = function (s) { try { return document.querySelectorAll(s); } catch (e) { return []; } };

  root.setAttribute('data-hx-theme', (cfg && cfg.id) || 'nano');
  root.setAttribute('data-hx-lattice', o.lattice === false ? 'off' : 'on');
  root.setAttribute('data-hx-backdrop', (o.backdrop !== false && animated) ? 'on' : 'off');

  /* ---------- Antigravity renderer selectors ---------- */
  var SEL = {
    sidebar: '[data-testid="left-sidebar"], .bg-sidebar, aside',
    header:  'header, .antigravity-header',
    prompt:  '[data-testid="agent-input-box"], .surface-composer',
    editor:  '[contenteditable="true"], textarea',
    user:    '[data-testid="user-message"]',
    resp:    '[data-testid="agent-response"], [data-testid="turn-cards-container"]',
    stream:  '[data-testid="agent-response"], [data-testid="turn-cards-container"], pre, code',
    code:    'pre, code',
    send:    '[data-testid="send-button"]',
    spinner: '[data-testid="status-loading-spinner"], .animate-spin, [aria-busy="true"]',
    read:    '[data-testid="agent-response"], [data-testid="user-message"], pre, [role="dialog"], [role="menu"], [role="listbox"], [data-testid="artifact-card"], [data-testid="changed-files-card"], [data-testid="agent-input-box"]',
    inter:   'button, a[href], input, textarea, [contenteditable="true"], [role="button"], [role="menuitem"], [role="tab"]',
    chrome:  '[role="dialog"], [role="alertdialog"]',
    card:    '[data-testid="artifact-card"], [data-testid="changed-files-card"], [data-testid="changed-files-card-review"]'
  };

  /* ---------- canvas layer ---------- */
  var canvas = document.createElement('canvas');
  canvas.id = 'hx-fx-canvas';
  canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482898';
  root.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, Q.dpr);
  var W = 0, H = 0, maxR = 0;

  /* ---------- workspace bounds & 2x TEK scale ---------- */
  var workArea = { left: 0, top: 0, right: 1280, bottom: 720, width: 1280, height: 720, cx: 640, cy: 330 };
  var R_BASE = 248; /* ~2x original 128px */

  /* ---------- core & world state ---------- */
  var N = Q.n;
  var core = {
    x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
    s: 1, fit: 1, fitT: 1,
    energy: 0, rotY: 0, rotX: 0.22, rotZ: 0, hot: 0,
    form: 'singularity', formSince: 0, morphKick: 0,
    formCycleIdx: 0, scripted: false
  };

  /* 3D node buffers + material lease ownership */
  var cx3 = new Float32Array(N), cy3 = new Float32Array(N), cz3 = new Float32Array(N);
  var ox = new Float32Array(N), oy = new Float32Array(N), ovx = new Float32Array(N), ovy = new Float32Array(N);
  var leased = new Uint8Array(N);
  var leasedCount = 0;
  var maxLeased = Math.max(12, Math.floor(N * 0.22));
  var px2 = new Float32Array(N), py2 = new Float32Array(N), pz2 = new Float32Array(N);
  var pDepth = new Float32Array(N), pBoost = new Float32Array(N), pVisible = new Uint8Array(N);
  var pRole = new Uint8Array(N); /* 0 = accent outer, 1 = second inner/accented, 2 = bright core */
  var pStagger = new Float32Array(N);

  var gatherK = 0.028, swirl = 0;
  var swarm = [], waves = [], coreWaves = [], flights = [], shards = [], dissolves = [], builds = [], sparks = [];
  var mouse = { x: -9999, y: -9999 };
  var now0 = performance.now();
  var T = { active: now0, typing: -1e9, stream: -1e9, code: -1e9, send: -1e9, build: -1e9 };
  var tools = 0;
  var scene = { kind: null, t0: 0, sx: 0, sy: 0, revealR: 0 };
  var heat = 0, thr = 12, lastClickAt = 0;
  var stats = { blasts: 0, glyphs: 0, flights: 0, assemblies: 0, dissolves: 0, reclaims: 0, forms: 0, waves: 0 };
  var disposed = false, raf = 0, lastT = now0, clock = 0, sceneTimer = 0;

  /* ---------- working-UI embrace & live parallel operational progress ---------- */
  var workStreamOn = o.workStream !== false;
  var workState = {
    hasConversation: false,
    embrace: 0,
    embraceT: 0,
    rect: { left: 260, top: 80, right: 1020, bottom: 640, width: 760, height: 560 },
    targetRect: { left: 260, top: 80, right: 1020, bottom: 640, width: 760, height: 560 },
    lanes: [],
    lastToolLaunch: 0,
    prog: {
      active: false,
      val: 0,
      t0: 0,
      doneAt: 0,
      label: '',
      laneCount: 0,
      peakLanes: 0,
      turnChars: 0,
      completionPulse: 0
    }
  };

  /* ================= precomputed hyper-geometry tables ================= */
  var GOLDEN_ANGLE = PI * (3 - Math.sqrt(5));
  var P = [0, 0, 0];

  /* 1) 4D Tesseract (16 vertices, 32 edges) */
  var TESS_V = [];
  var TESS_E = [];
  (function initTesseract() {
    for (var m = 0; m < 16; m++) {
      TESS_V.push([
        (m & 1) ? 1 : -1,
        (m & 2) ? 1 : -1,
        (m & 4) ? 1 : -1,
        (m & 8) ? 1 : -1
      ]);
    }
    for (var a = 0; a < 16; a++) {
      for (var b = a + 1; b < 16; b++) {
        var diff = a ^ b;
        if (diff && (diff & (diff - 1)) === 0) TESS_E.push([a, b]);
      }
    }
  })();

  /* 2) Dual Interlocking Tetrahedra / Merkaba (8 vertices, 12 edges) */
  var MERK_V = [
    [ 1,  1,  1], [ 1, -1, -1], [-1,  1, -1], [-1, -1,  1],
    [-1, -1, -1], [-1,  1,  1], [ 1, -1,  1], [ 1,  1, -1]
  ];
  var MERK_E = [
    [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3],
    [4, 5], [4, 6], [4, 7], [5, 6], [5, 7], [6, 7]
  ];

  /* 3) Neural Constellation (14 icosahedral + core hubs, 28 pathways) */
  var NEUR_H = [[0, 0, 0]];
  var NEUR_E = [];
  (function initNeural() {
    var phi = (1 + Math.sqrt(5)) * 0.5;
    var raw = [
      [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
      [ 0, -1,  phi], [ 0,  1,  phi], [ 0, -1, -phi], [ 0,  1, -phi],
      [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
    ];
    for (var i = 0; i < raw.length; i++) {
      var l = Math.hypot(raw[i][0], raw[i][1], raw[i][2]) || 1;
      NEUR_H.push([raw[i][0] / l * 0.88, raw[i][1] / l * 0.88, raw[i][2] / l * 0.88]);
    }
    NEUR_H.push([0, 0.35, 0]);
    for (var a = 1; a <= 12; a++) {
      NEUR_E.push([0, a]);
      for (var b = a + 1; b <= 12; b++) {
        var d = Math.hypot(NEUR_H[a][0] - NEUR_H[b][0], NEUR_H[a][1] - NEUR_H[b][1], NEUR_H[a][2] - NEUR_H[b][2]);
        if (d < 1.02 && NEUR_E.length < 36) NEUR_E.push([a, b]);
      }
    }
  })();

  /* ================= 16 Super-Intelligent 3D Forms ================= */
  var IDLE_FORMS = [
    'singularity', 'tesseract', 'gyroscope', 'torus_knot',
    'neural_web', 'metatron', 'quantum_orb', 'mobius',
    'helix', 'prism_matrix', 'galaxy', 'vortex',
    'lotus_core', 'hyper_torus'
  ];

  function shapePoint(name, k, t) {
    var u = k / N, a, b, y, r, d, s, m;
    switch (name) {
      case 'singularity': {
        /* 3-shell Dyson Quantum Core: outer Fibonacci geodesic + inner counter-sphere + orbital ring */
        var nOuter = Math.floor(N * 0.64);
        var nInner = Math.floor(N * 0.84);
        if (k < nOuter) {
          var ku = (k + 0.5) / nOuter;
          y = 1 - 2 * ku;
          var breath = 1.0 + 0.032 * Math.sin(t * 1.5 - y * 3.0);
          r = Math.sqrt(Math.max(0, 1 - y * y)) * breath;
          a = k * GOLDEN_ANGLE;
          P[0] = Math.cos(a) * r; P[1] = y * breath; P[2] = Math.sin(a) * r;
          pRole[k] = 0;
        } else if (k < nInner) {
          var ik = k - nOuter, inN = Math.max(1, nInner - nOuter);
          y = 1 - 2 * (ik + 0.5) / inN;
          var ib = 0.44 + 0.035 * Math.sin(t * 2.4 + y * 2.0);
          r = Math.sqrt(Math.max(0, 1 - y * y)) * ib;
          a = ik * GOLDEN_ANGLE - t * 0.72;
          P[0] = Math.cos(a) * r; P[1] = y * ib; P[2] = Math.sin(a) * r;
          pRole[k] = 1;
        } else {
          var rk = k - nInner, rnN = Math.max(1, N - nInner);
          var ru = rk / rnN;
          a = ru * TAU + t * 0.65;
          var tilt = (rk % 2 === 0) ? 0.36 : -0.36;
          var rr = 0.78 + Math.sin(a * 4 + t * 2) * 0.04;
          var rx = Math.cos(a) * rr, rz = Math.sin(a) * rr;
          P[0] = rx;
          P[1] = rz * Math.sin(tilt);
          P[2] = rz * Math.cos(tilt);
          pRole[k] = 2;
        }
        return P;
      }

      case 'tesseract': {
        /* True 4D Hypercube rotating in XW, ZW, XY planes -> stereographic 3D projection */
        var eIdx = k % TESS_E.length;
        var edge = TESS_E[eIdx];
        var vA = TESS_V[edge[0]], vB = TESS_V[edge[1]];
        var frac = ((Math.floor(k / TESS_E.length) + 0.5) / Math.max(1, Math.ceil(N / TESS_E.length)));
        /* Streaming energy pulse along edges */
        frac = (frac + t * 0.14 * ((eIdx % 2) ? 1 : -1) + 10) % 1;
        var x4 = mixn(vA[0], vB[0], frac) * 0.78;
        var y4 = mixn(vA[1], vB[1], frac) * 0.78;
        var z4 = mixn(vA[2], vB[2], frac) * 0.78;
        var w4 = mixn(vA[3], vB[3], frac) * 0.78;
        /* 4D rotation in XW and ZW */
        var c1 = Math.cos(t * 0.58), s1 = Math.sin(t * 0.58);
        var nx4 = x4 * c1 - w4 * s1;
        var nw4 = x4 * s1 + w4 * c1;
        var c2 = Math.cos(t * 0.37), s2 = Math.sin(t * 0.37);
        var nz4 = z4 * c2 - nw4 * s2;
        var fw4 = z4 * s2 + nw4 * c2;
        var sc4 = 1.48 / Math.max(0.85, 2.55 - fw4);
        P[0] = nx4 * sc4;
        P[1] = y4 * sc4;
        P[2] = nz4 * sc4;
        pRole[k] = fw4 > 0.2 ? 2 : (fw4 < -0.2 ? 1 : 0);
        return P;
      }

      case 'gyroscope': {
        /* 4 nested orthogonal armillary gimbal rings + pulsing singularity core */
        if (u < 0.16) {
          var ku0 = (k + 0.5) / Math.max(1, N * 0.16);
          y = 1 - 2 * ku0;
          var cr = 0.24 + 0.04 * Math.sin(t * 3.0);
          r = Math.sqrt(Math.max(0, 1 - y * y)) * cr;
          a = k * GOLDEN_ANGLE + t * 1.4;
          P[0] = Math.cos(a) * r; P[1] = y * cr; P[2] = Math.sin(a) * r;
          pRole[k] = 2;
          return P;
        }
        var ring = k % 4;
        var ang = hash(k) * TAU + t * (0.45 + ring * 0.22) * (ring % 2 ? -1 : 1);
        var rad = 0.44 + ring * 0.19;
        var thick = (hash(k + 7) - 0.5) * 0.06;
        var bx = Math.cos(ang) * (rad + thick);
        var by = (hash(k + 13) - 0.5) * 0.045;
        var bz = Math.sin(ang) * (rad + thick);
        var tx = t * (0.35 + ring * 0.18) + ring * 0.9;
        var tz = t * (0.28 + ring * 0.12) * (ring % 2 ? 1 : -1) + ring * 1.2;
        var cx1 = Math.cos(tx), sx1 = Math.sin(tx);
        var y1 = by * cx1 - bz * sx1, z1 = by * sx1 + bz * cx1;
        var cz1 = Math.cos(tz), sz1 = Math.sin(tz);
        P[0] = bx * cz1 - y1 * sz1;
        P[1] = bx * sz1 + y1 * cz1;
        P[2] = z1;
        pRole[k] = ring === 3 ? 0 : (ring % 2);
        return P;
      }

      case 'torus_knot': {
        /* (3, 5) Braided Quantum Torus Knot with continuous particle flow */
        var pK = 3, qK = 5;
        var th = u * TAU + t * 0.26;
        var rrK = 0.58 + 0.28 * Math.cos(qK * th);
        var cxK = rrK * Math.cos(pK * th);
        var cyK = rrK * Math.sin(pK * th);
        var czK = 0.28 * Math.sin(qK * th);
        var subA = k * 2.39996 + t * 1.8;
        var tube = 0.065 + 0.025 * Math.sin(th * 6 + t * 2);
        P[0] = cxK + Math.cos(subA) * tube;
        P[1] = czK * 1.35 + Math.sin(subA) * tube;
        P[2] = cyK + Math.sin(subA + th) * tube;
        pRole[k] = (k % 5 === 0) ? 2 : (k % 2);
        return P;
      }

      case 'neural_web': {
        /* 3D Synaptic Constellation: 14 glowing neural hubs + live pulse packets along pathways */
        var hubN = Math.floor(N * 0.34);
        if (k < hubN) {
          var hIdx = k % NEUR_H.length;
          var hb = NEUR_H[hIdx];
          var pulse = 1 + 0.08 * Math.sin(t * 2.2 + hIdx * 0.9);
          var ha = hash(k * 3) * TAU, hy = hash(k * 5) * 2 - 1;
          var hr = Math.sqrt(Math.max(0, 1 - hy * hy)) * (hIdx === 0 ? 0.16 : 0.095);
          P[0] = hb[0] * pulse + Math.cos(ha) * hr;
          P[1] = hb[1] * pulse + hy * (hIdx === 0 ? 0.16 : 0.095);
          P[2] = hb[2] * pulse + Math.sin(ha) * hr;
          pRole[k] = hIdx === 0 ? 2 : 1;
          return P;
        }
        var peIdx = (k - hubN) % NEUR_E.length;
        var pe = NEUR_E[peIdx];
        var hA = NEUR_H[pe[0]], hB = NEUR_H[pe[1]];
        var pf = (hash(k + 11) + t * (0.28 + (peIdx % 4) * 0.08)) % 1;
        var arch = Math.sin(pf * PI) * 0.08;
        P[0] = mixn(hA[0], hB[0], pf);
        P[1] = mixn(hA[1], hB[1], pf) + arch;
        P[2] = mixn(hA[2], hB[2], pf);
        pRole[k] = pf > 0.42 && pf < 0.58 ? 2 : 0;
        return P;
      }

      case 'metatron': {
        /* Dual Counter-Rotating Merkaba (Stellated Octahedron) + Halo Ring */
        var edgeN = Math.floor(N * 0.78);
        if (k < edgeN) {
          var meIdx = k % MERK_E.length;
          var me = MERK_E[meIdx];
          var mvA = MERK_V[me[0]], mvB = MERK_V[me[1]];
          var mf = ((Math.floor(k / MERK_E.length) + 0.5) / Math.max(1, Math.ceil(edgeN / MERK_E.length)));
          mf = (mf + t * 0.12 * (meIdx < 6 ? 1 : -1) + 10) % 1;
          var mx = mixn(mvA[0], mvB[0], mf) * 0.62;
          var my = mixn(mvA[1], mvB[1], mf) * 0.62;
          var mz = mixn(mvA[2], mvB[2], mf) * 0.62;
          var spin = t * (meIdx < 6 ? 0.35 : -0.35);
          var cs = Math.cos(spin), sn = Math.sin(spin);
          P[0] = mx * cs - mz * sn;
          P[1] = my;
          P[2] = mx * sn + mz * cs;
          pRole[k] = meIdx < 6 ? 0 : 1;
          return P;
        }
        var hu = (k - edgeN) / Math.max(1, N - edgeN);
        a = hu * TAU - t * 0.5;
        P[0] = Math.cos(a) * 0.98;
        P[1] = Math.sin(a * 3 + t * 1.4) * 0.08;
        P[2] = Math.sin(a) * 0.98;
        pRole[k] = 2;
        return P;
      }

      case 'quantum_orb': {
        /* 3D Spherical Harmonic Wavefunction Lobes */
        var kuQ = (k + 0.5) / N;
        var phiQ = Math.acos(1 - 2 * kuQ);
        var thQ = k * GOLDEN_ANGLE + t * 0.35;
        var lMod = Math.abs(Math.cos(3 * phiQ + t * 0.65) * Math.sin(2 * thQ - t * 0.45));
        var rQ = 0.28 + 0.78 * Math.pow(lMod, 0.55);
        P[0] = rQ * Math.sin(phiQ) * Math.cos(thQ);
        P[1] = rQ * Math.cos(phiQ);
        P[2] = rQ * Math.sin(phiQ) * Math.sin(thQ);
        pRole[k] = rQ > 0.82 ? 2 : (rQ > 0.55 ? 0 : 1);
        return P;
      }

      case 'mobius': {
        /* Infinite Twisted Möbius Manifold */
        var mu = (u * TAU + t * 0.24) % TAU;
        var mv = ((k % 13) / 12 - 0.5) * 0.56;
        var halfU = mu * 0.5;
        var rm = 0.72 + mv * Math.cos(halfU);
        P[0] = rm * Math.cos(mu);
        P[1] = mv * Math.sin(halfU) * 1.45;
        P[2] = rm * Math.sin(mu);
        pRole[k] = Math.abs(mv) > 0.22 ? 1 : 0;
        return P;
      }

      case 'helix': {
        /* Quantum Double Helix + Animated Base-Pair Bridges */
        s = k % 2;
        y = u * 1.92 - 0.96;
        a = y * 3.4 * PI + t * 1.25 + s * PI;
        r = 0.56;
        if (k % 9 < 2) {
          m = (hash(k) + t * 0.35) % 1;
          r *= (1 - 2 * m);
          pRole[k] = 2;
        } else {
          pRole[k] = s;
        }
        P[0] = Math.cos(a) * r;
        P[1] = y;
        P[2] = Math.sin(a) * r;
        return P;
      }

      case 'prism_matrix': {
        /* Levitating Octahedral Crystal Monolith + Orbiting Detached Shards */
        if (u < 0.68) {
          var vU = hash(k * 7) * 2 - 1;
          var ay = Math.abs(vU);
          var ringR = (1 - ay) * 0.72;
          var side = k % 4;
          var fS = hash(k * 11);
          var a1 = side * PI * 0.5 + PI * 0.25;
          var a2 = (side + 1) * PI * 0.5 + PI * 0.25;
          var pulseP = 1 + 0.04 * Math.sin(t * 2.0 + ay * 4);
          P[0] = mixn(Math.cos(a1), Math.cos(a2), fS) * ringR * pulseP;
          P[1] = vU * 0.98 * pulseP;
          P[2] = mixn(Math.sin(a1), Math.sin(a2), fS) * ringR * pulseP;
          pRole[k] = ay < 0.14 ? 2 : 0;
          return P;
        }
        var shIdx = k % 6;
        var sa = (shIdx / 6) * TAU + t * 0.52;
        var shR = 0.86 + 0.08 * Math.sin(t * 1.8 + shIdx);
        var loc = (hash(k + 19) - 0.5) * 0.14;
        P[0] = Math.cos(sa) * shR + loc;
        P[1] = Math.sin(t * 1.5 + shIdx * 1.3) * 0.36 + (hash(k + 23) - 0.5) * 0.18;
        P[2] = Math.sin(sa) * shR + (hash(k + 29) - 0.5) * 0.14;
        pRole[k] = 1;
        return P;
      }

      case 'galaxy': {
        /* 3-Arm Logarithmic Spiral Singularity + Relativistic Polar Jets */
        if (u < 0.14) {
          var ju = (k / Math.max(1, N * 0.14));
          var dirJ = (k % 2) ? 1 : -1;
          var jy = dirJ * (0.08 + ((ju + t * 0.45) % 1) * 0.92);
          var jr = 0.03 + Math.abs(jy) * 0.07;
          var ja = k * 2.1 + t * 3.0;
          P[0] = Math.cos(ja) * jr; P[1] = jy; P[2] = Math.sin(ja) * jr;
          pRole[k] = 2;
          return P;
        }
        var arm = k % 3;
        var distG = Math.pow(hash(k + 3), 0.72) * 0.98;
        var angG = (arm / 3) * TAU + distG * 4.4 - t * (0.55 + (1 - distG) * 0.45) + (hash(k + 7) - 0.5) * 0.36;
        P[0] = Math.cos(angG) * distG;
        P[1] = (hash(k + 11) - 0.5) * (0.24 * Math.exp(-distG * 2.2) + 0.04);
        P[2] = Math.sin(angG) * distG;
        pRole[k] = distG < 0.24 ? 2 : (arm === 0 ? 0 : 1);
        return P;
      }

      case 'vortex': {
        /* Einstein-Rosen Quantum Wormhole */
        y = u * 2 - 1;
        var throat = 0.18 + 0.82 * (y * y);
        a = y * 9.5 + t * 2.6 + (k % 5) * (TAU / 5);
        P[0] = Math.cos(a) * throat;
        P[1] = y * 0.94;
        P[2] = Math.sin(a) * throat;
        pRole[k] = Math.abs(y) < 0.22 ? 2 : (k % 2);
        return P;
      }

      case 'lotus_core': {
        /* Geometric Cyber-Mandala / Blooming Phyllotaxis */
        var bloom = 0.55 + 0.45 * Math.sin(t * 0.85);
        var tier = k % 3;
        a = k * GOLDEN_ANGLE + t * 0.18 * (tier === 1 ? -1 : 1);
        var rL = Math.sqrt(u) * 0.96;
        var petal = 0.5 + 0.5 * Math.cos(6 * a + tier * 0.7);
        var rrL = rL * (0.68 + 0.36 * petal);
        P[0] = Math.cos(a) * rrL;
        P[1] = -0.35 + Math.pow(rL, 1.35) * (0.55 + 0.45 * (1 - bloom)) - petal * 0.16 * bloom;
        P[2] = Math.sin(a) * rrL;
        pRole[k] = rL < 0.22 ? 2 : (tier === 0 ? 0 : 1);
        return P;
      }

      case 'hyper_torus': {
        /* Fibonacci Harmonic Torus with Traveling Helical Waves */
        a = k * GOLDEN_ANGLE + t * 0.48;
        b = k * 3.8832 + t * 1.15;
        var waveT = 0.05 * Math.sin(a * 4 - t * 2.4);
        r = 0.68 + (0.28 + waveT) * Math.cos(b);
        P[0] = r * Math.cos(a);
        P[1] = (0.28 + waveT) * Math.sin(b) * 1.15;
        P[2] = r * Math.sin(a);
        pRole[k] = Math.sin(b) > 0.6 ? 1 : 0;
        return P;
      }

      case 'shield': {
        /* Curved Hexagonal Aegis Manifold */
        var seg = Math.floor(u * 6);
        var fracS = (u * 6) % 1;
        b = (seg / 6) * TAU + PI / 6;
        var b2 = ((seg + 1) / 6) * TAU + PI / 6;
        var ringS = k % 4;
        if (ringS === 0) {
          d = 0.98;
          P[0] = mixn(Math.cos(b), Math.cos(b2), fracS) * d;
          P[1] = mixn(Math.sin(b), Math.sin(b2), fracS) * d;
        } else if (ringS === 1) {
          d = 0.66;
          P[0] = mixn(Math.cos(b), Math.cos(b2), fracS) * d;
          P[1] = mixn(Math.sin(b), Math.sin(b2), fracS) * d;
        } else if (ringS === 2) {
          d = 0.34;
          P[0] = mixn(Math.cos(b), Math.cos(b2), fracS) * d;
          P[1] = mixn(Math.sin(b), Math.sin(b2), fracS) * d;
        } else {
          d = 0.28 + fracS * 0.70;
          P[0] = Math.cos(b) * d;
          P[1] = Math.sin(b) * d;
        }
        var rad2 = P[0] * P[0] + P[1] * P[1];
        P[2] = (0.34 - rad2 * 0.36) + Math.sin(t * 2.4 + u * 12) * 0.025;
        pRole[k] = ringS === 2 ? 2 : (ringS === 1 ? 1 : 0);
        return P;
      }

      case 'dataflow': {
        /* 3D Parallel Tensor Computation Bus */
        var lane = k % 9;
        var fl = (hash(k) + t * (0.24 + (lane % 3) * 0.11)) % 1;
        P[0] = fl * 2.0 - 1.0;
        P[1] = (lane / 8) * 1.62 - 0.81 + Math.sin(fl * 8 + t * 2.4 + lane) * 0.055 * (lane % 2 ? 1 : -1);
        P[2] = Math.cos(fl * 4 + lane) * 0.24;
        if (k % 11 === 0) {
          P[0] = -0.8 + (k % 5) * 0.4;
          P[1] = Math.sin(t * 1.6 + k) * 0.82;
          P[2] = (hash(k + 3) - 0.5) * 0.24;
          pRole[k] = 2;
        } else {
          pRole[k] = lane % 2;
        }
        return P;
      }
    }
    P[0] = P[1] = P[2] = 0;
    return P;
  }

  /* Initialize 3D node positions */
  var outerCount = Math.floor(N * 0.80);
  for (var i0 = 0; i0 < N; i0++) {
    var p0 = shapePoint('singularity', i0, 0);
    cx3[i0] = p0[0]; cy3[i0] = p0[1]; cz3[i0] = p0[2];
    pStagger[i0] = hash(i0 * 17.31);
  }

  /* ================= material leasing (real core ownership) ================= */
  function leaseNode() {
    if (leasedCount >= maxLeased) return -1;
    var start = (Math.random() * outerCount) | 0;
    for (var s = 0; s < outerCount; s++) {
      var idx = (start + s) % outerCount;
      if (!leased[idx]) {
        leased[idx] = 1;
        leasedCount++;
        return idx;
      }
    }
    return -1;
  }
  function releaseNode(idx) {
    if (idx >= 0 && idx < N && leased[idx]) {
      leased[idx] = 0;
      leasedCount = Math.max(0, leasedCount - 1);
    }
  }

  /* ================= workspace measurement & hero suppression ================= */
  var hit = null;
  var vis = function (r) { return r && r.width > 10 && r.height > 10 && r.bottom > 0 && r.right > 0 && r.top < H && r.left < W; };
  var isSelfOrModal = function (el) {
    return !el || el === hit || el === canvas || (el.closest && !!el.closest('#hx-nano-core-hit, .hx-root'));
  };

  function measureWorkArea() {
    var sideLeft = 0, topBar = 0;
    var sideEls = qa(SEL.sidebar);
    for (var i = 0; i < sideEls.length; i++) {
      var sr = sideEls[i].getBoundingClientRect();
      if (sr.width > 60 && sr.width < W * 0.48 && sr.height > H * 0.4 && sr.left < 80) {
        sideLeft = Math.max(sideLeft, sr.right);
      }
    }
    var headEls = qa(SEL.header);
    for (var j = 0; j < headEls.length; j++) {
      var hr = headEls[j].getBoundingClientRect();
      if (hr.height > 20 && hr.height < 120 && hr.top < 30 && hr.width > W * 0.35) {
        topBar = Math.max(topBar, hr.bottom);
      }
    }
    var w = Math.max(320, W - sideLeft);
    var h = Math.max(260, H - topBar);
    workArea.left = sideLeft;
    workArea.top = topBar;
    workArea.right = W;
    workArea.bottom = H;
    workArea.width = w;
    workArea.height = h;
    workArea.cx = sideLeft + w * 0.5;
    workArea.cy = topBar + h * 0.455;
    /* 2x scale compared to previous 128px, responsive to workspace dimensions */
    R_BASE = clamp(Math.min(w, h) * 0.275, 175, 260);
  }

  /* Reversible suppression of empty-state AGY watermark logo & greeting text */
  var heroHidden = new Set();
  var GREETING_RE = /(good to see you|what'?s next|how can i help|welcome back|ready when you are|what are we building|what'?s on your mind|xin chào|bắt đầu|good (morning|afternoon|evening)|let'?s build)/i;
  var HERO_EXCLUDE = 'header, aside, [data-testid="left-sidebar"], .bg-sidebar, [data-testid="agent-input-box"], .surface-composer, [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], button, a, input, textarea, [contenteditable="true"], #hx-nano-core-hit, .hx-root';

  function releaseHeroSuppress() {
    if (!heroHidden.size) return;
    heroHidden.forEach(function (el) {
      try { el.removeAttribute('data-hx-nano-hero-hidden'); } catch (e) {}
    });
    heroHidden.clear();
  }

  function hideHeroEl(el) {
    if (!el || !el.setAttribute || heroHidden.has(el)) return;
    if (el.closest && el.closest(HERO_EXCLUDE)) return;
    el.setAttribute('data-hx-nano-hero-hidden', '1');
    heroHidden.add(el);
  }

  function scanHeroSuppress() {
    if (disposed || !on('tek')) { releaseHeroSuppress(); return; }
    if (workState.hasConversation) {
      releaseHeroSuppress();
      return;
    }
    var minX = workArea.left + 16, maxX = workArea.right - 16;
    var minY = workArea.top + 24, maxY = workArea.bottom - 105;

    /* 1. Locate empty-state greeting text in central workspace */
    var candidates = qa('h1, h2, h3, h4, p, span, div');
    for (var i = 0; i < candidates.length && i < 600; i++) {
      var el = candidates[i];
      if (heroHidden.has(el)) continue;
      if (el.closest && el.closest(HERO_EXCLUDE)) continue;
      if (el.children && el.children.length > 2) continue;
      var txt = (el.textContent || '').trim();
      if (txt.length < 4 || txt.length > 96) continue;
      if (!GREETING_RE.test(txt)) continue;
      var r = el.getBoundingClientRect();
      if (!vis(r)) continue;
      if (r.left < minX || r.right > maxX || r.top < minY || r.bottom > maxY) continue;
      hideHeroEl(el);
      /* Also suppress any sibling AGY logo SVG inside the same hero container */
      var par = el.parentElement;
      for (var up = 0; up < 2 && par && par !== document.body; up++) {
        var svgs = par.querySelectorAll('svg, img');
        for (var si = 0; si < svgs.length; si++) {
          var sr = svgs[si].getBoundingClientRect();
          if (sr.width >= 20 && sr.height >= 20 && sr.width <= 300 && sr.height <= 300 && !svgs[si].closest(HERO_EXCLUDE)) {
            hideHeroEl(svgs[si]);
          }
        }
        par = par.parentElement;
      }
    }

    /* 2. Locate standalone centered AGY watermark SVG/IMG in empty workspace */
    var marks = qa('svg, img');
    for (var m = 0; m < marks.length && m < 160; m++) {
      var mk = marks[m];
      if (heroHidden.has(mk)) continue;
      if (mk.closest && mk.closest(HERO_EXCLUDE)) continue;
      var mr = mk.getBoundingClientRect();
      if (mr.width < 26 || mr.height < 26 || mr.width > 280 || mr.height > 280) continue;
      if (mr.left < minX || mr.right > maxX || mr.top < minY || mr.bottom > maxY) continue;
      var mcx = mr.left + mr.width * 0.5;
      if (Math.abs(mcx - workArea.cx) < Math.max(200, workArea.width * 0.22)) {
        hideHeroEl(mk);
      }
    }

    /* Clean disconnected references */
    heroHidden.forEach(function (el) {
      if (!el.isConnected) heroHidden.delete(el);
    });
  }

  /* ================= rounded-rectangle perimeter math (TEK Embrace) ================= */
  function perimeterPoint(rect, u, rad, offset, out) {
    u = ((u % 1) + 1) % 1;
    var left = rect.left - offset;
    var top = rect.top - offset;
    var w = Math.max(40, rect.width + offset * 2);
    var h = Math.max(40, rect.height + offset * 2);
    var r = Math.min(rad + Math.max(0, offset * 0.5), w * 0.45, h * 0.45);
    var sw = Math.max(0, w - 2 * r);
    var sh = Math.max(0, h - 2 * r);
    var arc = 0.5 * PI * r;
    var perim = 2 * sw + 2 * sh + 4 * arc;
    var d = u * perim;

    if (d < sw) { out[0] = left + r + d; out[1] = top; return out; }
    d -= sw;
    if (d < arc) {
      var a1 = -PI * 0.5 + (d / (arc || 1)) * PI * 0.5;
      out[0] = left + w - r + Math.cos(a1) * r;
      out[1] = top + r + Math.sin(a1) * r;
      return out;
    }
    d -= arc;
    if (d < sh) { out[0] = left + w; out[1] = top + r + d; return out; }
    d -= sh;
    if (d < arc) {
      var a2 = (d / (arc || 1)) * PI * 0.5;
      out[0] = left + w - r + Math.cos(a2) * r;
      out[1] = top + h - r + Math.sin(a2) * r;
      return out;
    }
    d -= arc;
    if (d < sw) { out[0] = left + w - r - d; out[1] = top + h; return out; }
    d -= sw;
    if (d < arc) {
      var a3 = PI * 0.5 + (d / (arc || 1)) * PI * 0.5;
      out[0] = left + r + Math.cos(a3) * r;
      out[1] = top + h - r + Math.sin(a3) * r;
      return out;
    }
    d -= arc;
    if (d < sh) { out[0] = left; out[1] = top + h - r - d; return out; }
    d -= sh;
    var a4 = PI + (d / (arc || 1)) * PI * 0.5;
    out[0] = left + r + Math.cos(a4) * r;
    out[1] = top + r + Math.sin(a4) * r;
    return out;
  }

  function nearestPerimeterPoint(rect, tx, ty) {
    var cxR = clamp(tx, rect.left, rect.right);
    var cyR = clamp(ty, rect.top, rect.bottom);
    var dL = Math.abs(cxR - rect.left), dR = Math.abs(rect.right - cxR);
    var dT = Math.abs(cyR - rect.top), dB = Math.abs(rect.bottom - cyR);
    var m = Math.min(dL, dR, dT, dB);
    if (m === dL) return [rect.left, cyR];
    if (m === dR) return [rect.right, cyR];
    if (m === dT) return [cxR, rect.top];
    return [cxR, rect.bottom];
  }

  function traceRoundRect(x, y, w, h, r) {
    r = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ================= real-time working UI & operational state scanner ================= */
  function scanWorkState(now) {
    measureWorkArea();

    var userEls = qa(SEL.user);
    var respEls = qa(SEL.resp);
    var cardEls = qa(SEL.card);
    var hasConv = userEls.length > 0 || respEls.length > 0 || cardEls.length > 0;
    workState.hasConversation = hasConv;

    /* Collect real active operational lanes (zero fake/demo signals) */
    var lanes = [];
    var isSending = (now - T.send) < 2400;
    var isStreaming = (now - T.stream) < 1650;
    var isCoding = (now - T.code) < 1650;
    var isBuilding = now < T.build || builds.length > 0;

    if (isSending) lanes.push({ id: 'dispatch', label: 'DISPATCH', color: 0, speed: 0.17, rect: null });
    if (isStreaming) lanes.push({ id: 'stream', label: 'STREAMING', color: 0, speed: 0.14, rect: null });
    if (isCoding) lanes.push({ id: 'code', label: 'CODING', color: 1, speed: 0.16, rect: null });
    if (isBuilding) {
      var bSum = 0;
      for (var bi = 0; bi < builds.length; bi++) bSum += builds[bi].progress;
      var bProg = builds.length ? (bSum / builds.length) : 0.5;
      lanes.push({ id: 'build', label: 'BUILDING', color: 1, speed: 0.13, progress: bProg, rect: null });
    }

    var spinEls = qa(SEL.spinner);
    var activeSpinners = 0;
    for (var si = 0; si < spinEls.length && activeSpinners < 4; si++) {
      var spEl = spinEls[si];
      if (isSelfOrModal(spEl)) continue;
      if (spEl.closest && spEl.closest(SEL.sidebar)) continue;
      var sr = spEl.getBoundingClientRect();
      if (!vis(sr) || sr.right < workArea.left) continue;
      activeSpinners++;
      lanes.push({ id: 'exec-' + activeSpinners, label: 'EXEC', color: activeSpinners % 2, speed: 0.13 + activeSpinners * 0.02, rect: sr });
    }
    tools = activeSpinners;
    workState.lanes = lanes;

    var isActiveOp = lanes.length > 0;
    var shouldEmbrace = workStreamOn && on('tek') && !scene.kind && (hasConv || isActiveOp);
    workState.embraceT = shouldEmbrace ? 1 : 0;

    /* Measure actual bounding frame of the working data UI */
    if (shouldEmbrace) {
      var minL = 1e9, minT = 1e9, maxR2 = -1e9, maxB = -1e9, found = 0;
      var groups = [userEls, respEls, cardEls];
      for (var g = 0; g < groups.length; g++) {
        var list = groups[g];
        for (var k = 0; k < list.length; k++) {
          var el = list[k];
          if (isSelfOrModal(el)) continue;
          var r = el.getBoundingClientRect();
          if (r.width < 20 || r.height < 12) continue;
          if (r.bottom < workArea.top || r.top > workArea.bottom || r.right < workArea.left) continue;
          minL = Math.min(minL, r.left);
          minT = Math.min(minT, r.top);
          maxR2 = Math.max(maxR2, r.right);
          maxB = Math.max(maxB, r.bottom);
          found++;
        }
      }
      /* Include visible composer at bottom of working column so TEK wraps the whole working unit */
      var pEls = qa(SEL.prompt);
      for (var pi = 0; pi < pEls.length; pi++) {
        if (pEls[pi].getAttribute('data-hx-nano-prompt') === 'hidden') continue;
        var pr = pEls[pi].getBoundingClientRect();
        if (vis(pr) && pr.left >= workArea.left - 8) {
          minL = Math.min(minL, pr.left);
          minT = Math.min(minT, pr.top);
          maxR2 = Math.max(maxR2, pr.right);
          maxB = Math.max(maxB, pr.bottom);
          found++;
        }
      }

      var padX = 16, padY = 14;
      var wMinL = workArea.left + 14;
      var wMinT = workArea.top + 12;
      var wMaxR = workArea.right - 14;
      var wMaxB = workArea.bottom - 14;

      if (found > 0 && (maxR2 - minL) > 160 && (maxB - minT) > 60) {
        var tl = clamp(minL - padX, wMinL, wMaxR - 240);
        var tt = clamp(minT - padY, wMinT, wMaxB - 120);
        var tr = clamp(maxR2 + padX, tl + 240, wMaxR);
        var tb = clamp(maxB + padY, tt + 120, wMaxB);
        workState.targetRect.left = tl;
        workState.targetRect.top = tt;
        workState.targetRect.right = tr;
        workState.targetRect.bottom = tb;
        workState.targetRect.width = tr - tl;
        workState.targetRect.height = tb - tt;
      } else {
        var fw = Math.min(860, workArea.width - 48);
        var fl0 = workArea.cx - fw * 0.5;
        workState.targetRect.left = fl0;
        workState.targetRect.top = wMinT + 6;
        workState.targetRect.right = fl0 + fw;
        workState.targetRect.bottom = wMaxB - 6;
        workState.targetRect.width = fw;
        workState.targetRect.height = (wMaxB - 6) - (wMinT + 6);
      }
    }

    /* Update real operational progress state */
    var pg = workState.prog;
    if (isActiveOp) {
      if (!pg.active) {
        pg.active = true;
        pg.t0 = now;
        pg.val = 0.06;
        pg.doneAt = 0;
        pg.peakLanes = lanes.length;
        pg.turnChars = 0;
        pg.completionPulse = 0;
      }
      pg.laneCount = lanes.length;
      pg.peakLanes = Math.max(pg.peakLanes, lanes.length);
      if (isBuilding && builds.length > 0) {
        var bs = 0;
        for (var b2 = 0; b2 < builds.length; b2++) bs += builds[b2].progress;
        pg.label = 'BUILDING ' + Math.round((bs / builds.length) * 100) + '%';
      } else if (activeSpinners >= 2) {
        pg.label = 'PARALLEL EXEC ×' + activeSpinners;
      } else if (isCoding) {
        pg.label = 'SYNTHESIZING CODE';
      } else if (isStreaming) {
        pg.label = 'STREAMING';
      } else if (activeSpinners === 1) {
        pg.label = 'PROCESSING';
      } else {
        pg.label = 'DISPATCHING';
      }
    } else if (pg.active) {
      pg.active = false;
      pg.doneAt = now;
      pg.label = 'SYNCED';
      pg.completionPulse = 1;
      if (workState.embrace > 0.3) {
        core.energy = Math.min(1.6, core.energy + 0.45);
      }
    }

    /* Keep TEK centered cleanly in main workspace when not embracing */
    if (!scene.kind) {
      core.tx = workArea.cx;
      core.ty = workArea.cy;
      core.fitT = 1;
    }

    scanHeroSuppress();
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight; maxR = Math.hypot(W, H);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureWorkArea();
    core.tx = workArea.cx;
    core.ty = workArea.cy;
    if (!scene.kind && !core.x) { core.x = core.tx; core.y = core.ty; }
    swarm = [];
    var n = (on('swarm') && animated) ? Math.min(Q.swarm, Math.round(W * H * 0.000075)) : 0;
    for (var i = 0; i < n; i++) {
      var z = [0.38, 0.68, 1.0][i % 3];
      swarm.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.24 * z, vy: (Math.random() - 0.5) * 0.24 * z,
        r: (0.7 + Math.random() * 1.15) * z, z: z,
        ph: Math.random() * TAU
      });
    }
    scanWorkState(performance.now());
  }

  function isTekBlockedByModal() {
    if (workState.embrace > 0.35) return true; /* Never intercept clicks over working UI */
    if (document.querySelector('.hx-root.hx-open')) return true;
    var overlays = qa('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]');
    if (!overlays.length) return false;
    var half = R_BASE * 0.55 * core.fit;
    var x0 = core.x - half, x1 = core.x + half, y0 = core.y - half, y1 = core.y + half, tot = 0;
    for (var i = 0; i < overlays.length && i < 24; i++) {
      if (isSelfOrModal(overlays[i])) continue;
      var r = overlays[i].getBoundingClientRect();
      if (!vis(r)) continue;
      var w = Math.min(x1, r.right) - Math.max(x0, r.left);
      var h = Math.min(y1, r.bottom) - Math.max(y0, r.top);
      if (w > 0 && h > 0) tot += w * h;
    }
    return tot / (4 * half * half) > 0.28;
  }

  function stepCore(dt) {
    if (scene.kind || core.scripted) return;
    var k = 2.6, c = 2 * Math.sqrt(k);
    core.vx += ((core.tx - core.x) * k - core.vx * c) * dt;
    core.vy += ((core.ty - core.y) * k - core.vy * c) * dt;
    var sp = Math.hypot(core.vx, core.vy);
    if (sp > 260) { core.vx = (core.vx / sp) * 260; core.vy = (core.vy / sp) * 260; }
    core.x += core.vx * dt;
    core.y += core.vy * dt;
    core.fit += (core.fitT - core.fit) * Math.min(1, dt * 1.8);

    /* Smoothly blend embrace state & bounding frame */
    var eRate = workState.embraceT > workState.embrace ? 2.8 : 2.1;
    workState.embrace += (workState.embraceT - workState.embrace) * Math.min(1, dt * eRate);
    if (Math.abs(workState.embrace - workState.embraceT) < 0.002) workState.embrace = workState.embraceT;

    var rLerp = Math.min(1, dt * 6.5);
    var cur = workState.rect, tgt = workState.targetRect;
    cur.left += (tgt.left - cur.left) * rLerp;
    cur.top += (tgt.top - cur.top) * rLerp;
    cur.right += (tgt.right - cur.right) * rLerp;
    cur.bottom += (tgt.bottom - cur.bottom) * rLerp;
    cur.width = cur.right - cur.left;
    cur.height = cur.bottom - cur.top;

    /* Advance real operational progress smoothly */
    var pg = workState.prog;
    if (pg.active) {
      if (builds.length > 0) {
        var bSum = 0;
        for (var i = 0; i < builds.length; i++) bSum += builds[i].progress;
        var targetB = clamp(bSum / builds.length, 0.08, 0.99);
        pg.val += (targetB - pg.val) * Math.min(1, dt * 6);
      } else {
        /* Asymptotic progress driven by real active duration & throughput */
        var cap = 0.92;
        var pace = 0.045 + Math.min(0.12, workState.lanes.length * 0.025);
        pg.val += (cap - pg.val) * Math.min(1, dt * pace);
      }
    } else if (pg.doneAt > 0) {
      pg.val += (1 - pg.val) * Math.min(1, dt * 9);
      pg.completionPulse = Math.max(0, pg.completionPulse - dt * 0.85);
    }
  }

  var hitLast = '', hitCheckAt = 0;
  function syncHit(now) {
    if (!hit) return;
    if (now && now - hitCheckAt > 200) {
      hitCheckAt = now;
      hit._clear = !isTekBlockedByModal();
    }
    var d = Math.round(R_BASE * 1.58 * core.s * core.fit);
    var hideHit = !!scene.kind || workState.embrace > 0.35;
    var key = (core.x | 0) + ',' + (core.y | 0) + ',' + d + (hideHit ? 'H' : '') + (hit._clear === false ? 'N' : '');
    if (key === hitLast) return;
    hitLast = key;
    hit.style.width = hit.style.height = d + 'px';
    hit.style.left = (core.x - d / 2) + 'px';
    hit.style.top = (core.y - d / 2) + 'px';
    hit.style.display = hideHit ? 'none' : 'block';
    hit.style.pointerEvents = (hideHit || hit._clear === false) ? 'none' : 'auto';
  }

  if (on('tek')) {
    hit = document.createElement('div');
    hit.id = 'hx-nano-core-hit';
    hit.setAttribute('role', 'button');
    hit.setAttribute('tabindex', '0');
    hit.setAttribute('aria-label', 'Nano TEK: nhấp để biến hóa & tạo sóng 3D, nhấp đúp hoặc Enter để bật/tắt ô nhập');
    hit.style.cssText = 'position:fixed;z-index:2147482900;border-radius:50%;cursor:pointer;touch-action:none;outline:none';
    hit._clear = true;
    root.appendChild(hit);
  }

  /* ================= 3D geodesic surface waves on TEK ================= */
  function triggerCoreWave(clientX, clientY, strong) {
    var R = R_BASE * core.s * core.fit;
    var nx = clamp((clientX - core.x) / (R || 1), -0.98, 0.98);
    var ny = clamp((clientY - core.y) / (R || 1), -0.98, 0.98);
    var nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny));
    var cy = Math.cos(-core.rotY), sy = Math.sin(-core.rotY);
    var cx = Math.cos(-core.rotX), sx = Math.sin(-core.rotX);
    var y1 = ny * cx - nz * sx;
    var z1 = ny * sx + nz * cx;
    var lx = nx * cy + z1 * sy;
    var lz = -nx * sy + z1 * cy;
    var len = Math.hypot(lx, y1, lz) || 1;
    coreWaves.push({
      dx: lx / len, dy: y1 / len, dz: lz / len,
      angle: 0, speed: strong ? 3.5 : 2.9,
      amp: strong ? 0.34 : 0.22, life: 1
    });
    if (coreWaves.length > 6) coreWaves.shift();
    stats.waves++;
  }

  function setForm(nextForm, now) {
    if (!nextForm || nextForm === core.form) return;
    core.form = nextForm;
    core.formSince = now;
    core.morphKick = 1.0;
    stats.forms++;
    /* Trigger a crisp pole-to-pole geodesic reconfiguration pulse */
    coreWaves.push({
      dx: 0, dy: -1, dz: 0,
      angle: 0, speed: 3.1, amp: 0.24, life: 1
    });
    if (coreWaves.length > 6) coreWaves.shift();
  }

  /* ================= scenes (intro + overload) ================= */
  function setReveal(r, x, y) {
    scene.revealR = r;
    root.style.setProperty('--hx-reveal', r.toFixed(1) + 'px');
    root.style.setProperty('--hx-sx', x.toFixed(1) + 'px');
    root.style.setProperty('--hx-sy', y.toFixed(1) + 'px');
  }

  function endScene() {
    scene.kind = null;
    scene.revealR = 0;
    clearTimeout(sceneTimer);
    root.removeAttribute('data-hx-scene');
    root.style.removeProperty('--hx-reveal');
    root.style.removeProperty('--hx-sx');
    root.style.removeProperty('--hx-sy');
    gatherK = 0.028; swirl = 0; core.s = 1; core.scripted = false;
    for (var i = 0; i < N; i++) { ovx[i] *= 0.25; ovy[i] *= 0.25; }
    scanWorkState(performance.now());
    if (core.x === 0) { core.x = core.tx; core.y = core.ty; }
    hitLast = ''; syncHit();
  }

  function startScene(kind) {
    scene.kind = kind;
    scene.t0 = performance.now();
    scene.revealR = 0;
    core.scripted = true;
    workState.embrace = 0;
    workState.embraceT = 0;
    root.setAttribute('data-hx-scene', kind);
    clearTimeout(sceneTimer);
    sceneTimer = setTimeout(endScene, 13500);
    hitLast = ''; syncHit();
  }

  function scatter(power, whole) {
    for (var i = 0; i < N; i++) {
      var a = Math.random() * TAU;
      if (whole) {
        var dist = Math.hypot(W, H) * (0.32 + Math.random() * 0.45);
        ox[i] = Math.cos(a) * dist;
        oy[i] = Math.sin(a) * dist;
        ovx[i] = -Math.sin(a) * (2.2 + Math.random() * 3.2);
        ovy[i] = Math.cos(a) * (2.2 + Math.random() * 3.2);
      } else {
        var v = power * (0.45 + Math.random() * 0.95);
        ovx[i] = Math.cos(a) * v;
        ovy[i] = Math.sin(a) * v;
      }
    }
  }

  function playIntro() {
    startScene('intro');
    core.x = W / 2; core.y = H / 2; core.s = 1.15;
    scene.sx = W / 2; scene.sy = H / 2;
    scatter(0, true);
    gatherK = 0.0085; swirl = 0.72;
    setReveal(0, scene.sx, scene.sy);
  }

  var blastExploded = false;
  function detonate() {
    heat = 0; stats.blasts++; blastExploded = false;
    startScene('blast');
    scene.sx = core.x; scene.sy = core.y;
    gatherK = 0.12; swirl = 0.3;
    setReveal(0, scene.sx, scene.sy);
  }

  function abortScene() { if (scene.kind) endScene(); heat = 0; }

  function tickScene(now) {
    if (!scene.kind) return;
    var t = now - scene.t0;
    if (scene.kind === 'intro') {
      if (t < 3200) {
        setReveal(0, scene.sx, scene.sy);
        core.energy = Math.min(1.5, (t / 3200) * 1.3);
      } else if (t < 3900) {
        if (swirl) {
          swirl = 0; gatherK = 0.036;
          waves.push({ x: scene.sx, y: scene.sy, t: 0, big: true });
          triggerCoreWave(scene.sx, scene.sy - 20, true);
        }
        setReveal(0, scene.sx, scene.sy);
      } else if (t < 7600) {
        var p = (t - 3900) / 3700;
        setReveal(easeOut(p) * maxR, scene.sx, scene.sy);
        var m = easeInOut(p);
        core.x = mixn(W / 2, workArea.cx, m);
        core.y = mixn(H / 2, workArea.cy, m);
        core.s = mixn(1.15, 1, m);
      } else {
        endScene();
      }
    } else if (scene.kind === 'blast') {
      if (t < 300) {
        core.s = mixn(1, 0.38, t / 300);
        core.hot = 1;
        setReveal(0, scene.sx, scene.sy);
      } else if (!blastExploded) {
        blastExploded = true;
        core.s = 1.10;
        scatter(24, false);
        gatherK = 0; swirl = 0;
        waves.push({ x: scene.sx, y: scene.sy, t: 0, big: true, hot: true });
        var ns = Q.shards;
        for (var i = 0; i < ns; i++) {
          var a = Math.random() * TAU, v = 4 + Math.random() * 15;
          shards.push({
            x: scene.sx, y: scene.sy,
            vx: Math.cos(a) * v, vy: Math.sin(a) * v,
            l: 8 + Math.random() * 20, rot: a, life: 1,
            hot: Math.random() < 0.62
          });
        }
      } else if (t < 1700) {
        if (t > 1050 && gatherK === 0) gatherK = 0.022;
        core.s = mixn(1.10, 1, clamp((t - 300) / 1150, 0, 1));
        setReveal(0, scene.sx, scene.sy);
      } else if (t < 5400) {
        gatherK = 0.032;
        setReveal(easeOut((t - 1700) / 3700) * maxR, scene.sx, scene.sy);
      } else {
        endScene();
      }
    }
  }

  /* ================= curved flights with real node leasing ================= */
  function launch(x0, y0, x1, y1, dur, kind, meta) {
    var prio = !!(meta && meta.priority);
    var limit = prio ? Math.max(Q.fl * 3, 180) : Q.fl;
    if (flights.length >= limit) {
      if (meta && meta.buildRef) {
        meta.buildRef.arrivedSlice = Math.max(meta.buildRef.arrivedSlice, meta.sliceIdx);
      }
      return;
    }
    stats.flights++;
    var isBack = kind === 'back';
    var sx0 = x0, sy0 = y0, tx1 = x1, ty1 = y1;
    var nodeIdx = -1;

    if (workState.embrace > 0.35) {
      /* When TEK embraces the working UI, launch from / return to the nearest perimeter conduit */
      if (!isBack) {
        var np0 = nearestPerimeterPoint(workState.rect, tx1, ty1);
        sx0 = np0[0]; sy0 = np0[1];
      } else {
        var np1 = nearestPerimeterPoint(workState.rect, sx0, sy0);
        tx1 = np1[0]; ty1 = np1[1];
      }
    } else if (!isBack) {
      nodeIdx = leaseNode();
      if (nodeIdx >= 0 && pVisible[nodeIdx]) {
        sx0 = px2[nodeIdx]; sy0 = py2[nodeIdx];
      }
    }

    var mx = (sx0 + tx1) * 0.5, my = (sy0 + ty1) * 0.5;
    var dx = tx1 - sx0, dy = ty1 - sy0;
    var dist = Math.hypot(dx, dy) || 1;
    var perp = (Math.random() < 0.5 ? 1 : -1) * Math.min(110, dist * 0.22) * (0.45 + Math.random() * 0.65);
    flights.push({
      x0: sx0, y0: sy0, x1: tx1, y1: ty1,
      cxm: mx - (dy / dist) * perp,
      cym: my + (dx / dist) * perp - 16,
      t0: performance.now(),
      dur: dur || (820 + Math.random() * 520),
      c: (meta && meta.color !== undefined) ? meta.color : (Math.random() < 0.32 ? 1 : 0),
      back: isBack,
      nodeIdx: nodeIdx,
      buildRef: meta && meta.buildRef || null,
      sliceIdx: meta && meta.sliceIdx !== undefined ? meta.sliceIdx : -1
    });
  }

  function burst(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, d = 72 + Math.random() * 120;
      launch(x, y, x + Math.cos(a) * d, y + Math.sin(a) * d, 880 + Math.random() * 480);
    }
  }

  /* ================= user interaction ================= */
  function editorOf(shell) { return shell && (shell.matches('[contenteditable="true"], textarea') ? shell : shell.querySelector(SEL.editor)); }
  function interrupt(target) {
    T.active = performance.now();
    if (target && hit && (target === hit || hit.contains(target))) return;
    for (var i = activeAnims.length - 1; i >= 0; i--) { try { activeAnims[i].finish(); } catch (e) {} }
    activeAnims.length = 0;
    if (target && target.nodeType === 1) {
      for (var bi = builds.length - 1; bi >= 0; bi--) {
        if (builds[bi].el && builds[bi].el.contains(target)) {
          finishBuild(builds[bi], true);
          builds.splice(bi, 1);
        }
      }
    }
  }
  listen(window, 'pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; T.active = performance.now(); }, { passive: true });
  listen(window, 'pointerdown', function (e) {
    interrupt(e.target);
    if (on('shockwave') && animated && !scene.kind) {
      waves.push({ x: e.clientX, y: e.clientY, t: 0, big: false });
    }
  }, { passive: true, capture: true });
  listen(window, 'wheel', function () { jobs.length = 0; }, { passive: true });
  listen(window, 'scroll', function () { jobs.length = 0; }, { passive: true, capture: true });
  listen(window, 'keydown', function (e) {
    T.active = performance.now();
    if (scene.kind && (e.key === 'Escape' || (scene.kind === 'intro' && (e.key === ' ' || e.key === 'Enter')))) {
      e.preventDefault(); e.stopPropagation(); abortScene(); return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target && e.target.closest && e.target.closest(SEL.prompt)) markSend();
  }, true);
  listen(document, 'click', function (e) { if (e.target && e.target.closest && e.target.closest(SEL.send)) markSend(); }, true);
  listen(window, 'resize', resize);

  if (hit) {
    listen(hit, 'pointerenter', function () {
      if (!scene.kind) core.energy = Math.min(2.0, core.energy + 0.28);
    });
    listen(hit, 'pointerdown', function (e) {
      var n = performance.now();
      core.energy = Math.min(2.2, core.energy + 0.72);
      triggerCoreWave(e.clientX, e.clientY, false);
      burst(core.x, core.y, 9);
      /* Clicking TEK in standby also morphs it cleanly to the next hyper-intelligent form */
      if (!scene.kind && workState.embrace < 0.2 && n - lastClickAt > 420) {
        core.formCycleIdx = (core.formCycleIdx + 1) % IDLE_FORMS.length;
        setForm(IDLE_FORMS[core.formCycleIdx], n);
      }
      if (on('overload') && full && !scene.kind) {
        heat = (n - lastClickAt > 2600) ? 1 : heat + 1;
        lastClickAt = n;
        if (heat >= thr) detonate();
      } else {
        lastClickAt = n;
      }
    });
    listen(hit, 'dblclick', function (e) { e.preventDefault(); if (on('corePrompt')) togglePrompt(); });
    listen(hit, 'keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && on('corePrompt')) {
        e.preventDefault(); e.stopPropagation(); togglePrompt();
      }
    });
  }

  /* ================= prompt as material entity (draft-safe) ================= */
  var promptOn = on('corePrompt') && on('tek') && full;
  var sendIntent = -1e9, userCount = qa(SEL.user).length;
  var inertWas = new WeakMap();
  function isEmpty(shell) {
    var ed = editorOf(shell); if (!ed) return false;
    var txt = ed.value !== undefined ? ed.value : ed.textContent;
    if (txt && txt.trim()) return false;
    return !shell.querySelector('img, video, [data-testid*="attachment"], [data-testid*="mention"], [data-testid*="chip"]');
  }
  function cancelElementJobs(el) {
    for (var i = builds.length - 1; i >= 0; i--) {
      if (builds[i].el === el) { finishBuild(builds[i], false); builds.splice(i, 1); }
    }
    for (var j = dissolves.length - 1; j >= 0; j--) {
      if (dissolves[j].el === el) { finishDissolve(dissolves[j], false); dissolves.splice(j, 1); }
    }
  }
  function hidePrompt(shell, toCore) {
    var st = shell.getAttribute('data-hx-nano-prompt');
    if (st === 'hidden' || st === 'dissolving') return;
    cancelElementJobs(shell);
    var r = shell.getBoundingClientRect();
    inertWas.set(shell, shell.hasAttribute('inert'));
    shell.setAttribute('inert', '');
    if (!toCore || !vis(r) || !animated || scene.kind) {
      shell.setAttribute('data-hx-nano-prompt', 'hidden');
      shell.setAttribute('aria-hidden', 'true');
      return;
    }
    shell.setAttribute('data-hx-nano-prompt', 'dissolving');
    startDissolve({
      el: shell,
      r: r,
      dur: 950,
      onDone: function () {
        if (disposed || !shell.isConnected) return;
        shell.setAttribute('data-hx-nano-prompt', 'hidden');
        shell.setAttribute('aria-hidden', 'true');
      }
    });
  }
  function showPrompt(shell, focus) {
    var st = shell.getAttribute('data-hx-nano-prompt');
    if (st !== 'hidden' && st !== 'dissolving') return;
    cancelElementJobs(shell);
    if (!inertWas.get(shell)) shell.removeAttribute('inert');
    shell.removeAttribute('aria-hidden');
    if (!animated || scene.kind) {
      shell.setAttribute('data-hx-nano-prompt', 'shown');
      if (focus) setTimeout(function () { var ed = editorOf(shell); ed && ed.focus && ed.focus(); }, 60);
      return;
    }
    shell.setAttribute('data-hx-nano-prompt', 'building');
    var r = shell.getBoundingClientRect();
    if (vis(r)) {
      startBuild(shell, 'prompt', function () {
        if (disposed || !shell.isConnected) return;
        shell.setAttribute('data-hx-nano-prompt', 'shown');
        if (focus) { var ed = editorOf(shell); ed && ed.focus && ed.focus(); }
      });
    } else {
      shell.setAttribute('data-hx-nano-prompt', 'shown');
      if (focus) setTimeout(function () { var ed = editorOf(shell); ed && ed.focus && ed.focus(); }, 60);
    }
  }
  function togglePrompt() {
    var shells = qa('[data-testid="agent-input-box"]'); if (!shells.length) return;
    var any = false;
    for (var i = 0; i < shells.length; i++) {
      var st = shells[i].getAttribute('data-hx-nano-prompt');
      if (st === 'hidden' || st === 'dissolving') any = true;
    }
    for (i = 0; i < shells.length; i++) {
      if (any) showPrompt(shells[i], i === 0);
      else if (isEmpty(shells[i])) hidePrompt(shells[i], true);
      else { var ed = editorOf(shells[i]); ed && ed.blur && ed.blur(); }
    }
  }
  function markSend() {
    var now = performance.now();
    sendIntent = now;
    T.send = now;
    scanWorkState(now);
  }
  function scanPrompt(now) {
    if (!promptOn || scene.kind) return;
    var shells = qa('[data-testid="agent-input-box"]'), i, uc = qa(SEL.user).length;
    var newMsg = uc > userCount && now - sendIntent < 6000;
    userCount = uc;
    for (i = 0; i < shells.length; i++) {
      var s = shells[i], st = s.getAttribute('data-hx-nano-prompt');
      if (!st) {
        if (isEmpty(s) && !s.contains(document.activeElement) && !workState.hasConversation) hidePrompt(s, false);
        else s.setAttribute('data-hx-nano-prompt', 'shown');
      } else if (st === 'hidden') {
        if (s.contains(document.activeElement) || !isEmpty(s) || workState.hasConversation) showPrompt(s, false);
      } else if (st === 'shown' && newMsg && isEmpty(s) && !s.contains(document.activeElement) && now - T.typing > 800 && !workState.hasConversation) {
        hidePrompt(s, true); stats.reclaims++; T.send = now;
      }
    }
  }
  function releasePrompts() {
    var shells = qa('[data-hx-nano-prompt]');
    for (var i = 0; i < shells.length; i++) {
      cancelElementJobs(shells[i]);
      shells[i].style.clipPath = '';
      shells[i].style.opacity = '';
      shells[i].style.transition = '';
      shells[i].removeAttribute('data-hx-nano-prompt');
      if (!inertWas.get(shells[i])) shells[i].removeAttribute('inert');
      shells[i].removeAttribute('aria-hidden');
    }
  }
  listen(document, 'focusin', function (e) {
    var s = e.target && e.target.closest && e.target.closest('[data-testid="agent-input-box"]');
    if (s && s.getAttribute('data-hx-nano-prompt') === 'hidden') showPrompt(s, false);
  }, true);

  /* ================= 4-stage glyph streaming (CSS Highlight API) ================= */
  var hlOk = typeof Highlight === 'function' && window.CSS && CSS.highlights;
  var hls = [], prevHl = [];
  if (hlOk) {
    for (var h = 1; h <= 4; h++) {
      var nm = 'hx-nano-g' + h;
      prevHl.push([nm, CSS.highlights.get(nm)]);
      var hl = new Highlight();
      CSS.highlights.set(nm, hl);
      hls.push(hl);
    }
  }
  var lens = new WeakMap(), jobs = [], lastFlight = 0, jobSerial = 0;
  var OWNED = '#hx-fx-canvas,#hx-nano-core-hit,.hx-root,[contenteditable="true"],textarea,input';
  function inOwned(n) { var e = n.nodeType === 1 ? n : n.parentElement; return !e || !!e.closest(OWNED); }
  function noteText(node, from) {
    if (!node || node.nodeType !== 3 || inOwned(node) || jobs.length >= Q.glyphs) return;
    var el = node.parentElement; if (!el || !el.closest(SEL.stream)) return;
    var len = node.nodeValue.length, s = Math.max(from, len - 60);
    if (len > from) {
      workState.prog.turnChars += (len - from);
      jobs.push({ node: node, a: s, b: len, t0: performance.now(), r: null, id: ++jobSerial, rects: null, code: !!el.closest(SEL.code) });
    }
  }
  var workScanPending = 0;
  function scheduleWorkScan(delayMs) {
    if (workScanPending || disposed) return;
    workScanPending = setTimeout(function () {
      workScanPending = 0;
      if (!disposed && !document.hidden) scanWorkState(performance.now());
    }, delayMs || 120);
  }
  function onStructure(list) {
    var budget = 40, i, j, m, n, layoutChanged = false;
    for (i = 0; i < list.length; i++) {
      m = list[i];
      if (glyphsOn && m.type === 'characterData') {
        if (budget <= 0) continue;
        var old = lens.get(m.target), l = m.target.nodeValue.length;
        lens.set(m.target, l);
        if (old !== undefined && l > old) { noteText(m.target, old); budget--; }
        else if (old === undefined && l < 120) { noteText(m.target, 0); budget--; }
        continue;
      }
      if (m.type !== 'childList') continue;
      for (j = 0; j < m.addedNodes.length; j++) {
        n = m.addedNodes[j];
        if (glyphsOn && budget > 0) {
          if (n.nodeType === 3) { lens.set(n, n.nodeValue.length); if (n.nodeValue.length < 160) noteText(n, 0); budget--; }
          else if (n.nodeType === 1 && !inOwned(n)) {
            var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), tn, c = 0;
            while ((tn = w.nextNode()) && c++ < 12) { lens.set(tn, tn.nodeValue.length); if (tn.nodeValue.length < 160) noteText(tn, 0); }
            budget--;
          }
        }
        if (n.nodeType === 1 && !inOwned(n)) {
          buildCandidate(n);
          layoutChanged = true;
        }
      }
      for (j = 0; j < m.removedNodes.length; j++) {
        n = m.removedNodes[j];
        if (n.nodeType === 1) {
          removedCandidate(n);
          layoutChanged = true;
        }
      }
    }
    if (layoutChanged) scheduleWorkScan(120);
  }
  var glyphsOn = on('glyphs') && full && hlOk;
  var mo = null;
  if (glyphsOn || animated) {
    mo = new MutationObserver(onStructure);
    mo.observe(document.body, { subtree: true, childList: true, characterData: glyphsOn });
  }

  function updateGlyphs(now) {
    if (!jobs.length) return;
    for (var s = 0; s < 4; s++) hls[s].clear();
    for (var i = jobs.length - 1; i >= 0; i--) {
      var j = jobs[i], age = now - j.t0;
      if (age > 1250 || !j.node.isConnected || j.node.nodeValue.length < j.b) { jobs.splice(i, 1); continue; }
      if (!j.r) {
        try { j.r = new Range(); j.r.setStart(j.node, j.a); j.r.setEnd(j.node, j.b); } catch (e) { jobs.splice(i, 1); continue; }
        var rs = j.r.getClientRects(); j.rects = [];
        for (var k = 0; k < rs.length && k < 4; k++) if (rs[k].width > 0 && rs[k].bottom > 0 && rs[k].top < H) j.rects.push(rs[k]);
        if (!j.rects.length) { jobs.splice(i, 1); continue; }
        core.energy = Math.min(2, core.energy + 0.12); stats.glyphs++;
        if (j.code) T.code = now; else T.stream = now;
        if (now - lastFlight > 130) {
          lastFlight = now;
          var rc = j.rects[j.rects.length - 1];
          var nf = Math.min(Q.flow, Math.ceil((j.b - j.a) / 8) + 1);
          for (var f = 0; f < nf; f++) {
            launch(core.x, core.y, rc.left + Math.random() * rc.width, rc.top + rc.height * 0.5, 760 + Math.random() * 440, 'out', { color: j.code ? 1 : 0 });
          }
        }
      }
      hls[age < 240 ? 0 : age < 520 ? 1 : age < 860 ? 2 : 3].add(j.r);
    }
  }

  function drawGlyphGrains(now) {
    if (!jobs.length) return;
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i]; if (!j.rects) continue;
      var p = (now - j.t0) / 920; if (p >= 1) continue;
      var e = easeOut(p), off = (1 - e) * 10;
      for (var q = 0; q < j.rects.length; q++) {
        var r = j.rects[q], n = Math.min(10, Math.ceil(r.width / 12));
        for (var k = 0; k < n; k++) {
          var hx = hash(j.id * 31 + q * 7 + k);
          var x = r.left + hx * r.width + (hash(k + j.id) - 0.5) * off * 2;
          var y = r.top + hash(k * 3 + j.id) * r.height + (hash(k + j.id + 9) - 0.5) * off * 2;
          ctx.globalAlpha = (1 - p) * 0.72;
          ctx.drawImage(j.code ? spSecond : spAccent, x - 3, y - 3, 6, 6);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  if (on('typing') && animated) {
    listen(document, 'input', function (e) {
      var t = e.target; if (!t || !(t.isContentEditable || t.tagName === 'TEXTAREA')) return;
      T.active = T.typing = performance.now();
      var sel = window.getSelection && getSelection(); if (!sel || !sel.rangeCount) return;
      var rc = sel.getRangeAt(0).getClientRects()[0] || (t.getBoundingClientRect && t.getBoundingClientRect());
      if (rc) launch(core.x, core.y, rc.left, rc.top + (rc.height || 0) * 0.5, 720 + Math.random() * 340);
    }, true);
  } else {
    listen(document, 'input', function () { T.typing = performance.now(); }, true);
  }

  /* ================= assembly / transitions of cards & chrome ================= */
  var activeAnims = [], tracked = new Map();
  function finishBuild(b, runDone) {
    if (b.done) return;
    b.done = true;
    if (b.el && b.el.isConnected) {
      b.el.style.clipPath = '';
      b.el.style.opacity = '';
      b.el.style.transition = '';
    }
    if (runDone && b.onDone) { try { b.onDone(); } catch (e) {} }
  }
  function finishDissolve(ds, runDone) {
    if (ds.done) return;
    ds.done = true;
    if (ds.el && ds.el.isConnected) {
      ds.el.style.clipPath = '';
      ds.el.style.opacity = '';
      ds.el.style.transition = '';
    }
    if (runDone && ds.onDone) { try { ds.onDone(); } catch (e) {} }
  }
  function startBuild(el, kind, onDone) {
    if (!el || !el.isConnected) return;
    var r = el.getBoundingClientRect();
    if (!vis(r) || r.width * r.height < 600) {
      if (onDone) onDone();
      return;
    }
    var dir = core.y > r.top + r.height * 0.5 ? 'up' : 'down';
    var buildDur = kind === 'card' ? 1350 : kind === 'prompt' ? 950 : 880;
    var travelMs = 260;
    var slices = clamp(Math.round(r.height / 14), 8, 22);
    var now = performance.now();

    el.style.transition = 'none';
    el.style.clipPath = dir === 'up' ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    el.style.opacity = '0';

    stats.assemblies++;
    T.build = Math.max(T.build, now + buildDur + travelMs);
    builds.push({
      el: el,
      r: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
      kind: kind,
      dir: dir,
      t0: now,
      buildDur: buildDur,
      travelMs: travelMs,
      slices: slices,
      nextSlice: 0,
      arrivedSlice: -1,
      progress: 0,
      seed: stats.assemblies * 13,
      welds: [],
      done: false,
      onDone: onDone || null
    });
  }
  function startDissolve(opts) {
    var r = opts && opts.r;
    if (!r || r.width * r.height < 400) {
      if (opts && opts.onDone) opts.onDone();
      return;
    }
    var dir = core.y > r.top + r.height * 0.5 ? 'up' : 'down';
    var dur = (opts && opts.dur) || 1000;
    var slices = clamp(Math.round(r.height / 14), 8, 22);
    var el = (opts && opts.el) || null;
    if (el && el.isConnected) {
      el.style.transition = 'none';
      el.style.clipPath = 'inset(0% 0% 0% 0%)';
      el.style.opacity = '1';
    }
    stats.dissolves++;
    dissolves.push({
      el: el,
      r: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
      dir: dir,
      t0: performance.now(),
      dur: dur,
      slices: slices,
      emittedSlice: -1,
      progress: 0,
      done: false,
      onDone: (opts && opts.onDone) || null
    });
  }
  function buildCandidate(n) {
    var list = [], assemble = on('assembly'), trans = on('transitions');
    if (!animated || !full || scene.kind) return;
    if (n.matches) {
      if (trans && n.matches(SEL.chrome)) list.push([n, 'chrome']);
      else if (assemble && n.matches(SEL.card)) list.push([n, 'card']);
    }
    if (n.querySelectorAll) {
      var inner;
      if (trans) { inner = n.querySelectorAll(SEL.chrome); for (var i = 0; i < inner.length && list.length < 3; i++) list.push([inner[i], 'chrome']); }
      if (assemble) { inner = n.querySelectorAll(SEL.card); for (var j = 0; j < inner.length && list.length < 6; j++) list.push([inner[j], 'card']); }
    }
    for (var k = 0; k < list.length; k++) assembleEl(list[k][0], list[k][1]);
  }
  function assembleEl(el, kind) {
    if (tracked.has(el) || el.closest('[data-hx-nano-prompt]')) return;
    tracked.set(el, { rect: null, kind: kind });
    var r0 = el.getBoundingClientRect();
    if (r0.width * r0.height >= 900) {
      tracked.get(el).rect = r0;
      startBuild(el, kind, null);
      return;
    }
    el.style.opacity = '0';
    requestAnimationFrame(function () {
      if (disposed || !el.isConnected) return;
      var r = el.getBoundingClientRect();
      if (r.width * r.height < 900) { el.style.opacity = ''; return; }
      var rec = tracked.get(el);
      if (rec) rec.rect = r;
      startBuild(el, kind, null);
    });
  }
  function removedCandidate(n) {
    var hitEl = null;
    tracked.forEach(function (v, el) { if (!hitEl && (el === n || n.contains(el)) && !el.isConnected) hitEl = el; });
    if (!hitEl) return;
    var v = tracked.get(hitEl); tracked.delete(hitEl);
    if (!v.rect || !animated || scene.kind) return;
    startDissolve({ el: null, r: v.rect, dur: 1050, onDone: null });
  }
  every(function () {
    tracked.forEach(function (v, el) {
      if (!el.isConnected) { tracked.delete(el); return; }
      var r = el.getBoundingClientRect(); if (r.width > 0) v.rect = r;
    });
  }, 450);

  /* ================= world bus (read-only) ================= */
  var bus = window.__hxBus, busFns = [];
  if (bus && bus.on && animated) {
    var onSp = function (ev) { var e = ev && ev.entity; if (!e || e.type === 'particle' || /nano/.test(e.source || '')) return; launch(core.x, core.y, (e.x || 0) + (e.w || 0) / 2, (e.y || 0) + (e.h || 0) / 2, 1050); };
    var onDe = function (ev) { var e = ev && ev.entity; if (!e || e.type === 'particle' || /nano/.test(e.source || '')) return; launch((e.x || 0) + (e.w || 0) / 2, (e.y || 0) + (e.h || 0) / 2, core.x, core.y, 1050, 'back'); };
    bus.on('world:entity_spawned', onSp, 'theme:nano-tech');
    bus.on('world:entity_despawned', onDe, 'theme:nano-tech');
    busFns.push(['world:entity_spawned', onSp], ['world:entity_despawned', onDe]);
  }

  /* ================= activity → super-intelligent 3D form selection ================= */
  function desiredForm(now) {
    if (scene.kind || !animated) return 'singularity';
    if (now - T.send < 2200) return 'galaxy';
    if (now < T.build) return 'shield';
    if (now - T.typing < 1600 || now - T.code < 1400) return 'dataflow';
    if (now - T.stream < 1400) return 'torus_knot';
    if (tools >= 2) return 'tesseract';
    if (tools === 1) return 'neural_web';
    /* Autonomous hyper-intelligent metamorphosis in standby (every ~9.5s) */
    if (full && on('organic') && workState.embrace < 0.25) {
      if (now - core.formSince > 9500) {
        core.formCycleIdx = (core.formCycleIdx + 1) % IDLE_FORMS.length;
      }
      return IDLE_FORMS[core.formCycleIdx];
    }
    return core.form || 'singularity';
  }

  every(function () {
    if (document.hidden) return;
    var now = performance.now();
    scanWorkState(now);
    scanPrompt(now);
  }, 320);

  /* ================= precision visual renderers ================= */
  function traceHex(cxp, cyp, r, rot) {
    ctx.beginPath();
    for (var s = 0; s < 6; s++) {
      var a = rot + (s / 6) * TAU;
      var x = cxp + Math.cos(a) * r, y = cyp + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawSceneFrontier() {
    if (!scene.kind || scene.revealR <= 4 || scene.revealR >= maxR * 0.99) return;
    var r = scene.revealR, sx = scene.sx, sy = scene.sy;
    var hot = scene.kind === 'blast';
    var col = hot ? lerpRgb(WARM, accent, clamp(r / (maxR * 0.55), 0, 1)) : accent;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = rgba(col, 0.24);
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(lerpRgb(col, WHITE, 0.45), 0.85);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.stroke();
    var segs = 12;
    ctx.strokeStyle = rgba(second, 0.55);
    ctx.lineWidth = 2.4;
    for (var s = 0; s < segs; s++) {
      var a0 = (s / segs) * TAU + clock * 0.35;
      ctx.beginPath(); ctx.arc(sx, sy, r + 6, a0, a0 + 0.14); ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaves() {
    if (!waves.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var j = waves.length - 1; j >= 0; j--) {
      var wv = waves[j];
      wv.t += speed;
      var life = wv.big ? 86 : 54;
      var rad = wv.t * (wv.big ? 16 : 4.6);
      var a = 1 - wv.t / life;
      if (a <= 0) { waves.splice(j, 1); continue; }
      var baseCol = wv.hot ? HOT : accent;
      var rot = PI / 6 + wv.t * 0.008;
      ctx.strokeStyle = rgba(baseCol, a * (wv.big ? 0.34 : 0.18));
      ctx.lineWidth = wv.big ? 9 : 4.5;
      traceHex(wv.x, wv.y, rad, rot);
      ctx.stroke();
      ctx.strokeStyle = rgba(lerpRgb(baseCol, WHITE, 0.35), a * (wv.big ? 0.88 : 0.58));
      ctx.lineWidth = wv.big ? 2.0 : 1.15;
      traceHex(wv.x, wv.y, rad, rot);
      ctx.stroke();
      if (rad > 22) {
        ctx.strokeStyle = rgba(second, a * 0.36);
        ctx.lineWidth = 0.9;
        traceHex(wv.x, wv.y, rad * 0.78, -rot);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* Minimal harmonic framing arcs in empty/standby mode (replaces removed AGY logo & greeting) */
  function drawStandbyReticle(R) {
    var visF = clamp(1 - workState.embrace * 2.4, 0, 1);
    if (visF <= 0.01 || scene.kind) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var r1 = R * 0.98;
    var r2 = R * 1.10;
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(accent, 0.11 * visF);
    for (var s = 0; s < 4; s++) {
      var a0 = s * PI * 0.5 + clock * 0.11;
      ctx.beginPath(); ctx.arc(core.x, core.y, r1, a0, a0 + 0.52); ctx.stroke();
    }
    ctx.strokeStyle = rgba(second, 0.08 * visF);
    for (var s2 = 0; s2 < 3; s2++) {
      var b0 = s2 * (TAU / 3) - clock * 0.08;
      ctx.beginPath(); ctx.arc(core.x, core.y, r2, b0, b0 + 0.36); ctx.stroke();
    }
    ctx.restore();
  }

  /* Embracing working-UI conduit, parallel streams & real-time operational progress rail */
  var _pt = [0, 0];
  function drawWorkEmbrace(now) {
    var em = easeInOut(workState.embrace);
    if (em <= 0.02 || scene.kind) return;

    var r = workState.rect;
    var lanes = workState.lanes;
    var pg = workState.prog;
    var isOp = pg.active;
    var doneAge = pg.doneAt > 0 ? (now - pg.doneAt) : 1e9;
    var showBar = isOp || doneAge < 2400;
    var barAlpha = isOp ? 1 : clamp(1 - (doneAge - 1400) / 1000, 0, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    /* 1. Living translucent conduit perimeter hugging the working data UI */
    var baseA = (isOp ? 0.30 : 0.13) * em;
    ctx.strokeStyle = rgba(accent, baseA);
    ctx.lineWidth = isOp ? 1.5 : 1.0;
    traceRoundRect(r.left, r.top, r.width, r.height, 12);
    ctx.stroke();

    if (isOp || pg.completionPulse > 0.02) {
      var glowA = (isOp ? (0.14 + 0.06 * Math.sin(clock * 4)) : pg.completionPulse * 0.28) * em;
      ctx.strokeStyle = rgba(second, glowA);
      ctx.lineWidth = 4.5;
      traceRoundRect(r.left, r.top, r.width, r.height, 12);
      ctx.stroke();
    }

    /* 2. Precision corner anchor brackets */
    var cL = Math.min(20, r.width * 0.08, r.height * 0.08);
    ctx.strokeStyle = rgba(lerpRgb(accent, WHITE, 0.35), (isOp ? 0.72 : 0.32) * em);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r.left, r.top + cL); ctx.lineTo(r.left, r.top); ctx.lineTo(r.left + cL, r.top);
    ctx.moveTo(r.right - cL, r.top); ctx.lineTo(r.right, r.top); ctx.lineTo(r.right, r.top + cL);
    ctx.moveTo(r.left, r.bottom - cL); ctx.lineTo(r.left, r.bottom); ctx.lineTo(r.left + cL, r.bottom);
    ctx.moveTo(r.right - cL, r.bottom); ctx.lineTo(r.right, r.bottom); ctx.lineTo(r.right, r.bottom - cL);
    ctx.stroke();

    /* 3. Parallel directional energy streams racing around the working UI */
    if (isOp && lanes.length > 0) {
      for (var li = 0; li < lanes.length; li++) {
        var ln = lanes[li];
        var dirL = (li % 2 === 0) ? 1 : -1;
        var railOff = 3 + li * 4.5;
        var headU = ((clock * ln.speed * dirL) + li * 0.27 + 10) % 1;
        var colL = ln.color ? second : accent;
        var spL = ln.color ? spSecond : spAccent;

        /* Draw comet tail along perimeter */
        ctx.strokeStyle = rgba(colL, 0.58 * em);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        var steps = 14;
        for (var st = 0; st <= steps; st++) {
          var su = headU - dirL * (st / steps) * 0.085;
          perimeterPoint(r, su, 12, railOff, _pt);
          if (st === 0) ctx.moveTo(_pt[0], _pt[1]); else ctx.lineTo(_pt[0], _pt[1]);
        }
        ctx.stroke();

        /* Glowing comet head */
        perimeterPoint(r, headU, 12, railOff, _pt);
        ctx.globalAlpha = 0.92 * em;
        ctx.drawImage(spL, _pt[0] - 6, _pt[1] - 6, 12, 12);
        ctx.drawImage(spWhite, _pt[0] - 3, _pt[1] - 3, 6, 6);
        ctx.globalAlpha = 1;

        /* Periodically feed active tool/spinner rects directly from nearest perimeter conduit */
        if (ln.rect && now - workState.lastToolLaunch > 220) {
          workState.lastToolLaunch = now;
          var tcx = ln.rect.left + ln.rect.width * 0.5;
          var tcy = ln.rect.top + ln.rect.height * 0.5;
          launch(core.x, core.y, tcx, tcy, 620 + Math.random() * 260, 'out', { color: ln.color });
        }
      }
    }

    /* 4. Real-Time Operational Progress Rail (ONLY when actually executing or just completed) */
    if (showBar && barAlpha > 0.01 && r.width > 180) {
      var padB = 18;
      var bx0 = r.left + padB, bx1 = r.right - padB, bw = Math.max(40, bx1 - bx0);
      var by = r.top;
      var fillW = bw * clamp(pg.val, 0, 1);

      /* Track baseline */
      ctx.strokeStyle = rgba(accent, 0.22 * barAlpha * em);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx1, by); ctx.stroke();

      /* Active progress bloom + razor core */
      ctx.strokeStyle = rgba(accent, 0.42 * barAlpha * em);
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx0 + fillW, by); ctx.stroke();

      ctx.strokeStyle = rgba(lerpRgb(accent, WHITE, 0.5), 0.95 * barAlpha * em);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx0, by); ctx.lineTo(bx0 + fillW, by); ctx.stroke();

      /* Moving pulse wave inside active bar */
      if (isOp && fillW > 24) {
        var waveX = bx0 + ((clock * 0.65) % 1) * fillW;
        ctx.globalAlpha = 0.85 * barAlpha * em;
        ctx.drawImage(spWhite, bx0 + fillW - 6, by - 6, 12, 12);
        ctx.drawImage(spSecond, waveX - 5, by - 5, 10, 10);
        ctx.globalAlpha = 1;
      }

      /* Parallel sub-lane progress strips when >= 2 concurrent operations run */
      if (isOp && lanes.length >= 2) {
        var subCount = Math.min(4, lanes.length);
        var segGap = 6;
        var segW = (bw - segGap * (subCount - 1)) / subCount;
        var subY = by + 5;
        for (var sl = 0; sl < subCount; sl++) {
          var sx = bx0 + sl * (segW + segGap);
          var pulseS = 0.45 + 0.55 * Math.sin(clock * 4.2 + sl * 1.4);
          var subCol = lanes[sl].color ? second : accent;
          ctx.strokeStyle = rgba(subCol, 0.24 * barAlpha * em);
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(sx, subY); ctx.lineTo(sx + segW, subY); ctx.stroke();

          var activeLen = segW * (0.28 + 0.52 * pulseS);
          var offS = ((clock * (0.35 + sl * 0.08)) % 1) * Math.max(1, segW - activeLen);
          ctx.strokeStyle = rgba(lerpRgb(subCol, WHITE, 0.35), 0.82 * barAlpha * em);
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(sx + offS, subY); ctx.lineTo(sx + offS + activeLen, subY); ctx.stroke();
        }
      }

      /* Minimal real-only operational phase indicator (no random/demo numbers) */
      if (pg.label) {
        var sec = isOp ? ((now - pg.t0) / 1000).toFixed(1) + 's' : '';
        var tag = sec ? (pg.label + ' · ' + sec) : pg.label;
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = rgba(lerpRgb(fg, accent, 0.45), 0.82 * barAlpha * em);
        ctx.fillText(tag, bx1, by - 5);
      }
    }

    ctx.restore();
  }

  /* ================= main 60fps animation frame ================= */
  var _wp = [0, 0];
  function frame(now) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    var dt = Math.min(50, now - lastT) / 1000;
    lastT = now;
    clock += dt * speed * 0.68;

    tickScene(now);
    stepCore(dt);
    syncHit(now);
    ctx.clearRect(0, 0, W, H);

    var i, j, p, dx, dy, d;

    /* 1. Multi-layer parallax ambient nanite swarm */
    if (!scene.kind && swarm.length) {
      var parX = (mouse.x > -999 ? (mouse.x - W * 0.5) : 0) * 0.014;
      var parY = (mouse.y > -999 ? (mouse.y - H * 0.5) : 0) * 0.014;
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < swarm.length; i++) {
        p = swarm[i];
        p.x += p.vx * speed; p.y += p.vy * speed;
        if (p.x < 0) p.x = W; else if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H; else if (p.y > H) p.y = 0;
        for (j = 0; j < waves.length; j++) {
          var w = waves[j];
          dx = p.x - w.x; dy = p.y - w.y;
          d = Math.sqrt(dx * dx + dy * dy) || 1;
          var ring = Math.abs(d - w.t * (w.big ? 16 : 4.8)), rw = w.big ? 70 : 28;
          if (ring < rw) {
            var f = (1 - ring / rw) * Math.max(0, 1 - w.t / (w.big ? 86 : 56)) * (w.big ? 4.5 : 1.5);
            p.x += (dx / d) * f; p.y += (dy / d) * f;
          }
        }
        var sx0 = p.x + parX * p.z, sy0 = p.y + parY * p.z;
        dx = sx0 - mouse.x; dy = sy0 - mouse.y;
        var d2 = dx * dx + dy * dy;
        var near = d2 < 21000;
        var tw = 0.72 + 0.28 * Math.sin(clock * 1.8 + p.ph);
        var spSize = (near ? 5.2 : 3.4) * p.z;
        ctx.globalAlpha = (near ? 0.78 : 0.24) * (0.45 + p.z * 0.55) * tw;
        ctx.drawImage(p.z > 0.8 ? spAccent : spSecond, sx0 - spSize * 0.5, sy0 - spSize * 0.5, spSize, spSize);
        if (near) {
          var distM = Math.sqrt(d2);
          ctx.globalAlpha = 0.22 * (1 - distM / 145);
          ctx.strokeStyle = accentS;
          ctx.lineWidth = 0.65;
          ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          p.x -= dx * 0.00045 * speed; p.y -= dy * 0.00045 * speed;
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    drawWaves();

    /* 2. Progressive particle-driven block assembly */
    for (i = builds.length - 1; i >= 0; i--) {
      var b = builds[i];
      if (!b.el || !b.el.isConnected) { builds.splice(i, 1); continue; }
      var liveR = b.el.getBoundingClientRect();
      if (liveR.width > 12 && liveR.height > 12) {
        b.r.left = liveR.left; b.r.top = liveR.top; b.r.right = liveR.right;
        b.r.bottom = liveR.bottom; b.r.width = liveR.width; b.r.height = liveR.height;
      }
      var r = b.r, elapsed = now - b.t0;

      var wantSlice = Math.min(b.slices - 1, Math.floor((elapsed / b.buildDur) * b.slices));
      var perSlice = clamp(Math.round(r.width / 110), 2, 5);
      while (b.nextSlice <= wantSlice) {
        var sIdx = b.nextSlice++;
        var su = (sIdx + 0.5) / b.slices;
        var sy = b.dir === 'up' ? (r.bottom - su * r.height) : (r.top + su * r.height);
        for (var pk = 0; pk < perSlice; pk++) {
          var sx = r.left + ((pk + 0.2 + Math.random() * 0.6) / perSlice) * r.width;
          launch(core.x, core.y, sx, sy, b.travelMs + Math.random() * 90, 'out', {
            priority: true, buildRef: b, sliceIdx: sIdx
          });
        }
      }

      var arrivedFrac = b.arrivedSlice < 0 ? 0 : (b.arrivedSlice + 1) / b.slices;
      if (elapsed > b.buildDur + b.travelMs + 320) arrivedFrac = 1;
      if (arrivedFrac > 0) {
        b.progress += (arrivedFrac - b.progress) * Math.min(1, dt * 13);
        if (arrivedFrac >= 1 && b.progress > 0.992) b.progress = 1;
      }

      var remainPct = ((1 - b.progress) * 100).toFixed(2);
      b.el.style.clipPath = b.dir === 'up'
        ? ('inset(' + remainPct + '% 0% 0% 0%)')
        : ('inset(0% 0% ' + remainPct + '% 0%)');
      b.el.style.opacity = b.progress <= 0.002 ? '0' : String(clamp(b.progress * 5, 0, 1).toFixed(3));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var fadeOut = b.progress > 0.85 ? (1 - (b.progress - 0.85) / 0.15) : 1;
      var cornerL = Math.min(14, r.width * 0.12, r.height * 0.25);
      ctx.strokeStyle = rgba(accent, 0.36 * fadeOut);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.left, r.top + cornerL); ctx.lineTo(r.left, r.top); ctx.lineTo(r.left + cornerL, r.top);
      ctx.moveTo(r.right - cornerL, r.top); ctx.lineTo(r.right, r.top); ctx.lineTo(r.right, r.top + cornerL);
      ctx.moveTo(r.left, r.bottom - cornerL); ctx.lineTo(r.left, r.bottom); ctx.lineTo(r.left + cornerL, r.bottom);
      ctx.moveTo(r.right - cornerL, r.bottom); ctx.lineTo(r.right, r.bottom); ctx.lineTo(r.right, r.bottom - cornerL);
      ctx.stroke();

      if (b.progress > 0.003 && b.progress < 0.999) {
        var fY = b.dir === 'up' ? (r.bottom - r.height * b.progress) : (r.top + r.height * b.progress);
        ctx.strokeStyle = rgba(accent, 0.32 * fadeOut);
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(r.left, fY); ctx.lineTo(r.right, fY); ctx.stroke();
        ctx.strokeStyle = rgba(lerpRgb(accent, WHITE, 0.6), 0.92 * fadeOut);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(r.left, fY); ctx.lineTo(r.right, fY); ctx.stroke();

        var cellW = 10, cols = Math.min(48, Math.ceil(r.width / cellW));
        ctx.fillStyle = secondS;
        for (var ci = 0; ci < cols; ci++) {
          var ch = hash(b.seed + ci * 7 + Math.floor(b.progress * 30));
          if (ch < 0.45) continue;
          ctx.globalAlpha = (ch - 0.3) * 0.55 * fadeOut;
          ctx.fillRect(r.left + ci * cellW + 1, fY + (b.dir === 'up' ? -4 : -1), cellW - 3, 4);
        }
      }
      for (var wi = b.welds.length - 1; wi >= 0; wi--) {
        var wl = b.welds[wi];
        wl.life -= dt * 3.6;
        if (wl.life <= 0) { b.welds.splice(wi, 1); continue; }
        var wsz = 4 + (1 - wl.life) * 8;
        ctx.globalAlpha = wl.life * 0.85;
        ctx.drawImage(spAccent, wl.x - wsz * 0.5, wl.y - wsz * 0.5, wsz, wsz);
      }
      ctx.restore();

      if (b.progress >= 1 && arrivedFrac >= 1) {
        finishBuild(b, true);
        builds.splice(i, 1);
      }
    }

    /* 3. Progressive particle-driven block dissolution */
    for (i = dissolves.length - 1; i >= 0; i--) {
      var ds = dissolves[i];
      var dr = ds.r;
      var rawP = clamp((now - ds.t0) / ds.dur, 0, 1);
      ds.progress = mixn(rawP, easeInOut(rawP), 0.45);

      var curSlice = Math.min(ds.slices - 1, Math.floor(ds.progress * ds.slices));
      var dPerSlice = clamp(Math.round(dr.width / 95), 3, 6);
      while (ds.emittedSlice < curSlice) {
        ds.emittedSlice++;
        var du = (ds.emittedSlice + 0.5) / ds.slices;
        var dy0 = ds.dir === 'up' ? (dr.bottom - du * dr.height) : (dr.top + du * dr.height);
        for (var dk = 0; dk < dPerSlice; dk++) {
          var dx0 = dr.left + ((dk + 0.15 + Math.random() * 0.7) / dPerSlice) * dr.width;
          launch(dx0, dy0, core.x, core.y, 640 + Math.random() * 320, 'back', { priority: true });
        }
      }

      var eatenPct = (ds.progress * 100).toFixed(2);
      var dfY = ds.dir === 'up' ? (dr.bottom - dr.height * ds.progress) : (dr.top + dr.height * ds.progress);

      if (ds.el && ds.el.isConnected) {
        ds.el.style.clipPath = ds.dir === 'up'
          ? ('inset(0% 0% ' + eatenPct + '% 0%)')
          : ('inset(' + eatenPct + '% 0% 0% 0%)');
        ds.el.style.opacity = String(clamp((1 - ds.progress) * 4.5, 0, 1).toFixed(3));
      } else {
        var remTop = ds.dir === 'up' ? dr.top : dfY;
        var remH = Math.max(0, ds.dir === 'up' ? (dfY - dr.top) : (dr.bottom - dfY));
        if (remH > 1) {
          ctx.save();
          ctx.fillStyle = rgba(bg, 0.56 * (1 - ds.progress * 0.35));
          ctx.fillRect(dr.left, remTop, dr.width, remH);
          ctx.strokeStyle = rgba(accent, 0.34 * (1 - ds.progress * 0.4));
          ctx.lineWidth = 1;
          ctx.strokeRect(dr.left + 0.5, remTop + 0.5, dr.width - 1, remH - 1);
          ctx.restore();
        }
      }

      if (ds.progress < 0.995) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var dFade = clamp((1 - ds.progress) * 3, 0, 1);
        ctx.strokeStyle = rgba(accent, 0.32 * dFade);
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(dr.left, dfY); ctx.lineTo(dr.right, dfY); ctx.stroke();
        ctx.strokeStyle = rgba(lerpRgb(accent, WHITE, 0.55), 0.90 * dFade);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(dr.left, dfY); ctx.lineTo(dr.right, dfY); ctx.stroke();

        var dCols = Math.min(44, Math.ceil(dr.width / 11));
        for (var dci = 0; dci < dCols; dci++) {
          var dh = hash(ds.t0 * 0.01 + dci * 13 + ds.emittedSlice * 5);
          if (dh < 0.42) continue;
          var gx = dr.left + dci * 11 + 3;
          var gy = dfY + (ds.dir === 'up' ? 2 + dh * 8 : -(2 + dh * 8));
          ctx.globalAlpha = (dh - 0.25) * 0.72 * dFade;
          ctx.drawImage(spAccent, gx - 2.6, gy - 2.6, 5.2, 5.2);
        }
        ctx.restore();
      }

      if (rawP >= 1) {
        finishDissolve(ds, true);
        dissolves.splice(i, 1);
      }
    }

    /* 4. TEK Super-Intelligent Core + Working-UI Embrace */
    heat = Math.max(0, heat - dt * 1.15);
    core.energy = Math.max(0, core.energy - dt * 0.48);
    core.morphKick = Math.max(0, core.morphKick - dt * 0.95);
    var hr = heat / thr;
    core.hot = mixn(core.hot, hr, 0.14);
    var activeCol = core.hot < 0.34
      ? lerpRgb(accent, WARM, (core.hot / 0.34) * 0.45)
      : core.hot < 0.68
        ? lerpRgb(WARM, HOT, ((core.hot - 0.34) / 0.34) * 0.65)
        : lerpRgb(WARM, HOT, 0.65 + ((core.hot - 0.68) / 0.32) * 0.35);

    if (core.hot > 0.32 && !scene.kind && workState.embrace < 0.3 && Math.random() < core.hot * 0.68) {
      sparks.push({ x: core.x, y: core.y, a: Math.random() * TAU, v: 1.6 + Math.random() * 4.2, l: 1 });
    }

    for (j = coreWaves.length - 1; j >= 0; j--) {
      var cw = coreWaves[j];
      cw.angle += dt * cw.speed * speed;
      cw.life = 1 - cw.angle / (PI * 1.24);
      if (cw.life <= 0) coreWaves.splice(j, 1);
    }

    var want = desiredForm(now);
    if (want !== core.form && (now - core.formSince > 3800 || scene.kind)) {
      setForm(want, now);
    }
    var name = core.form;

    var mat = 1 - Math.min(0.22, (leasedCount / Math.max(1, N)) * 0.9);
    core.rotY += dt * speed * (0.14 + Math.min(0.22, core.energy * 0.12) + core.morphKick * 0.32);
    core.rotZ = Math.sin(clock * 0.24) * 0.11;
    var targetTiltX = 0.22 + Math.sin(clock * 0.31) * 0.08;
    if (mouse.x > -999 && !scene.kind && workState.embrace < 0.35) {
      targetTiltX = clamp(targetTiltX + ((mouse.y - core.y) / (H || 1)) * 0.14, -0.05, 0.45);
    }
    core.rotX = mixn(core.rotX, targetTiltX, Math.min(1, dt * 1.1));

    var rotYUse = (name === 'shield' || name === 'dataflow') ? Math.sin(core.rotY * 0.45) * 0.34 : core.rotY;
    var cy = Math.cos(rotYUse), sy = Math.sin(rotYUse);
    var cx = Math.cos(core.rotX), sx = Math.sin(core.rotX);
    var cz = Math.cos(core.rotZ), szR = Math.sin(core.rotZ);

    var R = R_BASE * core.s * core.fit * mat * (1 + core.energy * 0.045 + core.morphKick * 0.06);
    var jit = core.hot * core.hot * 4.0 * core.s;
    var baseMorph = Math.min(1, dt * (1.85 + core.morphKick * 1.6));
    var damp = gatherK > 0.01 ? 0.88 : 0.965;
    var CAM_Z = 3.5, FOCAL = 2.88;
    var emBlend = easeInOut(workState.embrace);
    var isOpNow = workState.prog.active;
    var railFlowSpeed = isOpNow ? (0.065 + Math.min(0.08, workState.lanes.length * 0.02)) : 0.016;

    if (on('tek')) {
      /* Volumetric reactor halo in standby (fades cleanly as TEK wraps the working UI) */
      if (emBlend < 0.96) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var haloR = R * (1.36 + core.energy * 0.15 + Math.sin(clock * 1.6) * 0.04);
        ctx.globalAlpha = clamp((0.26 + core.energy * 0.14 + core.hot * 0.28) * (1 - emBlend), 0, 0.82);
        ctx.drawImage(core.hot > 0.45 ? haloHot : haloNorm, core.x - haloR, core.y - haloR, haloR * 2, haloR * 2);
        ctx.restore();
      }

      drawStandbyReticle(R);

      /* Project all 3D core nodes + smoothly blend into embracing working-UI perimeter */
      for (i = 0; i < N; i++) {
        var tp = shapePoint(name, i, clock);
        var mK = clamp(baseMorph * (0.72 + pStagger[i] * 0.56), 0.02, 1);
        cx3[i] += (tp[0] - cx3[i]) * mK;
        cy3[i] += (tp[1] - cy3[i]) * mK;
        cz3[i] += (tp[2] - cz3[i]) * mK;

        if (swirl) { ovx[i] += -oy[i] * 0.0024 * swirl; ovy[i] += ox[i] * 0.0024 * swirl; }
        ovx[i] = (ovx[i] - ox[i] * gatherK) * damp;
        ovy[i] = (ovy[i] - oy[i] * gatherK) * damp;
        ox[i] += ovx[i]; oy[i] += ovy[i];

        if (leased[i] && !scene.kind && emBlend < 0.35) { pVisible[i] = 0; continue; }
        pVisible[i] = 1;

        var lx = cx3[i], ly = cy3[i], lz = cz3[i];
        var boost = 0;
        if (coreWaves.length && emBlend < 0.85) {
          var llen = Math.hypot(lx, ly, lz) || 1;
          var ux = lx / llen, uy = ly / llen, uz = lz / llen;
          for (j = 0; j < coreWaves.length; j++) {
            var w3 = coreWaves[j];
            var dot = clamp(ux * w3.dx + uy * w3.dy + uz * w3.dz, -1, 1);
            var ang = Math.acos(dot);
            var diff = Math.abs(ang - w3.angle);
            if (diff < 0.46) {
              var wvF = Math.cos((diff / 0.46) * PI * 0.5) * w3.life;
              var disp = wvF * w3.amp;
              lx += ux * disp; ly += uy * disp; lz += uz * disp;
              boost = Math.max(boost, wvF);
            }
          }
        }
        pBoost[i] = boost;

        /* 3-axis rotation (Y -> X -> subtle Z precession) */
        var x1 = lx * cy + lz * sy;
        var z1 = -lx * sy + lz * cy;
        var y2 = ly * cx - z1 * sx;
        var z2 = ly * sx + z1 * cx;
        var x3 = x1 * cz - y2 * szR;
        var y3 = x1 * szR + y2 * cz;

        var persp = FOCAL / Math.max(0.85, CAM_Z - z2);
        var ex = core.x + x3 * R * persp;
        var ey = core.y + y3 * R * persp;

        if (emBlend > 0.002) {
          /* Multi-rail parallel particle streams wrapping the working data UI */
          var railIdx = i % (isOpNow ? Math.max(2, Math.min(4, workState.lanes.length + 1)) : 2);
          var dirR = (railIdx % 2 === 0) ? 1 : -1;
          var uPerim = (i / N) + clock * railFlowSpeed * dirR * (1 + railIdx * 0.22);
          var railOff = (railIdx - 0.5) * (isOpNow ? 5.5 : 3.5) + Math.sin(clock * 2.4 + i * 0.17) * (isOpNow ? 2.4 : 1.1);
          perimeterPoint(workState.rect, uPerim, 12, railOff, _wp);
          px2[i] = mixn(ex, _wp[0], emBlend) + ox[i];
          py2[i] = mixn(ey, _wp[1], emBlend) + oy[i];
        } else {
          px2[i] = ex + ox[i] + (jit ? (Math.random() - 0.5) * jit : 0);
          py2[i] = ey + oy[i] + (jit ? (Math.random() - 0.5) * jit : 0);
        }
        pz2[i] = z2;
        pDepth[i] = clamp((z2 + 1.2) / 2.4, 0, 1);
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      /* Subtle internal synaptic filaments during standby/morphs (pure intelligence feel) */
      if (emBlend < 0.35 && Q.links > 0) {
        var linkAlpha = (0.09 + core.morphKick * 0.14 + Math.min(0.10, core.energy * 0.06)) * (1 - emBlend * 2.8);
        if (linkAlpha > 0.01) {
          ctx.strokeStyle = rgba(second, linkAlpha);
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          var stepL = Math.max(3, Math.floor(N / Q.links));
          var maxDist2 = (R * 0.42) * (R * 0.42);
          for (i = 0; i < N - stepL; i += stepL) {
            if (!pVisible[i] || pz2[i] < -0.1) continue;
            var j2 = (i + 7) % N;
            if (!pVisible[j2] || pz2[j2] < -0.1) continue;
            var ldx = px2[i] - px2[j2], ldy = py2[i] - py2[j2];
            if (ldx * ldx + ldy * ldy < maxDist2) {
              ctx.moveTo(px2[i], py2[i]);
              ctx.lineTo(px2[j2], py2[j2]);
            }
          }
          ctx.stroke();
        }
      }

      /* Pure nano-particle 3D core rendered in 2 depth passes */
      var mainSp = core.hot > 0.6 ? spHot : core.hot > 0.32 ? spWarm : spAccent;
      var sScale = Math.min(core.s, 1.85) * (0.76 + core.fit * 0.24) * mixn(1.0, 0.58, emBlend);
      for (var pass = 0; pass < 2; pass++) {
        for (i = 0; i < N; i++) {
          if (!pVisible[i]) continue;
          var isFront = pz2[i] >= 0;
          if ((pass === 0 && isFront) || (pass === 1 && !isFront)) continue;
          /* When embracing in calm conversation (not actively executing), keep perimeter particles crisp & airy */
          if (emBlend > 0.6 && !isOpNow && (i % 2 === 1)) continue;
          var dep = pDepth[i], bst = pBoost[i];
          var sz = (4.2 + dep * 5.6 + bst * 4.4) * sScale;
          var alphaBase = emBlend > 0.5
            ? (isOpNow ? (0.42 + dep * 0.48) : (0.20 + dep * 0.28))
            : (0.24 + dep * 0.72 + core.energy * 0.10 + bst * 0.45);
          ctx.globalAlpha = clamp(alphaBase, 0, 1);
          var role = pRole[i];
          var sp = (core.hot >= 0.35) ? mainSp : (role === 2 ? spWhite : role === 1 ? spSecond : mainSp);
          ctx.drawImage(sp, px2[i] - sz * 0.5, py2[i] - sz * 0.5, sz, sz);
        }
      }
      ctx.restore();

      /* Render working-UI embrace conduit, parallel streams & live progress rail */
      drawWorkEmbrace(now);
    }

    /* 5. Thermal sparks + overload shards */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (i = sparks.length - 1; i >= 0; i--) {
      var spk = sparks[i]; spk.l -= dt * 2.1;
      if (spk.l <= 0) { sparks.splice(i, 1); continue; }
      spk.x += Math.cos(spk.a) * spk.v; spk.y += Math.sin(spk.a) * spk.v;
      ctx.globalAlpha = spk.l * 0.9;
      ctx.drawImage(spHot, spk.x - 3.5, spk.y - 3.5, 7, 7);
    }
    for (i = shards.length - 1; i >= 0; i--) {
      var sh = shards[i]; sh.life -= dt * 0.68;
      if (sh.life <= 0) { shards.splice(i, 1); continue; }
      sh.x += sh.vx; sh.y += sh.vy; sh.vx *= 0.955; sh.vy *= 0.955;
      ctx.globalAlpha = sh.life;
      ctx.strokeStyle = sh.hot ? hotS : accentS;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(sh.x + Math.cos(sh.rot) * sh.l * sh.life, sh.y + Math.sin(sh.rot) * sh.l * sh.life);
      ctx.stroke();
    }

    /* 6. Curved nanite flights with velocity ribbon trails */
    for (i = flights.length - 1; i >= 0; i--) {
      var fl = flights[i], k = (now - fl.t0) / fl.dur;
      if (k >= 1) {
        if (fl.nodeIdx >= 0) releaseNode(fl.nodeIdx);
        if (fl.buildRef && !fl.buildRef.done) {
          fl.buildRef.arrivedSlice = Math.max(fl.buildRef.arrivedSlice, fl.sliceIdx);
          if (fl.buildRef.welds.length < 36) fl.buildRef.welds.push({ x: fl.x1, y: fl.y1, life: 1 });
        }
        flights.splice(i, 1);
        if (fl.back) core.energy = Math.min(2, core.energy + 0.025);
        continue;
      }
      var e2 = easeInOut(k), im = 1 - e2;
      var fx = im * im * fl.x0 + 2 * im * e2 * fl.cxm + e2 * e2 * fl.x1;
      var fy = im * im * fl.y0 + 2 * im * e2 * fl.cym + e2 * e2 * fl.y1;
      var alpha = k < 0.12 ? (k / 0.12) * 0.92 : (k < 0.84 ? 0.92 : ((1 - k) / 0.16) * 0.92);

      var tPrev = Math.max(0, e2 - 0.14), imp = 1 - tPrev;
      var tx = imp * imp * fl.x0 + 2 * imp * tPrev * fl.cxm + tPrev * tPrev * fl.x1;
      var ty = imp * imp * fl.y0 + 2 * imp * tPrev * fl.cym + tPrev * tPrev * fl.y1;
      ctx.strokeStyle = rgba(fl.c ? second : activeCol, alpha * 0.48);
      ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(fx, fy); ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.drawImage(fl.c ? spSecond : spAccent, fx - 4.2, fy - 4.2, 8.4, 8.4);
    }
    ctx.restore();

    drawSceneFrontier();
    drawGlyphGrains(now);
    updateGlyphs(now);
  }

  function boot() {
    resize();
    core.formSince = performance.now();
    var wantIntro = on('intro') && full && !window.__hxNanoIntroDone;
    window.__hxNanoIntroDone = true;
    if (wantIntro) playIntro();
    lastT = performance.now();
    raf = requestAnimationFrame(frame);
  }

  listen(document, 'visibilitychange', function () {
    if (document.hidden) {
      cancelAnimationFrame(raf); raf = 0;
    } else if (!raf && !disposed) {
      lastT = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });

  window.__hxNano = {
    version: '4.0.0',
    getStats: function () {
      return {
        version: '4.0.0',
        form: core.form,
        scene: scene.kind,
        radius: Math.round(R_BASE),
        embrace: +workState.embrace.toFixed(2),
        activeLanes: workState.lanes.length,
        progress: +workState.prog.val.toFixed(2),
        phase: workState.prog.label,
        heat: +heat.toFixed(2),
        flights: flights.length,
        leased: leasedCount,
        jobs: jobs.length,
        swarm: swarm.length,
        nodes: N,
        quality: o.graphics || 'medium',
        blasts: stats.blasts,
        waves: stats.waves,
        glyphs: stats.glyphs,
        assemblies: stats.assemblies,
        dissolves: stats.dissolves,
        reclaims: stats.reclaims,
        forms: stats.forms,
        tools: tools,
        rafLoops: raf ? 1 : 0
      };
    }
  };

  boot();

  return function cleanup() {
    disposed = true;
    cancelAnimationFrame(raf); raf = 0;
    clearTimeout(sceneTimer);
    clearTimeout(workScanPending);
    timers.forEach(clearInterval);
    cleanups.forEach(function (f) { try { f(); } catch (e) {} });
    if (mo) mo.disconnect();
    for (var a = 0; a < activeAnims.length; a++) { try { activeAnims[a].cancel(); } catch (e) {} }
    for (var b0 = 0; b0 < builds.length; b0++) finishBuild(builds[b0], false);
    builds.length = 0;
    for (var d0 = 0; d0 < dissolves.length; d0++) finishDissolve(dissolves[d0], false);
    dissolves.length = 0;
    busFns.forEach(function (b) { try { bus.off(b[0], b[1]); } catch (e) {} });
    if (hlOk) {
      for (var h2 = 0; h2 < prevHl.length; h2++) {
        CSS.highlights.delete(prevHl[h2][0]);
        if (prevHl[h2][1]) CSS.highlights.set(prevHl[h2][0], prevHl[h2][1]);
      }
    }
    releaseHeroSuppress();
    releasePrompts();
    endScene();
    if (hit) hit.remove();
    canvas.remove();
    delete window.__hxNano;
    ['data-hx-theme', 'data-hx-lattice', 'data-hx-scene', 'data-hx-backdrop'].forEach(function (x) {
      root.removeAttribute(x);
    });
  };
})

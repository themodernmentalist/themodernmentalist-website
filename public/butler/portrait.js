// The Butler's portrait: an engraving woven from lines of code, drawn on a canvas.
// Phases: dormant (scattered code), present (assembles), speaking (shimmers), still.
// framing "eye" crops to his eye for the door hatch; `lean` pushes in from face to eye.
(function () {
  var CODE = "class Butler(Gentleman): est=1879; def greet(self, guest): return 'Good evening.' if guest.wants(edwin): diary.check(date) else: tea.pour(earl_grey); decorum=True; patience-=1; for enquiry in inbox: reply(enquiry, tone='dry'); while edwin.antics(): sigh(); 0x1F 0xA7 await silver.polish(); RSVP.confirm(guests) # please don't ask how ";
  var SRC_URL = '/butler/assets/portrait.json';
  var SRC = null, WAIT = [];

  function rnd(i, s) { var x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }

  function load(cb) {
    if (SRC) { cb(SRC); return; }
    WAIT.push(cb);
    if (WAIT.length > 1) return;
    fetch(SRC_URL).then(function (r) { return r.json(); }).then(function (j) {
      var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
      var lut = new Uint8Array(128);
      for (var i = 0; i < 64; i++) lut[A.charCodeAt(i)] = i;
      var n = j.w * j.h, lum = new Float32Array(n);
      var c = document.createElement('canvas');
      c.width = j.w; c.height = j.h;
      var x = c.getContext('2d');
      var id = x.createImageData(j.w, j.h);
      for (var k = 0; k < n; k++) {
        var v = lut[j.d.charCodeAt(k)] / 63;
        lum[k] = v;
        id.data[k * 4] = 216; id.data[k * 4 + 1] = 186; id.data[k * 4 + 2] = 124;
        id.data[k * 4 + 3] = Math.round(Math.pow(v, 0.85) * 255);
      }
      x.putImageData(id, 0, 0);
      SRC = { w: j.w, h: j.h, lum: lum, base: c };
      var waiting = WAIT; WAIT = [];
      waiting.forEach(function (f) { f(SRC); });
    }).catch(function () { WAIT = []; });
  }

  function Portrait(host, props) {
    var self = this;
    this.props = Object.assign({ phase: 'still', brow: false, lean: false, codeMix: 0.5, framing: 'bust', w: 420, h: 520 }, props);
    this.cv = document.createElement('canvas');
    this.cv.style.display = 'block';
    this.cv.style.width = this.props.w + 'px';
    this.cv.style.height = this.props.h + 'px';
    if (this.props.framing !== 'eye') this.cv.style.filter = 'drop-shadow(0 0 8px rgba(216, 184, 120, 0.22))';
    host.appendChild(this.cv);
    this.raf = null; this.asm = null; this.dis = null;
    this.browAmt = this.props.brow ? 1 : 0;
    this.tick = function (now) { self.raf = null; self.frame(now); };
    load(function (src) { self.src = src; self.build(); self.kick(); });
  }

  Portrait.prototype.set = function (patch) {
    var prev = this.props;
    this.props = Object.assign({}, prev, patch);
    var a = prev.phase, b = this.props.phase;
    if (a !== b) {
      if (a === 'dormant' && b !== 'assembling') { this.asm = performance.now(); this.dis = null; }
      else if (b === 'dormant' && a !== 'assembling') { this.dis = performance.now(); this.asm = null; }
    }
    this.kick();
  };

  Portrait.prototype.geo = function () {
    var p = this.props, CW = p.w, CH = p.h, eye = p.framing === 'eye', V, E = null;
    if (eye) {
      var fw = 240, fh = fw * CH / CW, ew = 96, eh = ew * CH / CW;
      V = { x: 0, y: 168 - fh / 2, w: fw, h: fh };
      E = { x: 110 - ew / 2, y: 149 - eh / 2, w: ew, h: eh };
    } else V = { x: 0, y: 0, w: 318, h: 394 };
    return { CW: CW, CH: CH, eye: eye, V: V, E: E };
  };

  Portrait.prototype.build = function () {
    var g = this.geo(), src = this.src, cv = this.cv;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(g.CW * dpr); cv.height = Math.round(g.CH * dpr);
    var mix = this.props.codeMix, floor = 0.18 + 0.74 * mix;
    var fs = g.eye ? 6 : 4.6, adv = fs * 0.6, lh = fs * 0.85;
    var sx = g.V.w / g.CW, sy = g.V.h / g.CH;
    var ad = dpr * (g.eye ? 2.5 : 1);
    var full = document.createElement('canvas'), fin = document.createElement('canvas');
    full.width = fin.width = Math.round(g.CW * ad); full.height = fin.height = Math.round(g.CH * ad);
    var fc = full.getContext('2d'), gc = fin.getContext('2d');
    [fc, gc].forEach(function (c) {
      c.setTransform(ad, 0, 0, ad, 0, 0);
      c.font = fs + 'px ui-monospace, Menlo, Consolas, monospace';
      c.textBaseline = 'top';
      c.fillStyle = '#f2daa6';
    });
    var segs = [], SEG = 36, L = CODE.length, r = 0;
    for (var y = 1; y < g.CH; y += lh, r++) {
      var idx = (r * 37) % L, has = {};
      for (var x = 0; x < g.CW; x += adv) {
        var ch = CODE.charAt(idx++ % L);
        var lx = Math.min(src.w - 1, Math.max(0, Math.floor(g.V.x + (x + adv / 2) * sx)));
        var ly = Math.min(src.h - 1, Math.max(0, Math.floor(g.V.y + (y + lh / 2) * sy)));
        var v = src.lum[ly * src.w + lx];
        if (v > 0.1 && ch !== ' ') {
          var a = Math.min(1, v * 1.35);
          var t = Math.max(0, Math.min(1, (x / g.CW - 0.35) / 0.5));
          var w = g.eye ? 0.35 : floor + (1 - floor) * t * t * (3 - 2 * t);
          fc.globalAlpha = a; fc.fillText(ch, x, y);
          gc.globalAlpha = a * w; gc.fillText(ch, x, y);
          has[Math.floor(x / SEG)] = 1;
        }
      }
      for (var k in has) {
        var i = segs.length;
        segs.push({
          x: k * SEG, y: y - 1, w: SEG, h: lh + 2,
          d: 520 * (y / g.CH) + 420 * rnd(i, 4),
          dx: (rnd(i, 1) < 0.5 ? -1 : 1) * (120 + rnd(i, 2) * 380) * (g.CW / 420),
          dy: (rnd(i, 3) - 0.5) * 30,
          q: rnd(i, 5)
        });
      }
    }
    this.g = g; this.dpr = dpr; this.ad = ad; this.full = full; this.fin = fin; this.segs = segs;
    this.baseA = g.eye ? 1 : 0.95 - 0.7 * mix;
  };

  Portrait.prototype.kick = function () { if (!this.raf && this.full) this.raf = requestAnimationFrame(this.tick); };

  Portrait.prototype.mode = function (now) {
    var ph = this.props.phase;
    if (this.asm != null) { if (now - this.asm < 2600) return 'assemble'; this.asm = null; }
    if (this.dis != null) { if (now - this.dis < 1000) return 'dissolve'; this.dis = null; }
    if (ph === 'dormant' || ph === 'assembling' || ph === 'speaking') return ph;
    return 'still';
  };

  Portrait.prototype.frame = function (now) {
    if (!this.full) return;
    var target = this.props.brow ? 1 : 0;
    this.browAmt += (target - this.browAmt) * 0.2;
    if (Math.abs(target - this.browAmt) < 0.004) this.browAmt = target;
    var lt = this.props.lean ? 1 : 0;
    if (this.leanAmt == null) this.leanAmt = lt;
    if (this.leanAmt !== lt) {
      this.leanAmt += (lt > this.leanAmt ? 1 : -1) * 0.022;
      if (Math.abs(lt - this.leanAmt) < 0.022) this.leanAmt = lt;
    }
    var m = this.mode(now), ctx = this.cv.getContext('2d'), d = this.dpr, g = this.g;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, g.CW, g.CH);
    var cam = this.camera();
    ctx.setTransform(d * cam.z, 0, 0, d * cam.z, -cam.ox * d * cam.z, -cam.oy * d * cam.z);
    if (m === 'dormant') this.segs.forEach(function (s) { this.seg(ctx, s, s.dx, s.dy, 0.16); }, this);
    else if (m === 'assemble') this.assemble(ctx, now - this.asm);
    else if (m === 'assembling') this.assemble(ctx, 850);
    else if (m === 'dissolve') this.dissolve(ctx, now - this.dis);
    else {
      this.drawBase(ctx, 1);
      if (m === 'speaking') this.shimmer(ctx);
    }
    if (this.browAmt > 0.01 && m !== 'dormant') this.warp(ctx, this.browAmt);
    if (m === 'assemble' || m === 'dissolve' || m === 'speaking' || this.browAmt !== target || this.leanAmt !== lt) this.kick();
  };

  Portrait.prototype.camera = function () {
    var g = this.g;
    if (!g.eye) { this.curV = g.V; return { z: 1, ox: 0, oy: 0 }; }
    var t = this.leanAmt || 0, e = t * t * (3 - 2 * t), F = g.V, E = g.E;
    var V = { x: F.x + (E.x - F.x) * e, y: F.y + (E.y - F.y) * e, w: F.w + (E.w - F.w) * e, h: F.h + (E.h - F.h) * e };
    this.curV = V;
    var s = F.w / g.CW;
    return { z: F.w / V.w, ox: (V.x - F.x) / s, oy: (V.y - F.y) / s };
  };

  Portrait.prototype.seg = function (ctx, s, ox, oy, a) {
    if (a <= 0.01) return;
    var d = this.ad;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(this.full, s.x * d, s.y * d, s.w * d, s.h * d, s.x + ox, s.y + oy, s.w, s.h);
  };

  Portrait.prototype.drawBase = function (ctx, alpha) {
    if (alpha <= 0) return;
    var g = this.g;
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = alpha * this.baseA;
    ctx.drawImage(this.src.base, g.V.x, g.V.y, g.V.w, g.V.h, 0, 0, g.CW, g.CH);
    ctx.globalAlpha = alpha;
    ctx.drawImage(this.fin, 0, 0, this.fin.width, this.fin.height, 0, 0, g.CW, g.CH);
    ctx.restore();
  };

  Portrait.prototype.assemble = function (ctx, t) {
    var rev = Math.max(0, Math.min(1, (t - 1300) / 1100));
    var re = rev * rev * (3 - 2 * rev);
    this.segs.forEach(function (s) {
      var p = Math.max(0, Math.min(1, (t - s.d) / 900));
      var e = 1 - Math.pow(1 - p, 3);
      this.seg(ctx, s, s.dx * (1 - e), s.dy * (1 - e), (0.16 + 0.84 * Math.min(1, p * 1.5)) * (1 - re));
    }, this);
    this.drawBase(ctx, re);
  };

  Portrait.prototype.dissolve = function (ctx, t) {
    var b = Math.max(0, 1 - t / 350);
    this.drawBase(ctx, b);
    this.segs.forEach(function (s) {
      var p = Math.max(0, Math.min(1, (t - s.q * 300) / 700));
      var e = p * p * p;
      this.seg(ctx, s, s.dx * e, s.dy * e, Math.min(1, (1 - b) * 1.5) * (1 - 0.84 * e));
    }, this);
  };

  Portrait.prototype.shimmer = function (ctx) {
    if (Math.random() < 0.4) {
      for (var i = 0; i < 10; i++) {
        var s = this.segs[(Math.random() * this.segs.length) | 0];
        this.seg(ctx, s, (Math.random() - 0.5) * 8, 0, 0.55);
      }
    }
  };

  // Raises his eyebrow by stretching the strip of canvas above his spectacles.
  Portrait.prototype.warp = function (ctx, amt) {
    var g = this.g, d = this.dpr, V = this.curV || g.V;
    var sx = V.w / g.CW, sy = V.h / g.CH;
    var X0 = (84 - V.x) / sx, X1 = (140 - V.x) / sx;
    var yA = (Math.max(100, V.y) - V.y) / sy, yb = (137 - V.y) / sy, yB = (140 - V.y) / sy;
    var dy = amt * 4.5 / sy, w = X1 - X0, h = yB - yA;
    if (w <= 0 || h <= 0 || yb - yA - dy <= 0) return;
    if (!this.wc) this.wc = document.createElement('canvas');
    var wc = this.wc;
    wc.width = Math.ceil(w * d); wc.height = Math.ceil(h * d);
    var c = wc.getContext('2d');
    c.drawImage(this.cv, X0 * d, yA * d, w * d, (yb - yA) * d, 0, 0, w * d, (yb - yA - dy) * d);
    c.drawImage(this.cv, X0 * d, yb * d, w * d, (yB - yb) * d, 0, (yb - yA - dy) * d, w * d, (yB - yb + dy) * d);
    var stops = function (gr) {
      gr.addColorStop(0, 'rgba(0, 0, 0, 0)'); gr.addColorStop(0.22, 'rgba(0, 0, 0, 1)');
      gr.addColorStop(0.78, 'rgba(0, 0, 0, 1)'); gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      return gr;
    };
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = stops(c.createLinearGradient(0, 0, w * d, 0));
    c.fillRect(0, 0, w * d, h * d);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = stops(ctx.createLinearGradient(X0 * d, 0, X1 * d, 0));
    ctx.fillRect(X0 * d, yA * d, w * d, h * d);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(wc, X0 * d, yA * d);
    ctx.restore();
  };

  window.ButlerPortrait = Portrait;
})();

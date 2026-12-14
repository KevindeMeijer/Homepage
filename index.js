(function () {
  // the address is put together here, so it isn't sitting in the page for scrapers
  var addr = ['hello', 'devmeijer.com'].join('@');
  var mail = document.getElementById('mail');
  mail.href = 'mailto:' + addr;
  document.getElementById('mailText').textContent = addr;
  document.getElementById('yr').textContent = new Date().getFullYear();

  var cv = document.getElementById('sky'), cx = cv.getContext('2d');
  if (!cx) return;
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAPER = [243, 239, 232], OR = [255, 106, 61];
  var SCENES = [[74, 134, 255], [255, 164, 46], [34, 211, 182], [82, 228, 108], [185, 100, 255], [143, 107, 255]];
  var W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, fx = null;
  var ptr = { x: -1e4, y: -1e4, on: false, vx: 0, vy: 0 }, boost = 0, shocks = [];
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'; }
  function dotCenter() { var r = document.querySelector('.wm .dot').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // a few hundred faint dots far behind the stars
  var dust = [];
  function seedDust() {
    dust = [];
    var n = Math.max(60, Math.min(220, Math.round(W * H / 9000)));
    for (var i = 0; i < n; i++) dust.push({ x: Math.random() * W, y: Math.random() * H, r: rnd(0.4, 1.1), a: rnd(0.08, 0.35), ph: Math.random() * 6.3 });
  }
  function drawDust(dt) {
    for (var i = 0; i < dust.length; i++) {
      var d = dust[i];
      d.x += Math.sin(d.y * 0.003 + t * 0.05) * 3 * dt; d.y -= 2 * dt;
      if (d.y < -4) d.y += H + 8; if (d.x < -4) d.x += W + 8; else if (d.x > W + 4) d.x -= W + 8;
      cx.fillStyle = rgba(PAPER, d.a * (0.7 + 0.3 * Math.sin(t * 1.3 + d.ph)));
      cx.fillRect(d.x, d.y, d.r * 1.6, d.r * 1.6);
    }
  }

  // WARP: stars stream out of the logo dot, like the jump on the new site. Moving the mouse speeds it up,
  // hovering a button goes to full hyperspace, a click gives a short burst.
  var Warp = {
    init: function () {
      var n = Math.round(Math.min(1300, Math.max(420, W * H / 1100)));
      this.S = [];
      for (var i = 0; i < n; i++) this.S.push(this.spawn({}, true));
      this.v = 0.5;
    },
    spawn: function (s, any) {
      var a = Math.random() * 6.283, r = Math.pow(Math.random(), 0.6);
      s.x = Math.cos(a) * r; s.y = Math.sin(a) * r; s.z = any ? rnd(0.05, 3) : rnd(2.7, 3); s.pz = s.z;
      s.col = Math.random() < 0.12 ? OR : (Math.random() < 0.06 ? SCENES[(Math.random() * 6) | 0] : PAPER);
      return s;
    },
    step: function (dt) {
      var target = 0.5 + boost * 2.4 + Math.min(1.2, Math.hypot(ptr.vx, ptr.vy) / 4000);
      this.v += (target - this.v) * Math.min(1, dt * 2.2);
      for (var i = 0; i < this.S.length; i++) {
        var s = this.S[i]; s.pz = s.z; s.z -= this.v * dt;
        if (s.z < 0.03) { this.spawn(s, false); s.pz = s.z; }
      }
      this.c = dotCenter();
    },
    draw: function () {
      cx.clearRect(0, 0, W, H); drawDust(this.dt || 0.016);
      var c = this.c || dotCenter(), f = Math.max(W, H) * 0.42, win = 0.05 + this.v * 0.06;
      cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round'; cx.lineJoin = 'round';
      for (var i = 0; i < this.S.length; i++) {
        var s = this.S[i], x = c[0] + s.x / s.z * f, y = c[1] + s.y / s.z * f;
        var pz = s.z + this.v * win + 0.01, px = c[0] + s.x / pz * f, py = c[1] + s.y / pz * f;
        var a = Math.min(1, (3 - s.z) / 1.4) * Math.min(1, 0.25 + 0.9 / (s.z + 0.4)) * 0.85;
        cx.lineWidth = 0.4 + 1.5 / (s.z + 0.6);
        var col = s.col;
        if (!MB || Math.max(x, px) < MB[0] || Math.min(x, px) > MB[2] || Math.max(y, py) < MB[1] || Math.min(y, py) > MB[3]) {
          cx.strokeStyle = rgba(col, a);
          cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x, y); cx.stroke();
          continue;
        }
        // near the text: the streak stays straight (it still comes from the dot), but it dims along the
        // stretch where it passes behind a word; one line with a gradient, so there are no seams
        var len = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py)), n = Math.max(2, Math.min(16, Math.ceil(len / 10)));
        var fs = [], lo = 1, hi = 0;
        for (var k = 0; k <= n; k++) { var fv = shade(px + (x - px) * k / n, py + (y - py) * k / n); fs.push(fv); if (fv < lo) lo = fv; if (fv > hi) hi = fv; }
        if (hi - lo < 0.04) cx.strokeStyle = rgba(col, a * (lo + hi) / 2);
        else {
          var gr = cx.createLinearGradient(px, py, x, y);
          for (var k2 = 0; k2 <= n; k2++) gr.addColorStop(k2 / n, rgba(col, a * fs[k2]));
          cx.strokeStyle = gr;
        }
        cx.beginPath(); cx.moveTo(px, py); cx.lineTo(x, y); cx.stroke();
      }
      var g = cx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 90);
      g.addColorStop(0, 'rgba(255,106,61,' + Math.min(0.5, 0.14 + this.v * 0.1).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,106,61,0)');
      cx.fillStyle = g; cx.fillRect(c[0] - 90, c[1] - 90, 180, 180);
      cx.globalCompositeOperation = 'source-over';
    },
    calmDraw: function () { this.c = dotCenter(); this.v = 0.35; cx.clearRect(0, 0, W, H); this.draw(); }
  };


  // Readability: the stars still stream straight out of the logo dot, but wherever a streak passes behind
  // the text it dims to a faint trace, with a soft edge just around each line, so the words stay clear.
  var MR = [], MB = null, EDGE = 16;
  function measureText() {
    MR = []; MB = null;
    ['.status', '.meta', '.wm .w', '.line', '.sub', '.cta', 'footer'].forEach(function (q) {
      Array.prototype.forEach.call(document.querySelectorAll(q), function (el) {
        var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
        var o = { cx: (r.left + r.right) / 2, cy: (r.top + r.bottom) / 2, hx: r.width / 2 + 6, hy: r.height / 2 + 4 };
        o.r = Math.min(12, o.hy); MR.push(o);
        var bx = [o.cx - o.hx - EDGE, o.cy - o.hy - EDGE, o.cx + o.hx + EDGE, o.cy + o.hy + EDGE];
        MB = MB ? [Math.min(MB[0], bx[0]), Math.min(MB[1], bx[1]), Math.max(MB[2], bx[2]), Math.max(MB[3], bx[3])] : bx;
      });
    });
  }
  function shade(x, y) { // how bright a streak may be here: 1 in the open, about 0.1 behind the text
    if (x < MB[0] || x > MB[2] || y < MB[1] || y > MB[3]) return 1;
    var d = 1e9;
    for (var i = 0; i < MR.length; i++) {
      var o = MR[i], qx = Math.abs(x - o.cx) - (o.hx - o.r), qy = Math.abs(y - o.cy) - (o.hy - o.r);
      if (qx > EDGE + o.r || qy > EDGE + o.r) continue;
      var e = Math.sqrt(Math.max(qx, 0) * Math.max(qx, 0) + Math.max(qy, 0) * Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - o.r;
      if (e < d) d = e;
    }
    if (d >= EDGE) return 1;
    var q = (d + 2) / (EDGE + 2); q = q < 0 ? 0 : q; q = q * q * (3 - 2 * q);
    return 0.1 + 0.9 * q;
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function setup() {
    size(); seedDust();
    measureText();
    clearTimeout(setup.t1); clearTimeout(setup.t2); // again once the text has slid into place
    setup.t1 = setTimeout(measureText, 1300); setup.t2 = setTimeout(function () { measureText(); if (calm) fx.calmDraw(); }, 2600);
    fx = Warp;
    fx.init();
    if (calm) fx.calmDraw();
  }
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; t += dt;
    boost = Math.max(document.body.classList.contains('fx-hover') ? 1 : 0, boost - dt * 0.8);
    for (var i = shocks.length - 1; i >= 0; i--) { shocks[i].a += dt; if (shocks[i].a > 1.6) shocks.splice(i, 1); }
    ptr.vx *= Math.exp(-dt * 6); ptr.vy *= Math.exp(-dt * 6);
    fx.dt = dt; fx.step(dt); fx.draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!calm && !raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  // start once the fonts are in, so the logo dot (where the stars come from) is in its final place
  var go = function () { setup(); start(); };
  if (document.fonts && document.fonts.ready) { var done = false; document.fonts.ready.then(function () { if (!done) { done = true; go(); } }); setTimeout(function () { if (!done) { done = true; go(); } }, 1500); }
  else go();

  var rt = 0;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { stop(); setup(); start(); }, 200); });
  window.addEventListener('pointermove', function (e) {
    if (ptr.on) { ptr.vx = (e.clientX - ptr.x) * 60; ptr.vy = (e.clientY - ptr.y) * 60; }
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = e.pointerType === 'mouse';
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', function () { ptr.on = false; ptr.x = ptr.y = -1e4; });
  window.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest('a,button')) return;
    shocks.push({ x: e.clientX, y: e.clientY, a: 0 }); boost = Math.max(boost, 0.6);
  }, { passive: true });
  Array.prototype.forEach.call(document.querySelectorAll('.cta'), function (a) {
    a.addEventListener('pointerenter', function () { document.body.classList.add('fx-hover'); });
    a.addEventListener('pointerleave', function () { document.body.classList.remove('fx-hover'); });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });

})();

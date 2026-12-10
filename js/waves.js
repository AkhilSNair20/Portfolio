/* =========================================================
   Wavy background: thin flowing lines drawn on a <canvas>.
   The lines bend away from the mouse as it moves over them.
   ========================================================= */
window.initWaves = function (canvas, opts) {
  opts = opts || {};
  const ctx = canvas.getContext('2d');
  const LINES = 20;
  let w = 0, h = 0, t = 0, raf = 0;
  let running = false, onScreen = true;
  const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!running) draw();
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    // ease the "mouse bump" toward the real mouse so it feels liquid
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(59,123,255,0)');
    grad.addColorStop(0.3, 'rgba(59,123,255,1)');
    grad.addColorStop(0.7, 'rgba(127,178,255,1)');
    grad.addColorStop(1, 'rgba(59,123,255,0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1;

    for (let i = 0; i < LINES; i++) {
      const p = i / (LINES - 1);
      const base = h * (0.36 + p * 0.62);
      const amp = h * (0.03 + 0.05 * p);
      ctx.globalAlpha = 0.07 + 0.3 * (1 - Math.min(1, Math.abs(p - 0.5) * 2));
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += 10) {
        let y = base
          + Math.sin(x * 0.0035 + t * 0.5 + i * 0.28) * amp
          + Math.sin(x * 0.009 - t * 0.8 + i * 0.6) * amp * 0.35;
        const dx = x - mouse.x, dy = y - mouse.y;
        const f = Math.exp(-(dx * dx) / (2 * 160 * 160) - (dy * dy) / (2 * 110 * 110));
        y += (dy >= 0 ? 1 : -1) * f * 55;
        if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function loop() { t += 0.016; draw(); raf = requestAnimationFrame(loop); }
  function start() {
    if (running || opts.reduce || !onScreen || document.hidden) return;
    running = true; raf = requestAnimationFrame(loop);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', function (e) {
    const r = canvas.getBoundingClientRect();
    mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top;
  });
  // pause when the hero is scrolled away or the tab is hidden (saves battery)
  new IntersectionObserver(function (entries) {
    onScreen = entries[0].isIntersecting; onScreen ? start() : stop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });

  resize();
  start();
  return { start: start, stop: stop, time: function () { return t; }, isRunning: function () { return running; } };
};

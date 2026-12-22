/* Hero: washes the illustrated house from dirty to clean once per session (about 2.6 seconds).
   The two states are pre-rendered images, so the page never waits for this script. */
(function hero() {
  const stage = $('#stage'), img = $('#stageImg'), cv = $('#scene'), btn = $('#replayBtn'), chip = $('#chipText');
  if (!img || !cv.getContext) return;
  const ctx = cv.getContext('2d'), gbuf = document.createElement('canvas'), gctx = gbuf.getContext('2d');
  const TL = { wash: .25, washEnd: 2.2, total: 2.6 };
  // World units. The image covers this rectangle; the wash moves left to right across it.
  const IMG = { x: 550, y: 128.75, w: 1700, h: 1232.5 }, WAVE = [640, 2310], ROWS = [120, 1370], ROW = 6;
  const FOCUS_Y = .35;                                     // must match object-position in site.css
  let CW, CH, DPR, clean, dirty, clock = 0, last = 0, raf = 0, rows, jitter, waveX, drops = [], mist = [], wand = null;

  const lerp = (a, b, t) => a + (b - a) * t;
  const wallTop = x => x > 1080 && x < 1320 ? 420 + Math.abs(x - 1200) * 1.07 : x < 1640 ? 548 : x < 2060 ? 786 : 1000;

  function size() {
    CW = stage.clientWidth; CH = stage.clientHeight; DPR = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = gbuf.width = Math.round(CW * DPR); cv.height = gbuf.height = Math.round(CH * DPR);
  }
  function camera(t) {                                     // starts and ends exactly on the still image, leaning in between
    const s0 = Math.max(CW / IMG.w, CH / IMG.h), z = 1 + .1 * Math.sin(Math.PI * clamp(t / TL.total, 0, 1)), s = s0 * z;
    const ox = IMG.x + (IMG.w - CW / s0) / 2, oy = IMG.y + (IMG.h - CH / s0) * FOCUS_Y, px = 1400, py = 850;
    return { s, x: px - (px - ox) / z, y: py - (py - oy) / z };
  }
  function mask(shift) {
    const p = new Path2D(); p.moveTo(0, ROWS[0]);
    rows.forEach((x, i) => p.lineTo(x - shift, ROWS[0] + i * ROW));
    p.lineTo(0, ROWS[1]); p.closePath(); return p;
  }
  function wash(t) {
    const u = clamp((t - TL.wash) / (TL.washEnd - TL.wash), 0, 1);
    if (!u) return null;
    waveX = lerp(WAVE[0], WAVE[1], -(Math.cos(Math.PI * u) - 1) / 2);
    const top = wallTop(waveX + 30), y = (top + 1066) / 2 + (1066 - top) / 2 * Math.sin((t - TL.wash) * Math.PI * 3.2), x = waveX + 34;
    rows.forEach((r, i) => {
      const d = Math.abs(ROWS[0] + i * ROW - y);
      if (d < 60) r = Math.max(r, x - d * .3);
      rows[i] = Math.max(r, waveX - 110 - jitter[i]);
    });
    return u < 1 ? [x, y] : null;
  }
  function spray(cam, hit) {
    const k = Math.min(CW, CH) / 640, hx = (hit[0] - cam.x) * cam.s, hy = (hit[1] - cam.y) * cam.s;
    const to = [hx - 150 * k, hy + 230 * k + (CH - hy) * .12];
    wand = wand ? [lerp(wand[0], to[0], .3), lerp(wand[1], to[1], .3)] : to;
    const [tx, ty] = wand, L = Math.hypot(hx - tx, hy - ty) || 1, ux = (hx - tx) / L, uy = (hy - ty) / L, sp = .08 * L;
    const line = (a, b, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(tx - ux * a * k, ty - uy * a * k); ctx.lineTo(tx - ux * b * k, ty - uy * b * k); ctx.stroke(); };
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const fan = ctx.createLinearGradient(tx, ty, hx, hy); fan.addColorStop(0, 'rgba(255,255,255,.9)'); fan.addColorStop(1, 'rgba(215,238,255,.4)');
    ctx.fillStyle = fan; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx - uy * sp, hy + ux * sp); ctx.lineTo(hx + uy * sp, hy - ux * sp); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.3, v = (2 + Math.random() * 8) * k;
      drops.push({ x: hx, y: hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2 * k, life: 1, r: (.8 + Math.random() * 1.8) * k });
    }
    mist.push({ x: hx, y: hy, r: 24 * k, a: .22 });
    ctx.lineCap = 'round'; line(14, 700, 11, '#121828');
    ctx.lineCap = 'butt'; line(2, 18, 15, '#ff3d9a'); line(18, 24, 15, '#8be0ff');
  }
  function particles(f) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.fillStyle = '#fff';
    mist = mist.filter(m => (m.a -= .009 * f) > 0);
    mist.forEach(m => { m.r += 1.1 * f; ctx.globalAlpha = m.a * .5; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill(); });
    drops = drops.filter(p => (p.life -= .045 * f) > 0);
    drops.forEach(p => { p.vy += .32 * f; p.x += p.vx * f; p.y += p.vy * f; ctx.globalAlpha = p.life * .85; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
  }
  function draw(t, dt) {
    const hit = wash(t), cam = camera(t), T = [cam.s * DPR, 0, 0, cam.s * DPR, -cam.x * cam.s * DPR, -cam.y * cam.s * DPR];
    ctx.setTransform(...T); ctx.drawImage(clean, IMG.x, IMG.y, IMG.w, IMG.h);
    gctx.setTransform(1, 0, 0, 1, 0, 0); gctx.clearRect(0, 0, gbuf.width, gbuf.height);
    gctx.setTransform(...T); gctx.drawImage(dirty, IMG.x, IMG.y, IMG.w, IMG.h);
    gctx.globalCompositeOperation = 'destination-out';
    gctx.fill(mask(30)); gctx.globalAlpha = .35; [20, 10, 2].forEach(s => gctx.fill(mask(s)));
    gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(gbuf, 0, 0);
    if (hit) spray(cam, hit);
    particles(dt * 60);
  }
  function frame(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; clock += dt;
    if (clock >= TL.total) return finish();
    draw(clock, dt);
    chip.textContent = clock < TL.wash ? 'Before · algae & grime' : clock < TL.washEnd ? 'Soft washing…' : 'After · fresh start';
    raf = requestAnimationFrame(frame);
  }
  const swap = () => { img.srcset = img.srcset.replace(/dirty/g, 'clean'); img.src = img.src.replace('dirty', 'clean'); };
  function finish() {
    cancelAnimationFrame(raf); raf = 0; swap();
    chip.textContent = 'After · fresh start'; btn.textContent = '↻ Replay';
    (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => { if (!raf) stage.classList.remove('playing'); });
  }
  const load = async src => {                                // decode off the main thread, so the first frame doesn't stall the page
    const i = new Image(); i.src = src; await i.decode();
    return window.createImageBitmap ? createImageBitmap(i) : i;
  };
  async function play() {
    if (raf) return;
    const src = img.currentSrc || img.src;
    [clean, dirty] = await Promise.all(['clean', 'dirty'].map(s => load(src.replace(/clean|dirty/, s))));
    if (raf) return;
    size(); rows = []; jitter = [];
    for (let y = ROWS[0]; y <= ROWS[1]; y += ROW) { rows.push(0); jitter.push(40 + 40 * Math.sin(y * .031) + 20 * Math.sin(y * .083)); }
    drops = []; mist = []; wand = null; clock = 0; last = 0;
    draw(0, 0); stage.classList.add('playing'); btn.textContent = 'Skip';
    raf = requestAnimationFrame(frame);
  }
  btn.addEventListener('click', () => raf ? finish() : play().catch(finish));
  addEventListener('resize', () => { if (raf) size(); });

  if (document.documentElement.classList.contains('intro')) {
    // On phones the house can sit below the fold, so wait until it is on screen.
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      try { sessionStorage.setItem('pl_intro', '1'); } catch {}
      play().catch(finish);                                // if anything fails, show the clean house
    }, { threshold: .35 });
    io.observe(stage);
  }
})();

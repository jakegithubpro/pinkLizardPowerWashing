/* Mascot: plans a route through the empty space of the page and crawls along it as you scroll. */
(function mascot() {
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const el = $('#mascot'), cv = $('#mascotCv'), g = cv.getContext('2d');
  const IW = 760, IH = 359, PAD = 26, TX = 276, TB = 284;   // source art size + tail box
  cv.width = IW; cv.height = IH + PAD * 2;
  const body = new Image(), tail = new Image(); let loaded = 0;
  [body, tail].forEach(i => { i.onload = () => { loaded++; lastDrawn = -1; }; });
  body.src = 'images/brand/lizard-body.webp'; tail.src = 'images/brand/lizard-tail.webp';

  let L = 180, CROSS = 85, MOBILE = false;
  let P = null;                 // path: {x, y, ym, n, step, len, perch}
  let pos = 0, dir = 1, mirror = -1, ang = 0, gait = 0, moveEnv = 0;
  let tailAmp = 0, tPhase = 0, lastDrawn = -1, lastAct = performance.now(), lastT = performance.now(), lastSY = scrollY;
  ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, () => { lastAct = performance.now(); }, { passive: true }));

  function draw() {
    g.clearRect(0, 0, cv.width, cv.height);
    for (let x = 0; x < TX; x += 2) {                       // bend the tail strip by strip (no seams)
      const d = (TX - x) / TX, dy = tailAmp * Math.pow(d, 1.7) * Math.sin(tPhase - d * 2.6);
      g.drawImage(tail, x, 0, 2.6, TB, x, PAD + dy, 2.6, TB);
    }
    g.drawImage(body, 0, PAD);
  }

  /* ---------- what the lizard must not cover ---------- */
  function obstacles() {
    const sx = scrollX, sy = scrollY, hard = [], soft = [];
    const skip = e => e.closest('.nav, .contact-bar, .mascot, dialog') || !e.getClientRects().length;
    const shift = e => { const rv = e.closest('.reveal'); return rv && !rv.classList.contains('in') ? -20 : 0; };
    const add = (arr, r, dy) => { if (r.width > 0 && r.height > 0) arr.push([r.left + sx, r.top + sy + dy, r.right + sx, r.bottom + sy + dy]); };
    // text: tight per-line boxes
    document.querySelectorAll('h1, h2, h3, p, dt, dd, .label, .g-rating, .trust, .foot-links, .foot-bottom, .contact-item small, .contact-item b').forEach(e => {
      if (skip(e)) return; const dy = shift(e), rg = document.createRange(); rg.selectNodeContents(e);
      for (const r of rg.getClientRects()) add(hard, r, dy);
    });
    // controls & cards
    document.querySelectorAll('.btn, .chip, .svc-ic, .svc-link, .cmp-knob, .cmp-tag, .filter, .thumb, .round-btn, .review, .dots, .benefit-ic, .contact-item .ic, .step-n, footer .brand').forEach(e => {
      if (skip(e)) return; add(hard, e.getBoundingClientRect(), shift(e));
    });
    // photos: avoid, but may cross an edge if there's no other way
    document.querySelectorAll('.compare, .why-photo').forEach(e => { if (!skip(e)) add(soft, e.getBoundingClientRect(), shift(e)); });
    return { hard, soft };
  }

  /* ---------- route planning (weighted grid search) ---------- */
  // Route planning runs in short slices so it never blocks taps or scrolling; a newer plan cancels an older one.
  let run = 0;
  const pause = () => new Promise(r => setTimeout(r, 0));
  async function plan() {
    const mine = ++run;
    const de = document.documentElement, vw = de.clientWidth, vh = innerHeight, docH = de.scrollHeight;
    MOBILE = vw < 760;
    L = MOBILE ? clamp(vw * .22, 72, 92) : clamp(vw * .13, 130, 180);
    CROSS = L * IH / IW; el.style.width = L + 'px';
    const C = MOBILE ? 7 : 10, OX = -Math.round(CROSS * .5), cols = Math.ceil((vw - 2 * OX) / C), rows = Math.ceil(docH / C), N = cols * rows;
    const gx = x => Math.floor((x - OX) / C), cxp = cx => OX + (cx + .5) * C;   // grid <-> page x
    const cost = new Float32Array(N).fill(1);
    const { hard, soft } = obstacles();
    const clear = CROSS / 2 + (MOBILE ? 3 : 10);
    const paint = (r, inf, v) => {
      const x0 = Math.max(0, gx(r[0] - inf)), x1 = Math.min(cols - 1, gx(r[2] + inf));
      const y0 = Math.max(0, Math.floor((r[1] - inf) / C)), y1 = Math.min(rows - 1, Math.floor((r[3] + inf) / C));
      for (let y = y0; y <= y1; y++) { const o = y * cols; for (let x = x0; x <= x1; x++) if (cost[o + x] < v) cost[o + x] = v; }
    };
    soft.forEach(r => paint(r, clear * .6, 14));
    hard.forEach(r => paint(r, clear, 160));
    // the lizard may duck partly off the screen edge to slip past full-width text (costs a bit more than open space)
    for (let x = 0; x < cols; x++) { const px = cxp(x); if (px < CROSS * .2 || px > vw - CROSS * .2) for (let y = 0; y < rows; y++) { const k = y * cols + x; if (cost[k] < 6) cost[k] = 6; } }

    // start: standing on the top edge of the hero picture
    const st = $('#stage').getBoundingClientRect(), perch = true;
    const sx0 = st.right - L / 2 - (MOBILE ? 14 : 36), sy0 = st.top + scrollY - CROSS / 2 + (MOBILE ? 2 : 4);
    const sIdx = clamp(Math.floor(sy0 / C), 0, rows - 1) * cols + clamp(gx(sx0), 0, cols - 1);
    const goalRow = clamp(Math.floor((docH - Math.max(70, CROSS)) / C), 0, rows - 1);

    // weave target: swing side to side down the page
    const per = Math.max(1000, vh * 1.5), amp = vw / 2 - CROSS * .7;
    const xt = y => vw / 2 + amp * Math.sin((y - sy0) / per * Math.PI * 2 + Math.PI / 2);

    const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const hk = [], hv = [];
    const push = (k, v) => { hk.push(k); hv.push(v); let i = hk.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= hk[i]) break; [hk[p], hk[i]] = [hk[i], hk[p]]; [hv[p], hv[i]] = [hv[i], hv[p]]; i = p; } };
    const pop = () => { const v = hv[0], lk = hk.pop(), lv = hv.pop(); if (hk.length) { hk[0] = lk; hv[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hk.length && hk[l] < hk[m]) m = l; if (r < hk.length && hk[r] < hk[m]) m = r; if (m === i) break; [hk[m], hk[i]] = [hk[i], hk[m]]; [hv[m], hv[i]] = [hv[i], hv[m]]; i = m; } } return v; };
    const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1.8], [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 2.5], [-1, -1, 2.5]];
    dist[sIdx] = 0; push(0, sIdx);
    let goal = -1;
    await pause();
    let sliceEnd = performance.now() + 8, n0 = 0;
    while (hk.length) {
      if (!(++n0 & 255) && performance.now() > sliceEnd) { await pause(); if (mine !== run) return; sliceEnd = performance.now() + 8; }
      const u = pop(); if (done[u]) continue; done[u] = 1;
      const ux = u % cols, uy = (u / cols) | 0;
      if (uy >= goalRow) { goal = u; break; }
      for (const [dx, dy, w] of nb) {
        const vx = ux + dx, vy = uy + dy; if (vx < 0 || vy < 0 || vx >= cols || vy >= rows) continue;
        const v = vy * cols + vx; if (done[v]) continue;
        const px = cxp(vx), py = (vy + .5) * C;
        const nd = dist[u] + w * (cost[v] + (MOBILE ? 2.2 : 4.5) * Math.abs(px - xt(py)) / vw);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push(nd, v); }
      }
    }
    if (goal < 0 || mine !== run) return;
    await pause();
    let raw = []; for (let u = goal; u >= 0; u = prev[u]) raw.push([cxp(u % cols), ((u / cols | 0) + .5) * C]);
    raw.reverse(); raw[0] = [sx0, sy0];
    // smooth, but never let smoothing pull the route into a blocked zone
    const costAt = (x, y) => cost[clamp(Math.floor(y / C), 0, rows - 1) * cols + clamp(gx(x), 0, cols - 1)];
    const orig = raw.map(p => p.slice());
    for (let pass = 0; pass < 5; pass++) raw = raw.map((p, i) => {
      if (i < 2 || i > raw.length - 3) return p; let x = 0, y = 0; for (let k = -2; k <= 2; k++) { x += raw[i + k][0]; y += raw[i + k][1]; }
      x /= 5; y /= 5; return costAt(x, y) > costAt(orig[i][0], orig[i][1]) ? orig[i] : [x, y];
    });
    const step = 3, xs = [], ys = [];
    xs.push(raw[0][0]); ys.push(raw[0][1]); let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const [ax, ay] = raw[i - 1], [bx, by] = raw[i], seg = Math.hypot(bx - ax, by - ay); if (!seg) continue;
      let t = step - carry; while (t <= seg) { xs.push(ax + (bx - ax) * t / seg); ys.push(ay + (by - ay) * t / seg); t += step; } carry = seg - (t - step);
    }
    const n = xs.length, ym = new Float32Array(n); let m = -1e9; for (let i = 0; i < n; i++) { m = Math.max(m, ys[i]); ym[i] = m; }
    const old = P, oldPt = old ? at(pos) : null;
    P = { x: Float32Array.from(xs), y: Float32Array.from(ys), ym, n, step, len: (n - 1) * step, perch };
    if (oldPt) { let best = 0, bd = 1e18; for (let i = 0; i < n; i += 2) { const d = (P.x[i] - oldPt[0]) ** 2 + (P.y[i] - oldPt[1]) ** 2; if (d < bd) { bd = d; best = i; } } pos = best * step; }
  }

  function at(s) {
    const f = clamp(s / P.step, 0, P.n - 1), i = Math.floor(f), j = Math.min(P.n - 1, i + 1), t = f - i;
    return [P.x[i] + (P.x[j] - P.x[i]) * t, P.y[i] + (P.y[j] - P.y[i]) * t];
  }
  function targetPos(ty) {   // first point on the route at/below doc-y ty
    let lo = 0, hi = P.n - 1; if (P.ym[hi] < ty) return P.len;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (P.ym[mid] >= ty) hi = mid; else lo = mid + 1; }
    return lo * P.step;
  }
  const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  function frame(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now;
    requestAnimationFrame(frame);
    if (!P || loaded < 2) return;
    const sy = scrollY, vh = innerHeight, f60 = dt * 60;
    if (Math.abs(sy - lastSY) > .5) lastAct = now; lastSY = sy;

    // where on the route the lizard should be for this scroll position
    const anchor = lerp(P.y[0], vh * .52, smooth(0, vh * .5, sy));
    const goalS = targetPos(sy + anchor);
    const diff = goalS - pos;
    const stepLen = Math.min(Math.abs(diff), Math.max(1.4, Math.abs(diff) * .055) * f60, 52 * f60);
    pos += Math.sign(diff) * stepLen;
    if (stepLen > .2) dir = Math.sign(diff);
    moveEnv = lerp(moveEnv, clamp(stepLen / (2.6 * f60 || 1), 0, 1), .14);
    gait += stepLen * .085;

    const [x, y] = at(pos), [ax, ay] = at(pos - 12), [bx, by] = at(pos + 12);
    let hx = (bx - ax) * dir, hy = (by - ay) * dir; const hl = Math.hypot(hx, hy) || 1; hx /= hl; hy /= hl;
    let target;
    if (P.perch && pos < 30 && Math.abs(diff) < 3) { mirror = -1; target = 0; }            // standing on the picture, facing the headline
    else {
      if (hx < -.3) mirror = -1; else if (hx > .3) mirror = 1;
      target = mirror === 1 ? Math.atan2(hy, hx) : Math.atan2(-hy, -hx);
    }
    ang += angDiff(ang, target) * Math.min(1, .2 * f60);
    const wob = REDUCED ? 0 : Math.sin(gait) * .11 * moveEnv;
    const bob = REDUCED ? 0 : Math.sin(gait * 2) * 1.4 * moveEnv;
    el.style.transform = `translate(${x}px,${y - sy + bob}px) translate(-50%,-50%) rotate(${ang + wob}rad) scaleX(${mirror})`;
    el.classList.add('on');

    // tail: swish while crawling, gentle wiggle when idle
    const idle = now - lastAct > 1600;
    let tgt = 0, rate = 3;
    if (!REDUCED) { if (moveEnv > .08) { tgt = 15 * moveEnv; rate = 7; } else if (idle) { tgt = 11; rate = 3.4; } }
    tailAmp = lerp(tailAmp, tgt, .06); tPhase += dt * rate;
    if (tailAmp > .05 || lastDrawn !== 0) { draw(); lastDrawn = tailAmp > .05 ? tailAmp : 0; }
  }

  // (re)plan when layout settles or changes
  let timer = null, lastW = 0, lastH = 0;
  const schedule = (ms = 350) => { clearTimeout(timer); timer = setTimeout(() => plan().catch(console.error), ms); };
  addEventListener('load', () => schedule(900));
  document.fonts?.ready.then(() => schedule(900));
  schedule(1400);
  new ResizeObserver(() => {
    const w = document.documentElement.clientWidth, h = document.documentElement.scrollHeight;
    if (w !== lastW || Math.abs(h - lastH) > 40) { lastW = w; lastH = h; schedule(); }   // ignore iOS toolbar height jitter
  }).observe(document.body);
  requestAnimationFrame(frame);
})();

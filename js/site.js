const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#${n}"/></svg>`;

/* ---------- Conversion tracking ----------
   Every event goes through track(). Never pass anything a visitor typed: no names, phones, addresses or emails. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
const GTAG_ID = CONFIG.ga4Id || CONFIG.googleAdsId;
if (GTAG_ID) {
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GTAG_ID; document.head.append(s);
  gtag('js', new Date());
  [CONFIG.ga4Id, CONFIG.googleAdsId].filter(Boolean).forEach(id => gtag('config', id));
}
function track(event, params = {}) {
  if (!GTAG_ID) { dataLayer.push({ event, ...params }); return; }
  gtag('event', event, params);
  const label = CONFIG.adsConversions[event];
  if (CONFIG.googleAdsId && label) gtag('event', 'conversion', { send_to: CONFIG.googleAdsId + '/' + label, transaction_id: params.transaction_id });
}

/* ---------- Ad attribution: remember where the visit came from, for the estimate email ---------- */
const attribution = (() => {
  const q = new URLSearchParams(location.search), found = {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'gbraid', 'wbraid'].forEach(k => { if (q.get(k)) found[k] = q.get(k).slice(0, 200); });
  try {
    if (Object.keys(found).length) sessionStorage.setItem('pl_attr', JSON.stringify(found));
    return JSON.parse(sessionStorage.getItem('pl_attr')) || {};
  } catch { return found; }
})();

/* ---------- Links ---------- */
$('#yr').textContent = new Date().getFullYear();
$$('[data-g-rating]').forEach(e => e.textContent = GOOGLE.rating);
$$('[data-g-count]').forEach(e => e.textContent = GOOGLE.count);
$$('[data-google]').forEach(a => { a.href = GOOGLE.url; a.target = '_blank'; a.addEventListener('click', () => track('reviews_clicked')); });
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  if ('estimate' in a.dataset) { e.preventDefault(); openEstimate(a.dataset.estimate, a.dataset.source); return; }
  const source = a.dataset.source || 'page';
  if (a.protocol === 'tel:') track('phone_clicked', { source });
  if (a.protocol === 'sms:') track('text_clicked', { source });
});

/* ---------- Nav ---------- */
(function nav() {
  const n = $('#nav'), b = $('#menuBtn');
  const set = o => { n.classList.toggle('open', o); b.setAttribute('aria-expanded', o); };
  b.addEventListener('click', () => set(!n.classList.contains('open')));
  n.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && n.classList.contains('open')) { set(false); b.focus(); } });
})();

/* ---------- Reveal on scroll ---------- */
(function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));
})();

/* ---------- Dialogs: the phone's Back button closes them instead of leaving the site ---------- */
function setupDialog(dlg, closeBtn) {
  const close = () => dlg.close();
  let downOutside = false;
  closeBtn.addEventListener('click', close);
  dlg.addEventListener('pointerdown', e => { downOutside = e.target === dlg; });
  dlg.addEventListener('click', e => { if (e.target === dlg && downOutside) close(); });
  dlg.addEventListener('close', () => { if (history.state?.dlg === dlg.id) history.back(); });
  addEventListener('popstate', () => { if (dlg.open) close(); });
  return () => { if (dlg.open) return; history.pushState({ dlg: dlg.id }, ''); dlg.showModal(); };
}

/* ---------- Before / after slider ---------- */
function makeCompare(root, onUse) {
  const knob = root.querySelector('.cmp-knob'), [after, before] = root.querySelectorAll('img');
  let pos = 50, dragging = false;
  const set = p => {
    pos = clamp(p, 0, 100); root.style.setProperty('--pos', pos + '%');
    knob.setAttribute('aria-valuenow', Math.round(pos)); knob.setAttribute('aria-valuetext', Math.round(pos) + '% before, ' + Math.round(100 - pos) + '% after');
  };
  const from = e => { const r = root.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
  root.addEventListener('pointerdown', e => { if (e.button) return; dragging = true; root.setPointerCapture(e.pointerId); set(from(e)); onUse(); });
  root.addEventListener('pointermove', e => { if (dragging) set(from(e)); });
  ['pointerup', 'pointercancel'].forEach(t => root.addEventListener(t, () => dragging = false));
  knob.addEventListener('keydown', e => {
    const to = { ArrowLeft: pos - 5, ArrowDown: pos - 5, ArrowRight: pos + 5, ArrowUp: pos + 5, Home: 0, End: 100 }[e.key];
    if (to === undefined) return; e.preventDefault(); set(to); onUse();
  });
  return (p, sizes) => {
    set(50); root.classList.toggle('single', !!p.single);
    [[after, 'after', p.altAfter], ...(p.single ? [] : [[before, 'before', p.altBefore]])].forEach(([img, k, alt]) => {
      const f = w => `images/projects/${p.id}-${k}-${w}.webp`;
      img.loading = 'lazy'; img.alt = alt; img.sizes = sizes; img.srcset = `${f(800)} 800w, ${f(1430)} 1430w`; img.src = f(800);
    });
  };
}

/* ---------- Portfolio ---------- */
(function portfolio() {
  const svc = p => SERVICES.find(s => s.id === p.service);
  const used = new Set();
  let list = PROJECTS, cur = PROJECTS[0];
  const onUse = () => { if (!used.has(cur.id)) { used.add(cur.id); track('portfolio_interaction', { project: cur.id }); } };
  const show = makeCompare($('#compare'), onUse), showLg = makeCompare($('#compareLg'), onUse);
  const openLg = setupDialog($('#lightbox'), $('#lbClose'));

  function select(p) {
    cur = p;
    show(p, '(max-width: 900px) 94vw, 740px');
    const rows = [['Location', p.town && p.town + ', Massachusetts'], ['Surface', p.surface], ['The challenge', p.challenge], ['The result', p.result], ['Completed in', p.time]];
    $('#pfText').innerHTML = `<span class="label">${esc(svc(p).category)}</span><h3>${esc(p.title)}</h3><dl>`
      + rows.filter(r => r[1]).map(r => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('') + '</dl>' + (p.note ? `<p class="fine">${esc(p.note)}</p>` : '');
    $('#pfCta').dataset.estimate = p.service;
    $$('.thumb').forEach(t => t.setAttribute('aria-pressed', t.dataset.id === p.id));
  }
  function filter(id) {
    list = id ? PROJECTS.filter(p => p.service === id) : PROJECTS;
    $$('.filter').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
    $('#thumbs').innerHTML = list.map(p => `<button class="thumb" type="button" data-id="${p.id}" aria-label="Show ${esc(p.title)}"><img src="images/projects/${p.id}-after-320.webp" alt="" width="320" height="240" loading="lazy"></button>`).join('');
    $('#pfPrev').disabled = $('#pfNext').disabled = list.length < 2;
    select(list[0]);
  }
  const step = d => {
    select(list[(list.indexOf(cur) + d + list.length) % list.length]);
    const t = $('.thumb[aria-pressed=true]'), box = $('#thumbs'); box.scrollLeft = t.offsetLeft - box.offsetLeft - 60;
  };
  const cats = SERVICES.filter(s => PROJECTS.some(p => p.service === s.id));
  $('#filters').innerHTML = [{ id: '', category: 'All Projects' }, ...cats].map(c => `<button class="filter" type="button" data-id="${c.id}">${esc(c.category)}</button>`).join('');
  $('#filters').addEventListener('click', e => { const b = e.target.closest('.filter'); if (b) filter(b.dataset.id); });
  $('#thumbs').addEventListener('click', e => { const b = e.target.closest('.thumb'); if (b) select(list.find(p => p.id === b.dataset.id)); });
  $('#pfPrev').addEventListener('click', () => step(-1)); $('#pfNext').addEventListener('click', () => step(1));
  $('#pfExpand').addEventListener('click', () => { showLg(cur, '94vw'); $('#lbTitle').textContent = cur.title; openLg(); });
  filter('');
})();

/* ---------- Team and owner photos (shown only when set in config.js) ---------- */
if (CONFIG.teamPhoto) {
  const { src, alt, width, height } = CONFIG.teamPhoto;
  $('#why').classList.add('has-photo');
  $('#why').insertAdjacentHTML('afterbegin', `<div class="why-photo"><img src="${esc(src)}" alt="${esc(alt)}" width="${width}" height="${height}" loading="lazy"></div>`);
}
if (CONFIG.ownerPhoto) $('#owner').insertAdjacentHTML('afterbegin', `<img class="owner-photo" src="${esc(CONFIG.ownerPhoto.src)}" alt="${esc(CONFIG.ownerPhoto.alt)}" width="104" height="104" loading="lazy">`);

/* ---------- Reviews ---------- */
(function reviews() {
  const list = $('#reviewList'), dots = $('#rvDots'), prev = $('#rvPrev'), next = $('#rvNext');
  list.innerHTML = REVIEWS.map(r => `<li class="review">
    <div class="rv-top"><span class="stars" role="img" aria-label="${r.stars} out of 5 stars">${'★'.repeat(r.stars)}<span class="off">${'★'.repeat(5 - r.stars)}</span></span><svg class="g-logo" viewBox="0 0 24 24" aria-hidden="true"><use href="#google"/></svg></div>
    <p class="rv-text clamp">${esc(r.text)}</p><button class="rv-more" type="button" aria-expanded="false" hidden>Read more</button>
    <p class="rv-by">${esc(r.name)}<small>Google Review${r.date ? ' · ' + esc(r.date) : ''}</small></p></li>`).join('');
  const cards = [...list.children];
  const stepW = () => cards[0].getBoundingClientRect().width + 20;
  const pages = () => Math.max(1, Math.round((list.scrollWidth - list.clientWidth) / stepW()) + 1);
  const at = () => Math.round(list.scrollLeft / stepW());
  const go = i => list.scrollTo({ left: i * stepW(), behavior: REDUCED ? 'auto' : 'smooth' });
  function sync() {
    const n = pages(), i = clamp(at(), 0, n - 1);
    if (dots.children.length !== n) dots.innerHTML = Array.from({ length: n }, (_, k) => `<button type="button" aria-label="Go to review ${k + 1}"></button>`).join('');
    [...dots.children].forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    prev.disabled = i === 0; next.disabled = i === n - 1;
    dots.parentElement.hidden = n < 2;
  }
  function measure() {
    cards.forEach(c => { const t = c.querySelector('.rv-text'), b = c.querySelector('.rv-more'); if (t.classList.contains('clamp')) b.hidden = t.scrollHeight <= t.clientHeight + 2; });
    sync();
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('.rv-more'); if (!b) return;
    const open = !b.previousElementSibling.classList.toggle('clamp');
    b.textContent = open ? 'Show less' : 'Read more'; b.setAttribute('aria-expanded', open);
  });
  list.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); go(clamp(at() + d, 0, pages() - 1)); } });
  prev.addEventListener('click', () => go(at() - 1)); next.addEventListener('click', () => go(at() + 1));
  dots.addEventListener('click', e => { const i = [...dots.children].indexOf(e.target); if (i >= 0) go(i); });
  list.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(measure).observe(list); document.fonts?.ready.then(measure);
})();

/* ---------- Estimate form ---------- */
const openEstimate = (function estimate() {
  const dlg = $('#estimate'), form = $('#form'), next = $('#estNext'), label = $('#estNextLabel'), err = $('#formError'), body = $('#estBody');
  const show = setupDialog(dlg, $('#estClose'));
  const picks = $$('input[name=svc]'), chosen = () => SERVICES.filter(s => picks.some(p => p.checked && p.value === s.id)).map(s => s.name + (s.id === 'window' ? windowDetail() : ''));
  const windowDetail = () => { const o = $$('input[name=win]:checked').map(x => x.value); return o.length ? ` (${o.join(', ')})` : ''; };
  const syncWindow = () => { $('#winOpts').hidden = !picks.find(p => p.value === 'window').checked; };
  const val = id => $('#' + id).value.trim();
  const digits = v => v.replace(/\D/g, '').replace(/^1(?=\d{10})/, '');
  const rules = [
    ['fName', v => v.length >= 2, 'Enter your first name.'],
    ['fPhone', v => digits(v).length === 10, 'Enter a 10-digit phone number.'],
    ['fAddr', v => v.length >= 5, 'Enter the property address, including the town.'],
    ['fEmail', v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Check this email address, or leave it blank.']
  ];
  let step = 1, busy = false, reached2 = false;

  function go(n) {
    step = n;
    $('#step1').hidden = n !== 1; $('#step2').hidden = n !== 2; $('#stepDone').hidden = n !== 3;
    $('#estBack').hidden = n !== 2; $('#estFine').hidden = n !== 2; $('#estFoot').hidden = n === 3; $('#estProgress').hidden = n === 3;
    $('#estStep').textContent = n === 3 ? 'Request received' : `Step ${n} of 2`;
    $('#estProgress').setAttribute('aria-valuenow', Math.min(n, 2)); $('#estProgress i').style.width = n * 50 + '%';
    dlg.setAttribute('aria-labelledby', ['estTitle', 'step2Title', 'doneTitle'][n - 1]);
    label.textContent = n === 1 ? 'Continue' : 'Request My Free Estimate';
    err.textContent = ''; body.scrollTop = 0;
    if (dlg.open) $('#' + dlg.getAttribute('aria-labelledby')).focus();
  }
  const check = ([id, ok, msg]) => {
    const bad = !ok(val(id)), el = $('#' + id);
    el.setAttribute('aria-invalid', bad); $('#' + id + 'Err').textContent = bad ? msg : '';
    return !bad;
  };
  rules.forEach(r => {
    const el = $('#' + r[0]);
    el.addEventListener('blur', () => { if (el.value.trim()) check(r); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(r); });
  });
  $('#fPhone').addEventListener('input', e => {             // format while typing, but never fight someone editing mid-number
    const el = e.target; if (el.selectionStart !== el.value.length || e.inputType?.startsWith('delete')) return;
    const d = digits(el.value).slice(0, 10);
    el.value = d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d;
  });
  picks.forEach(p => p.addEventListener('change', () => { $('#pickErr').textContent = ''; syncWindow(); if (p.checked) track('service_selected', { service: p.value }); }));
  $('#estBack').addEventListener('click', () => { if (!busy) go(1); });

  function setBusy(on) {
    busy = on; form.classList.toggle('sending', on); next.setAttribute('aria-disabled', on);
    label.textContent = on ? 'Sending your request…' : 'Request My Free Estimate';
  }
  const fail = msg => { err.innerHTML = `${msg} Your details are still here, so you can try again or call us at <a href="tel:+15083355144" data-source="form_error">${CONFIG.phone}</a>.`; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy || step === 3) return;
    if (step === 1) {
      if (!chosen().length) { $('#pickErr').textContent = 'Choose at least one service to continue.'; picks[0].focus(); return; }
      $('#estPicked').textContent = 'For: ' + chosen().join(', ');
      go(2);
      if (!reached2) { reached2 = true; track('estimate_step_2'); }
      return;
    }
    err.textContent = '';
    const bad = rules.filter(r => !check(r));
    if (bad.length) { $('#' + bad[0][0]).focus(); return; }
    if ($('#fBot').checked) { fail("We couldn't send your request."); return; }   // spam trap

    const id = crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2);
    const payload = {
      access_key: CONFIG.web3formsKey,
      subject: `New estimate request — ${val('fName')}`,
      from_name: 'Pink Lizard Website',
      botcheck: false,
      'Name': val('fName'),
      'Phone': val('fPhone'),
      'Email': val('fEmail') || '(not provided)',
      'Property address': val('fAddr'),
      'Services requested': chosen().join(', '),
      'Notes': val('fNotes') || '(none)',
      'Submitted': new Date().toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }) + ' ET'
    };
    if (val('fEmail')) payload.replyto = val('fEmail');
    const ad = Object.entries(attribution).map(([k, v]) => `${k}=${v}`).join(', ');
    if (ad) payload['Ad source'] = ad;

    setBusy(true);
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload), signal: ctrl.signal
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.success) throw new Error(j.message || 'HTTP ' + r.status);
      setBusy(false); go(3);                                // step 3 blocks any further submit, so this counts once
      track('estimate_submitted', { transaction_id: id });
    } catch (x) {
      console.warn('Estimate form:', x.message);
      setBusy(false); fail(navigator.onLine === false ? 'You appear to be offline.' : "Sorry, we couldn't send your request.");
    } finally { clearTimeout(timer); }
  });

  return (service, source) => {
    if (dlg.open) return;
    const p = service && step !== 3 && picks.find(x => x.value === service);
    if (p) { p.checked = true; $('#pickErr').textContent = ''; if (step === 2) go(1); syncWindow(); }
    show();
    $('#' + dlg.getAttribute('aria-labelledby')).focus();
    if (p) (service === 'window' ? $('#winOpts') : p.parentElement).scrollIntoView({ block: 'nearest' });   // small phones: show what was preselected
    track('estimate_opened', { source: source || 'page', ...(service && { service }) });
  };
})();

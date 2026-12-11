// Zola Think — redesign 2026. Shared behaviour for every v2 page.
const WA_NUMBER = '201095393567';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- nav ---------- */
const nav = $('.nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  $('.burger', nav)?.addEventListener('click', e => {
    const open = nav.classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });
  $$('.nav-links a', nav).forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));
}
$$('[data-wa]').forEach(a => { a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(a.dataset.wa || 'أهلاً Zola')}`; a.target = '_blank'; a.rel = 'noopener'; });

/* ---------- hero: elements appear one by one ---------- */
requestAnimationFrame(() => document.body.classList.add('ready'));

/* ---------- scroll reveal ---------- */
const io = 'IntersectionObserver' in window && !reduced ? new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { threshold: .18, rootMargin: '0px 0px -40px 0px' }) : null;
$$('[data-reveal], .path, .podium, .circled').forEach(el => io ? io.observe(el) : el.classList.add('in'));

/* ---------- booking modal (Mission 0) ---------- */
const GRADES = [['grade_1_prep', 'أولى إعدادي'], ['grade_2_prep', 'تانية إعدادي'], ['grade_3_prep', 'تالتة إعدادي']];
const planeSvg = '<svg viewBox="0 0 150 110" fill="none" aria-hidden="true"><path d="M4 100C30 60 60 90 80 60" stroke="#834CBF" stroke-width="2.2" stroke-dasharray="6 7" stroke-linecap="round"/><g transform="translate(70 8)"><path d="M10 40 72 16 42 70Z" fill="#B394DE"/><path d="M42 70 48 50 72 16 32 50Z" fill="#372D75"/></g></svg>';
const closeSvg = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function buildBooking() {
  const d = document.createElement('dialog');
  d.className = 'modal'; d.id = 'booking'; d.setAttribute('aria-labelledby', 'booking-title');
  d.innerHTML = `
    <div class="plane-deco">${planeSvg}</div>
    <button class="close" type="button" aria-label="إغلاق">${closeSvg}</button>
    <div class="state" data-state="form">
      <span class="eyebrow"><bdi>Mission 0</bdi></span>
      <h2 id="booking-title" tabindex="-1">احجز مكانك مجاناً</h2>
      <p class="lead">90 دقيقة أونلاين مع فريق صغير، ونأكّد معاك الميعاد على واتساب</p>
      <form class="form" novalidate>
        <div class="row2">
          <label class="field">اسم ولي الأمر<input name="parent_name" autocomplete="name" maxlength="80" placeholder="الاسم بالكامل" required><span class="err"></span></label>
          <label class="field">اسم الطالب<input name="student_name" autocomplete="off" maxlength="80" placeholder="الاسم بالكامل" required><span class="err"></span></label>
        </div>
        <div class="field dd-field"><span id="grade-label">الصف الدراسي</span>
          <div class="dd">
            <button type="button" class="dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="grade-label grade-value"><span id="grade-value" class="dd-value is-empty">اختار الصف</span><svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M4 7l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
            <ul class="dd-list" role="listbox" aria-labelledby="grade-label" tabindex="-1" hidden>${GRADES.map(([v, t]) => `<li role="option" data-value="${v}" aria-selected="false">${t}<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></li>`).join('')}</ul>
            <input type="hidden" name="grade" value="">
          </div><span class="err"></span>
        </div>
        <div class="row2">
        <label class="field">رقم ولي الأمر (واتساب)<input name="parent_whatsapp" type="tel" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="01X XXXX XXXX" maxlength="24" required><span class="err"></span></label>
        <label class="field"><span>رقم الطالب<span class="wide"> للجروب</span> <span class="opt">(اختياري)</span></span><input name="student_whatsapp" type="tel" dir="ltr" inputmode="tel" placeholder="01X XXXX XXXX" maxlength="24"><span class="err"></span></label>
        </div>
        <fieldset class="field slot-field"><legend>اختار ميعاد يناسبك</legend>
          <div class="slots times" role="radiogroup">
            <label><input type="radio" name="preferred_slot" value="thursday_5pm"><span>الخميس · 5 م</span></label>
            <label><input type="radio" name="preferred_slot" value="friday_5pm"><span>الجمعة · 5 م</span></label>
            <label><input type="radio" name="preferred_slot" value="saturday_5pm"><span>السبت · 5 م</span></label>
          </div><span class="err"></span>
        </fieldset>
        <p class="alert" role="alert" hidden></p>
        <button class="btn btn-dark" type="submit">احجز <bdi>Mission 0</bdi> مجاناً <span class="arrow">←</span></button>
        <p class="small">مجانية تماماً · مش محتاج أي خبرة سابقة</p>
      </form>
    </div>
    <div class="state success" data-state="done" hidden role="status">
      <div style="width:220px">${planeSvg}</div>
      <h2 tabindex="-1">تمام! مكانك اتحجز</h2>
      <p class="lead">هنبعتلك على واتساب تفاصيل الميعاد ولينك الدخول.<br>جهّز ابنك.. أول Mission قرّبت!</p>
      <button class="btn btn-dark" type="button" data-close>تمام</button>
      <a class="link" href="index.html#journey">اعرف أكتر عن <bdi>Journey 01</bdi></a>
    </div>`;
  document.body.append(d);
  const form = $('form', d), alert = $('.alert', d), submit = $('[type=submit]', d);
  // Custom dropdown for the grade: a button that opens a styled list; the value lives in a hidden input.
  {
    const dd = $('.dd', d), btn = $('.dd-btn', dd), list = $('.dd-list', dd), hidden = $('input', dd), label = $('.dd-value', dd);
    const opts = $$('[role=option]', list);
    let active = -1;
    const mark = i => { active = i; opts.forEach((o, j) => o.classList.toggle('active', j === i)); if (opts[i]) list.setAttribute('aria-activedescendant', opts[i].id); };
    opts.forEach((o, i) => { o.id = 'grade-opt-' + i; });
    const open = () => { list.hidden = false; btn.setAttribute('aria-expanded', 'true'); dd.classList.add('open'); mark(Math.max(0, opts.findIndex(o => o.dataset.value === hidden.value))); list.focus(); };
    const shut = (focus = true) => { list.hidden = true; btn.setAttribute('aria-expanded', 'false'); dd.classList.remove('open'); if (focus) btn.focus(); };
    const pick = i => {
      const o = opts[i]; if (!o) return;
      hidden.value = o.dataset.value; label.textContent = o.textContent; label.classList.remove('is-empty');
      opts.forEach(x => x.setAttribute('aria-selected', String(x === o)));
      hidden.dispatchEvent(new Event('input', { bubbles: true })); shut();
    };
    btn.addEventListener('click', () => list.hidden ? open() : shut());
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } });
    list.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) pick(opts.indexOf(o)); });
    list.addEventListener('mousemove', e => { const o = e.target.closest('[role=option]'); if (o) mark(opts.indexOf(o)); });
    list.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(opts.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, active - 1)); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); }
      else if (e.key === 'Tab') shut(false);
    });
    d.addEventListener('click', e => { if (!list.hidden && !dd.contains(e.target)) shut(false); });
    form.addEventListener('reset', () => { hidden.value = ''; label.textContent = 'اختار الصف'; label.classList.add('is-empty'); opts.forEach(x => x.setAttribute('aria-selected', 'false')); });
  }
  const close = () => d.close();
  $('.close', d).addEventListener('click', close);
  $('[data-close]', d).addEventListener('click', close);
  d.addEventListener('click', e => { if (e.target === d) close(); });
  // The slots come from /admin (Notion). The three default buttons stay if that can't load.
  fetch('/api/slots').then(r => r.json()).then(res => {
    if (!res.ok || !Array.isArray(res.slots) || !res.slots.length) return;
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    $('.slots.times', d).innerHTML = res.slots.map(s => `<label><input type="radio" name="preferred_slot" value="${esc(s.key)}"${s.full ? ' disabled' : ''}><span>${esc(s.short)}${s.full ? ' · كامل' : ''}</span></label>`).join('');
  }).catch(() => {});
  const norm = v => v.replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g, x => '۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/[\s()-]/g, '');
  const phoneOk = v => /^(01[0125]\d{8}|(?:\+|00)[1-9]\d{7,14})$/.test(v);
  const setErr = (name, msg) => {
    const el = form.elements[name]; const field = (el.length ? el[0] : el).closest('.field');
    field.toggleAttribute('data-invalid', !!msg); $('.err', field).textContent = msg || '';
  };
  form.addEventListener('input', e => e.target.name && setErr(e.target.name, ''));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = new FormData(form);
    const data = {
      student_name: (f.get('student_name') || '').trim(), parent_name: (f.get('parent_name') || '').trim(),
      grade: f.get('grade') || '', parent_whatsapp: norm((f.get('parent_whatsapp') || '').trim()),
      student_whatsapp: norm((f.get('student_whatsapp') || '').trim()), preferred_slot: f.get('preferred_slot') || '',
      interests: [], dream_profession: '',
    };
    const errs = {};
    if (data.parent_name.length < 2) errs.parent_name = 'اكتب اسم ولي الأمر';
    if (data.student_name.length < 2) errs.student_name = 'اكتب اسم الطالب';
    if (!data.grade) errs.grade = 'اختار الصف';
    if (!phoneOk(data.parent_whatsapp)) errs.parent_whatsapp = 'اكتب رقم صحيح، زي 01012345678';
    if (data.student_whatsapp && !phoneOk(data.student_whatsapp)) errs.student_whatsapp = 'الرقم ده مش صحيح';
    if (!data.preferred_slot) errs.preferred_slot = 'اختار ميعاد';
    ['parent_name', 'student_name', 'grade', 'parent_whatsapp', 'student_whatsapp', 'preferred_slot'].forEach(n => setErr(n, errs[n]));
    if (Object.keys(errs).length) return;
    if (!data.student_whatsapp) delete data.student_whatsapp;
    alert.hidden = true; submit.disabled = true; submit.textContent = 'بنحجزلك...';
    try {
      const r = await fetch('/api/mission-zero/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.ok) throw new Error();
      $('[data-state=form]', d).hidden = true; $('[data-state=done]', d).hidden = false;
      $('[data-state=done] h2', d).focus();
    } catch {
      alert.textContent = 'مقدرناش نحفظ الحجز دلوقتي. جرّب تاني، أو احجز على واتساب'; alert.hidden = false;
    } finally { submit.disabled = false; submit.innerHTML = 'احجز <bdi>Mission 0</bdi> مجاناً <span class="arrow">←</span>'; }
  });
  d.addEventListener('close', () => {
    if (!$('[data-state=done]', d).hidden) { form.reset(); $('[data-state=form]', d).hidden = false; $('[data-state=done]', d).hidden = true; }
  });
  return d;
}
let booking;
$$('[data-book]').forEach(b => b.addEventListener('click', e => {
  e.preventDefault(); booking ||= buildBooking(); booking.showModal(); $('#booking-title').focus();
}));
// Direct link to the form: zolathink.vercel.app/book (→ /#book) opens it right away.
if (location.hash === '#book' && document.querySelector('[data-book]')) {
  history.replaceState(null, '', location.pathname + location.search); window.scrollTo(0, 0);
  booking ||= buildBooking(); booking.showModal(); $('#booking-title').focus();
}

/* ---------- video modal ---------- */
let video;
$$('[data-video]').forEach(b => b.addEventListener('click', e => {
  e.preventDefault();
  if (!video) {
    video = document.createElement('dialog'); video.className = 'video-modal'; video.setAttribute('aria-labelledby', 'video-title');
    video.innerHTML = `
      <div class="vhead"><div><h2 id="video-title">إزاي Zola بتشتغل.. في دقيقة</h2><p>من أول المشكلة، للمفهوم، للـ AI، لحد الحل اللي بيبنوه</p></div>
      <button class="vclose" type="button" aria-label="إغلاق الفيديو">${closeSvg.replace('currentColor', '#fff')}</button></div>
      <video controls playsinline preload="none" poster="assets/videos/how-missions-work.jpg" src="assets/videos/how-missions-work.mp4"></video>
      <div class="vfoot"><span class="hand">عجبتك الفكرة؟ جرّبها مع ابنك</span><button class="btn btn-light" type="button" data-book-from-video>احجز <bdi>Mission 0</bdi> مجاناً <span class="arrow purple">←</span></button></div>`;
    document.body.append(video);
    const v = $('video', video), shut = () => video.close();
    $('.vclose', video).addEventListener('click', shut);
    video.addEventListener('click', e2 => { if (e2.target === video) shut(); });
    video.addEventListener('close', () => v.pause());
    $('[data-book-from-video]', video).addEventListener('click', () => { shut(); booking ||= buildBooking(); booking.showModal(); });
  }
  video.showModal(); $('video', video).play().catch(() => {});
}));

/* ---------- celebration (certificate page) ---------- */
// Confetti in the logo colours + a short synthesized applause (no audio file to download).
// Sound only plays after the student's own click (browsers block autoplay otherwise) and can be muted.
const SOUND_KEY = 'zola-sound';
let soundOn = true; try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) {}
function applause(seconds = 2.6) {
  if (!soundOn) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = applause.ctx || (applause.ctx = new AC()); ctx.resume?.();
    const sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(sr * seconds), sr), d = buf.getChannelData(0);
    // Many short noise "claps" with random timing, louder in the middle, fading out at the end.
    const claps = Math.floor(seconds * 38);
    for (let k = 0; k < claps; k++) {
      const t0 = Math.random() * (seconds - 0.08), start = Math.floor(t0 * sr), len = Math.floor(sr * (0.012 + Math.random() * 0.02));
      const env = Math.min(1, t0 / 0.25) * Math.min(1, (seconds - t0) / 0.9) * (0.35 + Math.random() * 0.65);
      for (let i = 0; i < len && start + i < d.length; i++) d[start + i] += (Math.random() * 2 - 1) * env * Math.exp(-i / (len / 4));
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.value = 0.32;
    src.connect(bp).connect(g).connect(ctx.destination); src.start();
  } catch (e) {}
}
function confetti() {
  if (reduced) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const c = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }; size(); addEventListener('resize', size);
  const colors = ['#834CBF', '#372D75', '#B394DE', '#FFBF33', '#19203A'], shapes = ['rect', 'circle', 'star', 'squiggle'];
  const W = () => cv.width, H = () => cv.height;
  // Two bursts from the bottom corners, then a gentle rain from the top.
  const parts = [];
  const add = (x, y, vx, vy) => parts.push({ x, y, vx, vy, r: (5 + Math.random() * 7) * dpr, a: Math.random() * 6.28, va: (Math.random() - .5) * .3,
    col: colors[Math.random() * colors.length | 0], sh: shapes[Math.random() * shapes.length | 0], life: 0 });
  for (let i = 0; i < 90; i++) { add(0, H(), (6 + Math.random() * 9) * dpr, -(14 + Math.random() * 12) * dpr); add(W(), H(), -(6 + Math.random() * 9) * dpr, -(14 + Math.random() * 12) * dpr); }
  setTimeout(() => { for (let i = 0; i < 70; i++) add(Math.random() * W(), -20 * dpr, (Math.random() - .5) * 2 * dpr, (2 + Math.random() * 3) * dpr); }, 700);
  const star = (r) => { c.beginPath(); for (let i = 0; i < 5; i++) { c.lineTo(Math.cos(i * 1.2566 - 1.57) * r, Math.sin(i * 1.2566 - 1.57) * r); c.lineTo(Math.cos(i * 1.2566 - .94) * r * .45, Math.sin(i * 1.2566 - .94) * r * .45); } c.closePath(); c.fill(); };
  let last = performance.now(), end = last + 5200;
  (function frame(now) {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    c.clearRect(0, 0, W(), H());
    for (const p of parts) {
      p.vy += .32 * dpr * dt; p.vx *= .985; p.vy = Math.min(p.vy, 5 * dpr); p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; p.life += dt;
      c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = c.strokeStyle = p.col;
      c.globalAlpha = Math.max(0, Math.min(1, (end - now) / 900));
      if (p.sh === 'rect') { c.scale(1, Math.abs(Math.cos(p.life * .15)) + .2); c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); }
      else if (p.sh === 'circle') { c.beginPath(); c.arc(0, 0, p.r / 3, 0, 6.28); c.fill(); }
      else if (p.sh === 'star') star(p.r / 1.6);
      else { c.lineWidth = 2 * dpr; c.lineCap = 'round'; c.beginPath(); c.moveTo(-p.r, 0); c.quadraticCurveTo(-p.r / 2, -p.r / 2, 0, 0); c.quadraticCurveTo(p.r / 2, p.r / 2, p.r, 0); c.stroke(); }
      c.restore();
    }
    if (now < end) requestAnimationFrame(frame); else { removeEventListener('resize', size); cv.remove(); }
  })(last);
}
function celebrate() {
  confetti(); applause();
  const h = $('.cheer'); if (h && !reduced) { h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
}
$('#celebrate-again')?.addEventListener('click', celebrate);
const soundBtn = $('#sound-toggle');
if (soundBtn) {
  const paint = () => { soundBtn.textContent = soundOn ? '🔊' : '🔇'; soundBtn.setAttribute('aria-pressed', String(soundOn)); soundBtn.setAttribute('aria-label', soundOn ? 'الصوت شغّال — دوس عشان تقفله' : 'الصوت مقفول — دوس عشان تشغّله'); };
  paint();
  soundBtn.addEventListener('click', () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) {} paint(); });
}

/* ---------- projects gallery (landing) ---------- */
// Shows the projects ticked "Show on site" in Notion; keeps the placeholder cards if nothing is there yet.
const gallery = $('[data-projects]');
if (gallery) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ph = $('.polaroid .img', gallery)?.innerHTML || '';
  fetch('/api/projects', { signal: AbortSignal.timeout(12000) }).then(r => r.ok ? r.json() : null).then(j => {
    const list = j && j.ok && j.projects; if (!list || !list.length) return;
    gallery.innerHTML = list.map(p => {
      const meta = [p.mission && `<bdi>${esc(p.mission)}</bdi>`, esc(p.by)].filter(Boolean).join(' · ');
      const inner = `<div class="img">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">` : ph}</div><h3>${esc(p.title)}</h3><small>${meta}</small>${p.math ? `<span class="math">الماث: ${esc(p.math)}</span>` : ''}${p.description ? `<p>${esc(p.description)}</p>` : ''}`;
      return p.link ? `<a class="polaroid" href="${esc(p.link)}" target="_blank" rel="noopener">${inner}</a>` : `<article class="polaroid">${inner}</article>`;
    }).join('');
    pageGallery(gallery);
  }).catch(() => {});
  pageGallery(gallery);
}

/* Show the gallery a page at a time (4 cards on desktop, 2 on phones), small arrows on the sides, dots underneath. */
function pageGallery(gallery) {
  if (!gallery || !gallery.dataset.pageSize) return;
  const cards = [...gallery.children];
  let stage = gallery.closest('.gallery-stage'), dots;
  if (!stage) {
    const arrow = d => `<svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    stage = document.createElement('div'); stage.className = 'gallery-stage';
    gallery.before(stage);
    stage.innerHTML = `<button type="button" class="g-arrow g-prev" data-dir="-1" aria-label="المشاريع السابقة">${arrow('M7 4l5 5-5 5')}</button><button type="button" class="g-arrow g-next" data-dir="1" aria-label="مشاريع تانية">${arrow('M11 4L6 9l5 5')}</button>`;
    stage.insertBefore(gallery, stage.lastElementChild);
    dots = document.createElement('div'); dots.className = 'gallery-dots'; stage.after(dots);
  }
  dots = stage.nextElementSibling;
  const mq = matchMedia('(max-width:900px)');
  let page = 0, size, pages;
  const show = (p, animate) => {
    page = Math.max(0, Math.min(pages - 1, p));
    cards.forEach((c, i) => { c.hidden = Math.floor(i / size) !== page; });
    $$('.g-arrow', stage).forEach(b => { b.disabled = b.dataset.dir < 0 ? page === 0 : page === pages - 1; });
    $$('i', dots).forEach((d, i) => d.classList.toggle('on', i === page));
    if (animate) { gallery.classList.remove('turn'); void gallery.offsetWidth; gallery.classList.add('turn'); }
  };
  const setup = () => {
    const first = page * (size || 1);
    size = mq.matches ? 2 : (+gallery.dataset.pageSize || 4);
    pages = Math.max(1, Math.ceil(cards.length / size));
    dots.innerHTML = Array.from({ length: pages }, () => '<i></i>').join('');
    stage.classList.toggle('single', pages < 2); dots.hidden = pages < 2;
    show(Math.floor(first / size), false);
  };
  $$('.g-arrow', stage).forEach(b => { b.onclick = () => show(page + +b.dataset.dir, true); });
  mq.onchange = setup;
  setup();
}

/* ---------- certificate page ---------- */
// Sample student (code Z-123) so the result page can be previewed before the Notion table is connected.
const DEMO_CERT = { code: 'Z-123', certificateId: 'ZT-26-TEST123', name: 'طالب تجريبي', nameEn: 'طالب تجريبي', journey: 'Journey 01', journeyUpper: 'JOURNEY 01',
  title: 'أفضل صاحب قرار', titleEn: 'The Best Decision Maker', titleEnUpper: 'THE BEST DECISION MAKER', titleReason: '', topSkills: ['اتخاذ القرار', 'التفكير النقدي', 'العرض بثقة'], topSkillsEn: ['Decision making', 'Critical thinking', 'Confident presenting'], skillsEn: ['Problem solving', 'Research', 'Data analysis', 'Understanding AI', 'Teamwork'],
  skills: ['حل المشكلات', 'البحث', 'تحليل البيانات', 'فهم الـ AI', 'العمل الجماعي'], issuedLabel: '', issuedEn: '', pdf: null, image: null,
  projects: [['خطة رحلة المدرسة', 'مخطّط رحلات', 'School Trip Plan', 'Trip Planner'], ['متجر الفصل', 'صاحب مشروع صغير', 'Class Store', 'Small Business Owner'], ['خطة الاستجابة لزلزال', 'مهندس إنقاذ', 'Earthquake Response Plan', 'Rescue Engineer'], ['سباق زولا', 'مطوّر ألعاب', 'Zola Race', 'Game Developer'], ['تطبيق توقّع الطقس', 'محلل بيانات', 'Weather Forecast App', 'Data Analyst']].map(([title, role, titleEn, roleEn], mission) => ({ mission, title, role, titleEn, roleEn, image: null })) };
const certForm = $('#cert-form');
if (certForm) {
  const input = $('#cert-code'), box = $('.big-input', certForm), err = $('#cert-error'), btn = $('[type=submit]', certForm);
  if (!input.value) input.value = 'Z-';
  input.addEventListener('input', () => {
    let v = input.value.toUpperCase().replace(/[٠-٩]/g, x => '٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[^A-Z0-9-]/g, '');
    if (!v.startsWith('Z-')) v = 'Z-' + v.replace(/^Z-?/, '');
    input.value = v; box.removeAttribute('data-invalid'); err.hidden = true;
  });
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function lookup(code) {
    btn.disabled = true; btn.firstChild.textContent = 'بندوّر.. ';
    try {
      const r = await fetch('/api/certificate?code=' + encodeURIComponent(code), { signal: AbortSignal.timeout(15000) });
      if (r.status === 503 && code === 'Z-123') { render(DEMO_CERT); return; } // preview before Notion is connected
      if (r.status === 404) { const j = await r.json().catch(() => ({})); throw Object.assign(new Error(), { nf: true, ready: j.error === 'not_ready' }); }
      const j = await r.json(); if (!r.ok || !j.ok) throw new Error();
      render(j.certificate);
    } catch (e) {
      box.setAttribute('data-invalid', ''); err.hidden = false;
      err.textContent = e.ready ? 'شهادتك لسه بتتجهز.. هتوصلك رسالة أول ما تبقى جاهزة' : e.nf ? 'الكود ده مش موجود عندنا. اتأكد إنه مكتوب صح، أو كلّمنا على واتساب' : 'حصلت مشكلة في الاتصال. جرّب تاني بعد شوية';
    } finally { btn.disabled = false; btn.firstChild.textContent = 'استلم شهادتك '; }
  }
  // Renders the student's real certificate (first page of the PDF from Notion) in place of the sample design.
  const PDFJS = '/assets/vendor/pdfjs/'; // pdf.js 4.10.38, self-hosted
  let pdfjs;
  const pdfLib = async () => { if (!pdfjs) { pdfjs = await import(PDFJS + 'pdf.min.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.mjs'; } return pdfjs; };
  // Draws one PDF page into a canvas sized for `width` CSS pixels.
  async function pdfPage(doc, n, width) {
    const page = await doc.getPage(n);
    const scale = Math.min(3, (width * Math.min(devicePixelRatio || 1, 2)) / page.getViewport({ scale: 1 }).width);
    const vp = page.getViewport({ scale });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    return cv;
  }

  /* ---------- project viewer (popup with the project's image or PDF) ---------- */
  let viewer;
  function openProject(p) {
    if (!viewer) {
      viewer = document.createElement('dialog'); viewer.className = 'viewer'; viewer.setAttribute('aria-labelledby', 'viewer-title');
      viewer.innerHTML = '<div class="viewer-box"><header><button type="button" class="close" aria-label="اقفل" data-close>✕</button><div><small class="purple" dir="ltr" data-v="mission"></small><h3 id="viewer-title" data-v="title"></h3><p class="en" dir="ltr" data-v="titleEn"></p></div><a class="link" data-v="open" target="_blank" rel="noopener">افتح الملف ↗</a></header><div class="viewer-body"></div></div>';
      document.body.appendChild(viewer);
      viewer.addEventListener('click', e => { if (e.target === viewer || e.target.closest('[data-close]')) viewer.close(); });
      viewer.addEventListener('close', () => { $('.viewer-body', viewer).innerHTML = ''; });
    }
    $('[data-v=mission]', viewer).textContent = missionLabel(p.mission);
    $('[data-v=title]', viewer).textContent = p.title;
    $('[data-v=titleEn]', viewer).textContent = p.titleEn || '';
    const open = $('[data-v=open]', viewer); open.href = p.pdf || p.image;
    const body = $('.viewer-body', viewer);
    if (p.pdf) {
      body.innerHTML = '<div class="cert-loading">بنفتح الملف..</div>';
      viewer.showModal();
      (async () => {
        try {
          const doc = await (await pdfLib()).getDocument({ url: p.pdf }).promise;
          const width = body.clientWidth - 2; body.innerHTML = '';
          for (let n = 1; n <= Math.min(doc.numPages, 30) && viewer.open; n++) body.appendChild(await pdfPage(doc, n, width));
        } catch (e) { body.innerHTML = '<p class="viewer-err">مقدرناش نعرض الملف هنا.. افتحه من «افتح الملف»</p>'; }
      })();
    } else {
      body.innerHTML = `<img src="${esc(p.image)}" alt="${esc(p.title)}">`;
      viewer.showModal();
    }
  }

  async function showPdf(src, code, imgBtn) {
    const sample = $('#cert-card');
    let fig = $('#cert-file');
    if (!fig) { fig = document.createElement('figure'); fig.id = 'cert-file'; fig.className = 'cert-file'; sample.before(fig); }
    fig.innerHTML = '<div class="cert-loading">بنجهّز شهادتك..</div>'; sample.hidden = true; fig.hidden = false;
    try {
      const lib = await pdfLib();
      const doc = await lib.getDocument({ url: src }).promise;
      const page = await doc.getPage(1);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(3, (Math.max(fig.clientWidth, 320) * Math.min(devicePixelRatio || 1, 2)) / base.width);
      const vp = page.getViewport({ scale });
      const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'شهادة الطالب');
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      fig.replaceChildren(cv);
      // "Download as image" saves exactly what's on screen.
      imgBtn.hidden = false; imgBtn.removeAttribute('target');
      imgBtn.onclick = e => { e.preventDefault(); cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `Zola-Certificate-${code}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); };
    } catch (e) {
      // If the PDF can't be drawn, fall back to the designed certificate; the download button still works.
      fig.hidden = true; sample.hidden = false; imgBtn.hidden = true;
    }
  }
  const missionLabel = m => (m ? 'MISSION 0' + m : 'MISSION 0');
  function render(c) {
    $('[data-view=enter]').hidden = true; const v = $('[data-view=result]'); v.hidden = false;
    $$('[data-f]', v).forEach(el => { const k = el.dataset.f; if (c[k] != null && c[k] !== '') el.textContent = c[k]; else if (el.dataset.optional !== undefined) el.closest('[data-wrap]')?.setAttribute('hidden', ''); });
    $('#first-name').textContent = (c.name || '').split(' ')[0];
    // Count only the Missions this student actually has a project for.
    const done = (c.projects || []).length; if (done) $('#mission-count').textContent = done;
    const certName = $('#cert-card .name'); certName.classList.toggle('ar', /[\u0600-\u06FF]/.test(certName.textContent));
    const top = c.topSkills || [];
    const pod = $('.podium', v);
    const topEn = c.topSkillsEn || [];
    if (top.length) { [[1, 0], [0, 1], [2, 2]].forEach(([slot, idx]) => { const col = pod.children[slot]; if (top[idx]) $('b', col).innerHTML = esc(top[idx]) + (topEn[idx] ? `<small class="en" dir="ltr">${esc(topEn[idx])}</small>` : ''); else col.hidden = true; }); }
    else pod.closest('[data-wrap]').hidden = true;
    const all = [...top, ...(c.skills || [])], allEn = [...topEn, ...(c.skillsEn || [])];
    $('#skills-count').textContent = `(${all.length} مهارة)`;
    // English sits under each Arabic skill when Notion has it in the same order.
    const enOk = allEn.length === all.length;
    $('.skills-list', v).innerHTML = all.map((s, i) => `<li class="${i < top.length ? 'top' : ''}">${esc(s)}${enOk ? `<small class="en" dir="ltr">${esc(allEn[i])}</small>` : ''}</li>`).join('');
    if (!c.title) $$('[data-title-only]', v).forEach(n => n.hidden = true);
    if (!c.titleEnUpper) $('[data-award]', v).hidden = true;
    if (c.kind === 'mission0') renderMission0(c, v);
    if (!c.titleReason) $$('[data-reason]', v).forEach(n => n.hidden = true);
    if (!c.issuedEn) $('[data-date]', v).hidden = true;
    const pdf = $('#cert-pdf'), img = $('#cert-img');
    if (c.pdf) { pdf.href = c.pdf + '&download=1'; pdf.removeAttribute('target'); showPdf(c.pdf, c.code, img); }
    else { pdf.onclick = e => { e.preventDefault(); print(); }; if (c.image) { img.href = c.image; img.target = '_blank'; } else img.hidden = true; }
    const share = encodeURIComponent(location.href);
    $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent('شهادة ' + c.name + ' من Zola Think 🎓 ')}${share}`;
    $('#share-fb').href = `https://www.facebook.com/sharer/sharer.php?u=${share}`;
    $('#share-li').href = `https://www.linkedin.com/sharing/share-offsite/?url=${share}`;
    // My Zola Mission Portfolio: the four Journey Missions (0 to 3), in order. A Mission without a project shows a locked card:
    // "waiting for you" if the batch already ran it, "coming soon" if it hasn't happened yet.
    const projects = c.projects || [], gal = $('.polaroids', v), held = c.held || null;
    const icon = '<svg width="40" height="40" viewBox="0 0 44 44" fill="none" aria-hidden="true"><path d="M12 6h14l8 8v24H12z" stroke="#834CBF" stroke-width="2" stroke-linejoin="round"/><path d="M26 6v8h8M17 24h12M17 30h9" stroke="#834CBF" stroke-width="2" stroke-linecap="round"/></svg>';
    const lock = '<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true"><rect x="8" y="16" width="20" height="14" rx="3" stroke="#834CBF" stroke-width="2"/><path d="M12.5 16v-4a5.5 5.5 0 0 1 11 0v4" stroke="#834CBF" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="23" r="1.8" fill="#834CBF"/></svg>';
    const star = '<svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 5q0 13 13 13q-13 0-13 13q0-13-13-13q13 0 13-13Z" stroke="#834CBF" stroke-width="2" stroke-linejoin="round"/></svg>';
    const tag = i => `<small dir="ltr" class="purple" style="font-weight:600;letter-spacing:2px;font-size:11px">${missionLabel(i)}</small>`;
    gal.innerHTML = [0, 1, 2, 3].map(m => {
      const i = projects.findIndex(p => p.mission === m), p = projects[i];
      if (!p) {
        const soon = held && !held.includes(m);
        return soon
          ? `<article class="polaroid locked soon"><div class="img">${star}</div>${tag(m)}<h3>قريباً</h3><small>مشروعك الجاي هيتضاف هنا</small></article>`
          : `<article class="polaroid locked"><div class="img">${lock}</div>${tag(m)}<h3>لسه مستنياك</h3><small>كمّل الرحلة وافتح المشروع ده</small><a class="lock-cta" data-wa="عايز أكمّل الـ Journey وأحضر Mission 0${m}">كمّل الرحلة</a></article>`;
      }
      const has = p.image || p.pdf;
      const thumb = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : p.pdf ? `<span class="pdf-thumb" data-pdf="${esc(p.pdf)}">${icon}</span><span class="badge-pdf" dir="ltr">PDF</span>` : '';
      return `<article class="polaroid${has ? ' open' : ''}" ${has ? `role="button" tabindex="0" aria-label="افتح مشروع ${esc(p.title)}" data-i="${i}"` : ''}><div class="img">${thumb}</div>${tag(m)}<h3>${esc(p.title)}</h3>${p.titleEn ? `<p class="en" dir="ltr">${esc(p.titleEn)}</p>` : ''}<small>${p.role ? 'الدور: ' + esc(p.role) : ''}</small>${p.roleEn ? `<small class="en" dir="ltr">Role: ${esc(p.roleEn)}</small>` : ''}</article>`;
    }).join('');
    $$('.lock-cta', gal).forEach(a => { a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = '_blank'; a.rel = 'noopener'; });
    const prog = $('.journey-progress', v);
    if (prog) { $('b', prog).textContent = projects.length; $('.bar i', prog).style.width = (projects.length / 4 * 100) + '%'; }
    gal.onclick = e => { const a = e.target.closest('.polaroid.open'); if (a) openProject(projects[+a.dataset.i]); };
    gal.onkeydown = e => { const a = e.target.closest('.polaroid.open'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openProject(projects[+a.dataset.i]); } };
    // PDF cards show their first page as the picture.
    $$('.pdf-thumb', gal).forEach(async t => {
      try { const doc = await (await pdfLib()).getDocument({ url: t.dataset.pdf }).promise; t.replaceChildren(await pdfPage(doc, 1, t.clientWidth || 240)); t.classList.add('ready'); } catch (e) {}
    });
    pageGallery(gal);
    $$('.podium,[data-reveal]', v).forEach(el => io ? io.observe(el) : el.classList.add('in'));
    scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(celebrate, reduced ? 0 : 350);
  }
  // Mission 0 (the free first session): same page, lighter. The certificate, the title and the
  // project beside it, then an invitation to the Journey. No skills, podium or portfolio.
  function renderMission0(c, v) {
    v.classList.add('m0');
    $('#cert-lead').innerHTML = 'خلّصت <bdi>Mission 0</bdi> مع <bdi>Zola</bdi>.. ودي أول شهادة في رحلتك';
    $('#cert-card .desc').innerHTML = 'For completing Zola Think Mission 0: turning school math<br>into a real AI product idea, from first sketch to a storyboard';
    $('#journey-label').textContent = 'المهمة';
    $('#title-eyebrow').innerHTML = 'لقبك في <bdi>Mission 0</bdi>';
    $('#reason-by').innerHTML = '— من مدرّبة <bdi>Mission 0</bdi>';
    $('#skills-sec').hidden = true; $('#portfolio-sec').hidden = true;
    // The title already sits on the certificate and in the details; Mission 0 skips the big title section.
    $('#title-eyebrow').closest('section').hidden = true;
    const art = $('#title-art'), p = (c.projects || [])[0];
    if (p) {
      const thumb = p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : '<span class="pdf-thumb"></span><span class="badge-pdf" dir="ltr">PDF</span>';
      art.innerHTML = `<article class="polaroid open m0-project" role="button" tabindex="0" aria-label="افتح مشروعك"><div class="img">${thumb}</div><small dir="ltr" class="purple" style="font-weight:600;letter-spacing:2px;font-size:11px">MISSION 0</small><h3>${esc(p.title)}</h3><small>فكرتك مرسومة خطوة بخطوة</small></article>`;
      const card = $('.m0-project', art);
      card.onclick = () => openProject(p);
      card.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProject(p); } };
      art.hidden = false;
    } else art.hidden = true;
    const next = $('#next-sec');
    $('h2', next).innerHTML = 'كمّل الرحلة في <bdi>Journey 01</bdi>';
    $('.lead', next).innerHTML = '4 <bdi>Missions</bdi>، وفي الآخر <bdi>Portfolio</bdi> كامل وشهادة الـ <bdi>Journey</bdi>';
    const a = $('.btn', next); a.dataset.wa = 'عايز أحجز مكان في Journey 01'; $('.lbl', a).textContent = 'احجز مكانك';
    a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = '_blank'; a.rel = 'noopener';
  }
  certForm.addEventListener('submit', e => {
    e.preventDefault();
    const code = input.value.trim();
    if (!/^Z-[A-Z0-9]{2,12}$/.test(code)) { box.setAttribute('data-invalid', ''); err.hidden = false; err.textContent = 'اكتب الكود كامل بعد Z- (زي Z-1234)'; return; }
    lookup(code);
  });
  const q = new URLSearchParams(location.search).get('code');
  if (q) { history.replaceState(null, '', location.pathname); input.value = q.toUpperCase(); lookup(input.value); }
}

/* ---------- login page ---------- */
const auth = $('.auth');
if (auth) {
  const tabs = $$('.tabs button', auth);
  const show = id => { $$('.auth form', auth).forEach(f => f.hidden = f.id !== id); tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.form === id || (id === 'f-otp' && t.dataset.form === 'f-parent')))); };
  tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.form)));
  $$('.auth form', auth).forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (f.id === 'f-parent') { show('f-otp'); $('#f-otp input').focus(); return; }
    $('.toast', f).hidden = false;
  }));
  const otp = $$('.otp input', auth);
  otp.forEach((i, k) => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 1); if (i.value && otp[k + 1]) otp[k + 1].focus(); }));
  $('[data-back]', auth)?.addEventListener('click', () => show('f-parent'));
  const code = $('#student-code'); code?.addEventListener('input', () => { let v = code.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); if (!v.startsWith('Z-')) v = 'Z-' + v.replace(/^Z-?/, ''); code.value = v; });
}

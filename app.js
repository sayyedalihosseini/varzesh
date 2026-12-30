(function () {
  const app = document.getElementById('app');
  const fa = v => Number(v).toLocaleString('fa-IR', { useGrouping: false });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EX = Object.fromEntries(BANK.map(e => [e.id, e]));
  const TIMES = ['صبح', 'ظهر', 'عصر', 'شب'];
  const KEY = 'varzesh';
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
  const uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';

  /* ---------- saved data ---------- */
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || !Array.isArray(db.sets)) db = { sets: [], seeded: [] };
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); }
    catch (e) { toast('ذخیره نشد. حافظه گوشی را بررسی کنید.'); }
  }
  // Times are in seconds and apply to every set. finish 0 = the last screen stays until he closes it.
  if (!db.prefs) {
    const old = [...new Set(db.sets.map(s => s.rest).filter(v => v !== undefined))];
    db.prefs = old.length === 1 ? { rest: old[0] } : {};
  }
  db.prefs = { theme: 'light', start: 5, rest: 20, side: 5, finish: 10, zoom: 1, ...db.prefs };
  db.sets.forEach(s => delete s.rest);
  const prefs = db.prefs;
  function applyTheme() {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.style.setProperty('--zoom', prefs.zoom);
    document.querySelector('meta[name=theme-color]').content = { light: '#F3F8F6', dark: '#121A18', amoled: '#000000' }[prefs.theme];
  }
  applyTheme();
  const fromReady = r => ({ id: uid(), name: r.name, time: '', items: r.items.map(i => ({ ...i })) });
  // Each ready set is added once. If it is edited or deleted, an update never overwrites that.
  for (const r of READY_SETS) if (!db.seeded.includes(r.id)) { db.sets.push(fromReady(r)); db.seeded.push(r.id); }
  db.sets.forEach(s => { s.items = s.items.filter(i => EX[i.ex]); });
  save();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  const getSet = id => db.sets.find(s => s.id === id);

  /* ---------- small helpers ---------- */
  let toastId;
  function toast(t, undo) {
    const el = document.getElementById('toast');
    el.innerHTML = `<span>${esc(t)}</span>${undo ? '<button>برگرداندن</button>' : ''}`; el.classList.add('on');
    clearTimeout(toastId);
    const close = () => el.classList.remove('on');
    if (undo) el.querySelector('button').onclick = () => { clearTimeout(toastId); close(); undo(); };
    toastId = setTimeout(close, undo ? 8000 : 3000);
  }
  const amount = i => `${fa(i.amount)} ${i.mode === 'reps' ? 'تکرار' : 'ثانیه'}`;
  const dose = i => `${fa(i.sets)} نوبت، ${amount(i)}`;
  const minutes = s => Math.max(1, Math.round(s.items.reduce((t, i) => {
    const parts = Character.parts(EX[i.ex]);
    const once = parts.reduce((x, p) => x + (i.mode === 'reps' ? i.amount * Character.repMs(p) / 1000 / (s.speed || 1) : i.amount), 0);
    return t + i.sets * (once + (parts.length - 1) * prefs.side + prefs.rest);
  }, 0) / 60));
  // One workout = every turn of every exercise, both sides.
  const turns = s => s.items.flatMap((it, i) => Array.from({ length: it.sets }, (_, n) =>
    Character.parts(EX[it.ex]).map((part, k) => ({ it, i, n: n + 1, k, part, ex: EX[it.ex] }))).flat());
  // An unfinished workout is kept until the end of the day, unless the set's exercises change.
  const shape = s => s.items.map(i => [i.ex, i.sets, i.mode, i.amount].join()).join('|');
  const unfinished = s => s.resume && s.resume.day === today() && s.resume.shape === shape(s) ? s.resume : null;
  const SPEEDS = [[.75, 'آرام'], [1, 'معمولی'], [1.35, 'تند']];
  const back = (href, text) => `<a class="back" href="${href}">${arrow}${text}</a>`;
  const go = h => { location.hash = h; };
  const swap = h => location.replace('#' + h);

  let cleanup = [];
  const onLeave = f => cleanup.push(f);
  let editing = null, openRow = -1;

  /* ---------- screens ---------- */
  function home() {
    const order = s => { const i = TIMES.indexOf(s.time); return i < 0 ? 9 : i; };
    const sets = [...db.sets].sort((a, b) => order(a) - order(b));
    app.innerHTML = `
      <header class="top"><h1>ورزش من</h1><a class="back" style="padding:0" href="#/settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>تنظیمات</a></header>
      <div class="stack">
        ${sets.map(s => `<a class="set" href="#/set/${s.id}">
          <div class="pic" style="background:${s.items.length ? Character.bg(EX[s.items[0].ex]) : ''}">${s.items.length ? Character.still(EX[s.items[0].ex]) : ''}</div>
          <div class="txt"><h2>${esc(s.name)}</h2>
            <p class="muted">${s.time ? s.time + '، ' : ''}${s.items.length ? `${fa(s.items.length)} تمرین، حدود ${fa(minutes(s))} دقیقه` : 'هنوز تمرینی ندارد'}</p>
            ${unfinished(s) ? '<p class="done">نیمه‌کاره مانده</p>' : s.last === today() ? '<p class="done">امروز انجام شد ✓</p>' : ''}</div></a>`).join('') || '<p class="muted">هنوز مجموعه‌ای ندارید. یکی بسازید.</p>'}
        <a class="btn quiet" href="#/new">ساختن مجموعه جدید</a>
        <a class="btn quiet" href="#/bank">بانک تمرین‌ها</a>
      </div>
      <div class="section" id="install"></div>`;
    installBox();
  }

  function newSet() {
    app.innerHTML = `<header class="top">${back('#/', 'خانه')}</header>
      <form class="stack" id="f"><h1>مجموعه جدید</h1>
        <label class="field">نام مجموعه<input name="n" maxlength="60" placeholder="مثلا: ورزش صبح" autocomplete="off" required></label>
        <button class="btn main">ساختن و افزودن تمرین</button></form>
      ${READY_SETS.length ? `<div class="section stack"><h2>یا یک مجموعه آماده اضافه کنید</h2>
        ${READY_SETS.map(r => `<button class="btn quiet" data-ready="${r.id}">${esc(r.name)}</button>`).join('')}</div>` : ''}`;
    document.getElementById('f').onsubmit = e => {
      e.preventDefault();
      const name = e.target.n.value.trim(); if (!name) return;
      const s = { id: uid(), name, time: '', items: [] };
      db.sets.push(s); save(); editing = s.id; openRow = -1;
      swap('/set/' + s.id); setTimeout(() => go('/pick/' + s.id), 0);
    };
    app.querySelectorAll('[data-ready]').forEach(b => b.onclick = () => {
      const s = fromReady(READY_SETS.find(r => r.id === b.dataset.ready));
      db.sets.push(s); save(); swap('/set/' + s.id);
    });
  }

  const stepper = (label, key, val, min, max, text) => `<div class="step"><span>${label}</span><div class="ctl">
      <button class="sq" data-step="${key}" data-d="1" aria-label="بیشتر کردن ${label}" ${val >= max ? 'disabled' : ''}>+</button>
      <output>${text || fa(val)}</output>
      <button class="sq" data-step="${key}" data-d="-1" aria-label="کم کردن ${label}" ${val <= min ? 'disabled' : ''}>−</button></div></div>`;

  function setPage(id) {
    const s = getSet(id); if (!s) return swap('/');
    const edit = editing === id;
    app.innerHTML = `<header class="top">${back('#/', 'خانه')}
        <button class="back" data-act="edit" style="padding:0">${edit ? 'پایان ویرایش' : 'ویرایش'}</button></header>
      ${edit ? `<div class="stack">
          <label class="field">نام مجموعه<input id="name" maxlength="60" value="${esc(s.name)}" autocomplete="off"></label>
          <div class="field">زمان انجام<div class="seg">${TIMES.map(t => `<button data-time="${t}" aria-pressed="${s.time === t}">${t}</button>`).join('')}</div></div>
          <div class="field">سرعت حرکت<div class="seg">${SPEEDS.map(([v, t]) => `<button data-speed="${v}" aria-pressed="${(s.speed || 1) === v}">${t}</button>`).join('')}</div></div></div>`
        : `<h1>${esc(s.name)}</h1><p class="muted">${s.time ? s.time + '، ' : ''}${fa(s.items.length)} تمرین${s.items.length ? `، حدود ${fa(minutes(s))} دقیقه` : ''}</p>
          <div style="margin-top:16px">${!s.items.length ? '' : unfinished(s) ? `<div class="stack"><a class="btn main" href="#/play/${id}">ادامه از تمرین ${fa(turns(s)[unfinished(s).at].i + 1)}</a>
            <button class="btn quiet" data-act="restart">شروع از اول</button></div>` : `<a class="btn main" href="#/play/${id}">شروع</a>`}</div>`}
      <div class="section stack">
        ${s.items.map((it, i) => {
          const ex = EX[it.ex], open = edit && openRow === i;
          return `<article class="row"><button class="head" data-row="${i}" ${edit ? `aria-expanded="${open}"` : ''}>
              <span class="pic" style="background:${Character.bg(ex)}">${Character.still(ex)}</span><span class="txt"><h2>${esc(ex.name)}</h2><span class="dose">${dose(it)}</span></span></button>
            ${open ? `<div class="tools">
              ${stepper('تعداد نوبت', 'sets', it.sets, 1, 10)}
              <div class="seg"><button data-mode="reps" aria-pressed="${it.mode === 'reps'}">تکرار</button><button data-mode="secs" aria-pressed="${it.mode === 'secs'}">ثانیه</button></div>
              ${stepper(it.mode === 'reps' ? 'تعداد تکرار' : 'ثانیه', 'amount', it.amount, 1, 300)}
              <div class="moves"><button class="btn quiet" data-act="up" ${i ? '' : 'disabled'}>بالا</button>
                <button class="btn quiet" data-act="down" ${i < s.items.length - 1 ? '' : 'disabled'}>پایین</button>
                <button class="btn danger" data-act="remove">حذف</button></div></div>` : ''}</article>`;
        }).join('')}
        <a class="btn quiet" href="#/pick/${id}">افزودن تمرین از بانک</a>
        ${edit ? '<button class="btn danger" data-act="delete">حذف کل مجموعه</button>' : ''}
      </div>`;
    const redo = () => { save(); const y = scrollY; setPage(id); scrollTo(0, y); };
    const name = document.getElementById('name');
    if (name) name.oninput = () => { if (name.value.trim()) { s.name = name.value.trim(); save(); } };
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset, it = s.items[openRow];
      if (d.row !== undefined) {
        if (!edit) return go('/ex/' + s.items[+d.row].ex);
        openRow = openRow === +d.row ? -1 : +d.row; return redo();
      }
      if (d.time) { s.time = s.time === d.time ? '' : d.time; return redo(); }
      if (d.speed) { s.speed = +d.speed; return redo(); }
      if (d.mode) { if (it.mode !== d.mode) { it.mode = d.mode; it.amount = d.mode === 'reps' ? 15 : 30; } return redo(); }
      if (d.step) {
        const by = +d.d;
        if (d.step === 'sets') it.sets = Math.min(10, Math.max(1, it.sets + by));
        if (d.step === 'amount') {
          const jump = it.mode === 'secs' ? 5 : 1;
          it.amount = Math.min(300, Math.max(jump, it.amount + by * jump));
        }
        redo();
        const again = app.querySelector(`[data-step="${d.step}"][data-d="${d.d}"]`); if (again) again.focus({ preventScroll: true });
        return;
      }
      if (d.act === 'restart') { delete s.resume; save(); return go('/play/' + id); }
      if (d.act === 'edit') { editing = edit ? null : id; openRow = -1; return redo(); }
      if (d.act === 'up' || d.act === 'down') {
        const to = openRow + (d.act === 'up' ? -1 : 1);
        s.items.splice(to, 0, s.items.splice(openRow, 1)[0]); openRow = to; return redo();
      }
      if (d.act === 'remove') {
        const from = openRow; s.items.splice(from, 1); openRow = -1; redo();
        return toast('از این مجموعه حذف شد.', () => {
          if (getSet(id) !== s || s.items.some(x => x.ex === it.ex)) return;
          s.items.splice(from, 0, it); openRow = -1; save();
          if (location.hash === '#/set/' + id) { const y = scrollY; setPage(id); scrollTo(0, y); }
        });
      }
      if (d.act === 'delete' && confirm(`مجموعه «${s.name}» حذف شود؟`)) {
        db.sets = db.sets.filter(x => x !== s); save(); editing = null; swap('/');
      }
    };
  }

  function bank(pickId) {
    const s = pickId && getSet(pickId);
    if (pickId && !s) return swap('/');
    app.innerHTML = `<header class="top">${s ? back('#/set/' + s.id, 'بازگشت') : back('#/', 'خانه')}</header>
      <h1>${s ? 'افزودن تمرین' : 'بانک تمرین‌ها'}</h1>${s ? `<p class="muted">به «${esc(s.name)}»</p>` : ''}
      <label class="field" style="margin-top:14px">جستجو<input id="q" type="search" autocomplete="off" placeholder="مثلا: گردن"></label>
      <div class="section stack" id="list"></div>
      ${s ? `<div class="section"><a class="btn main" href="#/set/${s.id}">تمام</a></div>` : ''}`;
    const plain = t => t.replace(/[\u200c\s]+/g, '').replace(/ي/g, 'ی').replace(/ك/g, 'ک');
    const list = document.getElementById('list');
    const show = () => {
      const q = plain(document.getElementById('q').value.toLowerCase());
      const hits = BANK.filter(e => plain(e.name + (e.en || '').toLowerCase() + e.area + e.how.join('')).includes(q));
      list.innerHTML = hits.map(e => {
        const count = s ? s.items.filter(i => i.ex === e.id).length : 0;
        return `<article class="row"><button class="head" data-ex="${e.id}"><span class="pic" style="background:${Character.bg(e)}">${Character.still(e)}</span>
          <span class="txt"><h2>${esc(e.name)}</h2><span class="${count ? 'done' : 'muted'}">${s ? (count ? 'در مجموعه هست ✓' : 'برای افزودن بزنید') : esc(e.area)}</span></span></button></article>`;
      }).join('') || '<p class="muted">تمرینی با این نام پیدا نشد.</p>';
    };
    const q = document.getElementById('q');
    q.value = keep.q; show();
    q.oninput = () => { keep.q = q.value; show(); };
    list.onclick = e => {
      const b = e.target.closest('[data-ex]'); if (!b) return;
      if (!s) return go('/ex/' + b.dataset.ex);
      if (s.items.some(i => i.ex === b.dataset.ex)) return toast('این تمرین از قبل در مجموعه هست.');
      s.items.push({ ex: b.dataset.ex, sets: 2, mode: 'reps', amount: 15, ...EX[b.dataset.ex].dose }); save(); show();
      toast('اضافه شد. تعداد را در «ویرایش» تغییر دهید.');
    };
  }

  function exercise(id) {
    const ex = EX[id]; if (!ex) return swap('/bank');
    app.innerHTML = `<header class="top"><button class="back" id="b">${arrow}بازگشت</button></header>
      <div class="stack"><div class="stage"></div><h1>${esc(ex.name)}</h1>${ex.en ? `<p class="muted" dir="ltr" style="text-align:right">${esc(ex.en)}</p>` : ''}
      ${ex.parts ? `<div class="seg">${ex.parts.map((p, i) => `<button data-part="${i}" aria-pressed="${!i}">${p.label}</button>`).join('')}</div>` : ''}
      <ol class="how">${ex.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol></div>`;
    document.getElementById('b').onclick = () => history.length > 1 ? history.back() : go('/bank');
    const stage = app.querySelector('.stage');
    let a = Character.play(stage, ex); onLeave(() => a.stop());
    app.querySelectorAll('[data-part]').forEach(b => b.onclick = () => {
      app.querySelectorAll('[data-part]').forEach(x => x.setAttribute('aria-pressed', x === b));
      a.stop(); a = Character.play(stage, ex, ex.parts[+b.dataset.part]);
    });
  }

  /* ---------- settings ---------- */
  function settings() {
    const secs = v => `${fa(v)} ثانیه`;
    const rows = [
      ['start', 'آمادگی قبل از شروع', 60, 'بدون زمان'],
      ['rest', 'استراحت بین نوبت‌ها', 180, 'بدون استراحت'],
      ['side', 'فاصله بین دو طرف', 60, 'بدون فاصله'],
      ['finish', 'صفحه پایان', 120, 'تا خودم ببندم']
    ];
    app.innerHTML = `<header class="top">${back('#/', 'خانه')}</header><h1>تنظیمات</h1>
      <section class="section stack"><h2>زمان‌ها</h2><div class="panel">
        ${rows.map(([k, label, max, zero]) => stepper(label, k, prefs[k], 0, max, prefs[k] ? secs(prefs[k]) : zero)).join('')}</div>
        <p class="muted">برای همه مجموعه‌ها. بعد از زمان پایان، برنامه به خانه برمی‌گردد.</p></section>
      <section class="section stack"><h2>ظاهر</h2><div class="themes">
        ${[['light', 'روشن'], ['dark', 'تیره'], ['amoled', 'سیاه AMOLED']].map(([v, t]) =>
          `<button data-pick="${v}" aria-pressed="${prefs.theme === v}"><i aria-hidden="true"><b></b></i>${t}</button>`).join('')}</div>
        <div class="field">اندازه نوشته‌ها<div class="seg">${[[1, 'معمولی'], [1.15, 'بزرگ'], [1.3, 'خیلی بزرگ']].map(([v, t]) =>
          `<button data-zoom="${v}" aria-pressed="${prefs.zoom === v}">${t}</button>`).join('')}</div></div></section>`;
    app.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = b.dataset, y = scrollY;
      if (d.pick) { prefs.theme = d.pick; applyTheme(); }
      if (d.zoom) { prefs.zoom = +d.zoom; applyTheme(); }
      if (d.step) {
        const max = rows.find(x => x[0] === d.step)[2];
        prefs[d.step] = Math.min(max, Math.max(0, prefs[d.step] + 5 * +d.d));
      }
      save(); settings(); scrollTo(0, y);
      const again = app.querySelector(d.pick ? `[data-pick="${d.pick}"]` : d.zoom ? `[data-zoom="${d.zoom}"]` : `[data-step="${d.step}"][data-d="${d.d}"]`);
      if (again) again.focus({ preventScroll: true });
    };
  }

  /* ---------- player ---------- */
  // One shared sound, unlocked by any tap, because phones block sound that no tap started.
  let audio = null;
  addEventListener('click', () => {
    const A = window.AudioContext || window.webkitAudioContext;
    if (A && !audio) audio = new A();
    if (audio && audio.state === 'suspended') audio.resume();
  }, true);
  function beep(freq, vol, len) {
    if (!audio || audio.state !== 'running') return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.frequency.value = freq; g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .05);
  }

  // One unbroken line fills the ring at a steady speed. For repetitions, thin gaps on top mark each one.
  function ring(count) {
    const N = count > 1 && count <= 40 ? count : 0, d = 'M200 6A194 194 0 0 1 200 394A194 194 0 0 1 200 6';
    const gaps = Array.from({ length: N }, (_, i) => {
      const a = i / N * 2 * Math.PI, at = r => `${(200 + r * Math.sin(a)).toFixed(2)} ${(200 - r * Math.cos(a)).toFixed(2)}`;
      return `M${at(187)}L${at(201)}`;
    }).join('');
    return `<svg class="ring" viewBox="0 0 400 400" aria-hidden="true"><path class="track" d="${d}"/>
      <path class="fill" pathLength="1000" stroke-dasharray="0 2000" d="${d}"/>${N ? `<path class="gaps" d="${gaps}"/>` : ''}</svg>`;
  }
  function setRing(k) { // k: 0..1 of the whole circle
    const el = app.querySelector('.ring .fill'); if (!el) return;
    const v = Math.max(0, Math.min(1, k));
    el.style.visibility = v > 0 ? 'visible' : 'hidden';
    el.setAttribute('stroke-dasharray', `${(v * 1000).toFixed(3)} 2000`);
  }
  // Runs f on every screen refresh until stopped, so movement has no visible steps.
  function everyFrame(f) {
    let id, off = false;
    const loop = () => { if (off) return; f(); if (!off) id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => { off = true; cancelAnimationFrame(id); };
  }

  function player(id) {
    const s = getSet(id); if (!s || !s.items.length) return swap('/');
    const speed = s.speed || 1;
    // set 1 (all its parts), set 2 (all its parts), then the next exercise
    const queue = turns(s), old = unfinished(s);
    const did = new Set(old ? old.did : []); // turns he really did, not the ones he skipped
    let at = old ? old.at : 0, drawnAt = 0, stage = 'ready', anim = null, timer = null, still = null, lock = null, gone = false, paused = false;
    app.classList.add('playing');

    const wake = async () => {
      try {
        if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
        const l = await navigator.wakeLock.request('screen');
        if (gone) l.release(); else lock = l;
      } catch (e) { /* the screen may dim; the workout still runs */ }
    };
    wake(); document.addEventListener('visibilitychange', wake);
    const halt = () => { clearInterval(timer); if (still) still(); still = null; if (anim) anim.stop(); anim = null; };
    onLeave(() => {
      gone = true; halt(); if (lock) lock.release();
      document.removeEventListener('visibilitychange', wake); app.classList.remove('playing');
    });
    const click = (k, f) => { const el = document.getElementById(k); if (el) el.onclick = () => f(el); };
    // His place is saved at every turn, so leaving, a phone call or a closed app never loses it.
    const keepPlace = () => {
      if (at || did.size) s.resume = { at, did: [...did], day: today(), shape: shape(s) }; else delete s.resume;
      save();
    };
    // «شروع» and «بعدی» share one spot, so taps right after a screen change are ignored.
    const move = f => () => { if (performance.now() - drawnAt > 800) f(); };
    const prevBtn = () => `<button class="btn quiet" id="prev" ${at ? '' : 'disabled'}>قبلی</button>`;
    const prev = () => { at--; stage = 'rest'; wait(prefs.side || 5, 'آماده شوید'); };
    const frame = (q, inside, info, ctrls) => {
      drawnAt = performance.now(); keepPlace();
      app.innerHTML = `<header class="top"><a class="back" href="#/set/${id}">${arrow}خروج</a><span class="where">تمرین <b>${fa(q.i + 1)}</b> از ${fa(s.items.length)}</span>
          <div class="total" aria-hidden="true">${s.items.map((_, i) => `<i${i === q.i ? ' class="now"' : ''}><b style="transform:scaleX(${i < q.i ? 1 : 0})"></b></i>`).join('')}</div></header>
        <div class="dialbox"><div class="dial">${inside}</div></div><div class="info">${info}</div><div class="ctrls">${ctrls}</div>`;
    };
    // Bar at the top: one piece per exercise. The current piece fills as its turns are done.
    const setTotal = part => {
      const mine = queue.filter(x => x.i === queue[at].i), el = app.querySelector('.total .now b');
      if (el) el.style.transform = `scaleX(${((mine.indexOf(queue[at]) + Math.min(1, part)) / mine.length).toFixed(4)})`;
    };
    const turn = q => [q.it.sets > 1 ? `نوبت ${fa(q.n)} از ${fa(q.it.sets)}` : '', q.part.label || ''].filter(Boolean).join('، ');

    // Countdown with no character: before the first exercise, between turns, and in rests.
    function wait(secs, title) {
      halt(); const q = queue[at];
      const fresh = q.n === 1 && q.k === 0, rest = title === 'استراحت';
      frame(q, `${ring(1)}<div class="count"><p>${title}</p><p class="num" id="num">${fa(secs)}</p><p>ثانیه</p></div>`,
        `<p class="muted">${stage === 'ready' && !at ? 'تمرین اول' : 'بعدی'}</p><h2>${esc(q.ex.name)}</h2>
         <p class="round">${turn(q)}${turn(q) ? '، ' : ''}${amount(q.it)}</p>${fresh ? `<p class="muted tip">${esc(q.ex.how[0])}</p>` : ''}`,
        `<button class="btn quiet" id="more">۱۰+ ثانیه</button>${prevBtn()}<button class="btn main${rest ? ' long' : ''}" id="next">${rest ? 'رد کردن استراحت' : 'شروع'}</button>`);
      setTotal(0);
      let total = secs, end = Date.now() + secs * 1000, shown = secs;
      const step = () => {
        const left = Math.max(0, (end - Date.now()) / 1000), c = Math.ceil(left);
        if (c !== shown) { shown = c; document.getElementById('num').textContent = fa(c); if (c > 0 && c <= 3) beep(520, .12, .15); }
        if (left <= 0) { beep(780, .22, .45); work(); }
      };
      timer = setInterval(step, 50); step();
      if (stage !== 'work') still = everyFrame(() => setRing(1 - Math.max(0, end - Date.now()) / 1000 / total));
      click('next', move(work)); click('prev', move(prev)); click('more', () => { end += 10000; total += 10; });
    }

    function work() {
      halt(); stage = 'work'; paused = false;
      const q = queue[at], reps = q.it.mode === 'reps', one = Character.repMs(q.part), total = reps ? one * q.it.amount : q.it.amount * 1000 * speed;
      frame(q, `${ring(reps ? q.it.amount : 1)}<div class="disc"></div>`,
        `<h2>${esc(q.ex.name)}</h2><p class="big"><span id="num">${fa(reps ? 1 : q.it.amount)}</span> <small>${reps ? `از ${fa(q.it.amount)} تکرار` : 'ثانیه'}</small></p><p class="round">${turn(q) || '&nbsp;'}</p>`,
        `<button class="btn quiet" id="pause">توقف</button>${prevBtn()}<button class="btn main" id="next">${at === queue.length - 1 ? 'پایان' : 'بعدی'}</button>`);
      let shown = reps ? 1 : q.it.amount;
      setRing(0); setTotal(0);
      anim = Character.play(app.querySelector('.disc'), q.ex, q.part, {
        speed,
        onTick(ms) { // the same clock moves the body, the number and the ring
          setRing(ms / total); setTotal(ms / total);
          if (ms >= total / 2) did.add(at);
          if (ms >= total) { beep(780, .22, .45); return next(); }
          const now = reps ? Math.floor(ms / one) + 1 : Math.ceil((total - ms) / 1000 / speed);
          if (now !== shown) { shown = now; document.getElementById('num').textContent = fa(now); if (reps) beep(440, .1, .12); }
        }
      });
      click('next', move(next)); click('prev', move(prev));
      click('pause', el => { paused = !paused; anim.pause(paused); el.textContent = paused ? 'ادامه' : 'توقف'; });
    }

    function next() {
      halt();
      if (at >= queue.length - 1) return finish();
      const was = queue[at]; at++;
      const same = queue[at].i === was.i && queue[at].n === was.n;
      stage = 'rest';
      const secs = same ? prefs.side : prefs.rest;
      if (secs > 0) wait(secs, same ? 'آماده شوید' : 'استراحت'); else work();
    }
    function finish() {
      halt(); delete s.resume;
      const real = did.size >= queue.length / 2; // skipped through: not counted as done today
      if (real) s.last = today();
      save();
      app.innerHTML = `<div class="finish"><div class="dialbox"><div class="dial">${ring(1)}<div class="count">${real ? '<p class="tick" aria-hidden="true">✓</p><h1>آفرین! تمام شد.</h1>' : '<h1>تمام شد.</h1>'}</div></div></div>
        <p>${esc(s.name)}، ${real ? `${fa(s.items.length)} تمرین` : 'بیشتر نوبت‌ها رد شد، برای همین «انجام شد» ثبت نشد.'}</p><a class="btn main" href="#/">بازگشت به خانه</a></div>`;
      setRing(1);
      if (!prefs.finish) return;
      const end = Date.now() + prefs.finish * 1000;
      timer = setInterval(() => {
        const left = end - Date.now();
        if (left <= 0) { halt(); swap('/'); }
      }, 50);
      still = everyFrame(() => setRing((end - Date.now()) / 1000 / prefs.finish));
    }
    if (prefs.start > 0) wait(prefs.start, 'آماده شوید'); else work();
  }

  /* ---------- install and offline ---------- */
  let promptEvent = null, offlineReady = false;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  function installBox() {
    const el = document.getElementById('install'); if (!el) return;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const how = installed() ? '' : promptEvent ? '<button class="btn main" id="inst">نصب روی گوشی</button>'
      : ios ? '<p>برای نصب: در سافاری دکمه اشتراک‌گذاری (Share) و بعد «<bdi>Add to Home Screen</bdi>» را بزنید.</p>'
      : '<p>برای نصب: منوی مرورگر و بعد «<bdi>Install app</bdi>» یا «<bdi>Add to Home screen</bdi>» را بزنید.</p>';
    el.innerHTML = how || offlineReady ? `<div class="note">${offlineReady ? '<p class="done">بدون اینترنت هم کار می‌کند ✓</p>' : ''}${how}</div>` : '';
    const b = document.getElementById('inst');
    if (b) b.onclick = () => { promptEvent.prompt(); promptEvent = null; installBox(); };
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvent = e; installBox(); });
  addEventListener('appinstalled', () => { promptEvent = null; installBox(); });
  if ('serviceWorker' in navigator) {
    // When a new version arrives, show it at once, but never in the middle of a workout.
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !location.hash.startsWith('#/play')) location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.ready.then(() => { offlineReady = true; installBox(); });
  }

  /* ---------- routes ---------- */
  // Coming back from an exercise page returns to the same spot in the list.
  const keep = { q: '', y: {} };
  let here = location.hash;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function route() {
    const from = here, y = scrollY; here = location.hash;
    const back = from.startsWith('#/ex/') && from !== here;
    if (from !== here) keep.y[from] = y;
    if (!back && from !== here && !here.startsWith('#/ex/')) keep.q = '';
    cleanup.forEach(f => f()); cleanup = []; app.onclick = null;
    const [, page, id] = location.hash.split('/');
    if (page !== 'set' && page !== 'pick') { editing = null; openRow = -1; }
    ({ settings, set: () => setPage(id), new: newSet, bank: () => bank(), pick: () => bank(id), ex: () => exercise(id), play: () => player(id) }[page] || home)();
    scrollTo(0, back ? keep.y[here] || 0 : 0);
  }
  addEventListener('hashchange', route);
  route();
})();

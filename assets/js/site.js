// WOOD SPIRIT — small progressive enhancements. The site works without this file.
(() => {
  const root = document.documentElement;

  // A newly opened page starts at the top. Browsers do this on their own; this also covers previews that
  // carry the previous page's scroll position over (the claude.ai artifact viewer does). Back/forward and
  // links with #anchor keep the browser's own behaviour. Stops as soon as the visitor scrolls or presses a key.
  const navEntry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  if (navEntry && navEntry.type === 'navigate' && !location.hash) {
    let moved = false;
    const mark = () => { moved = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(t => window.addEventListener(t, mark, { passive: true, once: true }));
    const toTop = () => {
      if (moved) return;
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      try { root.scrollIntoView({ block: 'start' }); } catch (e) { /* older browsers */ }
    };
    const started = Date.now();
    const guard = () => {
      if (moved || Date.now() - started > 2000) { window.removeEventListener('scroll', guard); return; }
      if (window.scrollY > 0) window.scrollTo(0, 0);
    };
    window.addEventListener('scroll', guard, { passive: true });
    toTop();
    window.addEventListener('load', () => { toTop(); setTimeout(toTop, 150); setTimeout(toTop, 600); }, { once: true });
  }

  // WhatsApp: a chooser with ready questions; computers open WhatsApp Web (no "Continue to chat" page), phones the app
  const isDesk = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  const wa = document.querySelector('dialog.wa-dialog');
  const waUrl = (phone, text) => (isDesk ? 'https://web.whatsapp.com/send?phone=' + phone + (text ? '&text=' : '') : 'https://wa.me/' + phone + (text ? '?text=' : '')) + (text ? encodeURIComponent(text) : '');
  if (isDesk) document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a => { a.href = waUrl(a.href.split('wa.me/')[1].replace(/\D/g, '')); });
  const openWa = text => {
    if (!wa || typeof wa.showModal !== 'function') return false;
    wa.querySelector('textarea').value = text || '';
    wa.showModal();
    return true;
  };
  if (wa) {
    const box = wa.querySelector('textarea');
    wa.querySelectorAll('.wa-opt').forEach(b => b.addEventListener('click', () => { box.value = b.textContent; box.focus(); }));
    wa.querySelector('.wa-send').addEventListener('click', () => { window.open(waUrl(wa.dataset.phone, box.value.trim()), '_blank', 'noopener'); wa.close(); });
    wa.addEventListener('click', e => { if (e.target === wa) wa.close(); });  // click on the dimmed backdrop
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="wa.me/"], a[href*="web.whatsapp.com/"]');
      if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && openWa()) e.preventDefault();
    });
  }

  // Free-dates calendar (Kontakt): each date is free (green), maybe (yellow, can be arranged) or busy (red).
  // Dates come from a published Google Sheet (CSV: date, status) or the built-in list; unlisted days stay neutral.
  const calEl = document.querySelector('[data-cal]');
  if (calEl) {
    const cfg = JSON.parse(calEl.querySelector('script').textContent), t = cfg.t;
    const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    // status words in PL / UA / EN, or the colour names; busy wins over maybe, maybe over free
    const status = s => { s = String(s).toLowerCase();
      if (/zaj|busy|book|czerw|red|зайн|черв/.test(s)) return 'busy';
      if (/uzgod|maybe|arrang|żół|zol|yellow|домов|жовт|частк|częśc/.test(s)) return 'maybe';
      if (/woln|free|ziel|green|вільн|зелен/.test(s)) return 'free';
      return null; };
    const rank = { free: 1, maybe: 2, busy: 3 };
    const toIso = s => { s = String(s).trim().replace(/^"|"$/g, ''); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
      m = s.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : null; };
    let days = {};
    const load = rows => { days = {}; rows.forEach(([d, k]) => { const key = toIso(d), st = status(k); if (!key || !st) return; if (!days[key] || rank[st] > rank[days[key]]) days[key] = st; }); };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    let view = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxView = new Date(today.getFullYear(), today.getMonth() + 5, 1);
    const fmt = new Intl.DateTimeFormat(cfg.locale, { month: 'long', year: 'numeric' });
    const render = () => {
      const first = (view.getDay() + 6) % 7, n = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
      let cells = '', any = false;
      for (let k = 0; k < first; k++) cells += '<span class="cal-day is-empty"></span>';
      for (let d = 1; d <= n; d++) {
        const date = new Date(view.getFullYear(), view.getMonth(), d), key = iso(date), st = days[key], past = date < today;
        const cls = 'cal-day' + (past ? ' is-past' : '') + (key === iso(today) ? ' is-today' : '');
        if (st && !past) { any = true;
          cells += st === 'busy'
            ? '<span class="' + cls + ' is-busy" aria-label="' + d + ' — ' + t.busy + '"><span>' + d + '</span></span>'
            : '<button type="button" class="' + cls + ' is-' + st + '" data-date="' + key + '" data-st="' + st + '" aria-label="' + d + ' — ' + t[st] + '"><span>' + d + '</span></button>';
        } else cells += '<span class="' + cls + '"><span>' + d + '</span></span>';
      }
      const title = fmt.format(view);
      calEl.querySelector('.cal-body') && calEl.querySelector('.cal-body').remove();
      calEl.insertAdjacentHTML('beforeend', '<div class="cal-body"><div class="cal-head"><button type="button" class="cal-nav" data-step="-1" aria-label="' + t.prev + '"' + (view <= new Date(today.getFullYear(), today.getMonth(), 1) ? ' disabled' : '') + '>‹</button><h3 class="cal-title">' + title.charAt(0).toUpperCase() + title.slice(1) + '</h3><button type="button" class="cal-nav" data-step="1" aria-label="' + t.next + '"' + (view >= maxView ? ' disabled' : '') + '>›</button></div><div class="cal-grid">' + t.days.map(x => '<span class="cal-dow">' + x + '</span>').join('') + cells + '</div>' + (any ? '' : '<p class="cal-empty">' + t.empty + '</p>') + '</div>');
    };
    calEl.addEventListener('click', e => {
      const nav = e.target.closest('.cal-nav'); if (nav) { view = new Date(view.getFullYear(), view.getMonth() + +nav.dataset.step, 1); render(); return; }
      const day = e.target.closest('button.cal-day'); if (!day) return;
      const [y, m, d] = day.dataset.date.split('-');
      const text = (day.dataset.st === 'maybe' ? t.msgMaybe : t.msgFree).replace('{date}', d + '.' + m + '.' + y);
      if (!openWa(text)) window.open(waUrl(wa ? wa.dataset.phone : '', text), '_blank', 'noopener');
    });
    load(cfg.dates); render();
    if (cfg.csv) fetch(cfg.csv).then(r => r.ok ? r.text() : Promise.reject()).then(txt => { load(txt.split(/\r?\n/).map(l => l.split(/[;,\t]/))); render(); }).catch(() => {});
  }

  // Mobile menu
  const menuBtn = document.querySelector('[data-menu-toggle]');
  const setMenu = open => {
    if (!menuBtn) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen);
    document.body.classList.toggle('menu-open', open);
  };
  if (menuBtn) menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); } });
  document.querySelectorAll('#site-nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  window.addEventListener('resize', () => { if (window.innerWidth > 980 && document.body.classList.contains('menu-open')) setMenu(false); });

  // Header border after scrolling
  const header = document.querySelector('.site-header');
  const onScroll = () => { if (header) header.classList.toggle('is-scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Gentle reveal on scroll
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce && !window.WS_MOTION) {  // motion-fx.js handles reveals when present
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
    root.classList.add('can-reveal');
  }

  // Gallery filter
  const filterBtns = document.querySelectorAll('[data-filter]');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    document.querySelectorAll('.gallery .g-item').forEach(li => {
      li.hidden = !(f === 'all' || li.dataset.cat === f);
      if (!li.hidden) li.classList.add('is-in');
    });
  }));

  // Lightbox
  const dlg = document.querySelector('dialog.lightbox');
  if (dlg && typeof dlg.showModal === 'function') {
    const imgEl = dlg.querySelector('img'), cap = dlg.querySelector('figcaption'), count = dlg.querySelector('.lb-count');
    let list = [], idx = 0;
    const show = i => {
      idx = (i + list.length) % list.length;
      const a = list[idx], im = a.querySelector('img');
      imgEl.src = a.getAttribute('href');
      imgEl.alt = im ? im.alt : '';
      cap.textContent = im ? im.alt : '';
      count.textContent = `${idx + 1} / ${list.length}`;
    };
    document.addEventListener('click', e => {
      const a = e.target.closest('a[data-lightbox]');
      if (!a) return;
      e.preventDefault();
      list = [...document.querySelectorAll('a[data-lightbox]')].filter(x => !x.closest('[hidden]'));
      show(list.indexOf(a));
      dlg.showModal();
    });
    dlg.querySelector('.lb-prev').addEventListener('click', () => show(idx - 1));
    dlg.querySelector('.lb-next').addEventListener('click', () => show(idx + 1));
    dlg.querySelector('.lb-close').addEventListener('click', () => dlg.close());
    dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(idx - 1); if (e.key === 'ArrowRight') show(idx + 1); });
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.tagName === 'FIGURE') dlg.close(); });
    let x0 = null;
    dlg.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }
})();

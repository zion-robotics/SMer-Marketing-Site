/* The SMer Space: site interactions. No dependencies. Everything degrades to plain, readable HTML without JS. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  // Calm site: scroll effects, parallax, pinning, moving text, custom cursor and magnetic buttons are always off.
  // Content is always visible and scrolling is the browser's own. (Was: matchMedia('(prefers-reduced-motion: reduce)').)
  const reduce = { matches: true };
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const small = () => innerWidth < 720;

  /* ── Theme ─────────────────────────────────────────────────────────── */
  function syncTheme() {
    const dark = root.dataset.theme === 'dark';
    $$('[data-theme-toggle]').forEach((b) => { if (b.classList.contains('theme-toggle')) b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); });
    $$('[data-theme-label]').forEach((l) => { l.textContent = dark ? 'Light mode' : 'Dark mode'; });
  }
  $$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('site-theme', root.dataset.theme); } catch {}
    syncTheme(); document.dispatchEvent(new Event('themechange'));
  }));
  syncTheme();

  /* ── Sticky nav state ─────────────────────────────────────────────── */
  const nav = $('.nav');
  const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ── Mobile menu: dialog with focus trap, Esc, scroll lock ─────────── */
  const menu = $('#mobile-menu'), openBtn = $('[data-menu-open]');
  let lastFocus = null;
  function openMenu() {
    lastFocus = document.activeElement; menu.hidden = false; document.body.style.overflow = 'hidden';
    openBtn.setAttribute('aria-expanded', 'true'); $('[data-menu-close]', menu).focus();
  }
  function closeMenu() {
    menu.hidden = true; document.body.style.overflow = ''; openBtn.setAttribute('aria-expanded', 'false');
    (lastFocus && lastFocus !== document.body && document.contains(lastFocus) ? lastFocus : openBtn).focus();
  }
  if (menu && openBtn) {
    openBtn.addEventListener('click', openMenu);
    $('[data-menu-close]', menu).addEventListener('click', closeMenu);
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.hidden = true; document.body.style.overflow = ''; openBtn.setAttribute('aria-expanded', 'false'); } });
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return closeMenu();
      if (e.key !== 'Tab') return;
      const f = $$('a, button', menu).filter((x) => x.offsetParent !== null);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    addEventListener('resize', () => { if (!menu.hidden && innerWidth >= 1024) closeMenu(); });
  }

  /* ── Reveal on scroll (+ one-shot hooks) ──────────────────────────── */
  const hooks = new Map();
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in'); io.unobserve(en.target);
    const h = hooks.get(en.target); if (h) h();
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;
  const watch = (el, hook) => { if (hook) hooks.set(el, hook); io ? io.observe(el) : (el.classList.add('is-in'), hook && hook()); };
  $$('.reveal, .divider, .evo').forEach((el) => watch(el));

  /* ── Count-up (real numbers only; final value is in the HTML) ─────── */
  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count, prefix = el.dataset.prefix || '', suffix = el.dataset.suffix || '';
    const fmt = (n) => prefix + (el.dataset.sep ? Math.round(n).toLocaleString('en-NG') : Math.round(n)) + suffix;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.textContent = fmt(0);
    watch(el, () => { const t0 = performance.now(), d = 1400; const tick = (t) => { const p = Math.min(1, (t - t0) / d); el.textContent = fmt(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  });

  /* ── Marquee pause control ────────────────────────────────────────── */
  $$('.marquee').forEach((m) => {
    const b = $('.marquee__toggle', m.parentElement); if (!b) return;
    b.addEventListener('click', () => { const p = m.classList.toggle('is-paused'); b.setAttribute('aria-pressed', String(p)); b.setAttribute('aria-label', p ? 'Play moving text' : 'Pause moving text'); b.textContent = p ? '▶' : 'Ⅱ'; });
  });

  /* ── Ecosystem map: hover / focus / tap reveals context; gentle auto-cycle until the visitor interacts ── */
  $$('[data-eco]').forEach((wrap) => {
    const nodes = $$('.eco__node', wrap), detail = $('.eco__detail', wrap);
    if (!nodes.length || !detail) return;
    let idx = 0, timer = null, touched = false;
    function show(i) {
      idx = i; const n = nodes[i];
      nodes.forEach((x) => { x.classList.toggle('is-active', x === n); x.setAttribute('aria-pressed', String(x === n)); });
      $('.micro', detail).textContent = n.dataset.step;
      $('h3', detail).textContent = n.dataset.title;
      $('.eco__text', detail).textContent = n.dataset.text;
      const a = $('a', detail);
      if (n.dataset.href) { a.hidden = false; a.href = n.dataset.href; a.firstChild.textContent = n.dataset.cta + ' '; } else a.hidden = true;
    }
    const stop = () => { touched = true; clearInterval(timer); };
    nodes.forEach((n, i) => {
      n.addEventListener('mouseenter', () => { stop(); show(i); });
      n.addEventListener('focus', () => { stop(); show(i); });
      n.addEventListener('click', () => { stop(); show(i); });
    });
    show(0);
    const pin = wrap.closest('[data-eco-pin]');
    if (pin) pin.addEventListener('eco:step', (e) => { stop(); show(e.detail); });
    if (!reduce.matches && !(pin && innerWidth >= 960)) watch(wrap, () => { if (!touched) timer = setInterval(() => show((idx + 1) % nodes.length), 3600); });
  });

  /* ── Strategy stack ───────────────────────────────────────────────── */
  $$('[data-stack]').forEach((wrap) => {
    const btns = $$('.stack__btn', wrap), panel = $('.stack__panel', wrap), list = $('.stack__list', wrap);
    let timer = null, i = 0;
    function show(k) {
      i = k; const b = btns[k];
      btns.forEach((x, j) => { x.classList.toggle('is-active', j <= k && j === k); x.setAttribute('aria-pressed', String(j === k)); });
      list.style.setProperty('--p', btns.length > 1 ? k / (btns.length - 1) : 1);
      $('.micro', panel).textContent = `${String(k + 1).padStart(2, '0')} / ${btns.length.toString().padStart(2, '0')}`;
      $('h3', panel).textContent = b.dataset.title; $('.stack__text', panel).textContent = b.dataset.text; $('.stack__q', panel).textContent = b.dataset.q;
    }
    btns.forEach((b, k) => { b.addEventListener('click', () => { clearInterval(timer); show(k); }); b.addEventListener('mouseenter', () => { clearInterval(timer); show(k); }); });
    show(0);
    if (!reduce.matches) watch(wrap, () => { timer = setInterval(() => { if (i === btns.length - 1) return clearInterval(timer); show(i + 1); }, 2200); });
  });

  /* ── Rate card: category tabs, compare view, expandable inclusions, deep links ── */
  const rc = $('[data-ratecard]');
  if (rc) {
    const tabs = $$('.tab', rc), pill = $('.tabs__pill', rc), panels = $$('[data-panel]'), compare = $('.rc-compare'), viewBtn = $('.rc-view', rc);
    const placePill = () => { const t = tabs.find((x) => x.getAttribute('aria-selected') === 'true'); if (t && pill) { pill.style.width = t.offsetWidth + 'px'; pill.style.transform = `translateX(${t.offsetLeft - 4}px)`; } };
    function select(cat, focus) {
      tabs.forEach((t) => { const on = t.dataset.tab === cat; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach((p) => { p.hidden = cat !== 'all' && p.dataset.panel !== cat; });
      $$('.cmp [data-cat]').forEach((c) => { c.hidden = cat !== 'all' && c.dataset.cat !== cat; });
      placePill();
      $$('.pkg.reveal', rc.parentElement).forEach((p) => p.classList.add('is-in'));
    }
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { select(t.dataset.tab); history.replaceState(null, '', '#' + (t.dataset.tab === 'all' ? 'packages' : t.dataset.tab)); });
      t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); const n = tabs[(k + d + tabs.length) % tabs.length]; select(n.dataset.tab, true); } });
    });
    viewBtn && viewBtn.addEventListener('click', () => {
      const on = viewBtn.getAttribute('aria-pressed') !== 'true';
      viewBtn.setAttribute('aria-pressed', String(on)); viewBtn.querySelector('span').textContent = on ? 'Show packages' : 'Compare packages';
      compare.hidden = !on; panels.forEach((p) => { if (on) p.dataset.wasHidden = p.hidden; p.style.display = on ? 'none' : ''; });
      if (on) compare.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    });
    $$('.pkg__more').forEach((b) => b.addEventListener('click', () => {
      const box = b.closest('.pkg__incl'), open = box.classList.toggle('is-open');
      b.setAttribute('aria-expanded', String(open)); b.textContent = open ? 'Show fewer' : `Show all ${$$('li', box).length} inclusions`;
    }));
    function fromHash(initial) {
      const h = location.hash.slice(1), target = h && document.getElementById(h);
      if (h === 'platform' || h === 'agency') select(h);
      else if (target && target.classList.contains('pkg')) { select(target.dataset.cat); document.querySelectorAll('.pkg.is-target').forEach((x) => x.classList.remove('is-target')); target.classList.add('is-target', 'is-in'); setTimeout(() => target.scrollIntoView({ block: 'center' }), 60); }
      else if (initial) select('all');
    }
    fromHash(true); addEventListener('hashchange', () => fromHash(false));
    addEventListener('resize', placePill); document.fonts && document.fonts.ready.then(placePill);
  }

  /* ── Blog filters ─────────────────────────────────────────────────── */
  $$('.chips').forEach((bar) => {
    const posts = $$('#posts .post'), live = $('#posts-status');
    $$('.chip', bar).forEach((c) => c.addEventListener('click', () => {
      $$('.chip', bar).forEach((x) => { const on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
      let shown = 0; posts.forEach((p) => { const ok = c.dataset.filter === 'all' || p.dataset.cat === c.dataset.filter; p.hidden = !ok; if (ok) { shown++; p.classList.add('is-in'); } });
      if (live) live.textContent = `${shown} article${shown === 1 ? '' : 's'} shown`;
    }));
  });

  /* ── Contact form: validation → WhatsApp (general) or email (partnership). No backend yet. ── */
  const form = $('[data-contact]');
  if (form) {
    const pre = new URLSearchParams(location.search).get('topic');
    if (pre) { const r = $(`input[name="topic"][value="${CSS.escape(pre)}"]`, form); if (r) r.checked = true; }
    const sendText = $('[data-send-text]', form), sendNote = $('[data-send-note]', form), okBox = $('.form__ok', form);
    const isPartner = () => (new FormData(form).get('topic') || '') === 'Partnership';
    const syncMode = () => {
      if (!sendText) return;
      sendText.textContent = isPartner() ? 'Send by email' : 'Send via WhatsApp';
      sendNote.innerHTML = isPartner() ? `Partnership enquiries open your email app, addressed to <strong>${form.dataset.email}</strong>.` : sendNote.dataset.wa || sendNote.innerHTML;
    };
    if (sendNote) sendNote.dataset.wa = sendNote.innerHTML;
    $$('input[name="topic"]', form).forEach((r) => r.addEventListener('change', syncMode)); syncMode();
    const rules = { name: (v) => v.trim().length >= 2 || 'Please enter your name.', email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.', message: (v) => v.trim().length >= 10 || 'Please tell us a little more (at least 10 characters).' };
    const check = (name) => { const el = form.elements[name], field = el.closest('.field'), res = rules[name](el.value); field.classList.toggle('has-error', res !== true); el.setAttribute('aria-invalid', String(res !== true)); $('.field__err', field).textContent = res === true ? '' : res; return res === true; };
    Object.keys(rules).forEach((n) => form.elements[n].addEventListener('blur', () => form.elements[n].value && check(n)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = Object.keys(rules).map(check);
      if (ok.includes(false)) { const first = Object.keys(rules)[ok.indexOf(false)]; form.elements[first].focus(); return; }
      const d = Object.fromEntries(new FormData(form));
      const lines = `Enquiry: ${d.topic || 'General Enquiry'}\nName: ${d.name.trim()}\nEmail: ${d.email.trim()}${d.company ? `\nCompany / Organisation: ${d.company.trim()}` : ''}\n\n${d.message.trim()}`;
      if (d.topic === 'Partnership') {
        const url = `mailto:${form.dataset.email}?subject=${encodeURIComponent('Partnership enquiry: ' + d.name.trim() + (d.company ? ` (${d.company.trim()})` : ''))}&body=${encodeURIComponent('Hello The SMer Space,\n\n' + lines)}`;
        window.__mailto ? window.__mailto(url) : (location.href = url);
        okBox.textContent = `Your email app should have opened with your message to ${form.dataset.email}. If it didn’t, email us directly at that address.`;
      } else {
        window.open(`https://wa.me/${form.dataset.wa}?text=${encodeURIComponent('Hello The SMer Space,\n\n' + lines)}`, '_blank', 'noopener');
        okBox.textContent = 'WhatsApp should have opened with your message. If it didn’t, use the “Chat on WhatsApp” button above.';
      }
      okBox.classList.add('is-shown'); okBox.focus();
    });
  }

  /* ── Waitlist ─────────────────────────────────────────────────────────
     Data shape (ready for Supabase or any backend): { id, full_name, email, phone, interest, joined_at, status, source }
     status lifecycle (admin-managed): WAITING → CONTACTED → ADDED_TO_WHATSAPP → ENROLLED.
     Until window.SITE_CONFIG.waitlist.endpoint is configured, submissions are kept in this browser's outbox (synced later if an
     endpoint is added) AND carried in the pre-filled WhatsApp message, so the Admin receives the details. Nothing is
     shown publicly; no fake database. */
  const WL_STATUSES = ['WAITING', 'CONTACTED', 'ADDED_TO_WHATSAPP', 'ENROLLED'];
  const WL_KEY = 'site-waitlist-outbox';
  const wlCfg = (window.SITE_CONFIG && window.SITE_CONFIG.waitlist) || {};
  const outbox = { read: () => { try { return JSON.parse(localStorage.getItem(WL_KEY)) || []; } catch { return []; } }, write: (v) => { try { localStorage.setItem(WL_KEY, JSON.stringify(v)); } catch {} } };
  async function sendEntry(entry) {
    if (!wlCfg.endpoint) return false;
    const headers = { 'Content-Type': 'application/json', Prefer: 'return=minimal' };
    if (wlCfg.anonKey) { headers.apikey = wlCfg.anonKey; headers.Authorization = `Bearer ${wlCfg.anonKey}`; }
    const row = { name: entry.full_name, email: entry.email, phone: entry.phone, signup_type: 'Aspiring SMM' };
    const res = await fetch(wlCfg.endpoint, { method: 'POST', headers, body: JSON.stringify(row) });
    return res.ok || res.status === 409;
  }
  async function saveWaitlist(entry) {
    const box = outbox.read(); box.push({ ...entry, synced: false }); outbox.write(box);
    try { if (await sendEntry(entry)) outbox.write(outbox.read().map((x) => (x.id === entry.id ? { ...x, synced: true } : x))); } catch {}
    return entry;
  }
  (async () => { if (!wlCfg.endpoint) return; for (const x of outbox.read().filter((y) => !y.synced)) { try { if (await sendEntry(x)) outbox.write(outbox.read().map((y) => (y.id === x.id ? { ...y, synced: true } : y))); } catch {} } })();
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'wl-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));

  $$('[data-wl]').forEach((wl) => {
    const f = $('[data-wl-form]', wl), view = $('[data-wl-form-view]', wl), done = $('[data-wl-done]', wl), waBtn = $('[data-wl-wa]', wl);
    const rules = {
      name: (v) => v.trim().length >= 2 || 'Please enter your full name.',
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Please enter a valid email address.',
      phone: (v) => v.replace(/\D/g, '').length >= 10 || 'Please enter a valid phone / WhatsApp number.',
    };
    const check = (n) => { const el = f.elements[n], field = el.closest('.field'), r = rules[n](el.value); field.classList.toggle('has-error', r !== true); el.setAttribute('aria-invalid', String(r !== true)); $('.field__err', field).textContent = r === true ? '' : r; return r === true; };
    Object.keys(rules).forEach((n) => f.elements[n].addEventListener('blur', () => f.elements[n].value && check(n)));
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = Object.keys(rules).map(check);
      if (ok.includes(false)) { f.elements[Object.keys(rules)[ok.indexOf(false)]].focus(); return; }
      const d = Object.fromEntries(new FormData(f));
      const entry = { id: uid(), full_name: d.name.trim(), email: d.email.trim().toLowerCase(), phone: d.phone.trim(), interest: 'Cohort 2 waitlist', cohort: 'Cohort 2', joined_at: new Date().toISOString(), status: WL_STATUSES[0], source: location.pathname };
      const btn = $('button[type="submit"]', f); btn.disabled = true;
      let saved = false;
      try { saved = await sendEntry(entry); } catch {}
      let err = f.querySelector('[data-wl-error]');
      if (!err) {
        err = document.createElement('p');
        err.setAttribute('data-wl-error', '');
        err.setAttribute('role', 'alert');
        f.append(err);
      }
      err.textContent = saved ? '' : 'We could not save your details. Check your connection and try again.';
      if (!saved) { btn.disabled = false; return; }
      if (!waBtn.dataset.base) waBtn.dataset.base = waBtn.href;
      const base = new URL(waBtn.dataset.base), msg = base.searchParams.get('text') || '';
      waBtn.href = `${base.origin}${base.pathname}?text=${encodeURIComponent(`${msg}\n\nName: ${entry.full_name}\nEmail: ${entry.email}\nPhone / WhatsApp: ${entry.phone}\nWaitlist: Cohort 2`)}`;
      view.hidden = true; done.hidden = false; done.focus(); btn.disabled = false;
      wl.dispatchEvent(new CustomEvent('waitlist:joined', { bubbles: true, detail: entry }));
    });
    wl.resetView = () => { if (!done.hidden) { f.reset(); done.hidden = true; view.hidden = false; } };
  });

  const modal = $('#waitlist-modal');
  const inline = $('#waitlist [data-wl]');
  function setInterest(root, interest) { if (!interest) return; const r = $(`input[name="interest"][value="${CSS.escape(interest)}"]`, root); if (r) r.checked = true; }
  let wlOpener = null;
  $$('[data-waitlist]').forEach((t) => t.addEventListener('click', (e) => {
    if (inline) {
      e.preventDefault();
      const target = $('#waitlist'), navH = ($('.nav') || {}).offsetHeight || 0;
      const go = (behavior) => window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + scrollY - navH + 1), behavior });
      go(reduce.matches ? 'instant' : 'smooth');
      // self-correct if the smooth scroll was interrupted or the layout shifted (fonts, reveals) while scrolling
      let tries = 0; const settle = () => { if (Math.abs(target.getBoundingClientRect().top - navH) > 40 && tries++ < 4) { go('instant'); setTimeout(settle, 250); } else $('input[name="name"]', inline).focus({ preventScroll: true }); }; setTimeout(settle, reduce.matches ? 0 : 900);
      return;
    }
    if (!modal || !modal.showModal) return; // no-JS / old browser → follows href to /waitlist/
    e.preventDefault(); wlOpener = t;
    const wl = $('[data-wl]', modal); wl.resetView && wl.resetView(); setInterest(modal, t.dataset.interest);
    modal.showModal(); document.body.classList.add('has-modal');
    setTimeout(() => $('input[name="name"]', modal).focus(), 30);
  }));
  if (modal) {
    $('[data-wl-close]', modal).addEventListener('click', () => modal.close());
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); });
    modal.addEventListener('close', () => { document.body.classList.remove('has-modal'); const o = wlOpener; if (o) setTimeout(() => o.focus({ preventScroll: true }), 60); });
  }

  /* ── Floating WhatsApp: small button always; a one-time, dismissible prompt per session ── */
  const wa = $('[data-wa-float]');
  if (wa) {
    const bubble = $('#wa-bubble', wa), KEY = 'site-wa-bubble';
    const seen = () => { try { return sessionStorage.getItem(KEY); } catch { return '1'; } };
    const mark = (v) => { try { sessionStorage.setItem(KEY, v); } catch {} };
    const show = () => { if (seen() || document.body.classList.contains('has-modal') || (menu && !menu.hidden)) return; bubble.hidden = false; requestAnimationFrame(() => bubble.classList.add('is-in')); mark('shown'); };
    const hide = (why) => { bubble.classList.remove('is-in'); bubble.hidden = true; if (why) mark(why); };
    $('[data-wa-dismiss]', wa).addEventListener('click', () => { hide('dismissed'); $('.wa__fab', wa).focus(); });
    bubble.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide('dismissed'); $('.wa__fab', wa).focus(); } });
    $$('[data-wa-link]', wa).forEach((l) => l.addEventListener('click', () => hide('used')));
    // phones: appear after the hero, tuck away while scrolling down, return on scroll-up or near the end of the page
    let lastY = scrollY;
    const mobileVis = () => {
      if (!small()) { wa.classList.remove('is-tucked'); return; }
      const y = scrollY, down = y > lastY + 4, up = y < lastY - 4, nearEnd = y + innerHeight > document.documentElement.scrollHeight - 160;
      if (y < innerHeight * 0.6) wa.classList.add('is-tucked');
      else if (nearEnd || up) wa.classList.remove('is-tucked');
      else if (down) wa.classList.add('is-tucked');
      lastY = y;
    };
    addEventListener('scroll', mobileVis, { passive: true }); addEventListener('resize', mobileVis); mobileVis();
    // phones: the button alone is enough, no pop-up over content; it also steps aside while a form field is focused
    document.addEventListener('focusin', (e) => { if (small() && e.target.closest('form')) wa.classList.add('is-hidden'); });
    document.addEventListener('focusout', (e) => { if (e.target.closest('form')) setTimeout(() => { if (!document.activeElement || !document.activeElement.closest('form')) wa.classList.remove('is-hidden'); }, 50); });
    if (!seen() && !small()) {
      const t = setTimeout(show, 9000);
      const onS = () => { if (scrollY > innerHeight * 0.9) { clearTimeout(t); removeEventListener('scroll', onS); show(); } };
      addEventListener('scroll', onS, { passive: true });
    }
    // keep the floating button clear of the footer's final row on small screens
    const foot = $('.footer__bottom');
    if (foot && 'IntersectionObserver' in window) new IntersectionObserver(([en]) => wa.classList.toggle('is-lifted', en.isIntersecting)).observe(foot);
  }

  /* ── Carousels (testimonials, spotlight answers): arrows, dots, swipe, keyboard ── */
  $$('[data-carousel]').forEach((c) => {
    const track = $('.carousel__track', c), prev = $('[data-prev]', c), next = $('[data-next]', c), dotsBox = $('[data-dots]', c);
    if (!track) return;
    const slides = () => $$('.carousel__slide', track).filter((x) => x.offsetParent !== null);
    const step = () => { const s = slides(); return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : track.clientWidth; };
    const index = () => Math.round(track.scrollLeft / Math.max(1, step()));
    const maxIndex = () => Math.max(0, slides().length - Math.round(track.clientWidth / Math.max(1, step())));
    function render() {
      const i = Math.min(index(), maxIndex()), m = maxIndex();
      if (dotsBox) { if (dotsBox.children.length !== m + 1) dotsBox.innerHTML = Array.from({ length: m + 1 }, () => '<i></i>').join(''); [...dotsBox.children].forEach((d, k) => d.classList.toggle('is-on', k === i)); }
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
    }
    const go = (d) => track.scrollBy({ left: d * step(), behavior: reduce.matches ? 'instant' : 'smooth' });
    prev && prev.addEventListener('click', () => go(-1));
    next && next.addEventListener('click', () => go(1));
    track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    let raf = 0; track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }, { passive: true });
    addEventListener('resize', render); render();
  });
  $$('.sp-card').forEach((el) => watch(el));

  /* ── SMer Spotlight viewer: one dialog per SMer, slides kept together; deep link /spotlight/#slug ── */
  let spOpener = null;
  const openSp = (slug, from) => { const d = document.getElementById('sp-' + slug); if (!d || !d.showModal) return false; spOpener = from || null; d.showModal(); document.body.classList.add('has-modal'); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); const t = $('.carousel__track', d); if (t) { t.scrollLeft = 0; t.focus({ preventScroll: true }); } return true; };
  $$('[data-sp-open]').forEach((a) => a.addEventListener('click', (e) => { if (openSp(a.dataset.spOpen, a)) { e.preventDefault(); history.replaceState(null, '', '#' + a.dataset.spOpen); } }));
  $$('dialog.spv').forEach((d) => {
    $('[data-spv-close]', d).addEventListener('click', () => d.close());
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    d.addEventListener('close', () => { document.body.classList.remove('has-modal'); if (location.hash) history.replaceState(null, '', location.pathname); if (spOpener) spOpener.focus({ preventScroll: true }); });
  });
  if (location.hash.length > 1 && document.getElementById('sp-' + location.hash.slice(1))) setTimeout(() => openSp(location.hash.slice(1)), 60);
  addEventListener('hashchange', () => { const h = location.hash.slice(1); const d = h && document.getElementById('sp-' + h); if (d && !d.open) openSp(h); });

  /* ── Team viewer: reuse the spotlight dialog behaviour ── */
  $$('[data-tm-open]').forEach((a) => a.addEventListener('click', (e) => { const d = document.getElementById('tm-' + a.dataset.tmOpen); if (!d || !d.showModal) return; e.preventDefault(); spOpener = a; d.showModal(); document.body.classList.add('has-modal'); history.replaceState(null, '', '#' + a.dataset.tmOpen); }));
  const tmHash = location.hash.slice(1) && document.getElementById('tm-' + location.hash.slice(1));
  if (tmHash && tmHash.showModal) setTimeout(() => { tmHash.showModal(); document.body.classList.add('has-modal'); }, 60);

  /* ══ Scroll-linked motion system ════════════════════════════════════════
     One rAF-throttled scroll pass writes progress custom properties; CSS turns them into transforms/clip-paths.
     Everything is computed from scroll position, so it reverses naturally and never takes over scrolling.
     Values scale down on tablet/phone; reduced motion turns the whole layer off. */
  if (!reduce.matches) {
    root.classList.add('motion');
    const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
    const amp = () => (innerWidth < 720 ? 0.55 : innerWidth < 1024 ? 0.8 : 1);
    const panels = [...new Set($$('main > .section--ink, main > .band, main > [data-panel]'))];
    panels.forEach((el) => { el.classList.add('is-panel'); const prev = el.previousElementSibling; if (prev && !prev.classList.contains('is-panel')) prev.classList.add('is-receding'); });
    const hero = $('.hero');
    const risers = new Set($$('[data-rise], main .section-head h2, .page-hero h1'));
    const masks = new Set($$('[data-mask], .spc__img, .bonus, .teaser'));
    const plx = new Set($$('[data-plx]'));
    $$('.band h2').forEach((h) => risers.add(h));
    // Sequences (Academy → … → Growth, Learn → … → Certification) assemble as they scroll in. Offsets are seeded per
    // item (stable, not random per load) so the scatter always looks composed.
    // Step grids on inner pages (.journey, .bridge) use the soft variant: steps rise in sequence, no scatter or tilt.
    $$('.journey, .bridge').forEach((el) => el.setAttribute('data-assemble', 'soft'));
    const asm = new Set($$('[data-assemble], .chain, .flow, .journey-line, .bridge-strip__flow'));
    asm.forEach((el) => {
      const soft = el.getAttribute('data-assemble') === 'soft';
      if (!soft) el.setAttribute('data-assemble', '');
      [...el.children].forEach((c, i) => {
        const s = Math.sin((i + 1) * 12.9898) * 43758.5453, f = s - Math.floor(s);
        c.style.setProperty('--ax', soft ? '0' : ((i % 2 ? 1 : -1) * (30 + f * 70)).toFixed(0));
        c.style.setProperty('--ay', soft ? String(28 + i * 18) : (24 + f * 46).toFixed(0));
        c.style.setProperty('--ar', soft ? '0' : ((f - .5) * 24).toFixed(1));
      });
    });
    const marquee = $('.marquee-wrap');
    const spin = new Set($$('[data-turn]'));
    const ecoPin = $('[data-eco-pin]');
    const ecoNodes = ecoPin ? $$('.eco__node', ecoPin) : [];
    let lastStep = -1;
    let ticking = false;
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    const visible = new Set();
    const vio = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target); }); req(); }, { rootMargin: '25% 0px 25% 0px' });
    [...panels, ...risers, ...masks, ...plx, ...asm, ...spin, marquee, hero, ecoPin].filter(Boolean).forEach((el) => vio.observe(el));
    function frame() {
      ticking = false;
      const vh = innerHeight, k = amp();
      for (const el of visible) {
        const r = el.getBoundingClientRect();
        if (el.classList.contains('is-panel')) {
          const p = clamp((vh - r.top) / (vh * 0.8)); el.style.setProperty('--pp', p.toFixed(3));
          const prev = el.previousElementSibling; if (prev && prev.classList.contains('is-receding')) prev.style.setProperty('--rp', (p * k).toFixed(3));
        }
        if (el === hero) el.style.setProperty('--hp', (clamp(-r.top / Math.max(1, r.height)) * k).toFixed(3));
        if (risers.has(el)) el.style.setProperty('--rise', clamp((vh - r.top) / (vh * 0.3)).toFixed(3));
        if (masks.has(el)) el.style.setProperty('--mask', clamp((vh - r.top) / (vh * 0.55)).toFixed(3));
        if (plx.has(el)) el.style.setProperty('--plx', (((r.top + r.height / 2) - vh / 2) / vh * k).toFixed(3));
        if (asm.has(el)) el.style.setProperty('--as', (1 - (1 - clamp((vh - r.top) / (vh * 0.5))) * k).toFixed(3));
        if (spin.has(el)) el.style.setProperty('--spin', ((vh / 2 - (r.top + r.height / 2)) / vh).toFixed(3));
        if (el === marquee) el.style.setProperty('--mq', (1 - (1 - clamp((vh - r.top) / (vh * 0.75))) * k).toFixed(3));
        if (el === ecoPin && ecoNodes.length) {
          const p = clamp(-r.top / Math.max(1, r.height - vh)); el.style.setProperty('--ep', p.toFixed(3));
          if (innerWidth >= 960) {
            const st = Math.min(ecoNodes.length - 1, Math.floor(p * ecoNodes.length));
            if (st !== lastStep) { lastStep = st; ecoPin.dispatchEvent(new CustomEvent('eco:step', { detail: st })); }
          }
        }
      }
    }
    addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
    requestAnimationFrame(frame); setTimeout(frame, 350);
  }

  /* ── The next-layer stage: skill pills drop in with 2D physics and can be grabbed and thrown ──
     The pills are the real list items (readable, selectable by assistive tech); physics only positions them.
     Matter.js (vendored, MIT) loads lazily when the stage approaches. Mouse/pen: drag and throw. Touch: tap flicks a
     pill, and the page keeps scrolling normally. The loop sleeps when the stage is off screen or everything is at rest.
     Reduced motion or any failure: the static, wrapped list stays. */
  const stage = $('[data-skills]');
  if (stage && !reduce.matches && 'IntersectionObserver' in window) {
    const loadMatter = () => new Promise((res, rej) => {
      if (window.Matter) return res(window.Matter);
      const s = document.createElement('script'); s.src = '/assets/js/vendor/matter.min.js'; s.async = true;
      s.onload = () => (window.Matter ? res(window.Matter) : rej()); s.onerror = rej; document.head.appendChild(s);
    });
    let lib = null, started = false;
    const pre = new IntersectionObserver(([e]) => { if (e.isIntersecting) { pre.disconnect(); loadMatter().then((M) => { lib = M; maybeStart(); }).catch(() => {}); } }, { rootMargin: '800px 0px' });
    pre.observe(stage);
    let inView = false;
    const vis = new IntersectionObserver(([e]) => { inView = e.isIntersecting && e.intersectionRatio > 0; maybeStart(); if (inView && started) wake(); }, { threshold: [0, 0.35] });
    vis.observe(stage);
    let wake = () => {};
    function maybeStart() {
      if (started || !lib || !inView) return;
      const r = stage.getBoundingClientRect();
      if (r.top > innerHeight * 0.7) return; // wait until the stage is well into view, so the visitor sees the drop
      started = true; run(lib);
    }
    addEventListener('scroll', () => { if (!started && lib && inView) maybeStart(); }, { passive: true });

    function run(M) {
      const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = M;
      const els = $$('[data-body]', stage);
      const engine = Engine.create({ enableSleeping: true });
      engine.gravity.y = 1;
      const world = engine.world;
      stage.classList.add('is-live');
      let W = stage.clientWidth, H = stage.clientHeight;
      const T = 200; // wall thickness
      let walls = [];
      const buildWalls = () => {
        if (walls.length) Composite.remove(world, walls);
        walls = [
          Bodies.rectangle(W / 2, H + T / 2, W + T * 2, T, { isStatic: true }),
          Bodies.rectangle(-T / 2, H / 2, T, H * 4, { isStatic: true }),
          Bodies.rectangle(W + T / 2, H / 2, T, H * 4, { isStatic: true }),
          Bodies.rectangle(W / 2, -H - T / 2, W + T * 2, T, { isStatic: true }),
        ];
        Composite.add(world, walls);
      };
      buildWalls();

      const items = els.map((el, i) => {
        const w = el.offsetWidth, h = el.offsetHeight;
        const x = W * (0.18 + ((i * 0.37) % 1) * 0.64);
        const body = Bodies.rectangle(x, -h / 2 - 8, w, h, { chamfer: { radius: h / 2 }, restitution: 0.25, friction: 0.35, frictionAir: 0.012, density: 0.0016, angle: ((i % 3) - 1) * 0.35 });
        return { el, body, w, h };
      });
      const byEl = new Map(items.map((it) => [it.el, it]));
      // drop the pills in one by one
      items.forEach((it, i) => setTimeout(() => { Composite.add(world, it.body); wake(); }, 120 * i));

      let raf = 0, last = 0, held = null;
      function sync() {
        for (const it of items) {
          const { x, y } = it.body.position;
          it.el.style.transform = `translate3d(${(x - it.w / 2).toFixed(1)}px, ${(y - it.h / 2).toFixed(1)}px, 0) rotate(${it.body.angle.toFixed(4)}rad)`;
          if (!it.el.classList.contains('is-placed') && y > -it.h) it.el.classList.add('is-placed');
        }
      }
      function tick(t) {
        raf = 0;
        const dt = Math.min(1000 / 30, last ? t - last : 1000 / 60); last = t;
        Engine.update(engine, dt);
        sync();
        const resting = !held && items.every((it) => it.body.isSleeping || !Composite.get(world, it.body.id, 'body'));
        const allIn = items.every((it) => Composite.get(world, it.body.id, 'body'));
        if (inView && !document.hidden && !(resting && allIn)) raf = requestAnimationFrame(tick); else last = 0;
      }
      wake = () => { items.forEach((it) => Sleeping.set(it.body, false)); if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick); };
      document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
      wake();

      const local = (e) => { const r = stage.getBoundingClientRect(); return { x: Math.min(W - 4, Math.max(4, e.clientX - r.left)), y: Math.min(H - 4, Math.max(4, e.clientY - r.top)) }; };
      stage.addEventListener('pointerdown', (e) => {
        const el = e.target.closest('[data-body]'); const it = el && byEl.get(el); if (!it) return;
        stage.classList.add('is-touched');
        if (e.pointerType === 'touch') { // tap: a gentle flick, no drag (keeps page scrolling natural)
          Sleeping.set(it.body, false);
          Body.setVelocity(it.body, { x: (Math.random() - .5) * 8, y: -11 - Math.random() * 4 });
          Body.setAngularVelocity(it.body, (Math.random() - .5) * .25);
          wake(); return;
        }
        if (e.button !== 0) return;
        e.preventDefault();
        const p = local(e);
        held = { it, c: Constraint.create({ pointA: p, bodyB: it.body, pointB: { x: p.x - it.body.position.x, y: p.y - it.body.position.y }, stiffness: 0.18, damping: 0.08, length: 0 }) };
        Composite.add(world, held.c); el.classList.add('is-held');
        try { stage.setPointerCapture(e.pointerId); } catch {}
        wake();
      });
      stage.addEventListener('pointermove', (e) => { if (held) { held.c.pointA = local(e); wake(); } });
      const drop = () => { if (!held) return; Composite.remove(world, held.c); held.it.el.classList.remove('is-held'); held = null; wake(); };
      stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop); stage.addEventListener('lostpointercapture', drop);

      let rt = 0;
      addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => {
        const nw = stage.clientWidth, nh = stage.clientHeight; if (nw === W && nh === H) return;
        W = nw; H = nh; buildWalls();
        items.forEach((it) => { const { x, y } = it.body.position; Body.setPosition(it.body, { x: Math.min(W - it.w / 2, Math.max(it.w / 2, x)), y: Math.min(H - it.h / 2, y) }); });
        wake();
      }, 150); });
    }
  }

  /* ── Pointer parallax on the hero and the closing band (desktop; off for reduced motion) ── */
  if (finePointer.matches && !reduce.matches) {
    $$('.hero, .band').forEach((el) => {
      el.setAttribute('data-parallax', '');
      el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); el.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--px', 0); el.style.setProperty('--py', 0); });
    });
  }

  /* ── Cursor + magnetic CTAs (desktop fine pointers only) ──────────── */
  if (finePointer.matches && !reduce.matches) {
    document.body.classList.add('has-cursor');
    const cur = $('.cursor'); let x = -100, y = -100, rx = -100, ry = -100;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; cur.style.setProperty('--x', x + 'px'); cur.style.setProperty('--y', y + 'px'); }, { passive: true });
    (function trail() { rx += (x - rx) * .18; ry += (y - ry) * .18; cur.style.setProperty('--rx', rx + 'px'); cur.style.setProperty('--ry', ry + 'px'); requestAnimationFrame(trail); })();
    document.addEventListener('mouseover', (e) => cur.classList.toggle('is-hover', !!e.target.closest('a, button, summary, label, [role="button"]')));
    document.addEventListener('mouseleave', () => { x = y = -100; });
    $$('.magnetic').forEach((m) => {
      m.addEventListener('mousemove', (e) => { const r = m.getBoundingClientRect(); m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .28}px)`; });
      m.addEventListener('mouseleave', () => { m.style.transform = ''; });
    });
  }
})();

/* v6 interactions (24 Dec 2026): progress line, More menu, tap to open cards, countdown,
   swipe dots, floating Register pill, back to top, quick reveal. Reduced motion turns motion off. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 1024px)');
  if (!calm) root.classList.add('rv');
  // Anything already on screen at load shows at once (no flash of hidden content above the fold).
  $$('.reveal').forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in'); });

  /* Phone menu: words slide in one after another */
  $$('.mmenu__nav li').forEach((li, i) => li.style.setProperty('--n', i));

  /* Scroll progress line, floating pill, back to top */
  const bar = $('[data-progress]'), pill = $('[data-pill]'), top = $('[data-to-top]'), menu = $('#mobile-menu');
  const blockers = $$('[data-pill-hide], .footer');
  const inView = new Set();
  if ('IntersectionObserver' in window) {
    const bo = new IntersectionObserver((es) => { es.forEach((e) => e.isIntersecting ? inView.add(e.target) : inView.delete(e.target)); tick(); });
    blockers.forEach((b) => bo.observe(b));
  }
  const setOn = (el, on) => { if (!el) return; el.classList.toggle('is-on', on); el.setAttribute('aria-hidden', String(!on)); el.tabIndex = on ? 0 : -1; };
  function tick() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.parentElement.style.setProperty('--progress', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    const menuOpen = menu && !menu.hidden;
    setOn(pill, !wide.matches && y > 520 && !menuOpen && inView.size === 0);
    setOn(top, y > 900 && !menuOpen);
  }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick);
  if (menu) new MutationObserver(tick).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  tick();
  if (top) top.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); const l = $('.logo'); if (l) l.focus({ preventScroll: true }); });

  /* Laptop More menu: hover or click, Escape or click outside closes, keyboard friendly */
  $$('[data-nav-more]').forEach((wrap) => {
    const btn = $('.nav__more-btn', wrap), list = $('.nav__drop', wrap);
    let t;
    const open = (on) => { clearTimeout(t); btn.setAttribute('aria-expanded', String(on)); list.hidden = !on; };
    btn.addEventListener('click', () => open(btn.getAttribute('aria-expanded') !== 'true'));
    wrap.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) open(true); });
    wrap.addEventListener('mouseleave', () => { if (matchMedia('(hover: hover)').matches) t = setTimeout(() => open(false), 160); });
    wrap.addEventListener('keydown', (e) => {
      const links = $$('a', list);
      if (e.key === 'Escape') { open(false); btn.focus(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); open(true); const i = links.indexOf(document.activeElement); (links[i + 1] || links[0]).focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); const i = links.indexOf(document.activeElement); (links[i - 1] || links[links.length - 1]).focus(); }
    });
    wrap.addEventListener('focusout', (e) => { if (!wrap.contains(e.relatedTarget)) open(false); });
    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) open(false); });
  });

  /* Tap to open cards: one open at a time. Wide lists (One ecosystem) stay open on laptop. */
  $$('[data-acc]').forEach((list) => {
    const items = $$('.acc', list);
    const set = (acc, on) => { acc.classList.toggle('is-open', on); $('.acc__btn', acc).setAttribute('aria-expanded', String(on)); };
    const sync = () => { if (list.hasAttribute('data-acc-wide')) items.forEach((a) => { const b = $('.acc__btn', a); if (wide.matches) { set(a, true); b.setAttribute('aria-disabled', 'true'); b.tabIndex = -1; } else { b.removeAttribute('aria-disabled'); b.tabIndex = 0; } }); };
    items.forEach((acc) => $('.acc__btn', acc).addEventListener('click', () => {
      if (list.hasAttribute('data-acc-wide') && wide.matches) return;
      const on = !acc.classList.contains('is-open');
      items.forEach((a) => set(a, false)); set(acc, on);
    }));
    if (list.hasAttribute('data-acc-wide')) { wide.addEventListener('change', () => { if (!wide.matches) items.forEach((a) => set(a, false)); sync(); }); sync(); }
  });

  /* Live countdown to the class start (Lagos time), stops at zero */
  const cds = $$('[data-countdown]');
  if (cds.length) {
    const end = Date.parse(cds[0].dataset.countdown), pad = (n) => String(n).padStart(2, '0');
    const draw = () => {
      const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
      const v = { d: Math.floor(left / 86400), h: Math.floor(left % 86400 / 3600), m: Math.floor(left % 3600 / 60), s: left % 60 };
      cds.forEach((c) => Object.keys(v).forEach((k) => { const el = $(`[data-cd="${k}"]`, c); if (el) el.textContent = pad(v[k]); }));
      if (left === 0) clearInterval(iv);
    };
    const iv = setInterval(draw, 1000); draw();
  }

  /* Swipe row dots follow the swipe */
  $$('[data-swipe]').forEach((row) => {
    const dots = row.nextElementSibling && row.nextElementSibling.classList.contains('swipe__dots') ? $$('span', row.nextElementSibling) : [];
    if (!dots.length) return;
    const cards = [...row.children];
    const upd = () => { const x = row.scrollLeft; let best = 0, d = Infinity; cards.forEach((c, i) => { const dd = Math.abs(c.offsetLeft - row.offsetLeft - x - parseFloat(getComputedStyle(row).paddingLeft)); if (dd < d) { d = dd; best = i; } }); if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 4) best = cards.length - 1; dots.forEach((s, i) => s.classList.toggle('is-on', i === best)); };
    row.addEventListener('scroll', upd, { passive: true }); upd();
  });
})();

/* v7 (24 Dec 2026): connected step flows, headline line reveals, stacking cards on phone,
   gentle background washes, staggered children. Plain IntersectionObserver and CSS transforms.
   The hiding class (.rv7) is only added once everything below is wired, so if anything fails
   all content still shows. Reduced motion: nothing is hidden or animated. */
(() => {
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 1024px)');
  const hasIO = 'IntersectionObserver' in window;
  const once = (els, fn, opts) => {
    if (!hasIO) { els.forEach(fn); return; }
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }), opts || { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    els.forEach((el) => o.observe(el));
  };

  /* Step flows. The waitlist success flow has fixed states in the HTML. The others follow the
     reader: on phone, steps above 62% of the screen are done and the latest one is current;
     on laptop rows, the steps fill in one after another when the row comes into view. */
  const lists = all('[data-stepper]');
  const flows = [];
  lists.forEach((list) => {
    const lis = [...list.children].filter((x) => x.tagName === 'LI');
    lis.forEach((li, k) => li.style.setProperty('--k', k));
    if (list.classList.contains('stp--fixed')) return;
    const set = (cur) => lis.forEach((li, k) => { li.classList.toggle('is-done', k < cur); li.classList.toggle('is-current', k === cur); });
    flows.push({ list, lis, set, played: false });
  });
  const layout = () => flows.forEach((f) => f.list.classList.toggle('is-row', wide.matches && f.list.classList.contains('stp--h') && f.list.clientWidth >= 680));
  let raf = 0;
  const follow = () => {
    raf = 0;
    flows.forEach((f) => {
      if (f.list.classList.contains('is-row')) return;
      const line = innerHeight * 0.62; let cur = -1;
      f.lis.forEach((li, k) => { if (li.getBoundingClientRect().top < line) cur = k; });
      f.set(cur);
    });
  };
  const playRow = (f) => { if (f.played) return; f.played = true; if (calm) { f.set(f.lis.length - 1); return; } f.lis.forEach((_, k) => setTimeout(() => f.set(k), 350 + k * 380)); };
  layout(); follow();
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(follow); }, { passive: true });
  addEventListener('resize', () => { layout(); follow(); });
  once(lists, (l) => { l.classList.add('is-in'); const f = flows.find((x) => x.list === l); if (f && f.list.classList.contains('is-row')) playRow(f); });

  /* Children of one group arrive about 70ms apart */
  const groups = new Set(all('.reveal').map((el) => el.parentElement));
  groups.forEach((g) => { const kids = [...g.children].filter((c) => c.classList.contains('reveal')); if (kids.length > 1) kids.forEach((c, i) => { if (!c.style.getPropertyValue('--i')) c.style.setProperty('--i', Math.min(i, 5)); }); });

  /* Gentle background washes: warm sections fade in from white as they arrive */
  once(all('[data-tone="warm"].section'), (s) => s.classList.add('is-seen'), { threshold: 0.15 });

  /* Stacking cards on phone (each card slides up over the one before) */
  all('[data-stackcards]').forEach((g) => { g.classList.add('stack-sticky'); [...g.children].forEach((c, i) => c.style.setProperty('--si', i)); });

  if (calm) return; // reduced motion: everything stays visible, nothing moves

  /* Headlines reveal line by line: words are wrapped (text unchanged), grouped by line */
  const heads = all('h1.display-xl, h2.display-md, h2.display-lg').filter((h) => !h.closest('dialog, .mmenu, [hidden]'));
  heads.forEach((h) => {
    const walk = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((p) => { if (!p) return; if (/^\s+$/.test(p)) frag.append(p); else { const w = document.createElement('span'); w.className = 'lw'; w.textContent = p; frag.append(w); } });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(h); h.classList.add('lines');
  });
  const lineup = () => heads.forEach((h) => { let top = null, l = -1; all('.lw', h).forEach((w) => { const t = w.offsetTop; if (top === null || Math.abs(t - top) > 6) { l++; top = t; } w.style.setProperty('--l', l); }); });
  lineup(); addEventListener('resize', lineup);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lineup);
  once(heads, (h) => h.classList.add('is-lines'), { rootMargin: '0px 0px -6% 0px', threshold: 0.2 });

  root.classList.add('rv7');
})();

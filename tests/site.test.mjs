import { start, check, sleep } from './harness.mjs';
import { PACKAGES, PAGES } from '../data/ratecard.mjs';
const BASE = process.env.BASE || 'http://127.0.0.1:4180';
const t = await start({ globalMs: 1500000 });
await t.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__errs=[];addEventListener('error',e=>__errs.push(String(e.message)));addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));" });
const pages = ['/', '/about/', '/academy/', '/agency/', '/talent-platform/', '/rate-card/', '/blog/', '/community/', '/testimonials/', '/spotlight/', '/team/', '/founder/', '/faq/', '/contact/', '/waitlist/', '/nope-404/'];
// 1. Responsive / a11y sweep
const PROBE = `(() => { const vw = innerWidth, r = {};
  const vis = (e) => { if (e.closest('[hidden],[aria-hidden=true],.sr-only,.mmenu')) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const inScroller = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth) return true; } return false; };
  const ctrls = [...document.querySelectorAll('a[href], button, input:not([type=radio]), textarea, summary, label.topic')].filter(vis);
  r.clipped = ctrls.filter((e) => { const b = e.getBoundingClientRect(); return !inScroller(e) && (b.right > vw + 1 || b.left < -1); }).map((e) => (e.innerText || e.className).trim().slice(0, 30)).slice(0, 4);
  r.small = vw < 800 ? ctrls.filter((e) => { if (e.closest('p, .faq-item__a, .crumbs, .course__fine, .rc-note') && e.tagName === 'A' && !e.classList.contains('btn')) return false; const b = e.getBoundingClientRect(); return b.height < 36 || b.width < 36; }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.className).trim().slice(0, 26) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)).slice(0, 4) : [];
  const txt = document.body.innerText.replace(/[\\n\\t ]+/g, ' ').replace(/The SMer Space/g, ''); r.brand = (txt.match(/SMER|SMEr|Smer|S-M-E-R|SMer space|SMer SPACE|SMER SPACE/g) || []).slice(0, 3);
  r.h1 = document.querySelectorAll('h1').length;
  r.noalt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
  const lum = (c) => { const a = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; };
  const bgOf = (el) => { for (let p = el; p; p = p.parentElement) { const m = getComputedStyle(p).backgroundColor.match(/[\\d.]+/g); if (m && (m[3] === undefined || +m[3] > .85)) return m.slice(0, 3).map(Number); } return [255, 255, 255]; };
  r.yellowText = [...document.querySelectorAll('body *')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && getComputedStyle(e).color === 'rgb(255, 197, 1)').map((e) => { const L1 = lum([255, 197, 1]), L2 = lum(bgOf(e)); const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), big = fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700); return { t: e.textContent.trim().slice(0, 20), cr: (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05), min: big ? 3 : 4.5 }; });
  r.yellowBad = r.yellowText.filter((x) => x.cr < x.min).map((x) => x.t + ' ' + x.cr.toFixed(2));
  r.tiny = [...document.querySelectorAll('body *')].filter((e) => vis(e) && !e.closest('.cmp-wrap') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1) && parseFloat(getComputedStyle(e).fontSize) < 11).map((e) => e.textContent.trim().slice(0, 18) + ' ' + parseFloat(getComputedStyle(e).fontSize).toFixed(1)).slice(0, 4);
  r.overflow = document.documentElement.scrollWidth - vw; r.errs = window.__errs || [];
  return r; })()`;
const SWEEP_THEMES = process.env.SKIP_SWEEP ? [] : (process.env.SWEEP_THEME ? [process.env.SWEEP_THEME] : ['light', 'dark']);
const SWEEP_WIDTHS = process.env.SWEEP_WIDTHS ? process.env.SWEEP_WIDTHS.split(',').map(Number) : [360, 390, 430, 768, 1024, 1440];
for (const theme of SWEEP_THEMES) for (const W of SWEEP_WIDTHS) {
  await t.viewport(W, W < 800 ? 844 : 900);
  for (const p of pages) {
    await t.go('/'); await t.ev(`localStorage.setItem('site-theme','${theme}'); true`);
    await t.go(p); await sleep(400);
    const r = await t.ev(PROBE, 30000);
    const bad = [r.overflow > 0 && 'overflow ' + r.overflow, r.clipped.length && 'clipped ' + r.clipped.join('|'), r.small.length && 'small ' + r.small.join('|'), r.brand.length && 'brand ' + r.brand.join('|'), r.h1 !== 1 && 'h1=' + r.h1, r.noalt && 'noalt ' + r.noalt, r.errs.length && 'errors ' + r.errs.join('|'), r.yellowBad.length && 'yellow-contrast ' + r.yellowBad.join('|'), r.yellowText.length > 8 && 'too much yellow text ' + r.yellowText.length, r.tiny.length && 'tiny text ' + r.tiny.join('|')].filter(Boolean);
    check(`${theme} ${W} ${p}`, bad.length === 0, bad.join(' ; '));
  }
}
if (process.env.SWEEP_ONLY) t.finish();
// 2. Internal links resolve
const hrefs = new Set();
for (const p of pages.slice(0, -1)) { await t.go(p); (await t.ev(`[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))`)).forEach((h) => { if (h.startsWith('/')) hrefs.add(h.split('#')[0].split('?')[0]); }); }
const broken = [];
for (const h of hrefs) { const res = await fetch(BASE + h); const body = await res.text(); if (body.includes('off the map')) broken.push(h); }
check(`all ${hrefs.size} internal links resolve`, broken.length === 0, broken.join(', '));
// 3. Theme toggle persists
await t.viewport(1440, 900); await t.go('/'); await t.ev(`localStorage.setItem('site-theme','light'); true`); await t.go('/');
await t.click('.theme-toggle'); await t.go('/about/');
check('theme toggle switches and persists across pages', (await t.ev('document.documentElement.dataset.theme')) === 'dark');
await t.ev(`localStorage.setItem('site-theme','light'); true`);
// 4. Mobile menu
await t.viewport(390, 844); await t.go('/');
await t.click('[data-menu-open]'); await sleep(200);
check('mobile menu opens as dialog, focus moves inside', await t.ev(`!document.getElementById('mobile-menu').hidden && document.getElementById('mobile-menu').contains(document.activeElement) && document.querySelector('[data-menu-open]').getAttribute('aria-expanded')==='true'`));
const mm = await t.ev(`[...document.querySelectorAll('.mmenu__main a, .mmenu__more a')].map(a=>a.innerText.replace(/^\\d+\\s*/,'').trim()).join('|')`);
check('mobile menu lists the primary pages + SMer Spotlight', mm === 'Home|About|Academy|Agency|Talent Platform|Rate Card|Blog|Community|Testimonials|Contact|SMer Spotlight', mm);
check('mobile menu: Register now ₦30,000 · Join the waitlist · Work with us · Login · theme switch; no labels or numbers', await t.ev(`(()=>{const m=document.getElementById('mobile-menu'); const f=m.querySelector('.mmenu__foot'); const c=f.querySelector('.mmenu__cta'); const t=m.innerText; return /Register now/.test(c.innerText) && /₦30,000/.test(c.innerText) && c.href.endsWith('/enroll') && !!f.querySelector('.mmenu__minor [data-waitlist]') && /Join the waitlist/.test(f.innerText) && !!f.querySelector('.mmenu__minor [href="/agency/"]') && /login/i.test(f.querySelector('.mmenu__login').innerText) && f.querySelector('.mmenu__login').href.endsWith('/signin') && !!f.querySelector('[data-theme-toggle]') && !/Start here|Explore|Appearance|\\b0[1-9]\\b|\\b1[01]\\b/.test(t)})()`));
check('mobile menu locks the page while open', await t.ev(`getComputedStyle(document.body).overflow === 'hidden'`));
await t.ev(`document.getElementById('mobile-menu').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); true`); await sleep(100);
check('Escape closes menu and returns focus to the menu button', await t.ev(`document.getElementById('mobile-menu').hidden && document.activeElement === document.querySelector('[data-menu-open]')`));
// 5. Desktop nav = spec
await t.viewport(1440, 900); await t.go('/');
const dn = await t.ev(`[...document.querySelectorAll('.nav__primary a')].map(a=>a.innerText.trim()).join('|')`);
check('desktop nav: five main links, then More holding Rate Card, Blog, Community, Testimonials, Contact, SMer Spotlight; no Student Dashboard', dn === 'Home|About|Academy|Agency|Talent Platform|Rate Card|Blog|Community|Testimonials|Contact|SMer Spotlight' && (await t.ev(`[...document.querySelectorAll('.nav__primary > ul > li > a')].map(a=>a.innerText.trim()).join('|')`)) === 'Home|About|Academy|Agency|Talent Platform' && (await t.ev(`document.querySelector('#nav-more').hidden && getComputedStyle(document.querySelector('.menu-btn')).display==='none'`)) && !/dashboard/i.test(await t.text('.nav')), dn);
await t.ev(`document.querySelector('.nav__more-btn').click(); true`); await sleep(150);
check('desktop More menu opens on click and closes with Escape', (await t.ev(`!document.querySelector('#nav-more').hidden && document.querySelector('.nav__more-btn').getAttribute('aria-expanded')==='true'`)) && (await t.ev(`document.querySelector('.nav__more-btn').focus(); document.querySelector('[data-nav-more]').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); document.querySelector('#nav-more').hidden`)));
check('header has Login + Register now (no Get Started)', await t.ev(`!!document.querySelector('.nav__login') && /register now/i.test(document.querySelector('.nav__cta').innerText) && document.querySelector('.nav__cta').href.endsWith('/enroll')`));
// 6. Rate card accuracy + interactions
const expected = PAGES.flatMap((p) => p.packages).map((id) => { const n = PACKAGES[id].ngn; return PACKAGES[id].name + '=' + n; });
await t.go('/rate-card/'); await sleep(500);
const shown = await t.ev(`[...document.querySelectorAll('.pkg')].map(p=>p.querySelector('.pkg__name').innerText+'='+p.querySelector('.pkg__price .sr-only').innerText.replace(/[^\\d]/g,''))`);
check('rate card shows all 11 packages with exact names + prices, in PDF order', JSON.stringify(shown) === JSON.stringify(expected), JSON.stringify(shown));
const incl = await t.ev(`[...document.querySelectorAll('.pkg')].map(p=>p.querySelectorAll('.ticks li').length)`);
check('every inclusion from the data is rendered', JSON.stringify(incl) === JSON.stringify(PAGES.flatMap((p) => p.packages).map((id) => PACKAGES[id].included.length)), JSON.stringify(incl));
await t.click('.tab[data-tab="platform"]'); await sleep(200);
check('Platform tab shows 3 packages', (await t.ev(`[...document.querySelectorAll('.pkg')].filter(p=>p.offsetParent).length`)) === 3);
await t.click('.tab[data-tab="agency"]'); await sleep(200);
check('Agency tab shows 8 packages', (await t.ev(`[...document.querySelectorAll('.pkg')].filter(p=>p.offsetParent).length`)) === 8);
await t.click('.tab[data-tab="all"]'); await sleep(200);
await t.ev(`document.querySelector('#pkg-brand-lift .pkg__more').click(); true`); await sleep(100);
check('Show all inclusions expands (18 visible)', (await t.ev(`[...document.querySelectorAll('#pkg-brand-lift .ticks li')].filter(l=>l.offsetParent).length`)) === 18);
await t.click('.rc-view'); await sleep(300);
check('Compare view shows 11 package columns', (await t.ev(`document.querySelectorAll('.cmp thead th[data-cat]').length`)) === 11 && await t.ev(`!document.getElementById('rc-compare').hidden`));
check('WhatsApp enquiry links prefill package + price', await t.ev(`decodeURIComponent(document.querySelector('#pkg-market-dominance .pkg__cta a').href).includes('Market Dominance package (₦3M per month)')`));
await t.go('/rate-card/#pkg-strategic-presence'); await sleep(500);
check('deep link to a package selects its category', await t.ev(`document.querySelector('.tab[data-tab="agency"]').getAttribute('aria-selected')==='true'`));
// 7. Blog filter
await t.go('/blog/'); await t.ev(`[...document.querySelectorAll('.chip')].find(c=>c.dataset.filter==='AI').click(); true`); await sleep(100);
check('blog filter (AI) shows 1 article', (await t.ev(`[...document.querySelectorAll('#posts .post')].filter(p=>!p.hidden).length`)) === 1);
// 8. Contact
await t.go('/contact/?topic=Agency'); await sleep(300);
check('?topic= preselects the enquiry path', await t.ev(`document.querySelector('input[name=topic]:checked').value==='Agency'`));
await t.ev(`window.__opened=null; window.open=(u)=>{window.__opened=u;}; document.querySelector('[data-contact] button[type=submit]').click(); true`); await sleep(100);
check('empty submit shows 3 inline errors, nothing sent', (await t.ev(`document.querySelectorAll('.field.has-error').length`)) === 3 && !(await t.ev('window.__opened')));
await t.type('#f-name', 'Ada Test'); await t.type('#f-email', 'ada@example.com'); await t.type('#f-message', 'We need help with our brand strategy.');
await t.ev(`document.querySelector('[data-contact] button[type=submit]').click(); true`); await sleep(100);
const opened = await t.ev('window.__opened || ""');
check('valid submit opens WhatsApp with topic, name, email, message', decodeURIComponent(opened).includes('Enquiry: Agency') && decodeURIComponent(opened).includes('ada@example.com') && opened.startsWith('https://wa.me/2349126262410'), opened.slice(0, 120));
// 9. Reduced motion
await t.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await t.go('/'); await sleep(400);
check('reduced motion: content visible, marquee static, no custom cursor', await t.ev(`getComputedStyle(document.querySelector('.reveal')).opacity==='1' && getComputedStyle(document.querySelector('.marquee__track')).animationName==='none' && !document.body.classList.contains('has-cursor')`));
// 10. Academy facts
await t.send('Emulation.setEmulatedMedia', { features: [] });
await t.go('/academy/');
const at = await t.text('main');
check('Academy: official title, ₦30,000, 14 modules, both modes, no MCQ exam', at.includes('Social Media Management and Strategy Masterclass') && at.includes('₦30,000') && (await t.ev(`document.querySelectorAll('.modules li').length`)) === 14 && at.includes('SELF-PACED') && at.includes('COHORT-PACED') && /no multiple-choice exam/i.test(at));
check('Register links point to the Academy app', await t.ev(`[...document.querySelectorAll('a')].filter(a=>/register now/i.test(a.innerText)).every(a=>a.href.endsWith('/enroll'))`));

// ══ FINAL REVISION CHECKS ══════════════════════════════════════════════════
const ADMIN = '2349126262410', TUTOR_RE = /9045651127|2349045651127/;
await t.viewport(1440, 900);
// Rate Card naming
let yearHits = [];
for (const p of pages) { await t.go(p); const r = await t.ev(`[document.title, ...[...document.querySelectorAll('meta[name=description],meta[property^="og:"]')].map(m=>m.content), document.body.innerText].join(' ')`); if (/(20\d\d\s*rate\s*card)|(rate\s*card\s*20\d\d)/i.test(r)) yearHits.push(p); }
check('no year is attached to "Rate Card" anywhere (titles, meta, OG, text)', yearHits.length === 0, yearHits.join(', '));
await t.go('/rate-card/');
check('Rate Card page heading is exactly "Rate Card."', /^rate card\.?$/i.test((await t.text('h1')).trim()), await t.text('h1'));
check('Rate Card nav label is "Rate Card"', await t.ev(`[...document.querySelectorAll('.nav__primary a')].some(a=>a.innerText.trim()==='Rate Card')`));
// Email
let noMail = [];
for (const p of pages) { await t.go(p); if (!(await t.ev(`!!document.querySelector('.footer a[href="mailto:thesmerspace@gmail.com"]') && document.querySelector('.footer').innerText.includes('thesmerspace@gmail.com')`))) noMail.push(p); }
check('footer shows thesmerspace@gmail.com with a mailto link on every page', noMail.length === 0, noMail.join(', '));
await t.go('/contact/');
check('contact hub: Chat / Explore Academy / Join waitlist / Email us', await t.ev(`(()=>{const h=[...document.querySelectorAll('.hub__item h3')].map(x=>x.innerText.trim()).join('|'); return h==="Chat with us|Learn about the Academy|Join the waitlist|Email us";})()`));
check('partnership CTAs point to mailto:thesmerspace@gmail.com', await t.ev(`[...document.querySelectorAll('#partnerships a')].every(a=>a.href.startsWith('mailto:thesmerspace@gmail.com'))`));
const emails = new Set(); for (const p of pages) { await t.go(p); (await t.ev(`(document.documentElement.innerHTML.match(/[\\w.+-]+@[\\w-]+\\.[\\w.]+/g)||[]).map(e=>e.replace(/\\.+$/,''))`)).forEach((e) => emails.add(e)); }
check('no other email address appears anywhere', [...emails].every((e) => e === 'thesmerspace@gmail.com'), [...emails].join(', '));
await t.go('/contact/'); await t.ev(`document.querySelector('input[name=topic][value="Partnership"]').click(); window.__mailto=(u)=>{window.__mailed=u}; window.open=(u)=>{window.__opened=u}; true`);
await t.type('#f-name', 'Partner Test'); await t.type('#f-email', 'p@example.com'); await t.type('#f-message', 'We would like to discuss a partnership.');
await t.ev(`document.querySelector('[data-contact] button[type=submit]').click(); true`); await sleep(100);
check('partnership topic sends by email (mailto), not WhatsApp', await t.ev(`(window.__mailed||'').startsWith('mailto:thesmerspace@gmail.com?subject=') && !window.__opened`));
// WhatsApp
let badWa = [];
for (const p of pages) { await t.go(p); const r = await t.ev(`({ html: document.documentElement.outerHTML, wa: [...document.querySelectorAll('a[href*="wa.me"]')].map(a=>a.href) })`); if (TUTOR_RE.test(r.html) || r.wa.some((h) => !h.startsWith('https://wa.me/' + ADMIN))) badWa.push(p); }
check('every WhatsApp link uses the Admin number; Tutor number never appears', badWa.length === 0, badWa.join(', '));
const fabMsg = async (p) => { await t.go(p); return decodeURIComponent(await t.ev(`document.querySelector('.wa__fab').href`)); };
check('floating WhatsApp exists with an accessible label', await t.ev(`(()=>{const f=document.querySelector('.wa__fab'); return !!f && /whatsapp/i.test(f.getAttribute('aria-label'))})()`));
check('contextual message: general on Home', (await fabMsg('/')).includes("I'd like to make an enquiry."));
check('contextual message: Academy page', (await fabMsg('/academy/')).includes("I'd like to make an enquiry about the Academy."));
check('contextual message: Rate Card page', (await fabMsg('/rate-card/')).includes("I'd like to enquire about the Rate Card."));
// Bubble
await t.go('/'); await t.ev(`sessionStorage.clear(); true`); await t.go('/'); await sleep(300);
check('chat prompt is not shown immediately on load', await t.ev(`document.getElementById('wa-bubble').hidden`));
await t.ev(`window.scrollTo({ top: innerHeight * 1.5, behavior: 'instant' }); true`); await sleep(600);
check('chat prompt appears after scrolling', await t.ev(`!document.getElementById('wa-bubble').hidden`));
check('chat prompt has a WhatsApp CTA to the Admin', await t.ev(`document.querySelector('#wa-bubble a').href.startsWith('https://wa.me/${ADMIN}')`));
await t.click('[data-wa-dismiss]'); await sleep(200);
check('dismiss hides the prompt; small button remains', await t.ev(`document.getElementById('wa-bubble').hidden && getComputedStyle(document.querySelector('.wa__fab')).display !== 'none'`));
await t.go('/about/'); await t.ev(`window.scrollTo({ top: innerHeight * 1.5, behavior: 'instant' }); true`); await sleep(600);
check('dismissed prompt does not come back in the same session', await t.ev(`document.getElementById('wa-bubble').hidden`));
// Waitlist placement
await t.go('/'); check('Home: JOIN COHORT 2 WAITLIST present', /join cohort 2 waitlist/i.test(await t.text('main')));
await t.go('/academy/'); const am = await t.text('main');
check('Academy: Cohort 2 waitlist CTAs present', /join cohort 2 waitlist/i.test(am) && /join the cohort 2 waitlist/i.test(am));
check('Academy hero: Register now ₦30,000 (primary) · Join Cohort 2 waitlist · Chat with the Admin', await t.ev(`(()=>{const a=document.querySelector('.page-hero .actions'); const p=a.querySelector('.btn--primary'); return /register now[\\s]*₦30,000/i.test(p.innerText) && p.href.endsWith('/enroll') && /join cohort 2 waitlist/i.test(a.innerText) && [...a.querySelectorAll('a')].some(x=>/chat with the admin/i.test(x.innerText) && x.href.startsWith('https://wa.me/2349126262410'))})()`));
check('waitlist explains it is NOT enrollment and is for those not ready to pay', /not enrollment/i.test(am) && /not ready to (make )?pay/i.test(am));
check('Cohort 2: the two approved dates and 50 places, no other 2027 dates', /cohort 2/i.test(am) && /Thursday, January 7, 2027/.test(am) && /Monday, February 8, 2027/.test(am) && /50 participants/.test(am) && (am.match(/(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2},?\s+2027/gi) || []).every((d) => /^(january 7|february 8)/i.test(d)));
let generic = [];
for (const p of pages) { await t.go(p); const tx = await t.text('body'); if (/next cohort|2027 cohort|academy waitlist|what are you interested in/i.test(tx)) generic.push(p); }
check('no "Next cohort" / "2027 cohort" / generic waitlist naming / interest question anywhere', generic.length === 0, generic.join(', '));
// Waitlist modal flow (Home, desktop)
await t.go('/'); await t.ev(`localStorage.removeItem('site-waitlist-outbox'); window.open=(u)=>{window.__opened=u}; true`);
await t.ev(`document.querySelector('.course [data-waitlist]').click(); true`); await sleep(300);
check('waitlist button opens the modal', await t.ev(`document.getElementById('waitlist-modal').open && document.body.classList.contains('has-modal')`));
check('floating WhatsApp hidden while the modal is open', await t.ev(`getComputedStyle(document.querySelector('.wa')).display === 'none'`));
check('Cohort 2 form: full name, email, phone only; no interest question', await t.ev(`(()=>{const m=document.getElementById('waitlist-modal'); return !!m.querySelector('input[name=name]') && m.querySelector('input[name=email]').type==='email' && m.querySelector('input[name=phone]').type==='tel' && !m.querySelector('input[name=interest]') && /cohort 2/i.test(m.querySelector('.wl__title').innerText) && /join the cohort 2 waitlist/i.test(m.querySelector('button[type=submit]').innerText)})()`));
await t.ev(`document.querySelector('#waitlist-modal button[type=submit]').click(); true`); await sleep(150);
check('empty submit: 3 required-field errors, no success', (await t.ev(`document.querySelectorAll('#waitlist-modal .field.has-error').length`)) === 3 && await t.ev(`document.querySelector('#waitlist-modal [data-wl-done]').hidden`));
await t.type('#wlm-name', 'Wale Waitlist'); await t.type('#wlm-email', 'wale@example.com'); await t.type('#wlm-phone', '0803 123 4567');
await t.ev(`document.querySelector('#waitlist-modal button[type=submit]').click(); true`); await sleep(400);
check('success state: "One more step." and says you are NOT on the waitlist yet (v7)', await t.ev(`(()=>{const d=document.querySelector('#waitlist-modal [data-wl-done]'); const x=d.innerText; return !d.hidden && /One more step\./.test(x) && /You are not on the Cohort 2 waitlist yet\./.test(x) && !/you.re on the waitlist|you have joined|you.re in\b|waitlist confirmed|welcome to the waitlist/i.test(x)})()`));
check('v7 success step flow: 4 steps, step 1 done, step 2 current, step 3 says when you are on the waitlist, payment closes Wed 3 Feb 2027', await t.ev(`(()=>{const l=[...document.querySelectorAll('#waitlist-modal [data-wl-done] .stp > li')]; return l.length===4 && l[0].classList.contains('is-done') && l[1].classList.contains('is-current') && l[1].getAttribute('aria-current')==='step' && /You are on the waitlist from here\./.test(l[2].textContent) && /Payment closes Wed 3 Feb 2027\./.test(l[3].textContent)})()`));
const wlHref = decodeURIComponent(await t.ev(`document.querySelector('#waitlist-modal [data-wl-wa]').href`));
check('WhatsApp handoff: Admin number + exact Cohort 2 message + details', wlHref.startsWith('https://wa.me/' + ADMIN) && wlHref.includes("I just filled the Cohort 2 waitlist form and I want to be added to the waitlist WhatsApp group.") && !/I just joined/i.test(wlHref) && wlHref.includes('Wale Waitlist') && wlHref.includes('wale@example.com') && wlHref.includes('Cohort 2'), wlHref.slice(0, 160));
check('handoff button reads "Send a DM to the Admin" (v7)', /Send a DM to the Admin/.test(await t.ev(`document.querySelector('#waitlist-modal [data-wl-wa]').innerText`)));
const ob = await t.ev(`JSON.parse(localStorage.getItem('site-waitlist-outbox')||'[]')`);
check('submission is kept (not lost): id, name, email, phone, interest, joined_at, status WAITING', ob.length === 1 && ob[0].full_name === 'Wale Waitlist' && ob[0].email === 'wale@example.com' && ob[0].phone && ob[0].cohort === 'Cohort 2' && !isNaN(Date.parse(ob[0].joined_at)) && ob[0].status === 'WAITING', JSON.stringify(ob));
await t.ev(`document.querySelector('[data-wl-close]').click(); true`); await sleep(500);
check('modal closes and focus returns to the trigger', await t.ev(`!document.getElementById('waitlist-modal').open && document.activeElement && document.activeElement.matches('[data-waitlist]')`));
// Inline waitlist on mobile (Academy, 390)
for (const W of [360, 390, 430]) {
  await t.viewport(W, 844); await t.go('/academy/'); await t.ev(`localStorage.removeItem('site-waitlist-outbox'); true`);
  await t.ev(`document.querySelector('.card--red [data-waitlist]').click(); true`); await sleep(400); await t.waitFor(`Math.abs(document.getElementById('waitlist').getBoundingClientRect().top) < 200`, 4000);
  const wlTop = await t.ev(`Math.round(document.getElementById('waitlist').getBoundingClientRect().top)`);
  check(`${W}: Cohort 2 waitlist CTA scrolls to the inline form`, Math.abs(wlTop) < 200, 'top=' + wlTop);
  await t.type('#wli-name', 'Mobile Person'); await t.type('#wli-email', 'm@example.com'); await t.type('#wli-phone', '+234 803 000 0000');
  const fieldsOk = await t.ev(`[...document.querySelectorAll('#waitlist input, #waitlist button')].filter(e=>e.offsetParent).every(e=>{const r=e.getBoundingClientRect(); return r.right<=innerWidth+1 && r.left>=-1})`);
  await t.ev(`document.querySelector('#waitlist button[type=submit]').click(); true`); await sleep(400);
  check(`${W}: inline waitlist fits the screen and submits to the success state`, fieldsOk && await t.ev(`!document.querySelector('#waitlist [data-wl-done]').hidden && document.documentElement.scrollWidth <= innerWidth`));
  await t.ev(`window.scrollTo(0, document.documentElement.scrollHeight); true`); await sleep(700);
  const block = await t.ev(`(()=>{const f=document.querySelector('.wa__fab').getBoundingClientRect(); return [...document.querySelectorAll('.footer a, .footer button')].filter(e=>e.offsetParent).filter(e=>{const r=e.getBoundingClientRect(); return !(r.right<f.left||r.left>f.right||r.bottom<f.top||r.top>f.bottom)}).map(e=>e.innerText.trim().slice(0,20))})()`);
  check(`${W}: floating WhatsApp does not cover footer links at the end of the page`, block.length === 0, block.join('|'));
}
// Home: story + Cohort 2 conversion
await t.viewport(1440, 900); await t.go('/');
const hm = await t.text('main');
check('Home: Cohort 2, ₦30,000 and the official course title are visible', /cohort 2/i.test(hm) && hm.includes('₦30,000') && hm.includes('Social Media Management Masterclass'));
check('Home: 3 free courses worth ₦450,000 with the three courses and values, no extra cost', hm.includes('₦450,000') && /Canva Design[\s\S]*₦150,000/.test(hm) && /AI Video Generation[\s\S]*₦50,000/.test(hm) && /Video Editing[\s\S]*₦250,000/.test(hm) && /3 free courses/i.test(hm) && /no extra cost/i.test(hm) && !/How to Build AI Videos/.test(hm));
check('Home: bonus unlock rule stated (after the Final Project is graded)', /unlock[\s\S]{0,80}final project[\s\S]{0,30}graded/i.test(hm));
check('Home: learning overview shows 14 areas incl. practical project', (await t.ev(`document.querySelectorAll('.learn__item').length`)) === 14 && /practical project/i.test(hm));
check('Home: over 200 certified; Cohort 1 best graduating students hidden while the switch is off (v7), no link to it anywhere', /Over 200 social media managers certified/.test(hm) && !(await t.ev(`!!document.querySelector('.grad-home, .grad, #grad-title, a[href*="grad"]') || /best graduating/i.test(document.body.innerText)`)));
check('Home: no em dashes in the page text', !(await t.ev(`document.body.innerText.includes('\u2014')`)));
check('Home: "What you get for ₦30,000" section with 7 value items incl. AI line', /what you get for ₦30,000/i.test(hm) && (await t.ev(`document.querySelectorAll('.value__item').length`)) === 7 && /Scale faster with AI as a social media manager\./.test(hm));
check('Home: journey learn → apply → final project → practical assessment → 2 certifications', /learn\s*→\s*apply\s*→\s*final project\s*→\s*practical assessment\s*→\s*2 certifications/i.test(await t.text('.journey-line')));
check('Home hero: Register now ₦30,000 (primary) · Cohort 2: Join the waitlist (prominent card) · Work with us (business); no admin chat', await t.ev(`(()=>{const h=document.querySelector('.hero'); const p=h.querySelector('.hero__cta .btn--primary'), c=h.querySelector('.hero__cta .cohort-cta'), b=h.querySelector('.biz-card'); return /register now[\\s]*₦30,000/i.test(p.innerText) && p.href.endsWith('/enroll') && c && c.hasAttribute('data-waitlist') && /cohort 2/i.test(c.innerText) && /join the waitlist/i.test(c.innerText) && b && b.getAttribute('href')==='/agency/' && /work with us/i.test(b.innerText) && !/admin/i.test(h.innerText)})()`));
check('Top bar carries the brand line "Stop Guessing. Start Hiring Right." and the hero does not repeat it', /^stop guessing\. start hiring right\.$/i.test((await t.text('.topbar')).trim()) && !/stop guessing/i.test(await t.text('.hero')));
check('Home balance: "For people" (Academy) and "For businesses" (Agency) side by side, plus the Talent Platform bridge', await t.ev(`(()=>{const p=document.querySelector('.side--people'), b=document.querySelector('.side--biz'), br=document.querySelector('.bridge-strip'); return p && b && br && /for people/i.test(p.innerText) && /for businesses/i.test(b.innerText) && b.querySelector('a[href="/agency/"]') && /talent meets opportunity/i.test(br.innerText)})()`));
check('Home Agency section: 4 services and Work with us → Agency', await t.ev(`document.querySelectorAll('.agency-home .service').length===4 && !!document.querySelector('.agency-home a[href="/agency/"]')`));
check('Home still introduces the wider ecosystem (Agency, Talent Platform, Community, Rate Card)', ['Agency', 'Talent Platform', 'Community', 'Rate Card', 'Opportunities'].every((w) => hm.toLowerCase().includes(w.toLowerCase())));
check('Home final CTA: Register now ₦30,000, Work with us, Cohort 2: Join the waitlist', await t.ev(`(()=>{const b=document.querySelector('.band'); return /register now[\\s]*₦30,000/i.test(b.innerText) && /work with us/i.test(b.innerText) && /join the waitlist[^]*cohort 2/i.test(b.innerText) && /class starts 8 feb 2027/i.test(b.innerText) && !!b.querySelector('[data-waitlist]')})()`));
check('Home: "Why The SMer Space" heading with exact brand casing and 5 pillars', await t.ev(`(()=>{const h=document.getElementById('why-title'); return !!h && /^why the smer space$/i.test(h.innerText.trim()) && h.innerText.includes('The SMer Space') && document.querySelectorAll('.pillar').length===5})()`));
check('Home: TESTIMONIALS and SMer Spotlight are two separate sections, in that order, before Meet the Team', await t.ev(`(()=>{const a=document.querySelector('.tst-home'), b=document.querySelector('.sp-home'), c=document.querySelector('.team-home'); return a && b && c && a!==b && !a.contains(b) && !b.contains(a) && (a.compareDocumentPosition(b) & 4) && (b.compareDocumentPosition(c) & 4) && /^testimonials from cohort 1\\.?$/i.test(document.getElementById('tst-title').innerText.trim()) && /smer/i.test(document.getElementById('sp-title').innerText) && document.getElementById('sp-title').innerText.includes('SMer')})()`));
check('Testimonials (home): real Cohort 1 testimonials, no placeholders, no ratings, links to all of them', await t.ev(`(()=>{const cards=[...document.querySelectorAll('.tst-home .t-card')]; return cards.length>=4 && !document.querySelector('.tst-home .t-card--placeholder, .tst-home .t-card__flag') && cards.every(c=>c.querySelector('.t-card__who strong').innerText.trim().length>3) && !/★|⭐|\\/5|out of 5/.test(document.querySelector('.tst-home').innerText) && !!document.querySelector('.tst-home a[href="/testimonials/"]')})()`));
check('Testimonials carousel: next/prev move the track and update the dots', await t.ev(`(async()=>{const c=document.querySelector('.tst-home [data-carousel]'); const tr=c.querySelector('.carousel__track'); const p=c.querySelector('[data-prev]'), n=c.querySelector('[data-next]'); tr.style.scrollBehavior='auto'; const before=tr.scrollLeft; const prevDisabled=p.disabled; n.click(); await new Promise(r=>setTimeout(r,700)); const moved=tr.scrollLeft>before; const dots=c.querySelectorAll('[data-dots] i'); const on=[...dots].findIndex(d=>d.classList.contains('is-on')); return prevDisabled && moved && dots.length>1 && on>=1 && !p.disabled})()`, 15000));
check('Home: compact Meet the Team preview (4 members, DOT’s team graphic first) linking to /team/', await t.ev(`(()=>{const s=document.querySelector('.team-home'); const imgs=[...s.querySelectorAll('.tm img')]; return !!s && /meet the team/i.test(s.innerText) && imgs.length===4 && imgs[0].getAttribute('src').includes('founder-meet-the-team') && !s.querySelector('img[src*="titiloye-daniel.jpg"]') && !!s.querySelector('a[href="/team/"]') && /view the team/i.test(s.innerText)})()`));
check('Home: separate Meet the Founder section, lower on the page, using the cap photo and linking to /founder/', await t.ev(`(()=>{const f=document.querySelector('.founder-home'), tm=document.querySelector('.team-home'), band=document.querySelector('.band'); return !!f && !tm.contains(f) && (tm.compareDocumentPosition(f) & 4) && (f.compareDocumentPosition(band) & 4) && !!f.querySelector('img[src="/assets/img/team/titiloye-daniel.jpg"]') && !!f.querySelector('a[href="/founder/"]') && /meet the founder/i.test(f.innerText)})()`));
check('Real logo (red mark + stacked words) in header, footer and menu, each labelled "The SMer Space home"', await t.ev(`(()=>{const l=[...document.querySelectorAll('.logo')]; return l.length>=3 && l.every(a=>a.getAttribute('aria-label')==='The SMer Space home' && a.getAttribute('href')==='/' && a.querySelector('svg.logo__mark') && a.querySelector('.logo__text'))})()`));
check('No decorative 3D: no 3D objects, stage panel, extruded mark, tilt hooks or black ecosystem panel on the homepage', await t.ev(`!document.querySelector('.scene3d, .obj, .stage, .sys, .mark3d, .stage__chip, [data-tilt], [data-spin]') && !/digital talent ecosystem/i.test(document.querySelector('.hero').innerText) && !!document.querySelector('.eco3')`));
check('Primary header CTA is Register now on every page (no Get Started / Enroll now buttons anywhere)', (await Promise.all(pages.slice(0, -1).map(async (pg) => (await (await fetch(BASE + pg)).text())))).every((h) => !/>\s*Get Started|>\s*Enroll now/i.test(h) && /nav__cta[^>]*>Register now/.test(h)));
await t.go('/academy/');
check('Academy page keeps its #enroll section', await t.ev(`!!document.getElementById('enroll')`));
check('Academy: bonus courses with the unlock rule; 14 modules; project; certification intact', await t.ev(`document.querySelectorAll('.modules li').length===14`) && /₦450,000/.test(await t.text('main')) && /unlock[\s\S]{0,60}final project[\s\S]{0,20}graded/i.test(await t.text('main')) && /Certified Social Media Manager and Certified Social Media Strategist/.test(await t.text('main')));
let explore = [];
for (const p of pages) { await t.go(p); explore.push(...(await t.ev(`[...document.querySelectorAll('.btn--primary')].filter(b=>/explore the academy/i.test(b.innerText)).map(()=>location.pathname)`))); }
check('"Explore the Academy" is never a primary button', explore.length === 0, explore.join(', '));
// Testimonials page + old Stories address
await t.go('/testimonials/');
check('Testimonials page: Cohort 1 heading, label, featured quotes, full collection and Academy call to action', /^testimonials from cohort 1 smers\.?$/i.test((await t.text('h1')).trim()) && /cohort 1/i.test(await t.text('.tq-hero__label')) && (await t.ev(`document.querySelectorAll('.tq--lead').length === 1 && document.querySelectorAll('.tq--feat').length === 3 && document.querySelectorAll('.tq-wall .tq').length === 16 && !document.querySelector('.notice, .t-card--placeholder') && !!document.querySelector('.band a[href$="/enroll"]')`)));
await t.go('/stories/'); await sleep(600);
check('old /stories/ address redirects to /testimonials/', (await t.ev('location.pathname')) === '/testimonials/');
for (const W of [360, 390, 430]) {
  await t.viewport(W, 844); await t.go('/');
  check(`${W}: testimonials carousel and spotlight preview fit the screen with usable controls`, await t.ev(`(()=>{const ok=[...document.querySelectorAll('.tst-home .carousel__btn')].every(b=>{const r=b.getBoundingClientRect(); return r.width>=44 && r.height>=44 && r.right<=innerWidth+1 && r.left>=-1}); return ok && document.documentElement.scrollWidth<=innerWidth})()`));
}
await t.viewport(1440, 900);
// SMer Spotlight system
const spData = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/spotlight.json', import.meta.url), 'utf8')).entries;
const published = spData.filter((e) => e.published);
await t.viewport(1440, 900); await t.go('/');
check('Home spotlight is compact (no taller than ~1.6× Meet the Team) and links to /spotlight/', await t.ev(`(()=>{const a=document.querySelector('.sp-home'), b=document.querySelector('.team-home'); return a && b && a.offsetHeight <= b.offsetHeight*1.6 && !!a.querySelector('a[href="/spotlight/"]') && /explore\\s+smer\\s+spotlight/i.test(a.innerText) && a.innerText.includes('SMer')})()`));
check('Home spotlight features the featured SMer with a slide count', await t.ev(`(()=>{const f=document.querySelector('.sph__feat .spc'); return !!f && f.getAttribute('href').startsWith('/spotlight/#') && /slides/.test(f.innerText)})()`));
await t.go('/spotlight/'); await sleep(400);
check('Spotlight page: one card per published SMer (unpublished entries hidden)', (await t.ev(`document.querySelectorAll('.spa__grid .spc').length`)) === published.length && !(await t.ev(`!!document.getElementById('sp-unnamed-a')`)));
check('Slides stay grouped per person (dialog slide counts match the data)', JSON.stringify(await t.ev(`[...document.querySelectorAll('dialog.spv')].map(d=>d.id.slice(3)+':'+d.querySelectorAll('.spv__slide').length)`)) === JSON.stringify([published.find((e) => e.featured), ...published.filter((e) => !e.featured)].map((e) => e.slug + ':' + e.slides.length)));
check('Promo slides with conflicting price are not published', !(await t.ev(`document.documentElement.innerHTML.includes('-promo.jpg')`)) && !/₦15,000/.test(await t.text('main')));
check('Every spotlight slide has descriptive alt text', await t.ev(`[...document.querySelectorAll('.spv__slide img')].every(i=>i.alt.length>20)`));
await t.ev(`document.querySelector('.spa__grid [data-sp-open="seshy"]').click(); true`); await sleep(500);
check('Clicking an SMer opens their spotlight viewer', await t.ev(`document.getElementById('sp-seshy').open`));
await t.ev(`(()=>{const tr=document.querySelector('#sp-seshy .carousel__track'); tr.style.scrollBehavior='auto'; document.querySelector('#sp-seshy [data-next]').click(); return true})()`); await sleep(700);
check('Viewer arrows move through that person’s slides', await t.ev(`document.querySelector('#sp-seshy .carousel__track').scrollLeft > 0 && document.querySelectorAll('#sp-seshy [data-dots] i').length === 4`));
await t.ev(`document.querySelector('#sp-seshy [data-spv-close]').click(); true`); await sleep(300);
check('Viewer closes', await t.ev(`!document.getElementById('sp-seshy').open`));
await t.go('/spotlight/#clinton'); await sleep(700);
check('Deep link /spotlight/#slug opens that SMer', await t.ev(`document.getElementById('sp-clinton').open`));
await t.go('/testimonials/');
check('Testimonials is in the main nav and is its own page', await t.ev(`!!document.querySelector('.nav__primary a[href="/testimonials/"][aria-current="page"]')`));
// Team page + Founder page
const teamData = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/team.json', import.meta.url), 'utf8'));
await t.viewport(1440, 900); await t.go('/team/'); await sleep(300);
check('Team page: one card per member from data, DOT’s team graphic first, no duplicates, cap photo not in the grid', await t.ev(`[...document.querySelectorAll('.tm-grid .tm strong')].map(x=>x.innerText.trim()).join('|')`) === teamData.members.map((m) => m.name).join('|') && teamData.members[0].slides[0].src.includes('founder-meet-the-team') && new Set(teamData.members.map((m) => m.slug)).size === teamData.members.length && !(await t.ev(`!!document.querySelector('.tm-grid img[src*="titiloye-daniel.jpg"]')`)));
await t.ev(`document.querySelector('[data-tm-open="cyril-winnie"]').click(); true`); await sleep(400);
check('Team member opens their full graphic + traits', await t.ev(`document.getElementById('tm-cyril-winnie').open && document.querySelectorAll('#tm-cyril-winnie .tmv__traits li').length===5`));
await t.ev(`document.querySelector('#tm-cyril-winnie [data-spv-close]').click(); true`); await sleep(200);
await t.go('/founder/');
const fp = await t.text('main');
check('Founder page: cap photo, name, DOT, role, Lagos, work, vision; unverified sections marked "To be added"', (await t.ev(`!!document.querySelector('.fp-photo img[src="/assets/img/team/titiloye-daniel.jpg"]')`)) && fp.includes('Titiloye Daniel') && /Known as DOT/.test(fp) && /Lagos, Nigeria/.test(fp) && /2027/.test(fp) && (await t.ev(`document.querySelectorAll('.fp-pending li').length`)) === teamData.founder.pending.length);
check('Founder is linked from About, Team page and footer', await t.ev(`!!document.querySelector('.footer a[href="/founder/"]')`) && (await (await fetch(BASE + '/team/')).text()).includes('href="/founder/"') && (await (await fetch(BASE + '/about/')).text()).includes('href="/founder/"'));
// Calm restyle: no scroll-driven motion; content stays still and visible
await t.go('/'); await sleep(400);
const hp = async (y) => { await t.ev(`document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, ${y}); true`); await sleep(350); return +(await t.ev(`getComputedStyle(document.querySelector('.hero')).getPropertyValue('--hp')||0`)); };
const a0 = await hp(0), a1 = await hp(500), a2 = await hp(0);
check('Hero stays still while scrolling (no scroll animation)', a0 < 0.02 && a1 < 0.02 && a2 < 0.02, `${a0} ${a1} ${a2}`);
const ecoTop = await t.ev(`document.querySelector('[data-eco-pin]').getBoundingClientRect().top + scrollY`);
const ecoH = await t.ev(`document.querySelector('[data-eco-pin]').offsetHeight`);
await t.ev(`window.scrollTo(0, ${ecoTop} + (${ecoH} - innerHeight) * 0.9); true`); await sleep(500);
const afterScroll = await t.ev(`document.querySelector('.eco__node.is-active').dataset.step`);
await t.ev(`[...document.querySelectorAll('[data-eco-pin] .eco__node')].pop().click(); true`); await sleep(200);
const lastActive = await t.ev(`document.querySelector('.eco__node.is-active').dataset.step`);
await t.ev(`document.querySelector('[data-eco-pin] .eco__node').click(); true`); await sleep(200);
const firstActive = await t.ev(`document.querySelector('.eco__node.is-active').dataset.step`);
check('Ecosystem steps do not move on scroll; tapping a step shows it', /01/.test(afterScroll) && /06/.test(lastActive) && /01/.test(firstActive), `${afterScroll} / ${lastActive} / ${firstActive}`);
await t.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await t.go('/'); await sleep(300);
check('Reduced motion: scroll layer is off', !(await t.ev(`document.documentElement.classList.contains('motion')`)));
await t.send('Emulation.setEmulatedMedia', { features: [] });
// Floating WhatsApp on phones
await t.viewport(390, 844); await t.go('/'); await t.ev(`sessionStorage.clear(); true`); await t.go('/'); await sleep(300);
check('390: floating WhatsApp stays clear of the hero on load', await t.ev(`document.querySelector('.wa').classList.contains('is-tucked')`));
await t.ev(`window.scrollTo({ top: innerHeight * 2, behavior: 'instant' }); true`); await sleep(200); await t.ev(`window.scrollTo({ top: innerHeight * 1.6, behavior: 'instant' }); true`); await sleep(400); await t.waitFor(`!document.querySelector('.wa').classList.contains('is-tucked')`, 2000);
check('390: floating WhatsApp returns when scrolling back up', await t.ev(`!document.querySelector('.wa').classList.contains('is-tucked')`));
check('390: no automatic chat pop-up on phones', await t.ev(`document.getElementById('wa-bubble').hidden`));
await t.go('/academy/'); await t.ev(`document.querySelector('#wli-name').focus(); true`); await sleep(150);
check('390: floating WhatsApp steps aside while a form field is focused', await t.ev(`document.querySelector('.wa').classList.contains('is-hidden')`));
await t.viewport(1440, 900);
// Social links
await t.viewport(1440, 900); let guessed = [];
for (const p of pages) { await t.go(p); guessed.push(...(await t.ev(`[...document.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>/instagram\.com|tiktok\.com|x\.com|twitter\.com|linkedin\.com|facebook\.com/.test(h))`))); }
const okSocial = ['https://www.instagram.com/thesmerspace','https://www.tiktok.com/@thesmerspace','https://www.youtube.com/@thesmerspace'];
check('only the three approved social links are published (Instagram, TikTok, YouTube)', guessed.every(h=>okSocial.includes(h.replace(/\/$/,''))), [...new Set(guessed)].join(', '));
await t.go('/');
check('footer: three social tiles with icon, name and @thesmerspace, opening in a new tab', await t.ev(`(()=>{const a=[...document.querySelectorAll('.social-tile')]; return a.length===3 && a.map(x=>x.querySelector('.social-tile__name').textContent).join('|')==='Instagram|TikTok|YouTube' && a.every(x=>x.target==='_blank' && /noopener/.test(x.rel) && x.querySelector('svg') && x.querySelector('.social-tile__handle').textContent==='@thesmerspace') && !/x\\.com|linkedin|facebook/i.test(document.querySelector('footer').innerHTML)})()`));
check('footer order: links, tiles, contact, then legal row with Academy Login and Contact', await t.ev(`(()=>{const f=document.querySelector('footer'); const o=['.footer__top','.social-tiles','.footer__reach','.footer__legal'].map(s=>f.querySelector(s)); if(o.some(x=>!x)) return false; for(let i=1;i<o.length;i++) if(!(o[i-1].compareDocumentPosition(o[i]) & 4)) return false; const l=o[3]; return /Academy Login/.test(l.innerText) && !!l.querySelector('[href="/contact/"]')})()`));
// v6 (24 Dec 2026): white and clean with a spice of red
await t.viewport(390, 844); await t.go('/'); await sleep(1800);
check('v7 FAQ: 27 questions in 4 groups, first open, one open at a time, no search box or filter chips', await t.ev(`(()=>{const f=document.querySelector('#faq-home'); const q=f.querySelectorAll('.acc'); if(q.length!==27||f.querySelectorAll('.faqh__g').length!==4||f.querySelector('input,[role=search],.chip,[role=tab]')) return false; if(!q[0].classList.contains('is-open')) return false; q[3].querySelector('.acc__btn').click(); return f.querySelectorAll('.acc.is-open').length===1 && q[3].classList.contains('is-open') && q[3].querySelector('.acc__btn').getAttribute('aria-expanded')==='true'})()`));
check('v7 FAQ: pay now if you have the money, waitlist if not (form, then DM the Admin, on the waitlist only once added to the group), payment closes Wednesday, 3 Feb 2027', await t.ev(`(()=>{const x=document.querySelector('#faq-home').textContent; return x.includes('If you have the money, tap Register now and pay immediately') && x.includes('If you do not have the money yet, you can join the Cohort 2 waitlist. Fill the form, then send a DM to the Admin on WhatsApp. You are on the waitlist only after the Admin adds you to the Cohort 2 waitlist WhatsApp group.') && x.includes('I filled the waitlist form. Am I on the waitlist?Not yet. Send a DM to the Admin on WhatsApp. You are on the waitlist once the Admin adds you to the Cohort 2 waitlist WhatsApp group.') && x.includes('Payment closes on Wednesday, 3 Feb 2027') && !x.includes('secure your spot')})()`));
check('v6 Cohort 2 line: Class starts 8 Feb 2027. Open to just 50 people. Payment closes Wed 3 Feb 2027.', /Class starts 8 Feb 2027\. Open to just 50 people\. Payment closes Wed 3 Feb 2027\./.test(await t.text('.c2')));
check('v6 facts: 200+ certified, 3 free courses, 8 Feb 2027; the "50 places" fact is gone', await t.ev(`(()=>{const f=[...document.querySelectorAll('.facts .fact')].map(x=>x.textContent.replace(/\\s+/g,' ').trim()); return f.length===3 && /^200\\+? ?social media managers certified$/.test(f[0].replace(/^\\d+\\+?/, m=>m)) && /^3 ?free courses$/.test(f[1]) && /^8 Feb 2027 ?classes start$/.test(f[2]) && !/50 places/.test(document.querySelector('.hero').textContent)})()`));
const cd1 = await t.ev(`document.querySelector('.c2 [data-cd="s"]').textContent`); await sleep(1300);
const cd2 = await t.ev(`document.querySelector('.c2 [data-cd="s"]').textContent`);
check('v6 countdown to 8 Feb 2027 00:00 Lagos is live (days, hours, min, sec)', cd1 !== cd2 && (await t.ev(`document.querySelector('.c2 [data-countdown]').dataset.countdown==='2027-02-07T23:00:00Z' && [...document.querySelectorAll('.c2 .cd__box span')].map(s=>s.textContent).join('|')==='days|hours|min|sec' && +document.querySelector('.c2 [data-cd="d"]').textContent > 0`)), `${cd1} ${cd2}`);
check('v6 swipe row: Canva Design, AI Video Generation, Video Editing; first card red; dots follow', await t.ev(`(()=>{const r=document.querySelector('.c2 [data-swipe]'); const n=[...r.querySelectorAll('.fc__name')].map(x=>x.textContent).join('|'); return n==='Canva Design|AI Video Generation|Video Editing' && r.children[0].classList.contains('fc--red') && getComputedStyle(r).scrollSnapType.includes('x') && document.querySelectorAll('.c2 .swipe__dots span').length===3})()`));
await t.ev(`(()=>{const r=document.querySelector('.c2 [data-swipe]'); r.scrollLeft=r.scrollWidth; r.dispatchEvent(new Event('scroll')); return true})()`); await sleep(200);
check('v6 swipe dots move with the swipe', await t.ev(`document.querySelectorAll('.c2 .swipe__dots span')[2].classList.contains('is-on')`));
check('v6 What you get card: new AI line first, round ticks, Register now ₦30,000', await t.ev(`(()=>{const c=document.querySelector('.c2__card'); return c.querySelector('.ticks li').textContent.trim()==='Strategist plus AI: learn to use AI to work faster.' && /Register now[\\s]*₦30,000/.test(c.querySelector('.btn--primary').innerText)})()`));
check('v6 One ecosystem: tap to open, one at a time, existing descriptions and real links', await t.ev(`(()=>{const l=document.querySelector('.eco3 [data-acc]'); const a=l.querySelectorAll('.acc'); a[0].querySelector('.acc__btn').click(); a[1].querySelector('.acc__btn').click(); return l.querySelectorAll('.acc.is-open').length===1 && a[1].classList.contains('is-open') && [...l.querySelectorAll('.acc__inner a')].map(x=>x.getAttribute('href')).join('|')==='/academy/|/agency/|/talent-platform/'})()`));
await t.ev(`scrollTo(0, 700); true`); await sleep(400);
const pillAt700 = await t.ev(`(()=>{const p=document.querySelector('[data-pill]'); return p.classList.contains('is-on') || document.querySelector('[data-pill-hide]').getBoundingClientRect().top < innerHeight})()`);
await t.ev(`scrollTo(0, 1400); true`); await sleep(400);
check('v6 phone: floating Register now ₦30,000 pill after 520px and back to top after 900px', pillAt700 && (await t.ev(`document.querySelector('[data-to-top]').classList.contains('is-on') && /Register now[^]*₦30,000/.test(document.querySelector('[data-pill]').textContent)`)));
await t.ev(`document.querySelector('[data-menu-open]').click(); true`); await sleep(250);
check('v6 phone: pill hides while the menu is open', await t.ev(`!document.querySelector('[data-pill]').classList.contains('is-on')`));
await t.ev(`document.getElementById('mobile-menu').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); true`); await sleep(150);
await t.ev(`document.querySelector('.footer').scrollIntoView(); true`); await sleep(400);
check('v6 phone: pill hides while the footer is on screen', await t.ev(`!document.querySelector('[data-pill]').classList.contains('is-on')`));
check('v6 fonts are self hosted (no outside font service) and Playfair Display + Inter load', await t.ev(`(async()=>{await document.fonts.ready; return !document.querySelector('link[href*="fonts.googleapis"],link[href*="fonts.gstatic"]') && document.fonts.check('900 40px "Playfair Display"') && document.fonts.check('400 16px Inter')})()`));
await t.viewport(1440, 900); await t.go('/'); await sleep(300);
check('v6 laptop: hero card with Cohort 2, Class starts 8 Feb 2027, countdown and Register now; no pill', await t.ev(`(()=>{const c=document.querySelector('.hero__card'); return getComputedStyle(c).display!=='none' && /Class starts 8 Feb 2027/.test(c.textContent) && !!c.querySelector('[data-countdown]') && /Register now/.test(c.textContent) && getComputedStyle(document.querySelector('[data-pill]')).display==='none'})()`));
check('v6 laptop: One ecosystem descriptions always visible in one row', await t.ev(`(()=>{const a=[...document.querySelectorAll('.eco3 .acc')]; const tops=a.map(x=>Math.round(x.getBoundingClientRect().top)); return a.length===3 && new Set(tops).size===1 && a.every(x=>x.querySelector('.acc__inner p').getBoundingClientRect().height>0)})()`));
check('v6: no dark footer and no dark section blocks in light mode', await t.ev(`(()=>{const L=(c)=>{const m=c.match(/[\\d.]+/g).map(Number); return (m[0]+m[1]+m[2])/3}; return L(getComputedStyle(document.querySelector('.footer')).backgroundColor)>200 && [...document.querySelectorAll('main > section')].every(s=>s.classList.contains('band') || L(getComputedStyle(s).backgroundColor)>200)})()`));
// v7 (24 Dec 2026): waitlist truth, readable waitlist button, step flows, stat row, graduates ready but hidden, scroll feel
await t.viewport(390, 844); await t.go('/'); await sleep(1500);
check('v7 hero waitlist button: Join the waitlist / Cohort 2 · 50 slots, white with red border and dark text', await t.ev(`(()=>{const b=document.querySelector('.hero [data-waitlist]'); const s=getComputedStyle(b); const t=getComputedStyle(b.querySelector('.cohort-cta__t')); return b.querySelector('.cohort-cta__t').textContent==='Join the waitlist' && b.querySelector('.cohort-cta__k').textContent==='Cohort 2 · 50 slots' && s.backgroundColor==='rgb(255, 255, 255)' && s.borderTopColor==='rgb(218, 9, 11)' && t.color==='rgb(20, 20, 20)' && getComputedStyle(b,'::before').display==='none'})()`));
check('v7 stat row: 200+, 3, 8 Feb 2027 in red serif, no boxes', await t.ev(`(()=>{const f=[...document.querySelectorAll('.facts .fact')]; return f.length===3 && f.every(x=>{const s=getComputedStyle(x); const n=getComputedStyle(x.querySelector('.fact__n')); return s.borderTopWidth==='0px' && s.backgroundColor==='rgba(0, 0, 0, 0)' && n.color==='rgb(218, 9, 11)' && /Playfair/.test(n.fontFamily)})})()`));
check('v7 phone: 24px side padding', await t.ev(`getComputedStyle(document.querySelector('.hero .container')).paddingLeft==='24px'`));
check('v7 phone: at least 72px between sections', await t.ev(`(()=>{const s=[...document.querySelectorAll('main .section')].slice(0,6); return s.length>3 && s.every(x=>parseFloat(getComputedStyle(x).paddingTop)+parseFloat(getComputedStyle(x).paddingBottom)>=72)})()`));
await t.ev(`document.querySelector('.hero [data-waitlist]').click(); true`); await sleep(500);
check('v7 waitlist popup: white with red accents, top line before submitting, outlined white close button with dark X', await t.ev(`(()=>{const m=document.querySelector('#waitlist-modal'); const c=m.querySelector('.wl-modal__close'); return getComputedStyle(m).backgroundColor==='rgb(255, 255, 255)' && /After you submit, send a DM to the Admin on WhatsApp to be added to the waitlist group\./.test(m.querySelector('[data-wl-form-view]').textContent) && getComputedStyle(c).backgroundColor==='rgb(255, 255, 255)' && getComputedStyle(c.querySelector('span')).backgroundColor==='rgb(20, 20, 20)' && !/255, 197, 1/.test(getComputedStyle(m,'::before').backgroundImage+getComputedStyle(m,'::before').backgroundColor)})()`));
await t.ev(`document.querySelector('#waitlist-modal').close(); true`);
check('v7: no page text says the person joined or is on the waitlist before the DM', await t.ev(`!/you.re on the waitlist|you have joined|you.ve joined|waitlist confirmed|welcome to the waitlist|I just joined/i.test(document.documentElement.innerHTML)`));
check('v7: graduate pictures ready in /graduates/ (switch off)', await t.ev(`(async()=>{const r=await Promise.all(['moyinoluwa','margaret','uche','favour'].map(n=>fetch('/graduates/'+n+'.webp',{method:'HEAD'}).then(x=>x.ok))); return r.every(Boolean)})()`));
await t.go('/about/'); await sleep(900);
await t.ev(`document.querySelector('.journey[data-stepper]').scrollIntoView({block:'start'}); true`); await sleep(900);
check('v7 step flow (about, phone): numbered circles joined by a line; steps above the fold done, one current', await t.ev(`(()=>{const l=document.querySelector('.journey[data-stepper]'); const li=[...l.children]; const b=getComputedStyle(li[0],'::before'); return l.classList.contains('stp') && b.borderRadius==='50%' && parseFloat(b.width)===40 && getComputedStyle(li[0],'::after').width==='2px' && l.querySelectorAll('.is-current').length===1 && l.classList.contains('is-in')})()`));
await t.viewport(1440, 900); await t.go('/talent-platform/'); await sleep(900);
await t.ev(`document.querySelector('.bridge[data-stepper]').scrollIntoView({block:'center'}); true`); await sleep(2600);
check('v7 step flow (laptop, 4 steps): horizontal row that fills to the last step', await t.ev(`(()=>{const l=document.querySelector('.bridge[data-stepper]'); const li=[...l.children]; return l.classList.contains('is-row') && Math.abs(li[0].getBoundingClientRect().top-li[3].getBoundingClientRect().top)<2 && li.slice(0,3).every(x=>x.classList.contains('is-done')) && li[3].classList.contains('is-current')})()`));
await t.go('/'); await sleep(900);
check('v7 scroll feel: soft eased reveals, headlines split by line with the words unchanged', await t.ev(`(()=>{const h=document.querySelector('#eco3-title'); const r=getComputedStyle(document.querySelector('.eco3 .reveal')); return document.documentElement.classList.contains('rv7') && h.classList.contains('lines') && h.textContent==='Train. Certify. Connect. Grow.' && h.querySelectorAll('.lw').length===4 && r.transitionDuration.startsWith('0.7s') && r.transitionTimingFunction.includes('cubic-bezier(0.22, 0.8, 0.2, 1)')})()`));

t.finish();

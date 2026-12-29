// The SMer Space website: zero-dependency static build.
// node build.mjs  →  dist/
// Pages: src/pages/*.html, each starting with  <!--meta {...json...} -->
// Shared chrome: src/partials/*.html.  Data: data/*.json, data/ratecard.mjs (Rate Card source of truth).
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { PACKAGES, PAGES as RC_PAGES, SECTION_HEADINGS } from './data/ratecard.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const site = JSON.parse(read('data/site.json'));

if (existsSync(join(ROOT, '.env'))) process.loadEnvFile(join(ROOT, '.env'));
const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_TABLE = 'waitlist' } = process.env;
if (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY) {
  site.waitlist = {
    endpoint: `${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/${SUPABASE_TABLE}`,
    anonKey: SUPABASE_PUBLISHABLE_KEY,
  };
}

const blog = JSON.parse(read('data/blog.json'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const wa = (text) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
// Contextual pre-filled WhatsApp messages (public Admin line only, never the Tutor line)
export const WA_MESSAGES = {
  general: "Hello The SMer Space, I'd like to make an enquiry.",
  academy: "Hello The SMer Space, I'd like to make an enquiry about the Academy.",
  ratecard: "Hello The SMer Space, I'd like to enquire about the Rate Card.",
  agency: "Hello The SMer Space, I'd like to talk to the Agency about my brand.",
  waitlist: "Hello The SMer Space, I just filled the Cohort 2 waitlist form and I want to be added to the waitlist WhatsApp group.",
};
function waitlist(prefix) { return read('src/partials/waitlist.html').replaceAll('{{p}}', prefix); }

// ── Navigation ────────────────────────────────────────────────────────────
export const NAV = [
  ['home', 'Home', '/'], ['about', 'About', '/about/'], ['academy', 'Academy', '/academy/'], ['agency', 'Agency', '/agency/'],
  ['talent', 'Talent Platform', '/talent-platform/'], ['ratecard', 'Rate Card', '/rate-card/'], ['blog', 'Blog', '/blog/'],
  ['community', 'Community', '/community/'], ['testimonials', 'Testimonials', '/testimonials/'], ['contact', 'Contact', '/contact/'],
];

// ── Rate Card formatting (prices exactly as printed: ₦100K, ₦1M, ₦1.5M) ──
const short = (n) => n >= 1e6 ? `₦${+(n / 1e6).toFixed(1)}M` : `₦${n / 1e3}K`;
const long = (n) => `₦${n.toLocaleString('en-NG')}`;
const fillPrice = (t) => t.replace(/\{\{ngn:(\d+)\}\}/g, (_, n) => short(+n));
const pkgList = RC_PAGES.flatMap((p) => p.packages.map((id) => ({ id, cat: p.heading, ...PACKAGES[id] })));

function metric(p, re) {
  const hit = p.included.find((i) => re.test(i.t));
  if (hit) return fillPrice(hit.t);
  const via = p.included.find((i) => /^Everything included in/.test(i.t));
  return via ? `Via ${fillPrice(via.t).match(/₦[\d.]+[KM]/)[0]} package` : 'Not included';
}
function responseTime(p) { const m = p.included.find((i) => /Comments & DMs within/.test(i.t)); return m ? m.t.replace('Comments & DMs within ', '') : 'Not included'; }
function teamSize(p) {
  if (!p.team.some((t) => /^Everything in/.test(t))) return `${p.team.length} ${p.team.length === 1 ? 'professional' : 'specialists'}`;
  const base = fillPrice(p.team[0]).match(/₦[\d.]+[KM]/)[0], extra = p.team.slice(1).filter((t) => /^\d/.test(t)).length;
  return extra ? `${base} team + ${extra} specialists` : `${base} team + full-scale support`;
}

function rcCard(p, i) {
  const enquire = wa(`Hello The SMer Space, I'm interested in the ${p.name} package (${short(p.ngn)} per month). I'd like to make an enquiry.`);
  const items = p.included.map((it) => `<li${it.b ? ' class="is-key"' : ''}>${esc(fillPrice(it.t))}</li>`).join('');
  const shown = 6;
  return `<article class="pkg reveal" data-cat="${p.cat}" id="pkg-${p.id}" style="--i:${i % 3}">
  <header class="pkg__head">
    <p class="micro">${esc(p.cat === 'platform' ? 'The Platform' : 'Agency Packages')}</p>
    <h3 class="pkg__name">${esc(p.name)}</h3>
    <p class="pkg__price"><span class="pkg__amount" aria-hidden="true">${short(p.ngn)}</span><span class="sr-only">${long(p.ngn)}</span><span class="pkg__per">per month</span></p>
    <ul class="pkg__facts" aria-label="Key facts"><li>${esc(p.platforms.replace(' of choice', ''))}</li><li>${esc(teamSize(p))}</li><li>DMs within ${esc(responseTime(p))}</li></ul>
    <p class="pkg__desc">${esc(p.description)}</p>
  </header>
  <div class="pkg__team"><p class="micro micro--yellow">${esc(p.teamLabel)}</p><ul>${p.team.map((t) => `<li>${esc(fillPrice(t))}</li>`).join('')}</ul></div>
  <p class="pkg__platforms">${esc(p.platforms)}</p>
  <div class="pkg__incl${p.included.length > shown ? ' is-collapsible' : ''}">
    <p class="micro micro--red">What is included</p>
    <ul class="ticks" id="incl-${p.id}">${items}</ul>
    ${p.included.length > shown ? `<button type="button" class="pkg__more" aria-expanded="false" aria-controls="incl-${p.id}" data-more="${p.included.length - shown}">Show all ${p.included.length} inclusions</button>` : ''}
  </div>
  <div class="pkg__cta"><a class="btn btn--primary btn--block magnetic" href="${enquire}" target="_blank" rel="noopener">Enquire on WhatsApp<span class="btn__arrow" aria-hidden="true">→</span></a></div>
</article>`;
}

function rateCardSections() {
  const cats = [['platform', SECTION_HEADINGS.platform], ['agency', SECTION_HEADINGS.agency]];
  return cats.map(([cat, h], ci) => `<section class="rc-cat" id="rc-${cat}" data-panel="${cat}" aria-labelledby="rc-${cat}-title">
  <div class="rc-cat__head"><p class="micro">0${ci + 1} / ${cat === 'platform' ? 'Platform' : 'Agency'}</p><h2 id="rc-${cat}-title" class="display-md">${esc(h.title)}</h2><p class="lead-sm">${esc(h.subtitle)}.</p></div>
  <div class="pkg-grid">${pkgList.filter((p) => p.cat === cat).map(rcCard).join('')}</div>
</section>`).join('');
}

function rateCardCompare() {
  const rows = [
    ['Monthly price', (p) => `<strong>${short(p.ngn)}</strong>`],
    ['Team', (p) => esc(teamSize(p))],
    ['Platforms', (p) => esc(p.platforms.replace(' of choice', ''))],
    ['Posts', (p) => esc(metric(p, /posts\/week/))],
    ['Stories', (p) => esc(metric(p, /stories\/week/))],
    ['Talking-head videos', (p) => esc(metric(p, /talking-head videos/))],
    ['Content shoot', (p) => esc(metric(p, /content shoot per month/) === 'Not included' ? 'Not included' : metric(p, /content shoot per month/).startsWith('Via') ? metric(p, /content shoot per month/) : '1 per month')],
    ['Comments & DMs', (p) => esc(responseTime(p))],
  ];
  const head = pkgList.map((p) => `<th scope="col" data-cat="${p.cat}"><span class="micro">${p.cat === 'platform' ? 'Platform' : 'Agency'}</span>${esc(p.name)}<span class="cmp__price">${short(p.ngn)}</span></th>`).join('');
  const body = rows.map(([label, fn]) => `<tr><th scope="row">${label}</th>${pkgList.map((p) => `<td data-cat="${p.cat}">${fn(p)}</td>`).join('')}</tr>`).join('');
  return `<div class="cmp-wrap" tabindex="0" role="region" aria-label="Package comparison table (scrolls sideways)"><table class="cmp"><caption class="sr-only">Compare all Rate Card packages</caption><thead><tr><th scope="col" class="cmp__corner">Package</th>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

// ── Blog ─────────────────────────────────────────────────────────────────
function blogCard(p, i) {
  const live = p.status === 'published';
  const inner = `<p class="micro micro--red">${esc(p.category)}</p><h3 class="post__title">${esc(p.title)}</h3><p class="post__excerpt">${esc(p.excerpt)}</p><p class="post__status">${live ? 'Read article <span aria-hidden="true">→</span>' : '<span class="dot dot--yellow" aria-hidden="true"></span>In the works'}</p>`;
  return `<li class="post reveal${p.featured ? ' post--featured' : ''}" data-cat="${esc(p.category)}" style="--i:${i % 3}">${live ? `<a class="post__link" href="/blog/${p.slug}/">${inner}</a>` : `<div class="post__link" aria-disabled="true">${inner}</div>`}</li>`;
}
const blogList = () => `<ul class="posts" id="posts">${blog.posts.map(blogCard).join('')}</ul>`;
const blogFilters = () => `<div class="chips" role="toolbar" aria-label="Filter articles by topic"><button type="button" class="chip is-on" aria-pressed="true" data-filter="all">All</button>${blog.categories.filter((c) => blog.posts.some((p) => p.category === c)).map((c) => `<button type="button" class="chip" aria-pressed="false" data-filter="${esc(c)}">${c.replace('The SMer Space', 'The SMer Space')}</button>`).join('')}</div>`;
const blogTopics = () => blog.categories.map((c) => `<li>${c.replace('The SMer Space', 'The SMer Space')}</li>`).join('');

// ── Testimonials (data/testimonials.json) ────────────────────────────────
const testimonials = JSON.parse(read('data/testimonials.json')).items || [];
function tCard(t, cls = '') {
  const meta = [t.role, t.course, t.cohort || (t.placeholder ? '' : tCohort), t.date].filter(Boolean).map(esc).join(' · ');
  const avatar = t.photo ? `<img src="${esc(t.photo)}" alt="" width="56" height="56" loading="lazy">` : `<span aria-hidden="true">${t.name ? esc(t.name.trim()[0]) : ''}</span>`;
  const who = t.name ? `<strong>${esc(t.name)}</strong>` : (t.placeholder ? '<strong class="t-ph">Name</strong>' : '');
  return `<figure class="t-card${t.placeholder ? ' t-card--placeholder' : ''}${cls}">
  ${t.placeholder ? '<span class="t-card__flag">Placeholder</span>' : ''}<span class="t-card__mark" aria-hidden="true">“</span>
  <blockquote>${esc(t.text)}</blockquote>
  <figcaption class="t-card__who"><span class="t-card__avatar">${avatar}</span><span>${who}${meta ? `<small>${meta}</small>` : (t.placeholder ? '<small class="t-ph">Role · Course · Cohort</small>' : '')}</span></figcaption>
</figure>`;
}
// Featured testimonials in their "featured" order (1 = first)
const tFeatured = testimonials.filter((t) => t.featured).sort((a, b) => a.featured - b.featured);
const tCohort = JSON.parse(read('data/testimonials.json')).cohort || '';
const nn = (n) => String(n).padStart(2, '0');
// Testimonials page card. The quote text is rendered from the data file untouched (HTML-escaped only).
function tqCard(t, cls = '', i = 0) {
  return `<figure class="tq${cls} reveal" style="--i:${i % 4}" data-tq="${t.n}">
  <span class="tq__mark" aria-hidden="true">“</span>
  <blockquote class="tq__text">${esc(t.text)}</blockquote>
  <figcaption class="tq__who"><strong>${esc(t.name)}</strong><span class="tq__meta">${esc(tCohort)} · ${nn(t.n)}</span></figcaption>
</figure>`;
}
function testimonialsPageFeatured() {
  const [lead, ...more] = tFeatured;
  return `<div class="tq-lead-wrap">${tqCard(lead, ' tq--lead')}</div>
  <div class="tq-feat">${more.map((t, i) => tqCard(t, ` tq--feat tq--feat-${i + 1}`, i + 1)).join('')}</div>`;
}
function testimonialsPageWall() {
  const rest = testimonials.filter((t) => !t.featured);
  return `<div class="tq-wall">${rest.map((t, i) => {
    const v = t.text.length < 140 ? ' tq--big' : i % 5 === 2 ? ' tq--ink' : i % 3 === 1 ? ' tq--rule' : '';
    return tqCard(t, v, i);
  }).join('')}</div>`;
}
function testimonialsBlock(id) {
  // Homepage preview: the featured testimonials only (the full set lives on /testimonials/)
  const pool = tFeatured.length ? tFeatured : testimonials;
  const feat = pool[0];
  const rest = pool.filter((t) => t !== feat);
  const all = [feat, ...rest];
  return `<div class="tst" data-carousel>
  <div class="tst__feature">${tCard(feat, ' t-card--feature')}</div>
  <div class="tst__rail">
    <div class="carousel__track" tabindex="0" role="region" aria-label="Testimonials (scroll or use the arrows)" id="${id}-track">
      ${all.map((t, i) => `<div class="carousel__slide${i === 0 ? ' carousel__slide--feat' : ''}">${tCard(t)}</div>`).join('')}
    </div>
    <div class="carousel__ctrl"><button type="button" class="carousel__btn" data-prev aria-controls="${id}-track" aria-label="Previous testimonial">←</button><div class="carousel__dots" data-dots aria-hidden="true"></div><button type="button" class="carousel__btn" data-next aria-controls="${id}-track" aria-label="Next testimonial">→</button></div>
  </div>
</div>`;
}

// ── SMer Spotlight (data/spotlight.json): one entry per SMer, slides grouped ──
const SP_ALL = JSON.parse(read('data/spotlight.json')).entries || [];
const SP = SP_ALL.filter((e) => e.published);
const spFeat = SP.find((e) => e.featured) || SP[0];
const spOrder = spFeat ? [spFeat, ...SP.filter((e) => e !== spFeat)] : [];
const SMER = '<span class="b">SMer</span>';
const spCount = (e) => `${e.slides.length} slide${e.slides.length === 1 ? '' : 's'}`;
function spCard(e, size = '') {
  const s0 = e.slides[0];
  return `<a class="spc${size}" href="/spotlight/#${e.slug}" data-sp-open="${e.slug}">
  <span class="spc__img"><img src="${s0.src}" alt="" loading="lazy" width="880" height="1100">${e.slides.length > 1 ? `<span class="spc__count">${spCount(e)}</span>` : ''}</span>
  <span class="spc__body"><span class="micro spc__id">${esc(e.id)}</span><strong>${esc(e.name)}</strong><span class="spc__nick">“${esc(e.nickname)}”${e.role ? ` · ${esc(e.role)}` : ''}</span><span class="spc__go">View spotlight <span aria-hidden="true">→</span></span></span>
</a>`;
}
function spViewer(e, prefix) {
  const id = `${prefix}-${e.slug}`;
  return `<div class="spv__viewer" data-carousel>
  <div class="carousel__track spv__track" tabindex="0" role="region" aria-label="${esc(e.name)}: ${spCount(e)} (swipe or use the arrows)" id="${id}-track">
    ${e.slides.map((sl, i) => `<figure class="carousel__slide spv__slide"><img src="${sl.src}" alt="${esc(sl.alt)}" loading="lazy" width="880" height="1100"><figcaption class="sr-only">Slide ${i + 1} of ${e.slides.length}</figcaption></figure>`).join('')}
  </div>
  ${e.slides.length > 1 ? `<div class="carousel__ctrl"><button type="button" class="carousel__btn" data-prev aria-controls="${id}-track" aria-label="Previous slide">←</button><div class="carousel__dots" data-dots aria-hidden="true"></div><button type="button" class="carousel__btn" data-next aria-controls="${id}-track" aria-label="Next slide">→</button></div>` : ''}
</div>`;
}
function spotlightHome() {
  if (!spFeat) return '';
  const more = spOrder.slice(1, 4);
  return `<div class="sph">
  <div class="sph__feat">${spCard(spFeat, ' spc--feat')}</div>
  <ul class="sph__more">${more.map((e) => `<li>${spCard(e, ' spc--mini')}</li>`).join('')}
    <li><a class="sph__all" href="/spotlight/"><span class="micro">${SP.length} <span class="b">SMers</span> featured</span><strong>Explore ${SMER} Spotlight</strong><span class="spc__go" aria-hidden="true">→</span></a></li>
  </ul>
</div>`;
}
function spotlightPage() {
  if (!spFeat) return '<p class="empty-note">The first SMer Spotlight is coming soon.</p>';
  const dialogs = spOrder.map((e) => `<dialog class="spv" id="sp-${e.slug}" aria-labelledby="spv-${e.slug}-t">
  <button type="button" class="wl-modal__close spv__close" data-spv-close aria-label="Close"><span></span><span></span></button>
  <div class="spv__head"><p class="micro">#${SMER}Spotlight · ${esc(e.id)}</p><h2 id="spv-${e.slug}-t" class="spv__name">${esc(e.name)}</h2><p class="spv__nick">“${esc(e.nickname)}”${e.role ? ` · ${esc(e.role)}` : ''}</p></div>
  ${spViewer(e, 'dlg')}
</dialog>`).join('\n');
  return `<section class="spf" aria-labelledby="spf-title">
  <div class="spf__copy">
    <p class="kicker kicker--academy">Featured ${SMER}</p>
    <h2 id="spf-title" class="display-md">${esc(spFeat.name)}</h2>
    <p class="spf__nick">“${esc(spFeat.nickname)}”${spFeat.role ? ` · ${esc(spFeat.role)}` : ''} · ${esc(spFeat.id)}</p>
    ${spFeat.quote ? `<blockquote class="spf__quote">“${esc(spFeat.quote)}”</blockquote>` : ''}
    <p class="lead-sm">${spCount(spFeat)}. Swipe or use the arrows to move through ${esc(spFeat.nickname)}’s spotlight.</p>
  </div>
  <div class="spf__view">${spViewer(spFeat, 'feat')}</div>
</section>
<section class="spa" aria-labelledby="spa-title">
  <div class="section-head"><div><p class="kicker">The archive</p><h2 id="spa-title" class="display-md">Every ${SMER} <em>in the spotlight.</em></h2></div><p class="lead-sm">Select an ${SMER} to open their spotlight.</p></div>
  <ul class="spa__grid">${spOrder.map((e) => `<li>${spCard(e)}</li>`).join('')}</ul>
</section>
${dialogs}`;
}

// ── Cohort 1 best graduating students (data/graduates.json) ─────────────
// "show": false hides the whole section (and nothing links to it). Pictures live in public/graduates/
// and "image" is the file name there; an empty or missing picture shows the student's initials instead.
const GRADS = JSON.parse(read('data/graduates.json'));
function graduatesHome() {
  const items = (GRADS.items || []).filter((g) => g.name && g.name.trim());
  if (GRADS.show !== true || !items.length) return '';
  const initials = (n) => n.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const pic = (g) => {
    const f = (g.image || '').trim().replace(/^.*\//, '');
    return f && existsSync(join(ROOT, 'public/graduates', f))
      ? `<img src="/graduates/${esc(f)}" alt="${esc(g.name)}" loading="lazy" decoding="async" width="800" height="1000">`
      : `<span class="grad__ini" aria-hidden="true">${esc(initials(g.name))}</span>`;
  };
  const card = (g, i) => `<li class="grad__item reveal" style="--i:${i % 4}"><span class="grad__pic">${pic(g)}</span><span class="grad__body"><span class="micro grad__tag">Best Graduating Student</span><strong>${esc(g.name)}</strong><span class="grad__c">${esc(GRADS.cohort || '')}</span></span></li>`;
  return `<section class="section section--line grad-home" aria-labelledby="grad-title">
  <div class="container">
    <div class="section-head">
      <div class="reveal"><p class="kicker">${esc(GRADS.cohort || '')} · Best graduating students</p><h2 id="grad-title" class="display-md">The best of <em>${esc(GRADS.cohort || 'Cohort 1')}.</em></h2></div>
      <p class="lead-sm reveal" style="--i:1">Over 200 social media managers certified. These ${items.length} finished at the top of their cohort.</p>
    </div>
    <ul class="grad">${items.map(card).join('')}</ul>
  </div>
</section>`;
}

// ── Team + Founder (data/team.json) ──────────────────────────────────────
const TEAM = JSON.parse(read('data/team.json'));
const FOUNDER = TEAM.founder;
function memberCard(m, i, mode = '') {
  const img = m.slides[0].src;
  const alt = `“Meet The Team” graphic: ${m.name}, ${m.role}.`;
  return `<li class="tm${mode}" style="--i:${i % 4}">
  <a class="tm__card" href="/team/#${m.slug}" data-tm-open="${m.slug}">
    <span class="tm__img" data-mask><img src="${img}" alt="${esc(alt)}" loading="lazy" width="880" height="1100"></span>
    <span class="tm__body"><span class="micro tm__role">${esc(m.role).replace('The SMer Space', '<span class="b">The SMer Space</span>')}</span><strong>${esc(m.name)}</strong>${m.handle ? `<span class="tm__handle">${esc(m.handle)}</span>` : ''}<span class="tm__go">View <span aria-hidden="true">→</span></span></span>
  </a>
</li>`;
}
function teamHome() {
  return `<ul class="tm-grid tm-grid--home">${TEAM.members.slice(0, 4).map((m, i) => memberCard(m, i, ' tm--home')).join('')}</ul>`;
}
function teamPage() {
  const dialogs = TEAM.members.map((m) => `<dialog class="spv tmv" id="tm-${m.slug}" aria-labelledby="tmv-${m.slug}-t">
  <button type="button" class="wl-modal__close spv__close" data-spv-close aria-label="Close"><span></span><span></span></button>
  <div class="spv__head"><p class="micro">${esc(m.role).replace('The SMer Space', '<span class="b">The SMer Space</span>')}</p><h2 id="tmv-${m.slug}-t" class="spv__name">${esc(m.name)}</h2>${m.handle ? `<p class="spv__nick">${esc(m.handle)}</p>` : ''}</div>
  <div class="spv__viewer" data-carousel><div class="carousel__track spv__track" tabindex="0" id="tmv-${m.slug}-track" aria-label="${esc(m.name)}">${m.slides.map((sl) => `<figure class="carousel__slide spv__slide"><img src="${sl.src}" alt="${esc(`“Meet The Team” graphic: ${m.name}, ${m.role}. ${m.traits.join('. ')}.`)}" loading="lazy" width="880" height="1100"></figure>`).join('')}</div></div>
  ${m.founder ? '<p class="tmv__more"><a class="text-link" href="/founder/">Meet the founder <span aria-hidden="true">→</span></a></p>' : ''}<ul class="tmv__traits">${m.traits.filter((t) => t !== m.role).map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
</dialog>`).join('\n');
  return `<ul class="tm-grid">${TEAM.members.map((m, i) => memberCard(m, i)).join('')}</ul>\n${dialogs}`;
}
function founderHome() {
  return `<a class="fh" href="/founder/">
  <span class="fh__img" data-mask><img src="${FOUNDER.photo}" alt="Portrait of ${esc(FOUNDER.name)}, founder of The SMer Space" loading="lazy" width="900" height="900"></span>
  <span class="fh__body">
    <span class="micro fh__role">${esc(FOUNDER.role).replace('The SMer Space', '<span class="b">The SMer Space</span>')}</span>
    <strong class="fh__name">${esc(FOUNDER.name)}</strong>
    <span class="fh__known">Known as ${esc(FOUNDER.known)} · ${esc(FOUNDER.base)}</span>
    <span class="fh__line">Builder, strategist and trainer. The person behind the vision of The SMer Space.</span>
    <span class="fh__go">Meet the founder <span aria-hidden="true">→</span></span>
  </span>
</a>`;
}

// ── Chrome ───────────────────────────────────────────────────────────────
const confirmedSocials = () => (site.socials || []).filter((x) => x.url && /^https:\/\//.test(x.url));
const socials = () => confirmedSocials().map((x) => `<li><a href="${x.url}" target="_blank" rel="noopener">${esc(x.label)}<span class="sr-only"> (opens in a new tab)</span></a></li>`).join('');
// Footer social tiles (data/socials.json): icon, platform name and handle; each opens in a new tab.
const SOCIALS = (JSON.parse(read('data/socials.json')).items || []).filter((x) => x.url && /^https:\/\//.test(x.url));
const SOCIAL_ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 3v11.2a3.8 3.8 0 1 1-3.8-3.8"/><path d="M14 3c.4 2.8 2.3 4.6 5 4.9"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.2v5.6l4.8-2.8z" fill="currentColor" stroke="none"/>',
};
const footerSocial = () => SOCIALS.length ? `<div class="footer__feed"><p class="footer__feed-t">Find us in your feed</p><ul class="social-tiles" aria-label="The SMer Space on social media">${SOCIALS.map((x) => `<li><a class="social-tile" href="${esc(x.url)}" target="_blank" rel="noopener"><svg class="social-tile__icon" viewBox="0 0 24 24" aria-hidden="true">${SOCIAL_ICONS[x.icon] || ''}</svg><span class="social-tile__name">${esc(x.name)}</span><span class="social-tile__handle">${esc(x.handle)}</span><span class="sr-only"> (opens in a new tab)</span></a></li>`).join('')}</ul></div>` : '';
const LOGO_MARK = read('assets/img/logomark.svg').trim().replace(/ role="img" aria-label="[^"]*"/, '').replace('<svg ', '<svg class="logo__mark" aria-hidden="true" focusable="false" ');
const LOGO = `${LOGO_MARK}<span class="logo__text" aria-hidden="true"></span>`;
function header(active) {
  const link = ([k, l, h]) => `<li><a href="${h}"${k === active ? ' aria-current="page"' : ''}>${l}</a></li>`;
  const more = [...NAV.slice(5), ['spotlight', 'SMer Spotlight', '/spotlight/']];
  const spot = (x) => x.replace('>SMer Spotlight<', '><span><span class="b">SMer</span> Spotlight</span><');
  const moreActive = more.some(([k]) => k === active);
  return read('src/partials/header.html').replaceAll('{{logo}}', LOGO)
    .replace('{{navLinks}}', NAV.slice(0, 5).map(link).join(''))
    .replace('{{moreActive}}', moreActive ? ' is-current' : '')
    .replace('{{moreLinks}}', spot(more.map(link).join('')))
    .replace('{{mobileLinksA}}', NAV.slice(0, 5).map(link).join(''))
    .replace('{{mobileLinksB}}', spot(more.map(link).join('')));
}

function render(src, meta) {
  const canonical = site.siteUrl ? site.siteUrl.replace(/\/$/, '') + meta.path : '';
  const headTags = [
    `<title>${esc(meta.title)}</title>`, `<meta name="description" content="${esc(meta.description)}">`,
    `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="The SMer Space">`,
    `<meta property="og:title" content="${esc(meta.title)}">`, `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta name="twitter:card" content="summary">`,
    canonical && `<link rel="canonical" href="${canonical}">`, canonical && `<meta property="og:url" content="${canonical}">`,
  ].filter(Boolean).join('\n');
  let html = read('src/partials/layout.html')
    .replace('{{head}}', headTags).replace('{{header}}', header(meta.nav)).replace('{{footer}}', read('src/partials/footer.html'))
    .replace('{{main}}', src).replace('{{bodyClass}}', meta.bodyClass || '')
    .replace('{{waitlistModal}}', meta.inlineWaitlist ? '' : `<dialog class="wl-modal" id="waitlist-modal" aria-labelledby="wlm-title"><button type="button" class="wl-modal__close" data-wl-close aria-label="Close waitlist"><span></span><span></span></button>${waitlist('wlm')}</dialog>`)
    .replace('{{config}}', JSON.stringify({ waitlist: { endpoint: site.waitlist?.endpoint || '', anonKey: site.waitlist?.anonKey || '' } }));
  const minPrice = Math.min(...pkgList.map((p) => p.ngn));
  const tokens = {
    academyUrl: site.academyUrl.replace(/\/$/, ''), whatsappDisplay: site.whatsappDisplay, tagline: site.tagline,
    whatsappGeneral: wa(WA_MESSAGES.general), whatsappAcademy: wa(WA_MESSAGES.academy), whatsappAgency: wa(WA_MESSAGES.agency),
    whatsappRateCard: wa(WA_MESSAGES.ratecard), whatsappWaitlist: wa(WA_MESSAGES.waitlist),
    whatsappContext: wa(WA_MESSAGES[meta.wa] || WA_MESSAGES.general), whatsappNumber: site.whatsapp,
    email: site.email, emailHref: `mailto:${site.email}`, getStartedHref: meta.getStarted || '/#cohort-2',
    emailPartnership: `mailto:${site.email}?subject=${encodeURIComponent('Partnership / business enquiry: The SMer Space')}`,
    year: String(new Date().getFullYear()), socials: socials(), footerSocial: footerSocial(), logo: LOGO,
    'testimonials:home': testimonialsBlock('tst-home'), 'testimonials:page': testimonialsBlock('tst-page'), 'testimonials:featured': testimonialsPageFeatured(), 'testimonials:wall': testimonialsPageWall(), 'testimonials:count': String(testimonials.length), 'spotlight:home': spotlightHome(), 'graduates:home': graduatesHome(), 'team:home': teamHome(), 'team:page': teamPage(), 'team:count': String(TEAM.members.length), 'founder:home': founderHome(), 'founder:photo': FOUNDER.photo, 'founder:slide': FOUNDER.slides[0].src, 'founder:pending': FOUNDER.pending.map((x) => `<li>${esc(x)}</li>`).join(''), 'spotlight:page': spotlightPage(), 'spotlight:count': String(SP.length),
    'waitlist:inline': `<div class="wl-card">${waitlist('wli')}</div>`,
    'ratecard:sections': rateCardSections(), 'ratecard:compare': rateCardCompare(),
    'ratecard:count': String(pkgList.length), 'ratecard:from': short(minPrice),
    'ratecard:platformCount': String(pkgList.filter((p) => p.cat === 'platform').length), 'ratecard:agencyCount': String(pkgList.filter((p) => p.cat === 'agency').length),
    'blog:list': blogList(), 'blog:filters': blogFilters(), 'blog:topics': blogTopics(),
    'blog:latest': `<ul class="posts posts--3">${blog.posts.slice(0, 3).map(blogCard).join('')}</ul>`,
  };
  for (let pass = 0; pass < 2; pass++) html = html.replace(/\{\{([\w:]+)\}\}/g, (m, k) => (k in tokens ? tokens[k] : m));
  const left = html.match(/\{\{[\w:]+\}\}/g);
  if (left) throw new Error(`${meta.path}: unresolved tokens ${[...new Set(left)].join(', ')}`);
  return withCsp(tones(html));
}

// Section backgrounds: the hero is warm off-white, then sections alternate white / warm so neighbours never match.
function tones(html) {
  const a = html.indexOf('<main'), b = html.indexOf('</main>');
  if (a < 0 || b < 0) return html;
  let next = 'white', prevWasHero = false;
  const main = html.slice(a, b).replace(/(^|\n)()<section\b([^>]*)>|(^|\n)<div class="marquee-wrap"/g, (m, nl, sp, attrs) => {
    if (attrs === undefined) { prevWasHero = false; return m; }
    const cls = (attrs.match(/class="([^"]*)"/) || [, ''])[1].split(/\s+/);
    let tone;
    if (cls.includes('hero') || cls.includes('page-hero')) tone = 'warm';
    else { tone = next; next = next === 'white' ? 'warm' : 'white'; }
    const lift = prevWasHero && tone !== 'warm' ? ' data-lift' : '';
    prevWasHero = tone === 'warm' && (cls.includes('hero') || cls.includes('page-hero'));
    return `${nl}${sp}<section data-tone="${tone}"${lift}${attrs}>`;
  });
  return html.slice(0, a) + main + html.slice(b);
}

// Security: a Content-Security-Policy per page. Inline scripts are allowed only by their exact
// fingerprint (hash), worked out here at build time, so editing the waitlist config never breaks it.
function withCsp(html) {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
  let api = '';
  try { if (site.waitlist?.endpoint) api = ' ' + new URL(site.waitlist.endpoint).origin; } catch { /* bad URL: waitlist falls back to WhatsApp */ }
  const csp = [`default-src 'self'`, `script-src 'self' https://connect.facebook.net ${hashes.join(' ')}`.trim(), `style-src 'self' 'unsafe-inline'`,
    `font-src 'self'`, `img-src 'self' data: https://www.facebook.com`, `connect-src 'self' https://connect.facebook.net https://www.facebook.com${api}`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`].join('; ');
  return html.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
}

// ── Build ────────────────────────────────────────────────────────────────
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true });
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
if (existsSync(join(ROOT, 'public'))) cpSync(join(ROOT, 'public'), OUT, { recursive: true, filter: (f) => !/README\.txt$|\.DS_Store$/.test(f) });
const pages = readdirSync(join(ROOT, 'src/pages')).filter((f) => f.endsWith('.html'));
for (const f of pages) {
  const raw = read(`src/pages/${f}`);
  const m = raw.match(/^<!--meta\s+([\s\S]*?)-->/);
  if (!m) throw new Error(`${f}: missing <!--meta {...} --> header`);
  const meta = JSON.parse(m[1]);
  const html = render(raw.slice(m[0].length), meta);
  const target = meta.path === '/' ? join(OUT, 'index.html') : meta.path === '/404' ? join(OUT, '404.html') : join(OUT, meta.path, 'index.html');
  mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, html);
}
// Published blog articles
for (const p of blog.posts.filter((x) => x.status === 'published')) {
  const body = join(ROOT, `content/blog/${p.slug}.html`);
  if (!existsSync(body)) throw new Error(`blog: ${p.slug} is published but content/blog/${p.slug}.html is missing`);
  const src = `<article class="article container"><p class="micro micro--red"><a href="/blog/">Blog</a> / ${esc(p.category)}</p><h1 class="display-lg">${esc(p.title)}</h1><div class="prose">${readFileSync(body, 'utf8')}</div></article>`;
  const target = join(OUT, 'blog', p.slug, 'index.html'); mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, render(src, { title: `${p.title} | The SMer Space`, description: p.excerpt, path: `/blog/${p.slug}/`, nav: 'blog' }));
}
mkdirSync(join(OUT, 'stories'), { recursive: true }); writeFileSync(join(OUT, 'stories', 'index.html'), '<!DOCTYPE html><meta charset="utf-8"><title>Testimonials | The SMer Space</title><meta http-equiv="refresh" content="0; url=/testimonials/"><link rel="canonical" href="/testimonials/"><a href="/testimonials/">Testimonials</a>');
writeFileSync(join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n');
console.log(`built ${pages.length} pages + ${blog.posts.filter((x) => x.status === 'published').length} articles → dist/ (${pkgList.length} Rate Card packages)`);

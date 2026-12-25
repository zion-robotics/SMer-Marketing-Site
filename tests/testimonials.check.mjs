// Word-for-word check: every testimonial rendered on the site must equal data/testimonials.json exactly.
//   npm run dev   (in one terminal)      node tests/testimonials.check.mjs   (in another)
// Compares the rendered text of each quote and name on /testimonials/ (all 20) and the homepage preview.
import { readFileSync } from 'node:fs';
import { start, check } from './harness.mjs';
const data = JSON.parse(readFileSync(new URL('../data/testimonials.json', import.meta.url), 'utf8')).items;
const t = await start({ globalMs: 120000 });
await t.viewport(1280, 900);

await t.go('/testimonials/');
await t.waitFor(`document.querySelectorAll('[data-tq]').length >= ${data.length}`, 20000);
const page = await t.ev(`[...document.querySelectorAll('[data-tq]')].map(f => ({ n: +f.dataset.tq, text: f.querySelector('blockquote').textContent, name: f.querySelector('figcaption strong').textContent }))`);
let matched = 0; const bad = [];
for (const d of data) {
  const hits = page.filter((p) => p.n === d.n);
  const ok = hits.length === 1 && hits[0].text === d.text && hits[0].name === d.name;
  if (ok) matched++; else bad.push(`#${d.n} ${d.name}: ${hits.length !== 1 ? `rendered ${hits.length} times` : hits[0].text !== d.text ? 'text differs' : 'name differs'}`);
}
console.log(`Testimonials page: ${matched} of ${data.length} matched word for word`);
check(`Testimonials page: ${matched} of ${data.length} matched word for word`, matched === data.length && page.length === data.length, bad.join(' | '));
check('Testimonials page: no student ID or matric numbers', !/matric|student id|\b\d{6,}\b/i.test(await t.text('main')));

await t.go('/');
await t.waitFor("document.querySelectorAll('.tst-home .t-card').length > 0", 20000);
const home = await t.ev(`[...document.querySelectorAll('.tst-home .tst__feature .t-card, .tst-home .carousel__slide .t-card')].map(f => ({ text: f.querySelector('blockquote').textContent, name: f.querySelector('.t-card__who strong').textContent }))`);
const homeBad = home.filter((h) => !data.some((d) => d.text === h.text && d.name === h.name));
const featured = data.filter((d) => d.featured).length;
check(`Homepage preview: ${home.length - homeBad.length} of ${home.length} cards match the data file word for word (${featured} featured)`, home.length > 0 && homeBad.length === 0, homeBad.map((h) => h.name).join(', '));
t.finish();

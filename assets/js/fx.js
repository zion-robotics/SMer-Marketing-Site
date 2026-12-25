// Motion layer (GSAP, Lenis, Three.js, spotlight cards) and the Academy (LMS) notice.
import './vendor/gsap.min.js';
import './vendor/ScrollTrigger.min.js';
import Lenis from './vendor/lenis.mjs';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const { gsap, ScrollTrigger } = window;

/* Leaving-to-LMS notice, shown once per visit */
const ACADEMY = 'smer-space-academy-five.vercel.app';
const dlg = document.createElement('dialog');
dlg.className = 'lms';
dlg.setAttribute('aria-labelledby', 'lms-t');
dlg.innerHTML = `<h2 id="lms-t">You’re leaving for the Academy</h2>
<p>The SMer Space Academy is our learning management system (LMS), where you register, log in and take your classes.</p>
<div class="lms__row"><a class="btn btn--primary" data-go>Continue to the Academy</a><button type="button" class="btn btn--ghost" data-stay>Stay here</button></div>`;
document.body.append(dlg);
const seen = () => { try { return sessionStorage.getItem('lms-ok'); } catch { return null; } };
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || a.hostname !== ACADEMY || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (a.hasAttribute('data-go')) { try { sessionStorage.setItem('lms-ok', '1'); } catch {} dlg.close(); return; }
  if (seen()) return;
  e.preventDefault();
  dlg.querySelector('[data-go]').href = a.href;
  dlg.showModal();
});
dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-stay]')) dlg.close(); });

/* Spotlight follows the pointer over cards (React Bits style) */
if (fine) document.querySelectorAll('.card, .path, .pkg, .hero__card').forEach((el) => {
  el.classList.add('spot');
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

if (!calm) {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ anchors: true, allowNestedScroll: true });
  document.documentElement.style.scrollBehavior = 'auto';
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // Pause smooth scrolling while a menu or dialog locks the page
  new MutationObserver(() => {
    const locked = dlg.open || getComputedStyle(document.body).overflow === 'hidden';
    locked ? lenis.stop() : lenis.start();
  }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['open', 'class', 'style', 'hidden'] });

  // Hero headline rises word by word (split text)
  const h1 = document.querySelector('.hero h1');
  if (h1) {
    const walk = (node) => [...node.childNodes].forEach((c) => {
      if (c.nodeType === 1) return walk(c);
      const frag = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach((w) => {
        if (!w.trim()) return frag.append(w);
        const s = document.createElement('span');
        s.className = 'w'; s.textContent = w; frag.append(s);
      });
      c.replaceWith(frag);
    });
    walk(h1);
    gsap.from(h1.querySelectorAll('.w'), { y: 40, opacity: 0, duration: .8, stagger: .08, ease: 'power3.out' });
    gsap.from('.hero__card', { y: 24, opacity: 0, duration: .8, delay: .4 });
  }
}

/* Three.js: one dot surface behind the home hero, desktop only, loaded late */
const hero = document.querySelector('.page-home .hero');
if (hero && !calm && fine && innerWidth >= 1024 && !navigator.connection?.saveData) {
  (window.requestIdleCallback || setTimeout)(async () => {
    try {
      const T = await import('./vendor/three.module.min.js');
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      const cv = renderer.domElement;
      cv.className = 'hero__gl'; cv.setAttribute('aria-hidden', 'true');
      hero.prepend(cv);
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 100);
      cam.position.set(0, 7, 14); cam.lookAt(0, 0, 0);
      const pts = [];
      for (let x = -45; x <= 45; x++) for (let z = -20; z <= 20; z++) pts.push(x * .4, 0, z * .4);
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const mat = new T.PointsMaterial({ color: 0xC8102E, size: .07, transparent: true, opacity: .45 });
      scene.add(new T.Points(geo, mat));
      const size = () => {
        renderer.setSize(hero.clientWidth, hero.clientHeight, false);
        cam.aspect = hero.clientWidth / hero.clientHeight; cam.updateProjectionMatrix();
      };
      new ResizeObserver(size).observe(hero);
      let px = 0, on = true;
      hero.addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - .5; });
      const p = geo.attributes.position;
      const frame = (ms) => {
        for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * .6 + ms * .001) * Math.cos(p.getZ(i) * .5 + ms * .0007) * .6);
        p.needsUpdate = true;
        cam.position.x += (px * 3 - cam.position.x) * .03; cam.lookAt(0, 0, 0);
        renderer.render(scene, cam);
      };
      new IntersectionObserver(([en]) => { on = en.isIntersecting; renderer.setAnimationLoop(on ? frame : null); }).observe(hero);
    } catch { /* no WebGL: the hero stays plain */ }
  });
}

/* Gradient glow that trails the cursor */
if (fine) {
  const g = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'glow' }));
  g.setAttribute('aria-hidden', 'true');
  const d = calm ? 0 : .5;
  const x = gsap.quickTo(g, 'x', { duration: d, ease: 'power3' }), y = gsap.quickTo(g, 'y', { duration: d, ease: 'power3' });
  addEventListener('pointermove', (e) => { g.style.opacity = 1; x(e.clientX); y(e.clientY); });
  document.documentElement.addEventListener('pointerleave', () => { g.style.opacity = 0; });
}

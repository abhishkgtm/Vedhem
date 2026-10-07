// VEDHEM: one file, two jobs.
// In the page it runs the site scripts; registered as a service worker it makes the site work offline.
if (typeof window === 'undefined') {
  /* ---------- service worker ---------- */
  const CACHE = 'vedhem-v18'; // bump (v2, v3...) after editing any file so installed apps update
  const SHELL = ['./', 'index.html', 'contact.html', 'about.html', 'login.html', 'signup.html', 'forgot.html', 'reset.html', 'privacy.html', 'dashboard.html', 'dashboard.js', 'dashboard.css', 'dash/data.js', 'dash/overview.js', 'dash/overview.css', 'dash/planner.js', 'dash/planner.css', 'dash/map.js', 'dash/map.css', 'dash/ai.js', 'dash/ai.css', 'dash/calendar.js', 'dash/calendar.css', 'dash/analytics.js', 'dash/analytics.css', 'dash/settings.js', 'dash/settings.css', 'auth.css', 'legal.css', 'auth.js', 'session.js', 'config.js', 'onboarding.html', 'onboarding.js', 'onboarding.css', 'founder.jpg', 'style.css', 'script.js', 'favicon.png'];
  self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
  });
  self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  });
  self.addEventListener('fetch', e => {
    const req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
    if (req.mode === 'navigate') { // pages: network first, cache when offline
      e.respondWith(fetch(req).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(req, c)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
      return;
    }
    e.respondWith(caches.match(req).then(cached => { // files: cache first, refresh in background
      const net = fetch(req).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return res; }).catch(() => cached);
      return cached || net;
    }));
  });
} else {
/* ---------- page script ---------- */
// VEDHEM shared script
const $$ = s => document.querySelectorAll(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(min-width:860px) and (hover:hover) and (pointer:fine)');
const semi = !!document.querySelector('.semi-bg'); // contact + about: cursor grid is locked to the semicircle grid lattice (38px)

// Current page in nav
$$('.links a, .mnav a').forEach(a => {
  if (a.getAttribute('href') === location.pathname.split('/').pop()) a.setAttribute('aria-current', 'page');
});

// Mobile menu
const header = document.querySelector('header');
const burger = document.querySelector('.burger');
const closeMenu = () => { header.classList.remove('open'); burger?.setAttribute('aria-expanded', false); document.body.style.overflow = ''; };
if (burger) {
  burger.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  $$('.mnav a').forEach((a, i) => { a.style.setProperty('--i', i); a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  document.addEventListener('pointerdown', e => { if (header.classList.contains('open') && !header.contains(e.target)) closeMenu(); });
  addEventListener('resize', () => { if (innerWidth >= 860) closeMenu(); }, { passive: true });
}

// Header glass border once scrolled
if (header) {
  let t = false;
  const onScroll = () => { const s = scrollY > 8; if (s !== t) { t = s; header.classList.toggle('scrolled', s); } };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
}

// Soft click ripple
$$('.btn').forEach(btn => btn.addEventListener('click', e => {
  const r = btn.getBoundingClientRect(), s = document.createElement('span');
  const size = Math.max(r.width, r.height) * 1.6;
  s.className = 'ripple';
  s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
  btn.appendChild(s);
  s.addEventListener('animationend', () => s.remove());
}));

// Tilt cards: mark them; "rdone" = reveal finished, hover transforms may take over
const tiltSel = '.card,.mini,.bcard,.plan,.steps li,.vs>div';
$$(tiltSel).forEach(el => {
  el.classList.add('tilt');
  if (el.classList.contains('reveal') && !reduced) {
    el.addEventListener('transitionend', e => { if (e.target === el && e.propertyName === 'transform') el.classList.add('rdone'); });
  } else el.classList.add('rdone');
});

// Reveal on scroll
const toReveal = $$('.reveal');
if (toReveal.length) {
  if (reduced) toReveal.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    toReveal.forEach(el => io.observe(el));
  }
}

// Pointer effects (desktop mouse only): tilt + hover grid, one rAF-throttled listener
let raf = 0, px = 0, py = 0, tgt = null, cur = null;
const clear = el => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); };
function frame() {
  raf = 0;
  if (!tgt || !tgt.closest) return;
  const el = tgt.closest('.tilt');
  if (cur && cur !== el) clear(cur);
  cur = el;
  if (el) {
    const r = el.getBoundingClientRect(), m = r.width > 380 ? 3 : 6;
    el.style.setProperty('--ry', ((px - r.left) / r.width - .5) * m + 'deg');
    el.style.setProperty('--rx', (-((py - r.top) / r.height - .5)) * m + 'deg');
  }
  const sec = tgt.closest('.hero, .sec:not(.dark)');
  if (sec) {
    const r = sec.getBoundingClientRect();
    sec.style.setProperty('--mx', px - r.left + 'px');
    sec.style.setProperty('--my', py - r.top + 'px');
    if (semi) sec.style.setProperty('--oy', -((r.top + scrollY) % 38) + 'px');
  }
}
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !fine.matches) return;
  px = e.clientX; py = e.clientY; tgt = e.target;
  if (!raf) raf = requestAnimationFrame(frame);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { if (cur) { clear(cur); cur = null; } });

// Hero planner filter (if present)
const tabs = $$('.tabs button'), rows = $$('.rows li');
tabs.forEach(tab => tab.addEventListener('click', () => {
  tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
  rows.forEach(row => { row.hidden = !(tab.dataset.ch === 'all' || row.dataset.ch === tab.dataset.ch); });
}));

// Theme toggle: smooth cross-fade (View Transitions, with CSS fallback)
document.querySelector('.theme')?.addEventListener('click', () => {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.theme = next; try { localStorage.setItem('vedhem-theme', next); } catch (e) {} };
  if (reduced) return apply();
  if (document.startViewTransition) document.startViewTransition(apply);
  else { root.classList.add('theming'); apply(); setTimeout(() => root.classList.remove('theming'), 450); }
});

// Keep the chosen theme across pages: other open tabs and back/forward navigation follow the saved choice
const savedTheme = () => { try { return localStorage.getItem('vedhem-theme') === 'dark' ? 'dark' : 'light'; } catch (e) { return document.documentElement.dataset.theme; } };
addEventListener('storage', e => { if (e.key === 'vedhem-theme') document.documentElement.dataset.theme = savedTheme(); });
addEventListener('pageshow', e => { if (e.persisted) document.documentElement.dataset.theme = savedTheme(); });

// Company slideshow (desktop), paused when off-screen
$$('[data-slides]').forEach(box => {
  const track = box.querySelector('.strack');
  const dots = [...box.querySelectorAll('.sdots button')];
  const n = dots.length;
  let i = 0, timer, visible = true;
  const go = k => {
    i = (k + n) % n;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
  };
  const stop = () => clearInterval(timer);
  const play = () => { stop(); if (!reduced && visible) timer = setInterval(() => go(i + 1), 5500); };
  dots.forEach((d, j) => d.addEventListener('click', () => go(j)));
  box.querySelector('.sprev').addEventListener('click', () => go(i - 1));
  box.querySelector('.snext').addEventListener('click', () => go(i + 1));
  box.addEventListener('mouseenter', stop);
  box.addEventListener('mouseleave', play);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? play() : stop(); }).observe(box);
  go(0);
});

// FAQ: only one answer open at a time
const faqs = $$('.faq details');
faqs.forEach(d => d.addEventListener('toggle', () => {
  if (d.open) faqs.forEach(o => { if (o !== d) o.open = false; });
}));

// Installable app: manifest is built here (no separate file), then this same file is registered as the service worker
(() => {
  const base = new URL('./', location.href).href, icon = new URL('favicon.png', base).href;
  const manifest = {
    name: 'Vedhem', short_name: 'Vedhem',
    description: 'The all-in-one platform for planning content, understanding performance, and creating with AI.',
    start_url: new URL('index.html', base).href, scope: base, display: 'standalone',
    background_color: '#ffffff', theme_color: '#ffffff',
    icons: [192, 512].map(s => ({ src: icon, sizes: s + 'x' + s, type: 'image/png', purpose: 'any' }))
  };
  if (!document.querySelector('link[rel=manifest]')) {
    const l = document.createElement('link');
    l.rel = 'manifest';
    l.href = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    document.head.appendChild(l);
  }
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('script.js').catch(() => {}));
})();
}

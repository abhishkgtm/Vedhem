// VEDHEM shared script

// Mark current page in nav (desktop + mobile)
document.querySelectorAll('.links a, .mnav a').forEach(a => {
  if (a.getAttribute('href') === location.pathname.split('/').pop()) a.setAttribute('aria-current', 'page');
});

const header = document.querySelector('header');
const burger = document.querySelector('.burger');
if (burger) {
  burger.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => {
    header.classList.remove('open');
    document.body.style.overflow = '';
  }));
}

// Header shadow once the page scrolls
if (header) {
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cursor spotlight over the hero dot field (smoothed, no layout jitter)
const hero = document.querySelector('.hero');
if (hero && !reduced) {
  let tx = 50, ty = 10, cx = 50, cy = 10;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 100;
    ty = ((e.clientY - r.top) / r.height) * 100;
  });
  (function loop() {
    cx += (tx - cx) * 0.1;
    cy += (ty - cy) * 0.1;
    hero.style.setProperty('--mx', cx + '%');
    hero.style.setProperty('--my', cy + '%');
    requestAnimationFrame(loop);
  })();
}

// Soft click ripple on buttons (no pointer-follow drag, so nothing feels wobbly)
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', e => {
    const r = btn.getBoundingClientRect();
    const s = document.createElement('span');
    s.className = 'ripple';
    const size = Math.max(r.width, r.height) * 1.6;
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.appendChild(s);
    s.addEventListener('animationend', () => s.remove());
  });
});

// Reveal sections as they scroll into view
const toReveal = document.querySelectorAll('.reveal');
if (toReveal.length) {
  if (reduced) {
    toReveal.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.16 });
    toReveal.forEach(el => io.observe(el));
  }
}

// Hero planner card: filter sample posts by channel (if present on the page)
const tabs = document.querySelectorAll('.tabs button');
const rows = document.querySelectorAll('.rows li');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
    rows.forEach(row => { row.hidden = !(tab.dataset.ch === 'all' || row.dataset.ch === tab.dataset.ch); });
  });
});

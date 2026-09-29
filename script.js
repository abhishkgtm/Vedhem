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

// Theme toggle: one click switches light <-> dark (remembered)
document.querySelector('.theme')?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('vt', next); } catch (e) {}
});

// Hover dot-grid follows the cursor inside white sections
document.querySelectorAll('.hero, .sec:not(.dark)').forEach(sec => {
  sec.addEventListener('pointermove', e => {
    const r = sec.getBoundingClientRect();
    sec.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    sec.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });
});

// Company slideshow (desktop)
document.querySelectorAll('[data-slides]').forEach(box => {
  const track = box.querySelector('.strack');
  const dots = [...box.querySelectorAll('.sdots button')];
  const n = dots.length;
  let i = 0, timer;
  const go = k => {
    i = (k + n) % n;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.forEach((d, j) => d.classList.toggle('on', j === i));
  };
  const play = () => { if (!reduced) timer = setInterval(() => go(i + 1), 5500); };
  const stop = () => clearInterval(timer);
  dots.forEach((d, j) => d.addEventListener('click', () => go(j)));
  box.querySelector('.sprev').addEventListener('click', () => go(i - 1));
  box.querySelector('.snext').addEventListener('click', () => go(i + 1));
  box.addEventListener('mouseenter', stop);
  box.addEventListener('mouseleave', () => { stop(); play(); });
  go(0); play();
});

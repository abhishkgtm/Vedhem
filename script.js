// VEDHEM shared script

// Mark the current page in the nav
document.querySelectorAll('.links a').forEach(a => {
  if (a.getAttribute('href') === location.pathname.split('/').pop()) a.setAttribute('aria-current', 'page');
});

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cursor spotlight over the dot field + trailing glow (lerped for smoothness)
const hero = document.querySelector('.hero');
if (hero && !reduced) {
  let tx = 50, ty = 30, cx = 50, cy = 30;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 100;
    ty = ((e.clientY - r.top) / r.height) * 100;
  });
  (function loop() {
    cx += (tx - cx) * 0.12;
    cy += (ty - cy) * 0.12;
    hero.style.setProperty('--mx', cx + '%');
    hero.style.setProperty('--my', cy + '%');
    requestAnimationFrame(loop);
  })();
}

// Magnetic buttons: nudge toward the cursor, snap back on leave
if (!reduced) {
  document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('pointermove', e => {
      const r = btn.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      btn.style.transform = `translate(${x * 0.28}px, ${y * 0.5}px)`;
    });
    btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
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
}

// Reveal sections as they scroll into view
const toReveal = document.querySelectorAll('.reveal');
if (toReveal.length) {
  if (reduced) {
    toReveal.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.18 });
    toReveal.forEach(el => io.observe(el));
  }
}

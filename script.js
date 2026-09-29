// VEDHEM shared script
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };

// Mark current page in nav
document.querySelectorAll('.links a, .mnav a').forEach(a => {
  if (a.getAttribute('href') === location.pathname.split('/').pop()) a.setAttribute('aria-current', 'page');
});

/* ---------- Header, mobile menu, scroll progress ---------- */
const header = document.querySelector('header');
const burger = document.querySelector('.burger');
const hero = document.querySelector('.hero');
const setMenu = open => {
  header.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
};
if (header && burger) {
  document.querySelectorAll('.mnav > *').forEach((a, i) => a.style.setProperty('--i', i));
  burger.addEventListener('click', () => { setMenu(!header.classList.contains('open')); buzz(8); });
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  // tap outside (the scrim) closes the menu
  document.addEventListener('click', e => {
    if (header.classList.contains('open') && !e.target.closest('.mnav, .burger')) setMenu(false);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  addEventListener('resize', () => { if (innerWidth >= 860) setMenu(false); });
}

let ticking = false;
const onScroll = () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const y = scrollY;
    if (header) {
      header.classList.toggle('scrolled', y > 8);
      const max = root.scrollHeight - innerHeight;
      header.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    }
    if (hero) hero.style.setProperty('--sp', Math.min(y / (innerHeight * .9), 1).toFixed(3));
  });
};
onScroll();
addEventListener('scroll', onScroll, { passive: true });

/* ---------- Theme: follows the device, click switches with a circular reveal ---------- */
const mq = matchMedia('(prefers-color-scheme: dark)');
const saved = () => { try { return localStorage.getItem('vt'); } catch (e) { return null; } };
const applyTheme = t => {
  root.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'dark' ? '#0b0b0b' : '#ffffff');
};
applyTheme(saved() || (mq.matches ? 'dark' : 'light'));
mq.addEventListener?.('change', e => { if (!saved()) applyTheme(e.matches ? 'dark' : 'light'); });

document.querySelector('.theme')?.addEventListener('click', e => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('vt', next); } catch (err) {}
  buzz(10);
  const b = e.currentTarget.getBoundingClientRect();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  if (document.startViewTransition && !reduced) {
    const vt = document.startViewTransition(() => applyTheme(next));
    vt.ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  } else {
    root.classList.add('theming');
    applyTheme(next);
    setTimeout(() => root.classList.remove('theming'), 600);
  }
});

/* ---------- Clicks: ripple, tap ring, haptic ---------- */
document.querySelectorAll('.btn, .theme, .burger, .sarr button').forEach(btn => {
  btn.addEventListener('pointerdown', e => {
    if (reduced) return;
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
document.addEventListener('pointerdown', e => {
  if (e.target.closest('a, button, summary')) buzz(6);
  if (reduced) return;
  const p = document.createElement('i');
  p.className = 'pop';
  p.style.left = e.clientX + 'px';
  p.style.top = e.clientY + 'px';
  document.body.appendChild(p);
  setTimeout(() => p.remove(), 600);
});

// Magnetic buttons (mouse only)
if (fine && !reduced) {
  document.querySelectorAll('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * .14}px ${(e.clientY - r.top - r.height / 2) * .22}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  });
}

/* ---------- Scroll reveal (staggered), class removed afterwards so hovers stay instant ---------- */
document.querySelectorAll('.head, .faq details, .final, .s').forEach(el => el.classList.add('reveal'));
const toReveal = [...document.querySelectorAll('.reveal')];
toReveal.forEach(el => {
  const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
  el.style.transitionDelay = (sibs.indexOf(el) % 5) * 80 + 'ms';
});
const show = el => {
  el.classList.add('in');
  setTimeout(() => { el.classList.remove('reveal', 'in'); el.style.transitionDelay = ''; }, 1400);
};
if (reduced) toReveal.forEach(el => { el.classList.remove('reveal'); });
else {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
  }, { threshold: 0.14 });
  toReveal.forEach(el => io.observe(el));
}

// Count-up numbers
document.querySelectorAll('[data-count]').forEach(el => {
  const to = +el.dataset.count, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  const set = v => { el.textContent = pre + v + suf; };
  if (reduced) return set(to);
  set(0);
  new IntersectionObserver(([en], o) => {
    if (!en.isIntersecting) return;
    o.disconnect();
    const t0 = performance.now();
    const step = n => {
      const k = Math.min((n - t0) / 1300, 1);
      set(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, { threshold: .6 }).observe(el);
});

/* ---------- Hover: cursor spotlight on cards, tilt on hero preview ---------- */
document.querySelectorAll('.bcard, .plan, .steps li, .vs>div, .quote, .mini, .sgrid, .slides').forEach(el => {
  el.classList.add('spot');
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
  }, { passive: true });
});
const stage = document.querySelector('.stage');
const card = stage && stage.querySelector('.card');
if (card && fine && !reduced) {
  stage.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
    card.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * 8 + 'deg');
  });
  stage.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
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

// FAQ: smooth open / close
document.querySelectorAll('.faq details').forEach(d => {
  const s = d.querySelector('summary');
  s.addEventListener('click', e => {
    e.preventDefault();
    if (reduced) { d.open = !d.open; return; }
    if (d.dataset.busy) return;
    d.dataset.busy = 1;
    d.style.overflow = 'hidden';
    const opening = !d.open;
    if (opening) d.open = true;
    const full = d.offsetHeight, closed = s.offsetHeight;
    const a = d.animate({ height: opening ? [closed + 'px', full + 'px'] : [full + 'px', closed + 'px'] },
      { duration: 380, easing: 'cubic-bezier(.16,.8,.24,1)' });
    a.onfinish = () => { if (!opening) d.open = false; d.style.overflow = ''; delete d.dataset.busy; };
  });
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

/* ---------- 3D grid wave (canvas behind the white sections) ---------- */
const cv = document.getElementById('wave');
if (cv) {
  const ctx = cv.getContext('2d');
  let W, H, cols, rows3, t = 0, tx = 0, ty = .5, mx = 0, my = .5, pw = .06, last = 0;
  const B = 6;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    cols = W < 700 ? 26 : 54;
    rows3 = W < 700 ? 20 : 36;
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const dark = root.dataset.theme === 'dark';
    const rgb = dark ? '255,255,255' : '12,12,12', amp = dark ? .2 : .17;
    const fov = H * .95, hy = H * .34, cam = 1.7, dist = 2.4, Z = 16;
    const xr = (W / 2 / (fov / dist)) * 1.45;
    mx += (tx - mx) * .08; my += (ty - my) * .08; pw += (.06 - pw) * .02;
    const bx = mx * xr, bz = (1 - my) * Z * .55, ph = t + scrollY * .005;
    const n = cols + 1, X = new Float32Array(n * (rows3 + 1)), Y = new Float32Array(X.length);
    for (let r = 0; r <= rows3; r++) {
      const z = Math.pow(r / rows3, 1.4) * Z, s = fov / (z + dist);
      for (let c = 0; c <= cols; c++) {
        const x = (c / cols * 2 - 1) * xr;
        let h = .34 * (Math.sin(x * .9 + ph * .8 + z * .45) + .7 * Math.sin(z * .7 - ph * .6 + x * .3));
        const d = (x - bx) ** 2 + (z - bz) ** 2;
        h += pw * 1.2 * Math.exp(-d / 3) * Math.cos(ph * 3 - Math.sqrt(d) * 2.2);
        const i = r * n + c;
        X[i] = W / 2 + x * s; Y[i] = hy + (cam - h) * s;
      }
    }
    const paths = Array.from({ length: B }, () => new Path2D());
    for (let r = 0; r <= rows3; r++) {
      const p = paths[Math.min(B - 1, Math.floor(r / rows3 * B))], i0 = r * n;
      p.moveTo(X[i0], Y[i0]);
      for (let c = 1; c <= cols; c++) p.lineTo(X[i0 + c], Y[i0 + c]);
      if (r < rows3) for (let c = 0; c <= cols; c++) { p.moveTo(X[i0 + c], Y[i0 + c]); p.lineTo(X[i0 + c + n], Y[i0 + c + n]); }
    }
    ctx.lineWidth = 1;
    paths.forEach((p, b) => { ctx.strokeStyle = `rgba(${rgb},${(amp * (1 - b / B) + .025).toFixed(3)})`; ctx.stroke(p); });
  };
  size(); draw();
  addEventListener('resize', () => { size(); draw(); });
  if (!reduced) {
    addEventListener('pointermove', e => { tx = e.clientX / W * 2 - 1; ty = e.clientY / H; pw = Math.min(pw + .05, 1); }, { passive: true });
    addEventListener('pointerdown', e => { tx = e.clientX / W * 2 - 1; ty = e.clientY / H; pw = 1; }, { passive: true });
    const loop = now => {
      if (!document.hidden) { t += Math.min((now - last) / 1000, .05); draw(); }
      last = now;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    addEventListener('scroll', draw, { passive: true });
    new MutationObserver(draw).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
}

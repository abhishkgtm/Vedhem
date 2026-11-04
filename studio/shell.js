// Shared Studio navigation and background.
(() => {
const navToggle = document.getElementById("navToggle");
const navMobile = document.getElementById("navMobile");

function setNavOpen(open) {
  navMobile.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("nav-open", open);
}

navToggle.addEventListener("click", () => {
  setNavOpen(!navMobile.classList.contains("open"));
});
navMobile.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => setNavOpen(false))
);
// Tapping/clicking outside the open menu closes it.
document.addEventListener("click", (e) => {
  if (
    navMobile.classList.contains("open") &&
    !navMobile.contains(e.target) &&
    !navToggle.contains(e.target)
  ) {
    setNavOpen(false);
  }
});
// Escape closes it and returns focus to the toggle button.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && navMobile.classList.contains("open")) {
    setNavOpen(false);
    navToggle.focus();
  }
});
// If the viewport is resized past the mobile breakpoint while open, reset it.
window.addEventListener("resize", () => {
  if (window.innerWidth >= 860 && navMobile.classList.contains("open")) {
    setNavOpen(false);
  }
});

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
(function initBgGrid() {
  const canvas = document.getElementById("bgGrid");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const SPACING = 52;
  const RADIUS = 150; // cursor influence radius, in px
  const PULL = 10;    // max px a point is pulled toward the cursor
  const WAVE_SPACING = 24; // dot spacing for the mobile wave
  const WAVE_LEVELS = 5;   // alpha buckets, so each frame is a few batched fills
  const mobileMQ = window.matchMedia("(max-width: 720px)");
  let waveMode = mobileMQ.matches;
  let lastFrame = 0;
  let wx, wy, wr, wl; // per-frame wave buffers

  let w = 0, h = 0, dpr = 1;
  let points = [];
  const mouse = { x: -9999, y: -9999 };
  let raf = null;
  let visible = true;

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gap = waveMode ? WAVE_SPACING : SPACING;
    const cols = Math.ceil(w / gap) + 1;
    const rows = Math.ceil(h / gap) + 1;
    points = [];
    for (let iy = 0; iy < rows; iy++) {
      for (let ix = 0; ix < cols; ix++) {
        points.push({ x: ix * gap, y: iy * gap, phase: Math.random() * Math.PI * 2 });
      }
    }
    if (waveMode) {
      wx = new Float32Array(points.length);
      wy = new Float32Array(points.length);
      wr = new Float32Array(points.length);
      wl = new Uint8Array(points.length);
    }
  }

  // Mobile: round dots riding a slow diagonal swell plus a cross ripple.
  // Crests are bigger and brighter; troughs shrink and fade.
  function drawWave(t) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "#0a0a0a" : "#ffffff";
    const time = prefersReducedMotion ? 0 : t;
    const n = points.length;
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const swell = Math.sin(p.x * 0.017 + p.y * 0.009 - time * 0.0016);
      const ripple = Math.sin(p.x * 0.006 - p.y * 0.014 + time * 0.0011) * 0.5;
      const v = (swell + ripple) / 1.5;   // -1..1
      const k = (v + 1) / 2;              // 0..1
      wx[i] = p.x;
      wy[i] = p.y + v * 8;
      wr[i] = 0.7 + k * 1.1;
      wl[i] = Math.min(WAVE_LEVELS - 1, (k * WAVE_LEVELS) | 0);
    }
    for (let L = 0; L < WAVE_LEVELS; L++) {
      ctx.globalAlpha = 0.04 + (L / (WAVE_LEVELS - 1)) * 0.14; // max ~0.18 so text stays easy to read
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        if (wl[i] !== L) continue;
        ctx.moveTo(wx[i] + wr[i], wy[i]);
        ctx.arc(wx[i], wy[i], wr[i], 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(t) {
    if (waveMode) return drawWave(t);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "#0a0a0a" : "#ffffff";
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const drift = prefersReducedMotion ? 0 : Math.sin(t * 0.0006 + p.phase) * 1.6;
      let px = p.x, py = p.y + drift;

      const dx = mouse.x - px, dy = mouse.y - py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      let near = 0;
      if (dist < RADIUS) {
        near = 1 - dist / RADIUS;
        const f = near * PULL;
        px += (dx / (dist || 1)) * f;
        py += (dy / (dist || 1)) * f;
      }

      const size = 1 + near * 1.6;
      ctx.globalAlpha = 0.16 + near * 0.6;
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  function loop(t) {
    if (!visible) return;
    if (!waveMode || t - lastFrame >= 32) {
      lastFrame = t;
      draw(t);
    }
    raf = requestAnimationFrame(loop);
  }

  new MutationObserver(() => draw(performance.now())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  build();
  draw(0);
  if (!prefersReducedMotion) raf = requestAnimationFrame(loop);

  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("mouseleave", () => {
    mouse.x = -9999;
    mouse.y = -9999;
  });
  window.addEventListener(
    "resize",
    (() => {
      let resizeTimer;
      return () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          waveMode = mobileMQ.matches;
          build();
          draw(performance.now());
        }, 150);
      };
    })()
  );
  document.addEventListener("visibilitychange", () => {
    visible = document.visibilityState === "visible";
    if (visible && !prefersReducedMotion && !raf) raf = requestAnimationFrame(loop);
  });
})();
})();

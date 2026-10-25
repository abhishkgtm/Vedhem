/* ==========================================================================
   VEDHEM — script
   1. Content data (edit here)   2. Nav & footer basics
   3. Scroll reveal              4. Cursor glow
   5. Card tilt                  6. Contact form
   7. Clapperboard                8. Testimonial marquee
   9. Interactive background grid
   ========================================================================== */

/* ---------------------------------------------------------------------
   1. CONTENT DATA — edit these arrays to update real project
   thumbnails/titles/links, your real social links, and your real
   client testimonials. No other file needs to change when you do.
   --------------------------------------------------------------------- */

const WORK_ITEMS = [
  // "img" is a placeholder sample image — replace with your real thumbnail URL.
  // "link" is where the card goes when clicked — replace "#" with the real project URL.
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
  { cat: "VEDHEM",           title: "VEDHEM",                         img: "", link: "https://VEDHEM.vercel.app/" },
];

// Sample placeholder quotes — swap in real client testimonials whenever you have them.
const TESTIMONIALS = [
  {
    "quote": "The first thumbnail draft gave me a clear direction. The small text changes were easy to explain and track.",
    "name": "Aarav Mehta",
    "role": "Fictional creator · sample"
  },
  {
    "quote": "I wanted shorter edits without losing the explanation. The pacing in this example feels much closer to what I had in mind.",
    "name": "Ananya Iyer",
    "role": "Fictional educator · sample"
  },
  {
    "quote": "Having the captions and graphics planned together would make our weekly posts much easier to review.",
    "name": "Rohan Desai",
    "role": "Fictional business owner · sample"
  },
  {
    "quote": "The brief was straightforward: fewer effects, cleaner cuts and readable subtitles. This is the kind of finish I would look for.",
    "name": "Emily Carter",
    "role": "Fictional creator · sample"
  },
  {
    "quote": "I would rather see two considered options than ten rushed ones. A clear reason behind the design makes feedback simpler.",
    "name": "Kavya Nair",
    "role": "Fictional founder · sample"
  },
  {
    "quote": "For a small launch, keeping the page, graphics and video consistent matters more to me than adding extra effects.",
    "name": "Siddharth Rao",
    "role": "Fictional founder · sample"
  },
  {
    "quote": "A simple review process makes a difference when I am filming during the week. Clear notes help me send useful feedback.",
    "name": "Meera Kulkarni",
    "role": "Fictional educator · sample"
  },
  {
    "quote": "The strongest part of a creative handoff is knowing exactly what needs a decision and what is already finished.",
    "name": "Daniel Brooks",
    "role": "Fictional producer · sample"
  }
];

const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://instagram.com/VEDHEM_", icon: "instagram" },
  { name: "Telegram",  href: "https://t.me/VEDHEM", icon: "telegram" },
  { name: "LinkedIn",  href: "https://linkedin.com/company/VEDHEM", icon: "linkedin" },
  { name: "YouTube",   href: "https://youtube.com/@VEDHEM", icon: "youtube" },

];

const ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><line x1="7.5" y1="10" x2="7.5" y2="17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="7.5" cy="6.7" r="1" fill="currentColor"/><path d="M11.5 17v-4.2c0-1.6 1-2.6 2.4-2.6 1.3 0 2.1 1 2.1 2.6V17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9.3v5.4l5-2.7-5-2.7z" fill="currentColor"/>',
  telegram: '<g transform="translate(4.13,3) scale(0.03516)"><path d="M446.7 98.6l-67.6 318.8c-5.1 22.5-18.4 28.1-37.3 17.5l-103-75.9-49.7 47.8c-5.5 5.5-10.1 10.1-20.7 10.1l7.4-104.9 190.9-172.5c8.3-7.4-1.8-11.5-12.9-4.1L117.8 284 16.2 252.2c-22.1-6.9-22.5-22.1 4.6-32.7L418.2 66.4c18.4-6.9 34.5 4.1 28.5 32.2z" fill="currentColor"/></g>',
};

/* ---------------------------------------------------------------------
   2. NAV & FOOTER basics
   --------------------------------------------------------------------- */

document.getElementById("year").textContent = new Date().getFullYear();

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
  if (window.innerWidth > 720 && navMobile.classList.contains("open")) {
    setNavOpen(false);
  }
});

function renderSocialIcons(container) {
  container.innerHTML = SOCIAL_LINKS.map(
    (s) => `
    <li>
      <a class="social-link" href="${s.href}" target="_blank" rel="noopener" aria-label="${s.name}">
        <svg viewBox="0 0 24 24" fill="none">${ICONS[s.icon] || ""}</svg>
      </a>
    </li>`
  ).join("");
}
renderSocialIcons(document.getElementById("socialRow"));

function renderWork() {
  const grid = document.getElementById("workGrid");
  grid.innerHTML = WORK_ITEMS.map((item, i) => {
    const angle = 12 + i * 33;
    const hasLink = Boolean(item.link && item.link.trim());
    // Cards with no real link render as a plain <div> so they're inert on
    // click — no navigation, no jump-to-top, no href="#" in the URL bar.
    const tag = hasLink ? "a" : "div";
    const linkAttrs = hasLink ? ` href="${item.link}" target="_blank" rel="noopener"` : "";
    // Cards with no thumbnail yet just show the patterned gradient underneath
    // instead of a broken <img> — swap in item.img once you have a real asset.
    const hasImg = Boolean(item.img && item.img.trim());
    const imgTag = hasImg
      ? `<img src="${item.img}" alt="${item.title}" loading="lazy" onerror="this.style.display='none'">`
      : "";
    return `
    <${tag} class="work-card notch reveal"${linkAttrs}>
      <div class="work-visual" style="background:
        radial-gradient(circle at 30% 20%, rgba(255,255,255,0.10), transparent 60%),
        repeating-linear-gradient(${angle}deg, rgba(255,255,255,0.07) 0 2px, transparent 2px 22px),
        linear-gradient(160deg, #151515, #0a0a0a);">
        ${imgTag}
      </div>
      <div class="work-info">
        <span class="work-cat">${item.cat}</span>
        <h3>${item.title}</h3>
      </div>
    </${tag}>`;
  }).join("");
}
renderWork();

/* ---------------------------------------------------------------------
   3. SCROLL REVEAL
   --------------------------------------------------------------------- */

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        entry.target.style.setProperty("--i", i % 4);
        entry.target.classList.add("in-view");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* ---------------------------------------------------------------------
   4. CURSOR GLOW
   --------------------------------------------------------------------- */

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const glow = document.getElementById("cursorGlow");
let glowTarget = { x: -1000, y: -1000 };
let glowPos = { x: -1000, y: -1000 };

if (!prefersReducedMotion && window.matchMedia("(hover:hover)").matches) {
  window.addEventListener("mousemove", (e) => {
    glowTarget.x = e.clientX;
    glowTarget.y = e.clientY;
  });
  (function tickGlow() {
    glowPos.x += (glowTarget.x - glowPos.x) * 0.12;
    glowPos.y += (glowTarget.y - glowPos.y) * 0.12;
    glow.style.transform = `translate(${glowPos.x}px, ${glowPos.y}px)`;
    requestAnimationFrame(tickGlow);
  })();
}

/* ---------------------------------------------------------------------
   5. CARD TILT (subtle 3D hover for .tilt elements)
   --------------------------------------------------------------------- */

if (!prefersReducedMotion) {
  document.querySelectorAll(".tilt").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(600px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "perspective(600px) rotateX(0) rotateY(0)";
    });
  });
}

/* ---------------------------------------------------------------------
   6. CONTACT FORM — opens the visitor's email client with the
   message pre-filled. Swap this for a real backend / form service
   (e.g. Formspree) by replacing the submit handler below.
   --------------------------------------------------------------------- */

const contactForm = document.getElementById("contactForm");
contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = contactForm.name.value.trim();
  const email = contactForm.email.value.trim();
  const service = contactForm.service.value;
  const message = contactForm.message.value.trim();

  const subject = encodeURIComponent(`New project enquiry — ${service}`);
  const body = encodeURIComponent(
    `Name: ${name}\nEmail: ${email}\nInterested in: ${service}\n\n${message}`
  );
  window.location.href = `mailto:VEDHEM.business@gmail.com?subject=${subject}&body=${body}`;

  const note = document.getElementById("formNote");
  note.textContent = "Thanks - your email app should be opening now.";
});

/* ---------------------------------------------------------------------
   6b. COPY EMAIL BUTTON — copies the address to the clipboard and
   swaps the icon for a checkmark briefly to confirm it worked.
   --------------------------------------------------------------------- */

const copyEmailBtn = document.getElementById("copyEmailBtn");
if (copyEmailBtn) {
  let copyResetTimer = null;
  copyEmailBtn.addEventListener("click", async () => {
    const email = copyEmailBtn.dataset.email || "";
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch (err) {
      // Fallback for older/non-HTTPS contexts.
      const temp = document.createElement("textarea");
      temp.value = email;
      temp.style.position = "fixed";
      temp.style.opacity = "0";
      document.body.appendChild(temp);
      temp.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(temp);
    }

    copyEmailBtn.classList.add("copied");
    copyEmailBtn.setAttribute("aria-label", "Email copied");
    clearTimeout(copyResetTimer);
    copyResetTimer = setTimeout(() => {
      copyEmailBtn.classList.remove("copied");
      copyEmailBtn.setAttribute("aria-label", "Copy email address");
    }, 1800);
  });
}

/* ---------------------------------------------------------------------
   7. CLAPPERBOARD
   A CSS/DOM clapperboard with a hinged clapstick: it lifts on hover, claps
   shut when the pointer leaves, plays an
   open-and-clap on load / click / tap / Enter / Space, and tilts toward the
   cursor. Pure CSS transforms — no canvas, no WebGL, no extra library.
   --------------------------------------------------------------------- */

(function initClapper() {
  const clapper = document.getElementById("heroClapper");
  const heroModel = document.getElementById("heroModel");
  const rig = clapper && clapper.querySelector(".clapper-rig");
  if (!clapper || !rig) return;

  let hovering = false;
  let busy = false; // a full open -> clap cycle is running
  let idleTimer = null;
  const isOpen = () => clapper.classList.contains("is-open");

  // The stick snaps shut; on impact the board jolts and the seam flashes.
  function slap() {
    clapper.classList.remove("is-open");
    window.setTimeout(() => {
      clapper.classList.add("is-clapping");
      window.setTimeout(() => clapper.classList.remove("is-clapping"), 200);
    }, prefersReducedMotion ? 0 : 170);
  }

  // Lift the stick (if it isn't already up), then clap. Used for the intro,
  // click/tap, keyboard, and the idle loop; touch devices rely on it since
  // they have no hover.
  function clapCycle() {
    if (busy) return;
    busy = true;
    clearTimeout(idleTimer);
    const wasOpen = isOpen();
    clapper.classList.add("is-open");
    window.setTimeout(() => {
      slap();
      window.setTimeout(() => {
        busy = false;
        if (hovering) clapper.classList.add("is-open");
        else scheduleIdle();
      }, 500);
    }, wasOpen ? 0 : 450);
  }

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (prefersReducedMotion) return;
    idleTimer = window.setTimeout(clapCycle, 7000 + Math.random() * 4000);
  }

  if (!prefersReducedMotion) window.setTimeout(clapCycle, 900); // opening beat on load

  // Hover (mouse only): stick lifts while the pointer is over the board and
  // claps shut when it leaves.
  clapper.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    hovering = true;
    if (busy) return;
    clearTimeout(idleTimer);
    clapper.classList.add("is-open");
  });
  clapper.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    hovering = false;
    if (busy) return;
    if (isOpen()) slap();
    scheduleIdle();
  });

  clapper.addEventListener("click", clapCycle);
  clapper.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      clapCycle();
    }
  });

  // Gentle 3D tilt toward the cursor.
  if (!prefersReducedMotion && heroModel) {
    heroModel.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = clapper.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      rig.style.transform = `rotateX(${(ny * -6).toFixed(2)}deg) rotateY(${(nx * 8).toFixed(2)}deg)`;
    });
    heroModel.addEventListener("pointerleave", () => { rig.style.transform = ""; });
  }
})();

/* ---------------------------------------------------------------------
   8. TESTIMONIAL SLIDESHOW
   Auto-advances through the TESTIMONIALS array, pauses on hover or
   keyboard focus, and can be jumped to a specific slide via the dots.
   --------------------------------------------------------------------- */

(function initTestimonials() {
  const track1 = document.getElementById("marqueeTrack1");
  const track2 = document.getElementById("marqueeTrack2");
  if (!track1 || !track2 || !TESTIMONIALS.length) return;

  function initial(name) {
    return (name || "").trim().charAt(0).toUpperCase();
  }

  // duplicate=true renders an aria-hidden copy used only to make the strip
  // loop seamlessly — screen readers should only see each quote once.
  function cardHTML(t, duplicate) {
    return `
    <figure class="testimonial-card glass"${duplicate ? ' aria-hidden="true"' : ""}>
      <blockquote>${t.quote}</blockquote>
      <figcaption>
        <span class="testimonial-avatar" aria-hidden="true">${initial(t.name)}</span>
        <span class="testimonial-meta">
          <span class="testimonial-name">${t.name}</span>
          <span class="testimonial-role">${t.role}</span>
        </span>
      </figcaption>
    </figure>`;
  }

  function buildTrack(el, items) {
    // The list is rendered twice back to back; animating the strip exactly
    // -50% of its width then snapping to 0 is what makes the loop seamless.
    el.innerHTML =
      items.map((t) => cardHTML(t, false)).join("") +
      items.map((t) => cardHTML(t, true)).join("");
  }

  const split = Math.ceil(TESTIMONIALS.length / 2);
  buildTrack(track1, TESTIMONIALS.slice(0, split));
  buildTrack(track2, TESTIMONIALS.slice(split));
})();

/* ---------------------------------------------------------------------
   9. INTERACTIVE BACKGROUND GRID
   A sparse field of points fixed behind the page. Each point drifts on a
   slow sine cycle and eases toward the cursor when it's nearby — alive,
   but cheap: one canvas, a few hundred points, no per-point gradients or
   shadows, paused when the tab isn't visible and skipped entirely under
   prefers-reduced-motion (a single static frame is drawn instead).
   On phones (<= 720px) the same canvas draws dots in a travelling wave
   instead of the cursor-reactive grid.
   --------------------------------------------------------------------- */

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

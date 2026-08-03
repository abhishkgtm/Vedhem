/* ==========================================================================
   VEDHEM — script
   1. Content data (edit here)   2. Nav & footer basics
   3. Scroll reveal              4. Cursor glow
   5. Card tilt                  6. Contact form
   7. 3D interactive mark        8. Testimonial slideshow
   ========================================================================== */

/* ---------------------------------------------------------------------
   1. CONTENT DATA — edit these arrays to update real project
   thumbnails/titles/links, your real social links, and your real
   client testimonials. No other file needs to change when you do.
   --------------------------------------------------------------------- */

const WORK_ITEMS = [
  // "img" is a placeholder sample image — replace with your real thumbnail URL.
  // "link" is where the card goes when clicked — replace "#" with the real project URL. 
  { cat: "Youtube Thumbnail",           title: "agnit's thumbnail",                               img: "https://cdn.corenexis.com/f/LYw3ss6CXug.png", link: "https://cdn.corenexis.com/f/6bo6xBsWpg4.jpg" },
  { cat: "Video Editing",               title: "pridroid's gaming video",                         img: "https://cdn.corenexis.com/f/lM5S0Ag2Aj3.png", link: "https://youtu.be/8-gAK2pKu9I" },
  { cat: "Website Building",            title: "thetic.in",                                       img: "https://cdn.corenexis.com/f/jl5w3j0BbQn.jpg", link: "https://thetic.in/" },
  { cat: "Brand Kit",                   title: "SURGE's branding",                                img: "https://cdn.corenexis.com/f/TyNwvSdfRrE.png", link: "https://drive.google.com/file/d/1XV0GiYxzv_cHwPHeojGJ3M23DsdcJuIB/view?usp=sharing" },
  { cat: "Logo Design",                 title: "PIXORA",                                          img: "https://cdn.corenexis.com/f/CXk1SGmvF3F.png", link: "https://cdn.corenexis.com/f/2faPhXvah0B.png" },
  { cat: "Advertisement",               title: "LUMÉA",                                           img: "https://cdn.corenexis.com/f/hfILYN18tCG.png", link: "https://cdn.corenexis.com/f/Lib91hmrZ9G.png" },
  { cat: "Branding",                    title: "VIVE",                                            img: "https://cdn.corenexis.com/f/qzr4pADGz1P.png", link: "https://cdn.corenexis.com/f/8pBafP08tg6.png" },
  { cat: "Website Building",            title: "ALawKick.com",                                    img: "https://cdn.corenexis.com/f/gI2UhnvdIL6.png", link: "https://www.alawkick.com/" },
];  

// Sample placeholder quotes — swap in real client testimonials whenever you have them.
const TESTIMONIALS = [
  { quote: "vedhem took my channel from random uploads to an actual content calendar. Views doubled inside six weeks.", name: "PriDroid Gaming", role: "YouTube Creator" },
  { quote: "One team, one thread, zero back-and-forth between five different freelancers. Our launch page shipped in four days.", name: "Raghav Sharma", role: "Founder, VESTA" },
  { quote: "Every thumbnail and reel finally looks like it belongs to the same brand. That consistency alone was worth it.", name: "Suyansh Tanwar", role: "Lifestyle Influencer" },
  { quote: "Fast turnarounds without the usual back-and-forth. I sent a voice note and got a finished design the next day.", name: "Abhishek Gautam", role: "Entrepreneur" },
  { quote: "Very affordable services without compromising on quality.", name: "Diksha Jain", role: "Content Strategist" },
];

const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://instagram.com/vedhem_", icon: "instagram" },
  { name: "Telegram",  href: "https://t.me/vedhem", icon: "telegram" },
  { name: "LinkedIn",  href: "https://linkedin.com/company/vedhem", icon: "linkedin" },
  { name: "YouTube",   href: "https://youtube.com/@vedhem", icon: "youtube" },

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
  window.location.href = `mailto:vedhem.business@gmail.com?subject=${subject}&body=${body}`;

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
   7. 3D INTERACTIVE MARK
   Builds the Vedhem symbol as an extruded, matte-glass 3D object
   that idles slowly and tilts toward the cursor. Falls back to the
   static SVG mark (already in the page) if WebGL isn't available.
   --------------------------------------------------------------------- */

(function initDust() {
  const container = document.getElementById("heroModel");
  const canvas = document.getElementById("dustCanvas");
  if (!container || !canvas) return;

  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let w = 0, h = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = container.clientWidth;
    h = container.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  new ResizeObserver(resize).observe(container);

  const COUNT = 420;
  const motes = [];

  // Uniform random sampling within a disc (sqrt of a uniform random keeps
  // density even instead of bunching toward the center).
  function spawnInDisc(cx, cy, radius) {
    const r = radius * Math.sqrt(Math.random());
    const theta = Math.random() * Math.PI * 2;
    return { x: cx + Math.cos(theta) * r, y: cy + Math.sin(theta) * r };
  }

  function discRadius() {
    // Bigger than the 3D mark's own footprint (which tracks ~0.78 * height,
    // same logic the mark's container sizing uses), so the dust cloud
    // clearly reads as larger than the logo at every aspect ratio.
    return Math.min(w, h) * 0.58;
  }

  // Each mote has a fixed "home" slot within the disc, stored as a
  // normalized offset (unit disc) so it rescales cleanly if the container
  // resizes. It's free to be knocked away by the cursor, but a damped
  // spring constantly pulls it back — so the whole field snaps back into
  // its circular formation right after the pointer moves on, instead of
  // drifting back slowly.
  for (let i = 0; i < COUNT; i++) {
    const home = spawnInDisc(0, 0, 1);
    motes.push({
      x: w / 2 + home.x * discRadius(),
      y: h / 2 + home.y * discRadius(),
      homeNX: home.x,
      homeNY: home.y,
      vx: 0,
      vy: 0,
      phase: Math.random() * Math.PI * 2,
      freq: 0.6 + Math.random() * 0.8,
      r: 0.4 + Math.random() * 1.3,
      baseOpacity: 0.12 + Math.random() * 0.32,
    });
  }

  let pointer = null; // null when cursor isn't over the field
  container.addEventListener("mousemove", (e) => {
    const rect = container.getBoundingClientRect();
    pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });
  container.addEventListener("mouseleave", () => { pointer = null; });

  const SCATTER_RADIUS = 90;
  const SCATTER_FORCE = 1.6;
  const SPRING_K = 0.02;
  const DAMPING = 0.86;

  let running = true;
  new IntersectionObserver(
    (entries) => {
      running = entries[0].isIntersecting;
      if (running) requestAnimationFrame(loop);
    },
    { threshold: 0.05 }
  ).observe(container);

  let t = 0;

  function step() {
    ctx.clearRect(0, 0, w, h);
    t++;
    const cx = w / 2, cy = h / 2, R = discRadius();

    for (const m of motes) {
      // Home position breathes gently so the resting formation still
      // feels alive rather than frozen in place.
      const homeX = cx + m.homeNX * R;
      const homeY = cy + m.homeNY * R;
      const targetX = homeX + Math.sin(t * 0.012 * m.freq + m.phase) * 2;
      const targetY = homeY + Math.cos(t * 0.015 * m.freq + m.phase) * 2;

      m.vx = (m.vx + (targetX - m.x) * SPRING_K) * DAMPING;
      m.vy = (m.vy + (targetY - m.y) * SPRING_K) * DAMPING;

      // Cursor push: motes near the pointer get shoved away, like dust
      // disturbed by a passing hand. The spring above keeps pulling them
      // back the moment they're out of reach again.
      if (pointer) {
        const dx = m.x - pointer.x;
        const dy = m.y - pointer.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        if (dist < SCATTER_RADIUS) {
          const force = (1 - dist / SCATTER_RADIUS) * SCATTER_FORCE;
          m.vx += (dx / dist) * force;
          m.vy += (dy / dist) * force;
        }
      }

      m.x += m.vx;
      m.y += m.vy;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245,245,243,${m.baseOpacity})`;
      ctx.fill();
    }
  }

  if (reduceMotion) {
    // Draw a single static frame instead of animating.
    step();
    return;
  }

  function loop() {
    if (!running) return;
    step();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

(function initMark() {
  const container = document.getElementById("heroModel");
  const canvas = document.getElementById("markCanvas");
  const fallback = document.getElementById("markFallback");

  function showFallback() {
    canvas.style.display = "none";
    fallback.style.display = "block";
  }

  if (typeof THREE === "undefined") {
    showFallback();
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (err) {
    showFallback();
    return;
  }

  // Traced outline of the Vedhem mark, centred at the origin (two disjoint pieces).
  const LOGO_POINTS = [
    [[0.0477,0.5],[-0.2859,-0.4991],[0.0013,-0.5],[0.0038,-0.4596],[0.0193,-0.4071],[0.0426,-0.365],[0.0735,-0.3289],[0.1475,-0.279],[0.1965,-0.2644],[0.2541,-0.261],[0.3357,-0.2799],[0.3796,-0.3048],[0.4167,-0.3375],[0.4485,-0.3796],[0.4665,-0.4175],[0.4777,-0.4579],[0.4811,-0.5],[0.727,-0.5],[1.0598,0.5],[0.795,0.5],[0.7906,0.4561],[0.7768,0.4097],[0.7571,0.3719],[0.727,0.334],[0.6893,0.3022],[0.6471,0.279],[0.5689,0.261],[0.5155,0.2635],[0.4707,0.2756],[0.433,0.2936],[0.3934,0.3229],[0.3599,0.3598],[0.3332,0.4063],[0.3177,0.457],[0.3143,0.5]],
    [[-1.0598,0.5],[-0.7278,-0.4983],[-0.3788,-0.5],[-0.046,0.5],[-0.3126,0.5],[-0.3169,0.4553],[-0.3306,0.4097],[-0.3701,0.3452],[-0.4046,0.3126],[-0.4423,0.2876],[-0.4905,0.2687],[-0.5388,0.261],[-0.592,0.2635],[-0.6342,0.2747],[-0.6814,0.2979],[-0.7166,0.3255],[-0.752,0.3659],[-0.7734,0.4046],[-0.7889,0.4536],[-0.7931,0.5]]
  ];

  const shapes = LOGO_POINTS.map((pts) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();
    return shape;
  });

  const depth = 0.24;
  const geometry = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 5,
    curveSegments: 6,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xf3f3f1,
    metalness: 0.06,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
    reflectivity: 0.35,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.setScalar(0.001);

  const scene = new THREE.Scene();
  scene.add(mesh);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));

  const key = new THREE.DirectionalLight(0xffffff, 1.15);
  key.position.set(2.2, 3, 4);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xffffff, 0.55);
  rim.position.set(-3, -1.4, -2.6);
  scene.add(rim);

  const mouseLight = new THREE.PointLight(0xffffff, 0.6, 8);
  mouseLight.position.set(0, 0, 2.5);
  scene.add(mouseLight);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 4.3);

  function sizeToContainer() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  sizeToContainer();
  new ResizeObserver(sizeToContainer).observe(container);

  // Pointer tracking, relative to the model container.
  let targetTiltX = 0, targetTiltY = 0;
  let tiltX = 0, tiltY = 0;
  window.addEventListener("mousemove", (e) => {
    const r = container.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetTiltY = THREE.MathUtils.clamp(nx, -1.4, 1.4) * 0.5;
    targetTiltX = THREE.MathUtils.clamp(ny, -1.4, 1.4) * -0.35;
    mouseLight.position.x = nx * 2.2;
    mouseLight.position.y = -ny * 2.2;
  });

  let running = true;
  new IntersectionObserver(
    (entries) => {
      running = entries[0].isIntersecting;
      if (running) requestAnimationFrame(loop);
    },
    { threshold: 0.05 }
  ).observe(container);

  const start = performance.now();

  function loop(now) {
    if (!running) return;

    // entrance pop over the first ~900ms
    const t = Math.min(1, (now - start) / 900);
    const eased = 1 - Math.pow(1 - t, 3);
    mesh.scale.setScalar(0.001 + eased * 0.999);

    tiltX += (targetTiltX - tiltX) * 0.06;
    tiltY += (targetTiltY - tiltY) * 0.06;
    mesh.rotation.x = tiltX;
    mesh.rotation.z = tiltY * 0.4;

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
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

  buildTrack(track1, TESTIMONIALS);
  buildTrack(track2, [...TESTIMONIALS].reverse());
})();

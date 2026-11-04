/* ==========================================================================
   VEDHEM — script
   1. Content data (edit here)   2. Nav & footer basics
   3. Scroll reveal              4. Cursor glow
   5. Card tilt                  6. Contact form
   7. Clapperboard                8. Testimonial marquee
   9. Interactive background grid
   ========================================================================== */

/* ---------------------------------------------------------------------
   1. CONTENT DATA — social links and illustrative testimonials.
   --------------------------------------------------------------------- */

// Sample placeholder quotes — swap in real client testimonials whenever you have them.
const TESTIMONIALS = [
  {
    "quote": "The first thumbnail draft gave me a clear direction. The small text changes were easy to explain and track.",
    "name": "Aarav Mehta",
    "role": "creator · illustrative"
  },
  {
    "quote": "I wanted shorter edits without losing the explanation. The pacing in this example feels much closer to what I had in mind.",
    "name": "Ananya Iyer",
    "role": "educator · illustrative"
  },
  {
    "quote": "Having the captions and graphics planned together would make our weekly posts much easier to review.",
    "name": "Rohan Desai",
    "role": "business owner · illustrative"
  },
  {
    "quote": "The brief was straightforward: fewer effects, cleaner cuts and readable subtitles. This is the kind of finish I would look for.",
    "name": "Emily Carter",
    "role": "creator · illustrative"
  },
  {
    "quote": "I would rather see two considered options than ten rushed ones. A clear reason behind the design makes feedback simpler.",
    "name": "Kavya Nair",
    "role": "founder · illustrative"
  },
  {
    "quote": "For a small launch, keeping the page, graphics and video consistent matters more to me than adding extra effects.",
    "name": "Siddharth Rao",
    "role": "founder · illustrative"
  },
  {
    "quote": "A simple review process makes a difference when I am filming during the week. Clear notes help me send useful feedback.",
    "name": "Meera Kulkarni",
    "role": "educator · illustrative"
  },
  {
    "quote": "The strongest part of a creative handoff is knowing exactly what needs a decision and what is already finished.",
    "name": "Daniel Brooks",
    "role": "producer · illustrative"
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

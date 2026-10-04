// Dashboard shell: auth guard, sidebar (collapsible on desktop, drawer on mobile), hash routing,
// section files loaded on first visit (dash/<name>.js + dash/<name>.css) and the plans popup.
(() => {
  const sb = window.vedhemSb, app = document.querySelector('.dx');
  const leave = () => location.replace('login.html');
  if (!sb) { leave(); return; }

  const { $, $$ } = dx;
  const views = { overview: 'Overview', planner: 'Planner', map: 'Content map', ai: 'Vedhem AI', calendar: 'Calendar', analytics: 'Analytics', settings: 'Settings' };
  const hasCss = ['overview', 'planner', 'map', 'calendar', 'ai', 'analytics', 'settings']; // sections with their own stylesheet
  const cur = () => views[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';

  // Lazy loading: a section's files are fetched once, the first time it is opened
  const V = 3; // bump this whenever you change a file in dash/, so browsers don't keep serving an old cached copy
  const loaded = {};
  const add = (tag, props) => new Promise(r => { const e = Object.assign(document.createElement(tag), props); e.onload = e.onerror = r; document.head.appendChild(e); });
  const load = n => loaded[n] || (loaded[n] = Promise.all([hasCss.includes(n) && add('link', { rel: 'stylesheet', href: `dash/${n}.css?v=${V}` }), add('script', { src: `dash/${n}.js?v=${V}` })]));

  // Plans gateway (Vedhem AI is Pro only)
  const dlg = $('#dx-plan');
  $$('[data-plan]').forEach(b => b.addEventListener('click', () => dlg.showModal()));
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.hasAttribute('data-close')) dlg.close(); });

  // Sections: the old one fades out while the new one loads, then the swap happens in a single frame
  // (un-hide + draw together, so a section never shows up empty). CSS plays the entrance on un-hide.
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const title = $('#dx-title');
  let token = 0, shown = null; // shown = section currently on screen
  const route = async () => {
    const v = cur(), t = ++token;
    $$('.dx-nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const out = shown && shown !== v ? $('#v-' + shown) : null;
    if (out) out.classList.add('leaving');
    else if (shown) $('#v-' + shown).classList.remove('leaving'); // came back before the swap happened
    await Promise.all([load(v), out && wait(180)]);
    if (t !== token) return; // user moved on while loading
    if (shown !== v) {
      Object.keys(views).forEach(id => { const el = $('#v-' + id); el.classList.remove('leaving'); el.hidden = id !== v; });
      shown = v;
      title.textContent = views[v];
      title.classList.remove('sw'); void title.offsetWidth; title.classList.add('sw');
      document.title = views[v] + ' | Vedhem';
      scrollTo({ top: 0, behavior: 'instant' });
    }
    dx.views[v]?.draw();
    if (v === 'ai' && dx.plan === 'free' && !dlg.open) dlg.showModal();
  };
  addEventListener('hashchange', route);

  // Sidebar: collapse (desktop, remembered) and drawer (mobile)
  const root = document.documentElement, col = $('#dx-col'), burger = $('#dx-burger');
  const setMin = min => {
    min ? root.dataset.sb = 'min' : delete root.dataset.sb;
    col.setAttribute('aria-expanded', !min);
    col.setAttribute('aria-label', min ? 'Expand sidebar' : 'Collapse sidebar');
    col.title = col.getAttribute('aria-label');
    try { localStorage.setItem('vedhem-sb', min ? 'min' : ''); } catch (e) {}
  };
  setMin(root.dataset.sb === 'min');
  col.addEventListener('click', () => setMin(root.dataset.sb !== 'min'));

  const drawer = open => {
    app.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => drawer(!app.classList.contains('open')));
  $('#dx-scrim').addEventListener('click', () => drawer(false));
  $$('.dx-nav a').forEach(a => a.addEventListener('click', () => drawer(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') drawer(false); });
  addEventListener('resize', () => { if (innerWidth >= 860) drawer(false); }, { passive: true });

  // Session
  const show = session => {
    const u = session.user, meta = u.user_metadata || {};
    if (!meta.onboarded) { location.replace('onboarding.html'); return; } // new accounts go through onboarding first
    dx.plan = meta.plan || 'free'; // saved during onboarding (paid plans will update this later)
    dx.connections = meta.connections || {}; // YouTube channel picked in onboarding: { youtube: { handle, name, avatar, url, subscribers } }
    const full = (meta.name || meta.full_name || u.email.split('@')[0]).trim(); // Google supplies full_name
    $$('[data-name]').forEach(e => { e.textContent = e.closest('.dx-view') && e.tagName === 'SPAN' ? full.split(' ')[0] : full; });
    $$('[data-email]').forEach(e => { e.textContent = u.email; });
    $$('[data-av]').forEach(e => { e.textContent = full.charAt(0); });
    route().finally(() => { app.hidden = false; }); // reveal once the first section is ready (CSS fades it in)
  };
  sb.auth.getSession().then(({ data }) => data.session ? show(data.session) : leave());
  sb.auth.onAuthStateChange((_e, session) => { if (!session) leave(); }); // logged out in another tab

  $$('.js-out').forEach(b => b.addEventListener('click', async () => {
    try { await sb.auth.signOut(); } catch (x) {}
    location.href = 'index.html';
  }));
})();

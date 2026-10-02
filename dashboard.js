// Dashboard shell: auth guard, persistent sidebar (collapsible on desktop, drawer on mobile) and hash-based sections.
// Each section lives in its own file in /dashboard and registers itself in window.vedhemViews:
//   { id, title, html, init? }   (the sidebar link in dashboard.html must use href="#id" and data-v="id")
(() => {
  const sb = window.vedhemSb, app = document.querySelector('.dx');
  const leave = () => location.replace('login.html');
  if (!sb) { leave(); return; }

  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const list = window.vedhemViews || [];
  const views = {};
  list.forEach(v => { views[v.id] = v; });

  // Build every section from its file, then run its optional init()
  const mount = () => {
    const body = $('.dx-body');
    list.forEach(v => {
      const el = document.createElement('section');
      el.className = 'dx-view';
      el.id = 'v-' + v.id;
      el.setAttribute('aria-label', v.title);
      el.hidden = true;
      el.innerHTML = v.html;
      body.appendChild(el);
      if (v.init) v.init(el);
    });
  };

  // Sections
  const route = () => {
    const v = views[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';
    Object.keys(views).forEach(id => { $('#v-' + id).hidden = id !== v; });
    $$('.dx-nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#dx-title').textContent = views[v].title;
    document.title = views[v].title + ' | Vedhem';
    scrollTo(0, 0);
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
    const full = (meta.name || u.email.split('@')[0]).trim();
    mount();
    $$('[data-name]').forEach(e => { e.textContent = e.closest('.dx-view') && e.tagName === 'SPAN' ? full.split(' ')[0] : full; });
    $$('[data-email]').forEach(e => { e.textContent = u.email; });
    $$('[data-av]').forEach(e => { e.textContent = full.charAt(0); });
    route();
    app.hidden = false;
  };
  sb.auth.getSession().then(({ data }) => data.session ? show(data.session) : leave());
  sb.auth.onAuthStateChange((_e, session) => { if (!session) leave(); }); // logged out in another tab

  // Log out buttons (delegated, because sections are built after load)
  document.addEventListener('click', async e => {
    if (!e.target.closest('.js-out')) return;
    try { await sb.auth.signOut(); } catch (x) {}
    location.href = 'index.html';
  });
})();

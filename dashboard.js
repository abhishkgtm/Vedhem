// Dashboard: auth guard, persistent sidebar (collapsible on desktop, drawer on mobile) and hash-based sections.
(() => {
  const sb = window.vedhemSb, app = document.querySelector('.dx');
  const leave = () => location.replace('login.html');
  if (!sb) { leave(); return; }

  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const views = { overview: 'Overview', calendar: 'Calendar', analytics: 'Analytics', settings: 'Settings' };

  // Sample week for the Calendar section
  const week = [
    ['Mon', [['09:00', 'Behind the scenes: launch week', 'Instagram']]],
    ['Tue', [['12:30', '5 caption ideas that got replies', 'LinkedIn']]],
    ['Wed', []],
    ['Thu', [['15:00', 'Customer story: from 0 to 10K', 'YouTube'], ['18:45', 'Poll: what should we build next?', 'X']]],
    ['Fri', [['10:00', 'Reel: 5 hooks that work', 'Instagram']]],
    ['Sat', []],
    ['Sun', [['17:00', 'Weekly recap', 'LinkedIn']]]
  ];
  $('#dx-days').innerHTML = week.map(([d, posts]) =>
    `<section class="db-card dx-day"><h3>${d}</h3><ul class="rows">` +
    (posts.length ? posts.map(p => `<li><span>${p[1]}</span><em>${p[0]} · ${p[2]}</em></li>`).join('') : '<li class="none">Nothing scheduled.</li>') +
    '</ul></section>').join('');

  // Sections
  const route = () => {
    const v = views[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';
    Object.keys(views).forEach(id => { $('#v-' + id).hidden = id !== v; });
    $$('.dx-nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#dx-title').textContent = views[v];
    document.title = views[v] + ' | Vedhem';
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
    $$('[data-name]').forEach(e => { e.textContent = e.closest('.dx-view') && e.tagName === 'SPAN' ? full.split(' ')[0] : full; });
    $$('[data-email]').forEach(e => { e.textContent = u.email; });
    $$('[data-av]').forEach(e => { e.textContent = full.charAt(0); });
    route();
    app.hidden = false;
  };
  sb.auth.getSession().then(({ data }) => data.session ? show(data.session) : leave());
  sb.auth.onAuthStateChange((_e, session) => { if (!session) leave(); }); // logged out in another tab

  $$('.js-out').forEach(b => b.addEventListener('click', async () => {
    try { await sb.auth.signOut(); } catch (x) {}
    location.href = 'index.html';
  }));
})();

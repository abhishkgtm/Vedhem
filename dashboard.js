// Dashboard: auth guard, persistent sidebar (collapsible on desktop, drawer on mobile) and hash-based sections.
(() => {
  const sb = window.vedhemSb, app = document.querySelector('.dx');
  const leave = () => location.replace('login.html');
  if (!sb) { leave(); return; }

  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const views = { overview: 'Overview', planner: 'Planner', map: 'Content map', ai: 'Vedhem AI', calendar: 'Calendar', analytics: 'Analytics', settings: 'Settings' };

  // Sample data (planner and content map feed the calendar; real data replaces this later)
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const k = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : n;
  const plan = 'free'; // later: read from the user's subscription
  const now = new Date(), Y = now.getFullYear(), M = now.getMonth(), today = now.getDate();
  const dim = new Date(Y, M + 1, 0).getDate(), MN = now.toLocaleString('en', { month: 'short' });
  const D = n => Math.min(Math.max(n, 1), dim);
  const cols = ['Ideas', 'In progress', 'Scheduled'];
  const items = [
    { t: '5 hooks that work', ch: 'Instagram', d: D(today + 2), s: 2 },
    { t: 'Customer story: 0 to 10K', ch: 'LinkedIn', d: D(today + 4), s: 2 },
    { t: 'Behind the scenes: launch week', ch: 'YouTube', d: D(today + 4), s: 1 },
    { t: 'Weekly poll', ch: 'X', d: D(today + 7), s: 1 },
    { t: 'Studio tour reel', ch: 'Instagram', d: 0, s: 0 },
    { t: 'Answering your questions', ch: 'YouTube', d: 0, s: 0 }
  ];
  const posts = [
    { t: 'Reel: 5 hooks that work', ch: 'Instagram', d: D(today - 1), v: 18400, l: 1200, c: 96, h: 210 },
    { t: 'How I plan a month of content', ch: 'YouTube', d: D(today - 4), v: 9700, l: 640, c: 52, h: 20 },
    { t: 'Why consistency beats virality', ch: 'LinkedIn', d: D(today - 7), v: 6100, l: 380, c: 41, h: 140 },
    { t: 'Poll: what should we build next?', ch: 'X', d: D(today - 9), v: 3300, l: 150, c: 28, h: 290 }
  ];
  const stats = {
    ov: [['Followers', '3,904', '+212 this month'], ['Views', '112K', '+9.1% vs last month'], ['Posts published', '11', '3 scheduled'], ['Engagement', '6.8%', '+0.9 pts']],
    an: [['Impressions', '248K', '+9.1%'], ['Clicks', '2,940', '+4.7%'], ['Saves', '688', '+18%'], ['Shares', '341', '+6.2%']]
  };
  $$('[data-stats]').forEach(e => { e.innerHTML = stats[e.dataset.stats].map(([l, v, n]) => `<div class="db-card db-stat"><small>${l}</small><b>${v}</b><em>${n}</em></div>`).join(''); });
  $$('.db-bars').forEach(u => { u.innerHTML = [['Mon', 42], ['Tue', 58], ['Wed', 36], ['Thu', 71], ['Fri', 88], ['Sat', 64], ['Sun', 52]].map(([d, h]) => `<li${h > 80 ? ' class="top"' : ''} style="--h:${h}%"><i></i>${d}</li>`).join(''); });
  $('#an-ch').innerHTML = [['Instagram', 54], ['YouTube', 28], ['LinkedIn', 18]].map(([c, p]) => `<div><span>${c} <b>${p}%</b></span><i style="--w:${p}%"></i></div>`).join('');
  $('#an-sg').innerHTML = ['Your Reels get about 2x the reach of other formats. Plan one more per week.', 'Friday posts perform best. Move one scheduled post there.', 'Posts with a question in the first line get more comments.'].map(s => `<li>${s}</li>`).join('');
  $('#set-ch').innerHTML = ['YouTube', 'Instagram', 'LinkedIn', 'X'].map(c => `<li><span>${c}</span><button class="btn line sm" type="button">Connect</button></li>`).join('');
  const top = [...posts].sort((a, b) => b.v - a.v);
  $('#top-proj').innerHTML = `<h3>Top project this month</h3><p class="db-sub">Most viewed so far.</p><b class="big">${esc(top[0].t)}</b><p class="mt"><span><b>${k(top[0].v)}</b> views</span><span><b>${k(top[0].l)}</b> likes</span><span><b>${top[0].c}</b> comments</span></p>`;
  $('#an-top').innerHTML = top.slice(0, 3).map(p => `<li><span>${esc(p.t)}</span><em>${k(p.v)} views</em></li>`).join('');
  $('#tl').innerHTML = posts.map(p => `<li class="db-card"><i class="th" style="--h:${p.h}"></i><div><h3>${esc(p.t)}</h3><small>${p.ch} · ${MN} ${p.d}</small><p class="mt"><span><b>${k(p.v)}</b> views</span><span><b>${k(p.l)}</b> likes</span><span><b>${p.c}</b> comments</span></p></div></li>`).join('');
  $('#cal-h').textContent = now.toLocaleString('en', { month: 'long', year: 'numeric' });

  // Planner: move cards between columns, add ideas
  const drawPl = () => {
    $('#pl').innerHTML = cols.map((c, s) => `<section class="db-card pl-col"><h3>${c}<small>${items.filter(i => i.s === s).length}</small></h3>` + items.map((i, n) => i.s !== s ? '' :
      `<div class="pl-item"><b>${esc(i.t)}</b><em>${i.ch}${i.d ? ' · ' + MN + ' ' + i.d : ''}</em><span><button type="button" data-n="${n}" data-m="-1" aria-label="Move back"${s < 1 ? ' disabled' : ''}>‹</button><button type="button" data-n="${n}" data-m="1" aria-label="Move forward"${s > 1 ? ' disabled' : ''}>›</button></span></div>`).join('') + '</section>').join('');
  };
  $('#pl').addEventListener('click', e => {
    const b = e.target.closest('button[data-n]');
    if (!b) return;
    const i = items[b.dataset.n];
    i.s += +b.dataset.m;
    if (i.s === 2 && !i.d) i.d = D(today + 1);
    render();
  });
  $('#pl-add').addEventListener('submit', e => {
    e.preventDefault();
    items.push({ t: $('#pl-t').value.trim(), ch: $('#pl-c').value, d: 0, s: 0 });
    e.target.reset();
    render();
  });
  const drawUp = () => {
    $('#up').innerHTML = items.filter(i => i.s === 2).sort((a, b) => a.d - b.d).map(i => `<li><time>${MN} ${i.d}</time><span>${esc(i.t)}</span><em>${i.ch}</em></li>`).join('') || '<li class="none">Nothing scheduled yet.</li>';
  };

  // Calendar: planner (in progress + scheduled) and published posts on one month grid
  const drawCal = () => {
    const by = {}, add = (d, t) => (by[d] = by[d] || []).push(t);
    items.filter(i => i.d && i.s > 0).forEach(i => add(i.d, i.t));
    posts.forEach(p => add(p.d, p.t));
    let free = 0, busy = 0, h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<b>${d}</b>`).join('') + '<i></i>'.repeat((new Date(Y, M, 1).getDay() + 6) % 7);
    for (let d = 1; d <= dim; d++) {
      const n = (by[d] || []).length;
      if (d >= today) n > 1 ? busy++ : n || free++;
      h += `<div class="cd ${n > 1 ? 'busy' : n ? 'some' : 'free'}${d === today ? ' now' : ''}"><span>${d}</span>${(by[d] || []).map(t => `<em>${esc(t)}</em>`).join('')}</div>`;
    }
    $('#cal').innerHTML = h;
    $('#cal-sum').textContent = `${free} free days and ${busy} busy days left this month. Dark days are busy, light grey days are free.`;
  };
  const render = () => { drawPl(); drawUp(); drawCal(); };

  // Plans gateway (Vedhem AI is Pro only)
  const dlg = $('#dx-plan');
  $$('[data-plan]').forEach(b => b.addEventListener('click', () => dlg.showModal()));
  dlg.addEventListener('click', e => { if (e.target === dlg || e.target.hasAttribute('data-close')) dlg.close(); });
  $('#ai-lock').hidden = plan !== 'free';
  $('#ai-pro').hidden = plan === 'free';

  // Sections
  const route = () => {
    const v = views[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';
    Object.keys(views).forEach(id => { $('#v-' + id).hidden = id !== v; });
    $$('.dx-nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#dx-title').textContent = views[v];
    document.title = views[v] + ' | Vedhem';
    render();
    if (v === 'ai' && plan === 'free' && !dlg.open) dlg.showModal();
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

// Shared dashboard helpers and sample data. Each section file in dash/ registers itself on dx.views.
window.dx = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const k = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : n;
  const now = new Date(), Y = now.getFullYear(), M = now.getMonth(), today = now.getDate();
  const dim = new Date(Y, M + 1, 0).getDate(), MN = now.toLocaleString('en', { month: 'short' });
  const D = n => Math.min(Math.max(n, 1), dim);
  // Sample data: planner items and published posts feed Overview, Calendar and Analytics. Real data replaces this later.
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
  return {
    $, $$, esc, k, now, Y, M, today, dim, MN, D, items, posts,
    plan: 'free', // later: read from the user's subscription
    views: {},
    stats: (el, rows) => { el.innerHTML = rows.map(([l, v, n]) => `<div class="db-card db-stat"><small>${l}</small><b>${v}</b><em>${n}</em></div>`).join(''); },
    bars: ul => { ul.innerHTML = [['Mon', 42], ['Tue', 58], ['Wed', 36], ['Thu', 71], ['Fri', 88], ['Sat', 64], ['Sun', 52]].map(([d, h]) => `<li${h > 80 ? ' class="top"' : ''} style="--h:${h}%"><i></i>${d}</li>`).join(''); }
  };
})();

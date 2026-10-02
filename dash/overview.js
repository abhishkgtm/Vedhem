// Overview: headline numbers, weekly chart, top project, next scheduled posts.
(() => {
  const { $, esc, k, MN, items, posts } = dx;
  dx.views.overview = { draw() {
    dx.stats($('[data-stats=ov]'), [['Followers', '3,904', '+212 this month'], ['Views', '112K', '+9.1% vs last month'], ['Posts published', '11', '3 scheduled'], ['Engagement', '6.8%', '+0.9 pts']]);
    dx.bars($('#v-overview .db-bars'));
    const t = [...posts].sort((a, b) => b.v - a.v)[0];
    $('#top-proj').innerHTML = `<h3>Top project this month</h3><p class="db-sub">Most viewed so far.</p><b class="big">${esc(t.t)}</b><p class="mt"><span><b>${k(t.v)}</b> views</span><span><b>${k(t.l)}</b> likes</span><span><b>${t.c}</b> comments</span></p>`;
    $('#up').innerHTML = items.filter(i => i.s === 2).sort((a, b) => a.d - b.d).map(i => `<li><time>${MN} ${i.d}</time><span>${esc(i.t)}</span><em>${i.ch}</em></li>`).join('') || '<li class="none">Nothing scheduled yet.</li>';
  } };
})();

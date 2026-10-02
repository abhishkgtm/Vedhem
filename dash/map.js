// Content map: published posts as a timeline with thumbnail and numbers.
(() => {
  const { $, esc, k, MN, posts } = dx;
  dx.views.map = { draw() {
    $('#tl').innerHTML = posts.map(p => `<li class="db-card"><i class="th" style="--h:${p.h}"></i><div><h3>${esc(p.t)}</h3><small>${p.ch} · ${MN} ${p.d}</small><p class="mt"><span><b>${k(p.v)}</b> views</span><span><b>${k(p.l)}</b> likes</span><span><b>${p.c}</b> comments</span></p></div></li>`).join('');
  } };
})();

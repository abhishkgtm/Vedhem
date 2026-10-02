// Analytics: numbers, chart, channels, top posts, free AI suggestions.
(() => {
  const { $, esc, k, posts } = dx;
  dx.views.analytics = { draw() {
    dx.stats($('[data-stats=an]'), [['Impressions', '248K', '+9.1%'], ['Clicks', '2,940', '+4.7%'], ['Saves', '688', '+18%'], ['Shares', '341', '+6.2%']]);
    dx.bars($('#v-analytics .db-bars'));
    $('#an-ch').innerHTML = [['Instagram', 54], ['YouTube', 28], ['LinkedIn', 18]].map(([c, p]) => `<div><span>${c} <b>${p}%</b></span><i style="--w:${p}%"></i></div>`).join('');
    $('#an-top').innerHTML = [...posts].sort((a, b) => b.v - a.v).slice(0, 3).map(p => `<li><span>${esc(p.t)}</span><em>${k(p.v)} views</em></li>`).join('');
    $('#an-sg').innerHTML = ['Your Reels get about 2x the reach of other formats. Plan one more per week.', 'Friday posts perform best. Move one scheduled post there.', 'Posts with a question in the first line get more comments.'].map(s => `<li>${s}</li>`).join('');
  } };
})();

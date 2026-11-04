(() => {
  dx.views.analytics = {    
draw() {
      const { $, esc, k } = dx, posts = dx.posts, live = dx.live;
      $('#analytics-notice').innerHTML = dx.liveError ? `<p class="data-error">${esc(dx.liveError)} ${live ? 'Showing the previous snapshot.' : ''}</p>` : !live ? '<p class="connect-prompt">No channel statistics yet. <a href="#settings">Link your YouTube channel</a>, then refresh.</p>' : '';
      const valid = v => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0;
      const sum = key => {
        const values = posts.map(p => p[key]).filter(valid).map(Number);
        return values.length ? values.reduce((a, b) => a + b, 0) : null;
      };
      const views = sum('v'), likes = sum('l'), comments = sum('c'), ratePosts = posts.filter(p => valid(p.v) && valid(p.l) && valid(p.c)), rateViews = ratePosts.reduce((n, p) => n + Number(p.v), 0), rate = rateViews > 0 ? ratePosts.reduce((n, p) => n + Number(p.l) + Number(p.c), 0) / rateViews * 100 : null;
      dx.stats($('[data-stats=an]'), [['Recent upload views', k(views), posts.length + ' uploads · cumulative'], ['Public likes', k(likes), 'Available counts only'], ['Public comments', k(comments), 'Available counts only'], ['Interactions / view', rate == null ? '—' : rate.toFixed(2) + '%', ratePosts.length + ' uploads with all three counts']]);
      const exact = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
      const ranked = [...posts].filter(p => valid(p.v)).sort((a, b) => Number(b.v) - Number(a.v)), max = Math.max(1, ...ranked.map(p => Number(p.v)));
      $('#an-ch').innerHTML = ranked.slice(0, 5).map(p => `<div><span><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.t)}</a><b>${exact.format(Number(p.v))} views</b></span><i style="--w:${p.v / max * 100}%"></i></div>`).join('') || '<p class="db-sub">No upload performance available yet.</p>';
      $('#an-top').innerHTML = ranked.map((p, n) => `<li data-video-id="${esc(p.id)}"><span class="upload-rank">${n + 1}</span><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${p.thumbnail ? `<img src="${esc(p.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span>${esc(p.t)}</span></a><strong data-video-views="${esc(p.v)}"><span class="upload-view-count">${exact.format(Number(p.v))}</span><span class="upload-view-label">views</span></strong></li>`).join('') || '<li class="none">Your recent uploads will appear here.</li>';
      const pct = n => n == null ? '—' : n.toFixed(2) + '%';
      const ratio = (p, key) => valid(p.v) && Number(p.v) > 0 && valid(p[key]) ? Number(p[key]) / Number(p.v) * 100 : null;
      const bars = (rows, unit) => {
        const ceiling = Math.max(1, ...rows.map(r => r.value));
        return rows.map(r => `<div class="an-bar"><div><span>${esc(r.title)}</span><b>${esc(unit === '%' ? pct(r.value) : exact.format(r.value))}</b></div><meter class="sr-only" min="0" max="${ceiling}" value="${r.value}" aria-label="${esc(r.title)}: ${esc(unit === '%' ? pct(r.value) : exact.format(r.value))}"></meter><i aria-hidden="true" style="--w:${r.value / ceiling * 100}%"></i></div>`).join('') || '<p class="db-sub">No comparable counts available.</p>';
      };
      const viewRows = ranked.map(p => ({ title: p.t, value: views > 0 ? Number(p.v) / views * 100 : 0 }));
      const interactionRows = ratePosts.filter(p => Number(p.v) > 0).map(p => ({ title: p.t, value: (Number(p.l) + Number(p.c)) / Number(p.v) * 100 })).sort((a, b) => b.value - a.value);
      const counts = ranked.map(p => Number(p.v)).sort((a, b) => a - b), mid = Math.floor(counts.length / 2);
      const median = counts.length ? (counts.length % 2 ? counts[mid] : (counts[mid - 1] + counts[mid]) / 2) : null;
      const detail = ranked.map(p => `<tr><th scope="row">${esc(p.t)}</th><td>${exact.format(Number(p.v))}</td><td>${views > 0 ? pct(Number(p.v) / views * 100) : '—'}</td><td>${valid(p.l) ? exact.format(Number(p.l)) : '—'}</td><td>${pct(ratio(p, 'l'))}</td><td>${valid(p.c) ? exact.format(Number(p.c)) : '—'}</td><td>${pct(ratio(p, 'c'))}</td></tr>`).join('');
      $('#an-details').innerHTML = `<div class="db-grid db-stats" id="an-summary"></div><div class="db-grid db-main"><section class="db-card"><h3>Share of recent upload views</h3><p class="db-sub">Each upload’s share of ${exact.format(views ?? 0)} available cumulative views. Bar lengths compare uploads; labels show the share. Zero total views has no defined percentage.</p>${views > 0 ? bars(viewRows.slice(0, 10), '%') : '<p class="db-sub">No view shares available yet.</p>'}</section><section class="db-card"><h3>Interactions per 100 views</h3><p class="db-sub">(Likes + comments) ÷ views × 100. Top 10 uploads with all counts available and positive views. These are interactions, not unique people; rates may exceed 100%.</p>${bars(interactionRows.slice(0, 10), '%')}</section></div><section class="db-card db-main"><h3>Upload breakdown</h3><p class="db-sub">Latest public uploads with known views. Like and comment rates use that upload’s own views. — means unavailable or a zero denominator; zero counts remain zero. Different upload ages affect comparisons.</p><div class="an-table-wrap" role="region" aria-label="Upload statistics" tabindex="0"><table class="an-table"><caption>Available cumulative public counts and percentages</caption><thead><tr><th scope="col">Upload</th><th scope="col">Views</th><th scope="col">View share</th><th scope="col">Likes</th><th scope="col">Like rate</th><th scope="col">Comments</th><th scope="col">Comment rate</th></tr></thead><tbody>${detail || '<tr><td colspan="7">No upload statistics available.</td></tr>'}</tbody></table></div></section>`;
      dx.stats($('#an-summary'), [['Average upload views', counts.length ? k(views / counts.length) : '—', counts.length + ' uploads with known views'], ['Median upload views', k(median), 'Middle value; less affected by outliers'], ['Top upload view share', views > 0 ? pct(Number(ranked[0].v) / views * 100) : '—', 'Share of available recent upload views'], ['Top 5 upload view share', views > 0 ? pct(ranked.slice(0, 5).reduce((total, p) => total + Number(p.v), 0) / views * 100) : '—', 'Top ' + Math.min(5, ranked.length) + ' of ' + ranked.length + ' uploads with known views']]);
      const suggestions = [];
      if (ranked.length) {
        suggestions.push('“' + ranked[0].t + '” leads your recent uploads with ' + k(ranked[0].v) + ' cumulative views. Consider a follow-up on the same topic.');
      }
      if (posts.length && views != null) suggestions.push('Your ' + posts.length + ' recent uploads average ' + k(Math.round(views / posts.filter(p => p.v != null).length)) + ' cumulative views each. Older uploads have had more time to reach people.');
      if (posts.some(p => p.l == null || p.c == null)) suggestions.push('Some public counts are unavailable. Totals include available counts only.');
      if (live?.hasMore) suggestions.push('This view covers your latest 25 public uploads, not your complete channel history.');
      if (!dx.items.some(i => i.s === 'scheduled')) suggestions.push('You have no scheduled posts. Give your next idea a date to build a consistent plan.');
      $('#an-sg').innerHTML = suggestions.map(t => `<li>${esc(t)}</li>`).join('') || '<li>Connect a channel to get observations based on your own uploads.</li>';
    }  
};
})();

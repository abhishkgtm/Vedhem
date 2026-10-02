// Dashboard section: Analytics
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'analytics',
  title: 'Analytics',
  html: `
    <h2>Analytics</h2>
    <p class="db-sub">Sample numbers for the last 7 days.</p>
    <div class="db-grid db-stats">
      <div class="db-card db-stat"><small>Impressions</small><b>112K</b><em>+9.1%</em></div>
      <div class="db-card db-stat"><small>Clicks</small><b>2,940</b><em>+4.7%</em></div>
      <div class="db-card db-stat"><small>Saves</small><b>688</b><em>+18%</em></div>
      <div class="db-card db-stat"><small>Shares</small><b>341</b><em>+6.2%</em></div>
    </div>
    <div class="db-grid db-main">
      <section class="db-card" aria-labelledby="ch">
        <h3 id="ch">Reach by channel</h3>
        <p class="db-sub">Where your audience finds you.</p>
        <div class="dx-meter">
          <div><span>Instagram <b>54%</b></span><i style="--w:54%"></i></div>
          <div><span>YouTube <b>28%</b></span><i style="--w:28%"></i></div>
          <div><span>LinkedIn <b>18%</b></span><i style="--w:18%"></i></div>
        </div>
      </section>
      <section class="db-card" aria-labelledby="tp">
        <h3 id="tp">Top posts</h3>
        <p class="db-sub">Best performers this week.</p>
        <ul class="rows">
          <li><span>Carousel: 5 hooks</span><em>2.1x avg. reach</em></li>
          <li><span>Reel: behind the scenes</span><em>1.7x avg. reach</em></li>
          <li><span>Customer story: 0 to 10K</span><em>1.4x avg. reach</em></li>
        </ul>
      </section>
    </div>`
});

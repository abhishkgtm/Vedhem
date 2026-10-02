// Dashboard section: Overview
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'overview',
  title: 'Overview',
  html: `
    <h2>Welcome, <span data-name>there</span></h2>
    <p class="db-sub">Here is your week at a glance. The numbers below are sample data until your channels are connected.</p>
    <div class="db-grid db-stats">
      <div class="db-card db-stat"><small>Reach</small><b>48.2K</b><em>+12.4% vs last week</em></div>
      <div class="db-card db-stat"><small>Engagement</small><b>6.8%</b><em>+0.9 pts</em></div>
      <div class="db-card db-stat"><small>Scheduled posts</small><b>14</b><em>3 need review</em></div>
      <div class="db-card db-stat"><small>Followers</small><b>3,904</b><em>+212 this week</em></div>
    </div>
    <div class="db-grid db-main">
      <section class="db-card" aria-labelledby="perf">
        <h3 id="perf">Reach this week</h3>
        <p class="db-sub">Friday was your strongest day.</p>
        <ul class="db-bars" aria-label="Reach by day, Monday to Sunday">
          <li style="--h:42%"><i></i>Mon</li><li style="--h:58%"><i></i>Tue</li><li style="--h:36%"><i></i>Wed</li><li style="--h:71%"><i></i>Thu</li><li class="top" style="--h:88%"><i></i>Fri</li><li style="--h:64%"><i></i>Sat</li><li style="--h:52%"><i></i>Sun</li>
        </ul>
      </section>
      <section class="db-card" aria-labelledby="up">
        <h3 id="up">Up next</h3>
        <p class="db-sub">Your next scheduled posts.</p>
        <ul class="rows">
          <li><time>09:00</time><span>Behind the scenes: launch week</span><em>Instagram</em></li>
          <li><time>12:30</time><span>5 caption ideas that got replies</span><em>LinkedIn</em></li>
          <li><time>15:00</time><span>Customer story: from 0 to 10K</span><em>YouTube</em></li>
          <li><time>18:45</time><span>Poll: what should we build next?</span><em>X</em></li>
        </ul>
      </section>
    </div>`
});

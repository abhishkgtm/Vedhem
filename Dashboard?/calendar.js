// Dashboard section: Calendar (sample week)
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'calendar',
  title: 'Calendar',
  html: `
    <h2>This week</h2>
    <p class="db-sub">Sample schedule across your channels.</p>
    <div class="dx-days" id="dx-days"></div>`,
  init() {
    const week = [
      ['Mon', [['09:00', 'Behind the scenes: launch week', 'Instagram']]],
      ['Tue', [['12:30', '5 caption ideas that got replies', 'LinkedIn']]],
      ['Wed', []],
      ['Thu', [['15:00', 'Customer story: from 0 to 10K', 'YouTube'], ['18:45', 'Poll: what should we build next?', 'X']]],
      ['Fri', [['10:00', 'Reel: 5 hooks that work', 'Instagram']]],
      ['Sat', []],
      ['Sun', [['17:00', 'Weekly recap', 'LinkedIn']]]
    ];
    document.querySelector('#dx-days').innerHTML = week.map(([d, posts]) =>
      `<section class="db-card dx-day"><h3>${d}</h3><ul class="rows">` +
      (posts.length ? posts.map(p => `<li><span>${p[1]}</span><em>${p[0]} · ${p[2]}</em></li>`).join('') : '<li class="none">Nothing scheduled.</li>') +
      '</ul></section>').join('');
  }
});

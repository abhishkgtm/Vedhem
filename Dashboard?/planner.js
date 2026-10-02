// Dashboard section: Planner (sample content pipeline; replace with real data later)
(window.vedhemViews = window.vedhemViews || []).push({
  id: 'planner',
  title: 'Planner',
  html: `
    <h2>Content planner</h2>
    <p class="db-sub">Move ideas from draft to published. Sample items until your workspace is connected.</p>
    <div class="dx-cols" id="pl-cols"></div>`,
  init() {
    const cols = [
      ['Ideas', 'Things worth making', [['Founder Q&A reel', 'Instagram'], ['Pricing explainer thread', 'X']]],
      ['In progress', 'Being written or edited', [['Customer story: 0 to 10K', 'YouTube'], ['Carousel: 5 hooks', 'LinkedIn']]],
      ['Ready', 'Waiting to be scheduled', [['Weekly recap', 'LinkedIn']]]
    ];
    document.querySelector('#pl-cols').innerHTML = cols.map(([t, sub, items]) =>
      `<section class="db-card"><h3>${t}</h3><p class="db-sub">${sub}</p><ul class="rows">` +
      items.map(i => `<li><span>${i[0]}</span><em>${i[1]}</em></li>`).join('') +
      '</ul></section>').join('');
  }
});

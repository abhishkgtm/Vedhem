// Calendar: planner (in progress + scheduled) and published posts on one month grid.
(() => {
  const { $, esc, now, Y, M, today, dim, items, posts } = dx;
  dx.views.calendar = { draw() {
    const by = {}, add = (d, t) => (by[d] = by[d] || []).push(t);
    items.filter(i => i.d && i.s > 0).forEach(i => add(i.d, i.t));
    posts.forEach(p => add(p.d, p.t));
    let free = 0, busy = 0, h = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<b>${d}</b>`).join('') + '<i></i>'.repeat((new Date(Y, M, 1).getDay() + 6) % 7);
    for (let d = 1; d <= dim; d++) {
      const n = (by[d] || []).length;
      if (d >= today) n > 1 ? busy++ : n || free++;
      h += `<div class="cd ${n > 1 ? 'busy' : n ? 'some' : 'free'}${d === today ? ' now' : ''}"><span>${d}</span>${(by[d] || []).map(t => `<em>${esc(t)}</em>`).join('')}</div>`;
    }
    $('#cal-h').textContent = now.toLocaleString('en', { month: 'long', year: 'numeric' });
    $('#cal').innerHTML = h;
    $('#cal-sum').textContent = `${free} free days and ${busy} busy days left this month. Dark days are busy, light grey days are free.`;
  } };
})();

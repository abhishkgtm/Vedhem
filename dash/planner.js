// Planner: ideas -> in progress -> scheduled. Move cards with the arrows, add new ideas.
(() => {
  const { $, esc, MN, D, today, items } = dx;
  const cols = ['Ideas', 'In progress', 'Scheduled'];
  const draw = () => {
    $('#pl').innerHTML = cols.map((c, s) => `<section class="db-card pl-col"><h3>${c}<small>${items.filter(i => i.s === s).length}</small></h3>` + items.map((i, n) => i.s !== s ? '' :
      `<div class="pl-item"><b>${esc(i.t)}</b><em>${i.ch}${i.d ? ' · ' + MN + ' ' + i.d : ''}</em><span><button type="button" data-n="${n}" data-m="-1" aria-label="Move back"${s < 1 ? ' disabled' : ''}>‹</button><button type="button" data-n="${n}" data-m="1" aria-label="Move forward"${s > 1 ? ' disabled' : ''}>›</button></span></div>`).join('') + '</section>').join('');
  };
  $('#pl').addEventListener('click', e => {
    const b = e.target.closest('button[data-n]');
    if (!b) return;
    const i = items[b.dataset.n];
    i.s += +b.dataset.m;
    if (i.s === 2 && !i.d) i.d = D(today + 1);
    draw();
  });
  $('#pl-add').addEventListener('submit', e => {
    e.preventDefault();
    items.push({ t: $('#pl-t').value.trim(), ch: $('#pl-c').value, d: 0, s: 0 });
    e.target.reset();
    draw();
  });
  dx.views.planner = { draw };
})();

// VEDHEM shared script

// Mobile menu
const header = document.querySelector('header');
const burger = document.querySelector('.burger');
if (burger) {
  burger.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.links a').forEach(a =>
    a.addEventListener('click', () => {header.classList.remove('open');burger.setAttribute('aria-expanded','false');})
  );
}

// Hero planner card: filter sample posts by channel
const tabs = document.querySelectorAll('.tabs button');
const rows = document.querySelectorAll('.rows li');
const count = document.getElementById('count');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === tab));
    let shown = 0;
    rows.forEach(row => {
      const match = tab.dataset.ch === 'all' || row.dataset.ch === tab.dataset.ch;
      row.hidden = !match;
      if (match) shown++;
    });
    if (count) count.textContent = shown;
  });
});

addEventListener('keydown',e=>{if(e.key==='Escape'&&burger){header.classList.remove('open');burger.setAttribute('aria-expanded','false');}});

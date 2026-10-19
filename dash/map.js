(() => {
  const {$,esc,k,date}=dx;
  const draw=()=>{
    const q=$('#map-search').value.toLowerCase();
    const rows=[...dx.posts,...dx.items.filter(i=>i.s==='published').map(i=>({...i,manual:true}))].filter(p=>p.t.toLowerCase().includes(q)).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    $('#tl').innerHTML=rows.map(p=>`<li class="db-card">${p.thumbnail?`<img class="th" src="${esc(p.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:'<div class="th content-placeholder" aria-hidden="true">→</div>'}<div><h3>${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.t)} →</a>`:esc(p.t)}</h3><small>${p.manual?'Saved post':'YouTube'} · ${date(p.date)}${p.manual?' · marked published by you':''}</small>${p.manual?`<p class="db-note">${esc(p.notes||'No notes added.')}</p>`:`<p class="mt"><span><b>${k(p.v)}</b> views</span><span><b>${k(p.l)}</b> likes</span><span><b>${k(p.c)}</b> comments</span></p>`}</div></li>`).join('')||`<li class="db-card empty-state"><h3>${q?'No matching content':'Your library starts here'}</h3><p>${q?'Try another search.':'Link a YouTube channel or mark a planner post as published.'}</p><a class="btn line sm" href="#settings">Manage channel</a></li>`;
  };
  $('#map-search').addEventListener('input',draw);dx.views.map={draw};
})();

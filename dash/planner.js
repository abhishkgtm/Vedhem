(() => {
  const {$,esc,date}=dx, states=[['idea','Ideas'],['draft','In progress'],['scheduled','Scheduled'],['published','Published']];
  dx.editPost=id=>{
    const item=dx.items.find(i=>i.id===id);if(!item)return;
    $('#post-id').value=item.id;$('#post-title').value=item.t;$('#post-channel').value=item.ch;$('#post-state').value=item.s;$('#post-date').value=item.date;$('#post-notes').value=item.notes;
    $('#post-error').textContent='';$('#post-editor').showModal();$('#post-title').focus();
  };
  const draw=()=>{
    const q=$('#pl-search').value.toLowerCase(),ch=$('#pl-filter').value;
    const filtered=dx.items.filter(i=>(!ch||ch===i.ch)&&(i.t+' '+i.notes).toLowerCase().includes(q));
    $('#pl').innerHTML=states.map(([s,label])=>{
      const items=filtered.filter(i=>i.s===s);
      return `<section class="db-card pl-col"><h3>${label}<small>${items.length}</small></h3>${items.length?items.map(i=>`<button class="pl-item" data-edit="${esc(i.id)}" type="button"><b>${esc(i.t)}</b><em>${esc(i.ch)} · ${date(i.date)}</em>${i.notes?`<p>${esc(i.notes.slice(0,100))}</p>`:''}<span>Edit post →</span></button>`).join(''):'<p class="column-empty">No posts here yet.</p>'}</section>`;
    }).join('');
  };
  $('#pl').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)dx.editPost(b.dataset.edit);});
  $('#pl-search').addEventListener('input',draw);$('#pl-filter').addEventListener('change',draw);
  $('#pl-add').addEventListener('submit',async e=>{
    e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
    try{await dx.saveItem({t:$('#pl-t').value,ch:$('#pl-c').value,s:'idea',date:'',notes:''});e.target.reset();$('#pl-t').focus();}
    catch(err){dx.notice(err.message,true);}finally{b.disabled=false;}
  });
  $('#editor-close').addEventListener('click',()=>$('#post-editor').close());
  $('#post-form').addEventListener('submit',async e=>{
    e.preventDefault();const b=e.target.querySelector('[type=submit]');b.disabled=true;
    try{await dx.saveItem({id:$('#post-id').value,t:$('#post-title').value,ch:$('#post-channel').value,s:$('#post-state').value,date:$('#post-date').value,notes:$('#post-notes').value});$('#post-editor').close();}
    catch(err){$('#post-error').textContent=err.message;}finally{b.disabled=false;}
  });
  $('#post-delete').addEventListener('click',async()=>{
    if(!confirm('Delete this planned post?'))return;
    await dx.removeItem($('#post-id').value);$('#post-editor').close();
  });
  dx.views.planner={draw};
})();

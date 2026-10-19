// The same workspace drives board, list, calendar and overview. Old posts need no migration.
(() => {
  const {$,esc,date,day}=dx;
  const states=[['idea','Ideas'],['draft','In progress'],['scheduled','Scheduled'],['published','Published']];
  let view=matchMedia('(max-width:640px)').matches?'list':'board', tasks=[], baseline='', original='', deleted=null, dragging='';
  const endOfWeek=()=>{const d=new Date();d.setDate(d.getDate()+6);return day(d);};
  const overdue=i=>i.s!=='published'&&i.date&&i.date<day();
  const thisWeek=i=>i.s!=='published'&&i.date>=day()&&i.date<=endOfWeek();
  const readTasks=()=>[...$('#post-tasks').children].map(row=>({text:row.querySelector('[data-task-text]').value,done:row.querySelector('[type=checkbox]').checked}));
  const values=()=>({id:$('#post-id').value,t:$('#post-title').value,ch:$('#post-channel').value,s:$('#post-state').value,date:$('#post-date').value,time:$('#post-time').value,format:$('#post-format').value,priority:$('#post-priority').value,notes:$('#post-notes').value,url:$('#post-url').value,tasks:readTasks()});
  const dirty=()=>JSON.stringify(values())!==baseline;
  const drawTasks=()=>{
    $('#post-tasks').innerHTML=tasks.map((task,n)=>`<div class="task-row"><input type="checkbox" aria-label="Complete task ${n+1}" ${task.done?'checked':''}><input data-task-text aria-label="Task ${n+1}" maxlength="120" placeholder="What needs to happen?" value="${esc(task.text)}"><button type="button" data-task-remove="${n}" aria-label="Remove task ${n+1}">×</button></div>`).join('');
    $('#post-task-add').disabled=tasks.length>=8;$('#post-task-template').disabled=tasks.length>=8;
    $('#post-task-count').textContent=tasks.length?tasks.filter(t=>t.done).length+'/'+tasks.length:'';
  };
  const dateHint=()=>{
    const stamp=$('#post-date').value,status=$('#post-state').value;
    $('#post-date-hint').textContent=stamp&&stamp<day()&&status!=='published'?'This date has passed. Choose a new date or mark the post as published.':status==='published'?'Marked published by you. This does not publish to your platform.':'A date is required for scheduled posts. Dates are planning reminders.';
  };
  const openEditor=(item={},overrides={})=>{
    if($('#post-editor').open)return;
    const next={...item,...overrides};original=item.id?JSON.stringify(item):'';
    $('#post-id').value=next.id||'';$('#post-title').value=next.t||'';$('#post-channel').value=next.ch||$('#pl-c').value;
    $('#post-state').value=next.s||'idea';$('#post-date').value=next.date||'';$('#post-notes').value=next.notes||'';
    $('#post-time').value=next.time||'';$('#post-format').value=next.format||'Video';$('#post-priority').value=next.priority||'normal';$('#post-url').value=next.url||'';
    tasks=structuredClone(next.tasks||[]);drawTasks();dateHint();$('#post-error').textContent='';
    $('#editor-title').textContent=item.id?'Shape your post':'Create a post';$('#post-delete').hidden=!item.id;$('#post-duplicate').hidden=!item.id;
    baseline=JSON.stringify(values());$('#post-editor').showModal();$('#post-title').focus();
  };
  dx.editPost=id=>{const item=dx.items.find(i=>i.id===id);if(item)openEditor(item);};
  dx.newPost=options=>openEditor({},options);
  const close=()=>{if(!dirty()||confirm('Discard unsaved changes to this post?'))$('#post-editor').close();};
  const filtered=()=>{
    const q=$('#pl-search').value.trim().toLowerCase(),ch=$('#pl-filter').value,status=$('#pl-status').value,when=$('#pl-when').value,priority=$('#pl-priority').value;
    const items=dx.items.filter(i=>(!ch||ch===i.ch)&&(!status||i.s===status)&&(!priority||i.priority===priority)&&(!when||(when==='week'?thisWeek(i):when==='overdue'?overdue(i):!i.date))&&(!q||[i.t,i.notes,...(i.tasks||[]).map(t=>t.text)].join(' ').toLowerCase().includes(q)));
    const sort=$('#pl-sort').value;
    return items.sort((a,b)=>sort==='title'?a.t.localeCompare(b.t):sort==='updated'?(b.updatedAt||'').localeCompare(a.updatedAt||''):sort==='priority'?(Number(b.priority==='high')-Number(a.priority==='high')||(a.date||'9999').localeCompare(b.date||'9999')):(a.date||'9999').localeCompare(b.date||'9999')||(b.updatedAt||'').localeCompare(a.updatedAt||''));
  };
  const card=i=>{
    const checklist=i.tasks||[],done=checklist.filter(t=>t.done).length;
    return `<article class="pl-item" data-id="${esc(i.id)}" draggable="${view==='board'}"><button class="pl-open" type="button" data-edit="${esc(i.id)}"><span class="pl-card-meta"><span>${esc(i.ch)} <span aria-hidden="true">·</span> ${esc(i.format||'Video')}</span>${i.priority==='high'?'<span class="priority-tag">High priority</span>':''}</span><b>${esc(i.t)}</b>${i.notes?`<p>${esc(i.notes.slice(0,110))}</p>`:''}<span class="pl-card-details"><time class="${overdue(i)?'is-overdue':''}" ${i.date?`datetime="${esc(i.date)}"`:''}>${overdue(i)?'Overdue · ':''}${i.date?date(i.date):'No date yet'}${i.time?' · '+esc(i.time):''}</time>${checklist.length?`<span class="task-progress" aria-label="${done} of ${checklist.length} tasks completed">✓ ${done}/${checklist.length}</span>`:''}</span></button><div class="pl-card-actions"><label class="sr-only" for="status-${esc(i.id)}">Status for ${esc(i.t)}</label><select id="status-${esc(i.id)}" data-status="${esc(i.id)}">${states.map(([s,l])=>`<option value="${s}" ${i.s===s?'selected':''}>${l}</option>`).join('')}</select><button class="pl-edit" type="button" data-edit="${esc(i.id)}" aria-label="Edit details for ${esc(i.t)}">→</button></div></article>`;
  };
  const draw=()=>{
    const active=document.activeElement?.id,items=filtered(),status=$('#pl-status').value;
    $('#pl-summary').innerHTML=[['','All posts',dx.items.length],['draft','In progress',dx.items.filter(i=>i.s==='draft').length],['week','Next 7 days',dx.items.filter(thisWeek).length],['overdue','Need a new date',dx.items.filter(overdue).length]].map(([filter,label,count])=>`<button type="button" data-summary="${filter}" aria-pressed="${filter==='draft'?status==='draft':filter?$('#pl-when').value===filter:!status&&!$('#pl-when').value}"><span>${label}</span><b>${count}</b></button>`).join('');
    document.querySelectorAll('[data-pl-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.plView===view));$('#pl').dataset.view=view;
    const filters=['pl-search','pl-filter','pl-status','pl-when','pl-priority'].some(id=>$('#'+id).value);
    $('#pl-count').textContent=items.length+' '+(items.length===1?'post':'posts')+(filters?' matching your filters':' in your workspace');
    $('#pl-filters-toggle').textContent=filters?'Filters · active':'Filters';
    if(!items.length){$('#pl').innerHTML=`<div class="planner-empty"><span aria-hidden="true"><svg class="i"><use href="#i-plan"/></svg></span><h3>${filters?'A little too quiet here':'Big things start with a small idea'}</h3><p>${filters?'Try a different search or clear your filters.':'Capture a thought above, or create a post with a brief, checklist and date.'}</p><button class="btn sm" type="button" ${filters?'data-clear':'data-add="idea"'}>${filters?'Clear filters':'Create your first post'}</button></div>`;return;}
    $('#pl').innerHTML=view==='list'?`<div class="pl-list">${items.map(card).join('')}</div>`:states.filter(([s])=>!status||s===status).map(([s,label])=>{
      const group=items.filter(i=>i.s===s);
      return `<section class="pl-col" data-drop="${s}" aria-label="${label}"><div class="pl-col-heading"><h3><i data-state="${s}"></i>${label}<span>${group.length}</span></h3><button type="button" data-add="${s}" aria-label="Add post to ${label}">＋</button></div><div class="pl-column-posts">${group.map(card).join('')||'<p class="column-empty">A little space for what’s next.</p>'}</div><button class="pl-add-column" type="button" data-add="${s}">＋ Add post</button></section>`;
    }).join('');
    if(active?.startsWith('status-'))document.getElementById(active)?.focus({preventScroll:true});
  };
  const reset=()=>{['pl-search','pl-filter','pl-status','pl-when','pl-priority'].forEach(id=>$('#'+id).value='');draw();};
  const move=async(id,status)=>{
    const item=dx.items.find(i=>i.id===id);if(!item||item.s===status)return;
    if(status==='scheduled'&&!item.date){openEditor(item,{s:status});$('#post-date').focus();draw();return;}
    try{await dx.saveItem({...item,s:status});}catch(e){dx.notice(e.message,true);draw();}
  };
  $('#pl').addEventListener('click',e=>{const edit=e.target.closest('[data-edit]'),add=e.target.closest('[data-add]');if(edit)dx.editPost(edit.dataset.edit);else if(add)openEditor({},{s:add.dataset.add});else if(e.target.closest('[data-clear]'))reset();});
  $('#pl').addEventListener('change',e=>{if(e.target.matches('[data-status]'))move(e.target.dataset.status,e.target.value);});
  $('#pl').addEventListener('dragstart',e=>{const card=e.target.closest('[data-id]');if(!card||e.target.closest('select')){e.preventDefault();return;}dragging=card.dataset.id;e.dataTransfer.setData('text/plain',dragging);e.dataTransfer.effectAllowed='move';card.classList.add('is-dragging');});
  $('#pl').addEventListener('dragover',e=>{const col=e.target.closest('[data-drop]');if(dragging&&col){e.preventDefault();e.dataTransfer.dropEffect='move';document.querySelectorAll('.is-drop-target').forEach(c=>c.classList.remove('is-drop-target'));col.classList.add('is-drop-target');}});
  const clearDrag=()=>{dragging='';document.querySelectorAll('.is-dragging,.is-drop-target').forEach(c=>c.classList.remove('is-dragging','is-drop-target'));};
  $('#pl').addEventListener('drop',e=>{const col=e.target.closest('[data-drop]');if(dragging&&col){e.preventDefault();move(dragging,col.dataset.drop);}clearDrag();});$('#pl').addEventListener('dragend',clearDrag);
  $('#pl-search').addEventListener('input',draw);['pl-filter','pl-status','pl-when','pl-priority','pl-sort'].forEach(id=>$('#'+id).addEventListener('change',draw));
  document.querySelectorAll('[data-pl-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.plView;draw();}));
  $('#pl-filters-toggle').addEventListener('click',e=>{const open=$('#pl-filters').hidden;$('#pl-filters').hidden=!open;e.currentTarget.setAttribute('aria-expanded',open);});$('#pl-reset').addEventListener('click',reset);
  $('#pl-summary').addEventListener('click',e=>{const b=e.target.closest('[data-summary]');if(!b)return;reset();if(b.dataset.summary==='draft')$('#pl-status').value='draft';else $('#pl-when').value=b.dataset.summary;draw();});
  $('#pl-new').addEventListener('click',()=>openEditor());
  $('#pl-add').addEventListener('submit',async e=>{
    e.preventDefault();const b=e.target.querySelector('button');b.disabled=true;
    try{await dx.saveItem({t:$('#pl-t').value,ch:$('#pl-c').value,s:'idea',date:'',notes:''});$('#pl-t').value='';$('#pl-t').focus();if(['pl-search','pl-filter','pl-status','pl-when','pl-priority'].some(id=>$('#'+id).value))reset();}
    catch(err){dx.notice(err.message,true);}finally{b.disabled=false;}
  });
  $('#editor-close').addEventListener('click',close);$('#post-editor').addEventListener('cancel',e=>{e.preventDefault();close();});
  addEventListener('beforeunload',e=>{if($('#post-editor').open&&dirty()){e.preventDefault();e.returnValue='';}});
  $('#post-state').addEventListener('change',dateHint);$('#post-date').addEventListener('change',dateHint);
  $('#post-task-add').addEventListener('click',()=>{tasks=readTasks();if(tasks.length>=8)return;tasks.push({text:'',done:false});drawTasks();$('#post-tasks').lastElementChild.querySelector('[data-task-text]').focus();});
  $('#post-task-template').addEventListener('click',()=>{tasks=readTasks();for(const text of ['Outline the story','Create the content','Review & polish','Prepare to publish']){if(tasks.length<8&&!tasks.some(t=>t.text===text))tasks.push({text,done:false});}drawTasks();});
  $('#post-tasks').addEventListener('click',e=>{const b=e.target.closest('[data-task-remove]');if(!b)return;tasks=readTasks();tasks.splice(Number(b.dataset.taskRemove),1);drawTasks();$('#post-task-add').focus();});
  $('#post-tasks').addEventListener('change',()=>{tasks=readTasks();$('#post-task-count').textContent=tasks.length?tasks.filter(t=>t.done).length+'/'+tasks.length:'';});
  $('#post-form').addEventListener('submit',async e=>{
    e.preventDefault();const b=e.target.querySelector('[type=submit]');b.disabled=true;
    try{const input=values();if(input.id&&JSON.stringify(dx.items.find(i=>i.id===input.id))!==original)throw Error('This post changed while you were editing. Copy your notes, then close and reopen it to see the latest version.');await dx.saveItem(input);$('#post-editor').close();}
    catch(err){$('#post-error').textContent=err.message;}finally{b.disabled=false;}
  });
  $('#post-duplicate').addEventListener('click',async()=>{
    const b=$('#post-duplicate');b.disabled=true;
    try{const input=values();await dx.saveItem({...input,id:undefined,t:(input.t+' (copy)').slice(0,160),s:'idea',date:'',time:'',url:'',tasks:input.tasks.map(t=>({...t,done:false}))});$('#post-editor').close();reset();dx.notice('Copy added to Ideas.');}
    catch(e){$('#post-error').textContent=e.message;}finally{b.disabled=false;}
  });
  $('#post-delete').addEventListener('click',async()=>{
    const item=dx.items.find(i=>i.id===$('#post-id').value);if(!item)return;
    try{deleted=structuredClone(item);await dx.removeItem(item.id);$('#post-editor').close();$('#pl-undo-text').textContent='Deleted “'+item.t+'”.';$('#pl-undo').hidden=false;}
    catch(e){$('#post-error').textContent=e.message;}
  });
  $('#pl-undo-go').addEventListener('click',async e=>{
    if(!deleted)return;e.target.disabled=true;
    try{if(!dx.items.some(i=>i.id===deleted.id))await dx.saveItem(deleted);deleted=null;$('#pl-undo').hidden=true;reset();dx.notice('Post restored.');}catch(err){dx.notice(err.message,true);}finally{e.target.disabled=false;}
  });
  dx.views.planner={draw};
})();

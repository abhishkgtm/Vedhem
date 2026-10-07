(() => {
  const {$,esc,day,date}=dx;let month=new Date(new Date().getFullYear(),new Date().getMonth(),1),selected=day();
  const events=()=>[...dx.items.filter(i=>i.date).map(i=>({title:i.t,date:i.date,kind:i.s==='published'?'Marked published':i.s==='scheduled'?'Scheduled':i.s==='draft'?'Draft':'Idea'})),...dx.posts.map(p=>({title:p.t,date:day(new Date(p.date)),kind:'YouTube upload'}))];
  const agenda=()=>{
    $('#agenda-title').textContent=date(selected);
    const list=events().filter(i=>i.date===selected);
    $('#cal-agenda').innerHTML=list.map(i=>`<li><span>${esc(i.title)}</span><em>${esc(i.kind)}</em></li>`).join('')||'<li class="none">Nothing planned for this day. Give your next idea a date in the planner.</li>';
  };
  const draw=()=>{
    const Y=month.getFullYear(),M=month.getMonth(),dim=new Date(Y,M+1,0).getDate(),all=events();
    $('#cal-h').textContent=month.toLocaleDateString(undefined,{month:'long',year:'numeric'});
    let h=['M','T','W','T','F','S','S'].map((d,n)=>`<b aria-label="${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][n]}">${d}</b>`).join('')+'<i aria-hidden="true"></i>'.repeat((new Date(Y,M,1).getDay()+6)%7);
    for(let n=1;n<=dim;n++){
      const stamp=day(new Date(Y,M,n)),list=all.filter(e=>e.date===stamp);
      h+=`<button type="button" class="cd ${list.length?'some':'free'}${stamp===day()?' now':''}" data-date="${stamp}" aria-pressed="${stamp===selected}" aria-label="${date(stamp)}, ${list.length} posts"><span>${n}</span>${list.length?`<small>${list.length}</small>`:''}<em>${esc(list[0]?.title||'')}</em></button>`;
    }
    $('#cal').innerHTML=h;
    const count=all.filter(i=>i.date.startsWith(day(month).slice(0,7))).length;
    $('#cal-sum').textContent=count+' dated '+(count===1?'post':'posts')+' this month. Select a day to see its agenda.';
    agenda();
  };
  $('#cal').addEventListener('click',e=>{const b=e.target.closest('[data-date]');if(b){selected=b.dataset.date;draw();}});
  $('#cal-prev').addEventListener('click',()=>{month.setMonth(month.getMonth()-1);draw();});
  $('#cal-next').addEventListener('click',()=>{month.setMonth(month.getMonth()+1);draw();});
  $('#cal-today').addEventListener('click',()=>{month=new Date(new Date().getFullYear(),new Date().getMonth(),1);selected=day();draw();});
  dx.views.calendar={draw};
})();

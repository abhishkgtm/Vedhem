(() => {
  const {$,esc,day,date}=dx;let month=new Date(new Date().getFullYear(),new Date().getMonth(),1),selected=day();
  let history={channelId:null,videos:[],next:null,started:false,complete:false,loading:false,error:''};
  const events=()=>[...dx.items.filter(i=>i.date).map(i=>({id:i.id,title:i.t,date:i.date,time:i.time,kind:i.s==='published'?'Marked published':i.s==='scheduled'?'Scheduled':i.s==='draft'?'Draft':'Idea'})),...[...new Map([...dx.posts,...history.videos].filter(p=>p.date&&Number.isFinite(Date.parse(p.date))).map(p=>[p.id,p])).values()].map(p=>({title:p.t,date:day(new Date(p.date)),kind:'YouTube upload'}))];
  const agenda=()=>{
    $('#agenda-title').textContent=date(selected);
    const list=events().filter(i=>i.date===selected);
    $('#cal-agenda').innerHTML=list.sort((a,b)=>(a.time||'').localeCompare(b.time||'')).map(i=>`<li>${i.id?`<button class="agenda-post" type="button" data-edit="${esc(i.id)}">${esc(i.title)} →</button>`:`<span>${esc(i.title)}</span>`}<em>${i.time?esc(i.time)+' · ':''}${esc(i.kind)}</em></li>`).join('')||'<li class="none">Nothing planned for this day. Add a post to make space for your next idea.</li>';
  };
  const draw=()=>{
    const channelId=dx.connections.youtube?.channelId||null;
    if(history.channelId!==channelId)history={channelId,videos:[],next:null,started:false,complete:false,loading:false,error:''};
    $('#cal-history-load').disabled=!channelId||history.loading||history.complete;
    $('#cal-history-load').textContent=history.loading?'Loading uploads…':history.complete?'Upload history loaded':history.started?'Continue loading uploads':'Load all past uploads';
    $('#cal-history-status').textContent=history.error|| (history.complete?'All public uploads returned by YouTube are loaded. Private, unlisted and deleted videos are excluded.':history.loading?'Loading older public uploads…':history.started?history.videos.length+' public uploads loaded. Continue to retrieve older videos.':'Initially showing recent uploads only. Load history to see older upload dates.');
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
  $('#cal-history-load').addEventListener('click',async()=>{
    const current=history,id=history.channelId;
    if(!id||current.loading||current.complete)return;
    current.loading=true;current.error='';draw();
    try{
      do{
        const res=await fetch(`${window.vedhemConfig.apiBase}/api/uploads?channelId=${encodeURIComponent(id)}${current.next?'&pageToken='+encodeURIComponent(current.next):''}`,{signal:AbortSignal.timeout(20000)});
        const data=await res.json();
        if(history!==current||dx.connections.youtube?.channelId!==id)return;
        if(!res.ok)throw Error(res.status===404?'Upload history requires the updated backend deployment.':'Could not load older uploads. Please try again later.');
        if(!Array.isArray(data.videos)||!(data.nextPageToken===null||typeof data.nextPageToken==='string'))throw Error('Upload history returned an invalid page. Please try again.');
        if(data.nextPageToken&&data.nextPageToken===current.next)throw Error('Upload history did not advance. Please try again later.');
        current.videos=[...new Map([...current.videos,...data.videos].map(v=>[v.id,v])).values()];
        current.next=data.nextPageToken;current.started=true;current.complete=!current.next;draw();
      }while(!current.complete&&history===current&&dx.connections.youtube?.channelId===id);
    }catch(e){if(history===current)current.error=e.name==='TimeoutError'?'Loading timed out. Loaded uploads are kept; try again.':e.message;}
    finally{if(history===current){current.loading=false;draw();}}
  });
  $('#cal-date').addEventListener('change',e=>{const value=e.target.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return;const next=new Date(value+'T12:00:00');if(!Number.isFinite(next.getTime()))return;selected=value;month=new Date(next.getFullYear(),next.getMonth(),1);draw();});
  $('#cal').addEventListener('click',e=>{const b=e.target.closest('[data-date]');if(b){selected=b.dataset.date;draw();}});
  $('#cal-add').addEventListener('click',()=>dx.newPost({date:selected}));
  $('#cal-agenda').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)dx.editPost(b.dataset.edit);});
  $('#cal-prev').addEventListener('click',()=>{month.setMonth(month.getMonth()-1);draw();});
  $('#cal-next').addEventListener('click',()=>{month.setMonth(month.getMonth()+1);draw();});
  $('#cal-today').addEventListener('click',()=>{month=new Date(new Date().getFullYear(),new Date().getMonth(),1);selected=day();draw();});
  dx.views.calendar={draw};
})();

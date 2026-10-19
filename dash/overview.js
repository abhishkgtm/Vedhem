(() => {
  dx.views.overview={draw(){
    const {$,esc,k,date,day}=dx, live=dx.live, scheduled=dx.items.filter(i=>i.s==='scheduled');
    $('#channel-notice').innerHTML=dx.liveError?`<p class="data-error">${esc(dx.liveError)} ${live?'Showing the previous snapshot.':''}</p>`:!dx.connections.youtube?'<p class="connect-prompt">Your workspace is ready. <a href="#settings">Link a YouTube channel</a> to see real public statistics.</p>':'';
    dx.stats($('[data-stats=ov]'),[
      ['Subscribers',k(live?.channel.subscribers),live?'YouTube · current public count':'Connect a channel'],
      ['Channel views',k(live?.channel.totalViews),'YouTube · lifetime total'],
      ['In progress',dx.items.filter(i=>i.s==='draft').length,'Your active drafts'],
      ['Scheduled',scheduled.length,'Your publishing plan']
    ]);
    const dates=Array.from({length:7},(_,n)=>{const d=new Date();d.setDate(d.getDate()+n);return d;});
    const counts=dates.map(d=>scheduled.filter(i=>i.date===day(d)).length),max=Math.max(1,...counts);
    $('#v-overview .db-bars').classList.toggle('is-empty', !counts.some(Boolean));
    $('#v-overview .db-bars').innerHTML=counts.some(Boolean)?dates.map((d,n)=>`<li title="${counts[n]} scheduled posts"><b>${counts[n]}</b><i style="--h:${counts[n]/max*70}%"></i>${esc(d.toLocaleDateString(undefined,{weekday:'short'}))}</li>`).join(''):'<li class="schedule-empty"><p>No posts planned in the next 7 days.</p><a class="btn line sm" href="#planner">Give your next idea a date</a></li>';
    const top=[...dx.posts].filter(p=>p.v!=null).sort((a,b)=>b.v-a.v)[0];
    $('#top-proj').innerHTML=top?`<h3>Your strongest recent upload</h3><p class="db-sub">Most viewed among your latest 25 uploads.</p><a class="big" href="${esc(top.url)}" target="_blank" rel="noopener noreferrer">${esc(top.t)} →</a><p class="mt"><span><b>${k(top.v)}</b> views</span><span><b>${k(top.l)}</b> likes</span><span><b>${k(top.c)}</b> comments</span></p>`:'<h3>A place for your next win</h3><p class="db-sub">Your strongest recent upload appears here when channel data is available.</p><a class="btn line sm" href="#settings">Manage channel</a>';
    $('#up').innerHTML=scheduled.sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5).map(i=>`<li><time>${date(i.date)}${i.date<day()?' · overdue':''}</time><span>${esc(i.t)}</span><em>${esc(i.format||'Video')}</em></li>`).join('')||'<li class="none">No scheduled posts yet. Choose a date in your planner.</li>';
  }};
})();

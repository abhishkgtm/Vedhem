(() => {
  dx.views.analytics={draw(){
    const {$,esc,k}=dx,posts=dx.posts,live=dx.live;
    $('#analytics-notice').innerHTML=dx.liveError?`<p class="data-error">${esc(dx.liveError)} ${live?'Showing the previous snapshot.':''}</p>`:!live?'<p class="connect-prompt">No channel statistics yet. <a href="#settings">Link your YouTube channel</a>, then refresh.</p>':'';
    const sum=key=>{const values=posts.map(p=>p[key]).filter(v=>v!=null);return values.length?values.reduce((a,b)=>a+b,0):null;};
    const views=sum('v'),likes=sum('l'),comments=sum('c'),rate=views>0&&likes!=null&&comments!=null?(likes+comments)/views*100:null;
    dx.stats($('[data-stats=an]'),[['Recent upload views',k(views),posts.length+' uploads · cumulative'],['Public likes',k(likes),'Available counts only'],['Public comments',k(comments),'Available counts only'],['Interactions / view',rate==null?'—':rate.toFixed(2)+'%','Likes + comments / views']]);
    const exact=new Intl.NumberFormat(undefined,{maximumFractionDigits:0});
    const ranked=[...posts].filter(p=>p.v!=null&&Number.isFinite(Number(p.v))).sort((a,b)=>Number(b.v)-Number(a.v)),max=Math.max(1,...ranked.map(p=>Number(p.v)));
    $('#an-ch').innerHTML=ranked.slice(0,5).map(p=>`<div><span><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.t)}</a><b>${exact.format(Number(p.v))} views</b></span><i style="--w:${p.v/max*100}%"></i></div>`).join('')||'<p class="db-sub">No upload performance available yet.</p>';
    $('#an-top').innerHTML=ranked.map((p,n)=>`<li data-video-id="${esc(p.id)}"><span class="upload-rank">${n+1}</span><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${p.thumbnail?`<img src="${esc(p.thumbnail)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<span>${esc(p.t)}</span></a><strong data-video-views="${esc(p.v)}"><span class="upload-view-count">${exact.format(Number(p.v))}</span><span class="upload-view-label">views</span></strong></li>`).join('')||'<li class="none">Your recent uploads will appear here.</li>';
    const suggestions=[];
    if(ranked.length){suggestions.push('“'+ranked[0].t+'” leads your recent uploads with '+k(ranked[0].v)+' cumulative views. Consider a follow-up on the same topic.');}
    if(posts.length&&views!=null)suggestions.push('Your '+posts.length+' recent uploads average '+k(Math.round(views/posts.filter(p=>p.v!=null).length))+' cumulative views each. Older uploads have had more time to reach people.');
    if(posts.some(p=>p.l==null||p.c==null))suggestions.push('Some public counts are unavailable. Totals include available counts only.');
    if(live?.hasMore)suggestions.push('This view covers your latest 25 public uploads, not your complete channel history.');
    if(!dx.items.some(i=>i.s==='scheduled'))suggestions.push('You have no scheduled posts. Give your next idea a date to build a consistent plan.');
    $('#an-sg').innerHTML=suggestions.map(t=>`<li>${esc(t)}</li>`).join('')||'<li>Connect a channel to get observations based on your own uploads.</li>';
  }};
})();

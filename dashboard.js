// Authenticated shell, accessible mobile navigation and shared-data refresh.
(() => {
  const sb=window.vedhemSb, app=document.querySelector('.dx');
  const studioEntry=()=>location.hash==='#studio'?'?next=studio':'';
  if(!sb) { location.replace('/login'+studioEntry()); return; }
  const {$,$$}=dx;
  const views={overview:'Overview',planner:'Planner',scripts:'Scripts',map:'Content map',ai:'Vedhem AI',calendar:'Calendar',analytics:'Analytics',settings:'Settings',workspace:'Workspace',studio:'Studio'};
  const root=document.documentElement, side=$('#dx-side'), main=$('.dx-main'), burger=$('#dx-burger'), col=$('#dx-col');
  let shown=null, token=0, timer, leaving=false, initializing=false;
  const leave=()=>{if(leaving)return;leaving=true;clearInterval(timer);location.replace('/login'+studioEntry());};
  const load=n=>Promise.resolve();
  const route=async()=>{
    const requested=location.hash.slice(1), v=requested==='team'?'workspace':views[requested]?requested:'overview', t=++token;
    try{await load(v);if(t!==token)return;
      const previous=shown; shown=v;app.dataset.view=v;$$('.dx-view').forEach(el=>{el.hidden=el.id!=='v-'+v;});
      $$('.dx-nav a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
      dx.setAiBrandText($('#dx-title'),views[v]);document.title=views[v]+' | Vedhem';dx.views[v].draw();
      if(previous!==v&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#v-'+v).animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:140,easing:'ease-out'});
    }catch(e){dx.notice(e.message,true);}
  };
  addEventListener('hashchange',()=>{route();scrollTo({top:0,behavior:'instant'});});
  document.addEventListener('workspacechange',e=>{
    const relevant=e.detail?.kind==='channel'?['overview','analytics','map','calendar']:['overview','planner','map','calendar'];
    if(relevant.includes(shown))dx.views[shown]?.draw();
  });
  const isMobile=()=>innerWidth<860;
  const drawer=open=>{
    app.classList.toggle('open',open);burger.setAttribute('aria-expanded',open);
    document.body.style.overflow=open?'hidden':'';
    side.inert=isMobile()&&!open;side.setAttribute('aria-hidden',String(isMobile()&&!open));main.inert=open;
    if(open)$('#dx-close').focus();else if(isMobile())burger.focus();
  };
  burger.addEventListener('click',()=>drawer(true));$('#dx-close').addEventListener('click',()=>drawer(false));
  $('#dx-scrim').addEventListener('click',()=>drawer(false));$$('.dx-nav a').forEach(a=>a.addEventListener('click',()=>drawer(false)));
  document.addEventListener('keydown',e=>{
    if(!app.classList.contains('open'))return;
    if(e.key==='Escape')drawer(false);
    if(e.key==='Tab'){
      const focusable=[...side.querySelectorAll('a[href],button')].filter(e=>e.offsetParent!==null);
      const first=focusable[0],last=focusable.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  const min=value=>{value?root.dataset.sb='min':delete root.dataset.sb;col.setAttribute('aria-expanded',!value);col.setAttribute('aria-label',value?'Expand sidebar':'Collapse sidebar');try{localStorage.setItem('vedhem-sb',value?'min':'');}catch{}};
  col.addEventListener('click',()=>min(root.dataset.sb!=='min'));min(root.dataset.sb==='min');
  const adapt=()=>{if(!isMobile()){app.classList.remove('open');main.inert=false;document.body.style.overflow='';burger.setAttribute('aria-expanded','false');}side.inert=isMobile()&&!app.classList.contains('open');side.setAttribute('aria-hidden',String(side.inert));};
  addEventListener('resize',adapt);adapt();
  dx.paintIdentity=()=>{
    const user=dx.user;if(!user)return;
    const meta=user.user_metadata||{},link=dx.connections.youtube;
    const live=dx.live?.channel.id===link?.channelId?dx.live?.channel:null;
    const full=link?(live?.name||link.name||link.title||(link.handle?'@'+String(link.handle).replace(/^@/,''):'Your channel')):(meta.name||meta.full_name||user.email?.split('@')[0]||'Creator');
    const avatar=link?(live?.avatar||link.avatar):meta.avatar_url;
    $$('[data-name]').forEach(e=>{if(e.textContent!==full)e.textContent=full;});
    $$('[data-account-name]').forEach(e=>e.textContent=meta.name||meta.full_name||full);
    $$('[data-email]').forEach(e=>e.textContent=user.email||'');
    $$('[data-av]').forEach(e=>{
      const signature=full+'|'+(avatar||'');if(e.dataset.identity===signature)return;e.dataset.identity=signature;
      e.textContent=full.charAt(0);
      if(typeof avatar==='string'&&/^https:\/\//.test(avatar)){
        const img=document.createElement('img');img.src=avatar;img.alt=full;img.width=36;img.height=36;img.decoding='async';img.referrerPolicy='no-referrer';
        img.onerror=()=>{e.textContent=full.charAt(0);};e.replaceChildren(img);
      }
    });
    const hint=$('#identity-hint');if(hint)hint.textContent=link?'Your workspace uses your channel name and photo. Your account name is used when no channel is linked.':'Your workspace uses your account name and photo until you link a channel.';
  };
  const profile=user=>{
    dx.user=user;const next=dx.normalizeConnections(user.user_metadata?.connections||{}),changed=JSON.stringify(next)!==JSON.stringify(dx.connections);
    dx.connections=next;dx.paintIdentity();if(changed)dx.connectionChanged();
  };
  const start=async session=>{
    if(initializing)return;initializing=true;
    if(!session.user.user_metadata?.onboarded){location.replace('/onboarding'+studioEntry());return;}
    dx.connections=dx.normalizeConnections(session.user.user_metadata?.connections||{});
    profile(session.user);app.hidden=false;$('#dashboard-loading').hidden=true;
    dx.init(session.user);await route();dx.refresh(true);
    // The cached auth session can contain an older profile. Revalidate without blocking the UI.
    const cachedMetadata=JSON.stringify(dx.user.user_metadata);
    sb.auth.getUser().then(({data,error})=>{if(!error&&data.user&&JSON.stringify(dx.user.user_metadata)===cachedMetadata)profile(data.user);}).catch(()=>{});
    timer=setInterval(async()=>{
      if(document.hidden)return;
      dx.refresh();dx.sync();
      try{const {data,error}=await sb.auth.getUser();if(!error&&data.user)profile(data.user);}catch{}
    },60000);
  };
  sb.auth.getSession().then(({data,error})=>!error&&data.session?start(data.session):leave()).catch(leave);
  sb.auth.onAuthStateChange((event,session)=>{if(!session){leave();return;}if(dx.user&&session.user.id!==dx.user.id){location.reload();return;}if(dx.user)setTimeout(()=>profile(session.user),0);});
  $('#refresh-data').addEventListener('click',()=>dx.refresh(true));
  addEventListener('visibilitychange',()=>{if(!document.hidden&&dx.user)dx.refresh();});
  $$('.js-out').forEach(b=>b.addEventListener('click',async()=>{b.disabled=true;const{error}=await sb.auth.signOut();if(error){b.disabled=false;dx.notice('Could not log out. Please try again.',true);}else leave();}));
})();

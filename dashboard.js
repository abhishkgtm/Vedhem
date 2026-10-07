// Authenticated shell, accessible mobile navigation and shared-data refresh.
(() => {
  const sb=window.vedhemSb, app=document.querySelector('.dx');
  if(!sb) { location.replace('login.html'); return; }
  const {$,$$}=dx;
  const views={overview:'Overview',planner:'Planner',map:'Content map',ai:'Writing studio',calendar:'Calendar',analytics:'Analytics',settings:'Settings'};
  const loaded={}, root=document.documentElement, side=$('#dx-side'), main=$('.dx-main'), burger=$('#dx-burger'), col=$('#dx-col');
  let shown=null, token=0, timer, leaving=false, initializing=false;
  const leave=()=>{if(leaving)return;leaving=true;clearInterval(timer);location.replace('login.html');};
  const load=n=>{
    if(loaded[n])return loaded[n];
    const script=document.createElement('script');script.src='dash/'+n+'.js?v=4';
    const css=document.createElement('link');css.rel='stylesheet';css.href='dash/'+n+'.css?v=4';document.head.append(css);
    loaded[n]=new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=()=>{delete loaded[n];script.remove();reject(Error('This section could not load. Check your connection and try again.'));};document.head.append(script);});
    return loaded[n];
  };
  const route=async()=>{
    const v=views[location.hash.slice(1)]?location.hash.slice(1):'overview', t=++token;
    try{await load(v);if(t!==token)return;
      shown=v;$$('.dx-view').forEach(el=>{el.hidden=el.id!=='v-'+v;});
      $$('.dx-nav a').forEach(a=>a.dataset.v===v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
      $('#dx-title').textContent=views[v];document.title=views[v]+' | Vedhem';dx.views[v].draw();
    }catch(e){dx.notice(e.message,true);}
  };
  addEventListener('hashchange',()=>{route();scrollTo({top:0,behavior:'instant'});});
  document.addEventListener('workspacechange',()=>{if(shown)dx.views[shown]?.draw();});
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
  const profile=user=>{
    const meta=user.user_metadata||{};
    const full=(meta.name||meta.full_name||user.email?.split('@')[0]||'Creator').trim();
    $$('[data-name]').forEach(e=>e.textContent=e.closest('.dx-view')&&e.tagName==='SPAN'?full.split(' ')[0]:full);
    $$('[data-email]').forEach(e=>e.textContent=user.email||'');$$('[data-av]').forEach(e=>e.textContent=full.charAt(0));
    const next=meta.connections||{},changed=JSON.stringify(next)!==JSON.stringify(dx.connections);
    dx.connections=next;if(changed)dx.connectionChanged();
  };
  const start=async session=>{
    if(initializing)return;initializing=true;
    if(!session.user.user_metadata?.onboarded){location.replace('onboarding.html');return;}
    dx.connections=session.user.user_metadata?.connections||{};
    profile(session.user);app.hidden=false;
    await dx.init(session.user);await route();dx.refresh(true);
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

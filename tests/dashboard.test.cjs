// Browser integration checks use the actual frontend and Supabase SDK, with
// deterministic HTTP fixtures. No real accounts or provider keys are used.
const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'../public'),id='UC'+'a'.repeat(22);
const user={id:'11111111-1111-4111-8111-111111111111',email:'creator@example.test',aud:'authenticated',role:'authenticated',user_metadata:{name:'Creator',onboarded:true,connections:{youtube:{channelId:id,handle:'creator',name:'Creator channel'}}}};
const snapshot={channel:{id,name:'Creator channel',subscribers:42,totalViews:12345,videoCount:2},videos:[
  {id:'a'.repeat(11),t:'First real upload',ch:'YouTube',date:'2026-10-07T08:00:00Z',v:100,l:5,c:2,thumbnail:'',url:'https://www.youtube.com/watch?v='+'a'.repeat(11)},
  {id:'b'.repeat(11),t:'Second real upload',ch:'YouTube',date:'2026-09-30T08:00:00Z',v:50,l:3,c:null,thumbnail:'',url:'https://www.youtube.com/watch?v='+'b'.repeat(11)}
],fetchedAt:new Date().toISOString(),hasMore:false};
let server,browser,base;
test.before(async()=>{
  server=http.createServer((req,res)=>{
    const url=new URL(req.url,'http://localhost'),pathname=decodeURIComponent(url.pathname);
    const config=require('../vercel.json');
    const explicit=config.redirects.find(rule=>rule.source===pathname);
    let destination=explicit?.destination;
    if(!destination&&pathname.endsWith('.html')&&fs.existsSync(path.join(root,pathname)))destination=pathname.slice(0,-5);
    if(!destination&&pathname!=='/'&&pathname.endsWith('/'))destination=pathname.slice(0,-1);
    if(destination){res.writeHead(308,{Location:destination+url.search});res.end();return;}
    let file=path.join(root,pathname==='/'?'index.html':pathname);
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    else if(!path.extname(pathname)&&fs.existsSync(file+'.html'))file+='.html';
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
    const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'}[path.extname(file)]||'text/plain';
    res.writeHead(200,{'Content-Type':type});fs.createReadStream(file).pipe(res);
  }).listen(0,'127.0.0.1');
  await new Promise(r=>server.on('listening',r));base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
});
test.after(async()=>{await browser?.close();if(server)await new Promise(r=>server.close(r));});
async function setup(t,{width=390,cloud=true,account=user,channelError=false,syncDelay=0,insertDelay=0,serviceWorkers='block',authenticated=true}={}) {
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers,reducedMotion:'reduce'});
  t.after(()=>context.close());
  const state={row:null,channelError,requests:0,profile:structuredClone(account),writes:0,aiCalls:0,aiMessages:[],aiDelay:0,aiError:false,snapshot:structuredClone(snapshot),pro:true,admin:false};
  const json=(route,body,status=200)=>route.fulfill({status,headers:{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'},body:JSON.stringify(body)});
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin===base)return route.continue();
    if(url.hostname==='example.test')return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><rect width="36" height="36" fill="green"/></svg>'});
    if(url.hostname==='cdn.jsdelivr.net')return route.fulfill({path:require.resolve('@supabase/supabase-js/dist/umd/supabase.js'),contentType:'application/javascript'});
    if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')return route.fulfill({body:'',contentType:'text/css'});
    if(url.hostname==='czkmhptdwjspmjwbyhoc.supabase.co') {
      if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'GET,POST,PATCH,PUT,DELETE'}});
      if(url.pathname==='/auth/v1/user'){
        if(req.method()==='PUT')state.profile.user_metadata={...state.profile.user_metadata,...req.postDataJSON().data};
        return json(route,state.profile);
      }
      if(url.pathname.includes('/creator_workspaces')) {
        if(!cloud)return json(route,{code:'PGRST205',message:'Fixture: account storage not installed'},404);
        if(req.method()==='GET'){if(syncDelay)await new Promise(r=>setTimeout(r,syncDelay));return json(route,state.row?[state.row]:[]);}
        const body=req.postDataJSON();state.writes++;
        if(req.method()==='POST'){if(insertDelay)await new Promise(r=>setTimeout(r,insertDelay));state.row={payload:body.payload,revision:body.revision};return json(route,state.row,201);}
        const expected=Number(url.searchParams.get('revision')?.replace('eq.',''));
        if(expected!==state.row.revision)return json(route,{code:'PGRST116',details:'The result contains 0 rows',message:'No rows matched'},406);
        state.row={payload:body.payload,revision:body.revision};return json(route,state.row);
      }
      return json(route,{});
    }
    if(url.hostname==='127.0.0.1'&&url.port==='3001'){
      if(url.pathname==='/api/billing/status')return json(route,{pro:state.pro,admin:state.admin,used:0,limit:100,expiresAt:'2099-01-01',checkoutReady:true,aiReady:true});
      if(url.pathname==='/api/ai/chat'){state.aiCalls++;state.aiMessages.push(req.postDataJSON().messages);if(state.aiDelay)await new Promise(r=>setTimeout(r,state.aiDelay));try{return state.aiError?json(route,{error:'Fixture failure'},429):json(route,{choices:[{message:{content:'A clear, useful draft from the provider.'}}]});}catch{return;}}
      if(url.pathname==='/api/channel'){state.requests++;return state.channelError?json(route,{error:'Temporary quota failure'},503):json(route,state.snapshot);}
      if(url.pathname==='/api/lookup')return json(route,[{channelId:id,handle:'creator',name:'Creator channel',avatar:'',subscribers:42}]);
    }
    if(url.hostname==='api.openai.com'){
      assert.equal(req.headers().authorization,'Bearer fixture-key');
      state.aiCalls++;state.aiMessages.push(req.postDataJSON().messages);if(state.aiDelay)await new Promise(r=>setTimeout(r,state.aiDelay));try{return state.aiError?json(route,{error:'Fixture failure'},429):json(route,{choices:[{message:{content:'A clear, useful draft from the provider.'}}]});}catch{return;}
    }
    return route.abort();
  });
  if(authenticated)await context.addInitScript(account=>{
    const encoded=value=>btoa(JSON.stringify(value));
    localStorage.setItem('sb-czkmhptdwjspmjwbyhoc-auth-token',JSON.stringify({
      access_token:encoded({alg:'HS256',typ:'JWT'})+'.'+encoded({sub:account.id,exp:Math.floor(Date.now()/1000)+3600})+'.fixture',
      refresh_token:'fixture',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:account
    }));
  },account);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  return {page,context,state,errors};
}
async function open(page,section='overview') {
  await page.goto(base+'/dashboard#'+section);
  await page.locator('#v-'+section).waitFor({state:'visible'});
  await page.waitForFunction(()=>Boolean(window.dx?.user));
}
async function navigate(page,section) {
  await page.evaluate(s=>location.hash=s,section);
  await page.locator('#v-'+section).waitFor({state:'visible'});
}
async function chooseOption(page, selector, choice) {
  const select=page.locator(selector),id=await select.getAttribute('id');
  const value=typeof choice==='string'?choice:await select.evaluate((el,label)=>[...el.options].find(o=>o.textContent===label)?.value,choice.label);
  await page.locator('[id="'+id+'-control"]').click();
  const options=page.locator('[id="'+id+'-options"] [role=option]');
  const index=await options.evaluateAll((els,value)=>els.findIndex(el=>el.dataset.value===value),value);
  assert.ok(index>=0,'Custom option must exist: '+value);await options.nth(index).click();
}
async function noOverflow(page) {
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'Page must fit the viewport');
}
test('live dashboard uses API values, shares persistent planner state, and fits mobile sections',async t=>{
  const {page,state,errors}=await setup(t);await open(page);
  const plannedDate=await page.evaluate(()=>{const d=new Date();d.setMonth(d.getMonth()+1,3);return window.dx.day(d);});
  await page.waitForFunction(()=>window.dx?.live?.channel.subscribers===42);
  assert.match(await page.locator('[data-stats=ov]').innerText(),/42/);
  assert.doesNotMatch(await page.locator('main').innerText(),/3,904|112K|Sample numbers/);
  await navigate(page,'planner');await page.locator('#pl-t').fill('A product launch');await page.locator('#pl-add [type=submit]').click();
  await page.locator('.pl-open').filter({hasText:/A product launch/}).click();
  await chooseOption(page,'#post-state','scheduled');
  await page.locator('#post-form [type=submit]').click();
  assert.match(await page.locator('#post-error').innerText(),/Choose a date/);
  await page.locator('#post-date').fill(plannedDate);await page.locator('#tab-brief').click();await page.locator('#post-notes').fill('A useful behind-the-scenes story.');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.row.payload.items[0].date,plannedDate);
  await page.reload();await page.locator('.pl-open').filter({hasText:/A product launch/}).waitFor();
  for(const section of ['overview','planner','scripts','calendar','map','analytics','ai','settings']){
    await navigate(page,section);await noOverflow(page);
  }
  await navigate(page,'analytics');assert.match(await page.locator('[data-stats=an]').innerText(),/150/);assert.match(await page.locator('#an-sg').innerText(),/unavailable/);
  await navigate(page,'calendar');const before=await page.locator('#cal-h').innerText();await page.locator('#cal-next').click();assert.notEqual(await page.locator('#cal-h').innerText(),before);
  await page.locator('[data-date="'+plannedDate+'"]').click();assert.match(await page.locator('#cal-agenda').innerText(),/A product launch/);
  await navigate(page,'overview');state.channelError=true;await page.locator('#refresh-data').click();
  await page.waitForFunction(()=>window.dx.liveError.includes('quota'));
  assert.match(await page.locator('#channel-notice').innerText(),/previous snapshot/);
  assert.equal(await page.locator('[data-stats=ov] b').first().innerText(),'42');
  await page.locator('#dx-burger').click();assert.equal(await page.locator('#dx-burger').getAttribute('aria-expanded'),'true');
  await page.keyboard.press('Escape');assert.equal(await page.locator('#dx-burger').getAttribute('aria-expanded'),'false');
  fs.mkdirSync(path.join(__dirname,'artifacts'),{recursive:true});await page.screenshot({path:path.join(__dirname,'artifacts/mobile-overview.png'),fullPage:true});
  assert.deepEqual(errors,[]);
});
test('device fallback survives reload without claiming account sync',async t=>{
  const {page,errors}=await setup(t,{cloud:false});await open(page,'planner');
  await page.locator('#pl-t').fill('Offline idea');await page.locator('#pl-add [type=submit]').click();
  await page.reload();await page.locator('.pl-open').filter({hasText:/Offline idea/}).waitFor();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent.includes('Device only'));
  assert.match(await page.locator('#storage-status').innerText(),/Device only/);
  assert.deepEqual(errors,[]);
});
test('Vedhem AI makes a provider request and saves the reviewed draft, without persisting a key',async t=>{
  const {page,state,errors}=await setup(t);await open(page,'ai');
  await page.locator('#ai-brief').fill('A launch video for independent creators');
  await page.locator('#ai-generate').click();await page.locator('.ai-assistant').waitFor();
  await page.locator('.ai-assistant [data-action=save]').click();await page.locator('#post-form [type=submit]').click();await page.waitForFunction(()=>window.dx.items.length===1);await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.aiCalls,1);assert.equal(state.row.payload.items[0].s,'draft');
  assert.equal((await page.evaluate(()=>JSON.stringify(localStorage))).includes('fixture-key'),false);
  assert.deepEqual(errors,[]);
});
test('sync conflicts keep device edits and do not overwrite a newer account workspace',async t=>{
  const {page,state}=await setup(t);await open(page,'planner');
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent==='Synced to your account');
  state.row={payload:{items:[{id:'remote',t:'Saved elsewhere',ch:'YouTube',s:'idea',date:'',notes:''}]},revision:2};
  await page.locator('#pl-t').fill('My device edit');await page.locator('#pl-add [type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent.includes('sync needs attention'));
  assert.equal(state.row.payload.items[0].t,'Saved elsewhere');
  await navigate(page,'settings');await page.locator('#set-sync').click();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent.includes('Sync conflict'));
  assert.match(await page.locator('#workspace-status').innerText(),/Export/);
  await navigate(page,'planner');assert.ok(await page.locator('.pl-open').filter({hasText:/My device edit/}).isVisible());
  await navigate(page,'settings');page.once('dialog',dialog=>dialog.accept());await page.locator('#set-account-copy').click();
  await page.waitForFunction(()=>window.dx.items[0]?.t==='Saved elsewhere');
  await navigate(page,'planner');assert.ok(await page.locator('.pl-open').filter({hasText:/Saved elsewhere/}).isVisible());
});
test('fresh accounts start empty and another account’s device data is not loaded',async t=>{
  const account=structuredClone(user);account.id='22222222-2222-4222-8222-222222222222';account.user_metadata.connections={};
  const {page,context}=await setup(t,{width:320,cloud:false,account});
  await context.addInitScript(old=>localStorage.setItem('vedhem-workspace-v1:'+old,JSON.stringify({items:[{id:'private',t:'Another account draft',s:'idea',ch:'YouTube',date:'',notes:''}]})),user.id);
  await open(page,'planner');
  assert.equal(await page.locator('.pl-item').count(),0);
  for(const section of ['overview','planner','scripts','calendar','map','analytics','ai','settings']){await navigate(page,section);await noOverflow(page);}
  await navigate(page,'overview');assert.equal(await page.locator('[data-stats=ov] b').first().innerText(),'—');
  assert.match(await page.locator('#channel-notice').innerText(),/Link a YouTube channel/);
});
test('onboarding is navigable, searchable, and usable at narrow phone widths',async t=>{
  const account=structuredClone(user);account.user_metadata.onboarded=false;account.user_metadata.connections={};
  const {page,state,errors}=await setup(t,{width:320,account});
  await page.goto(base+'/onboarding.html');await page.locator('.ob').waitFor({state:'visible'});
  await noOverflow(page);await page.locator('[data-step=welcome] [data-next]').click();
  assert.match(await page.locator('#ob-progress-text').innerText(),/Step 2/);await noOverflow(page);
  await page.locator('[data-step=plans] [data-next]').click();await page.locator('.ob-plat').click();
  await page.locator('#ob-q').fill('Creator');await page.locator('#ob-res [data-j]').click();
  assert.equal(await page.locator('#ob-open').isEnabled(),true);await noOverflow(page);
  await page.screenshot({path:path.join(__dirname,'artifacts/mobile-onboarding.png'),fullPage:true});
  await page.locator('#ob-open').click();await page.waitForURL('**/dashboard');
  assert.equal(state.profile.user_metadata.onboarded,true);assert.equal(state.profile.user_metadata.connections.youtube.channelId,id);
  assert.deepEqual(errors,[]);
});
test('desktop layouts and all dashboard sections fit without horizontal scrolling',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page);
  await page.waitForFunction(()=>Boolean(window.dx.live));
  for(const section of ['overview','planner','scripts','map','ai','calendar','analytics','settings']){await navigate(page,section);await noOverflow(page);}
  await navigate(page,'overview');await page.screenshot({path:path.join(__dirname,'artifacts/desktop-overview.png'),fullPage:true});assert.deepEqual(errors,[]);
});

// A slow account service must not block navigation or lose edits during creation.
test('dashboard is interactive before slow sync completes and preserves an early edit',async t=>{
  const {page,state,errors}=await setup(t,{syncDelay:1800,insertDelay:1200});
  const started=Date.now();await open(page,'planner');
  assert.ok(Date.now()-started<1500,'Cached sign-in must render without waiting for cloud sync');
  assert.equal(state.row,null);
  await page.locator('#pl-t').fill('An early idea');await page.locator('#pl-add [type=submit]').click();
  await page.waitForFunction(()=>window.dx.items[0]?.t==='An early idea');
  await navigate(page,'settings');await navigate(page,'ai');
  await page.locator('#ai-brief').fill('Keep this unfinished brief');
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent==='Synced to your account');
  assert.equal(state.row.payload.items[0].t,'An early idea');
  assert.equal(await page.locator('#ai-brief').inputValue(),'Keep this unfinished brief');
  assert.equal(await page.locator('#dx-title').innerText(),'Vedhem AI');
  assert.deepEqual(errors,[]);
});
test('an edit made while the first account row is being inserted is synced afterward',async t=>{
  const {page,state}=await setup(t,{insertDelay:1200});await open(page,'planner');
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent==='Saved on this device');
  await page.waitForTimeout(150);
  await page.locator('#pl-t').fill('During account creation');await page.locator('#pl-add [type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent==='Synced to your account');
  assert.equal(state.row.payload.items[0].t,'During account creation');
  assert.ok(state.writes>=2,'The early edit must be persisted after the initial insert');
});
test('connected channel identity takes priority and unconnected accounts retain their own name',async t=>{
  const {page}=await setup(t);await open(page,'settings');
  await page.waitForFunction(()=>window.dx.live);
  assert.equal(await page.locator('[data-name]').first().innerText(),'Creator channel');
  await page.evaluate(()=>{dx.connections.youtube.avatar='https://example.test/channel.jpg';dx.paintIdentity();});
  assert.equal(await page.locator('[data-av] img').first().getAttribute('src'),'https://example.test/channel.jpg');
  await page.evaluate(()=>{dx.connections={};dx.paintIdentity();});
  assert.equal(await page.locator('[data-name]').first().innerText(),'Creator');
  assert.equal(await page.locator('[data-av] img').count(),0);
});


test('overview uses refreshed channel identity, including older profile field names',async t=>{
  const account=structuredClone(user);account.user_metadata.name='Personal Name';account.user_metadata.connections.youtube={id,title:'Stored channel',handle:'stored'};
  const {page,state,errors}=await setup(t,{account});state.snapshot.channel.name='The actual channel';
  await open(page);await page.waitForFunction(()=>dx.live);
  assert.equal(await page.locator('#v-overview [data-name]').innerText(),'The actual channel');
  assert.equal(await page.locator('.dx-user [data-name]').innerText(),'The actual channel');
  await page.evaluate(()=>dx.paintIdentity());assert.equal(await page.locator('#v-overview [data-name]').innerText(),'The actual channel');
  assert.deepEqual(errors,[]);
});
test('initial account revalidation replaces a stale cached profile without waiting a minute',async t=>{
  const account=structuredClone(user);account.user_metadata.connections={};
  const {page,state}=await setup(t,{account});state.profile.user_metadata.connections=user.user_metadata.connections;
  await open(page);await page.waitForFunction(()=>dx.live);
  assert.equal(await page.locator('#v-overview [data-name]').innerText(),'Creator channel');
});
test('most viewed uploads rank each video by its own exact view count, including zero',async t=>{
  const {page,state,errors}=await setup(t);
  state.snapshot.channel.totalViews=9999999;
  state.snapshot.videos=[{...snapshot.videos[0],v:7},{...snapshot.videos[1],v:12567},{...snapshot.videos[0],id:'c'.repeat(11),t:'New video with no views',v:0},{...snapshot.videos[0],id:'d'.repeat(11),v:null}];
  await open(page,'analytics');await page.waitForFunction(()=>document.querySelectorAll('#an-top [data-video-views]').length===3);
  assert.deepEqual(await page.locator('#an-top [data-video-views]').evaluateAll(els=>els.map(e=>e.dataset.videoViews)),['12567','7','0']);
  assert.match(await page.locator('#an-top li').first().innerText(),/Second real upload/);
  assert.match(await page.locator('#an-top li').first().innerText(),/12,567/);
  assert.doesNotMatch(await page.locator('#an-top').innerText(),/9999999|9,999,999/);
  assert.match(await page.locator('#an-top li').first().locator('strong').innerText(),/12,567\s+views/);
  assert.match(await page.locator('#an-ch').innerText(),/12,567 views/);
  state.snapshot.channel.totalViews=88888888;state.snapshot.videos[0].v=22;state.snapshot.videos[1].v=12570;
  await page.locator('#refresh-data').click();await page.waitForFunction(()=>document.querySelector('#an-top [data-video-views]')?.dataset.videoViews==='12570');
  assert.deepEqual(await page.locator('#an-top [data-video-views]').evaluateAll(els=>els.map(e=>e.dataset.videoViews)),['12570','22','0']);
  await page.setViewportSize({width:320,height:844});await noOverflow(page);
  const countBox=await page.locator('#an-top [data-video-views]').first().boundingBox();assert.ok(countBox.x>=0&&countBox.x+countBox.width<=320);
  await page.screenshot({path:path.join(__dirname,'artifacts/mobile-analytics.png'),fullPage:true});
  assert.deepEqual(errors,[]);
});
test('planner supports a complete brief, checklist, scheduling, filters, duplication and undo',async t=>{
  const {page,state,errors}=await setup(t,{width:1440});await open(page,'planner');
  const date=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+2);return dx.day(d);});
  await page.locator('#pl-new').click();await page.locator('#post-title').fill('A useful tutorial');
  await page.locator('#post-notes').fill('Teach one small skill, then invite a practical next step.');
  await chooseOption(page,'#post-format','Short');await page.locator('#tab-production').click();await chooseOption(page,'#post-priority','high');
  await page.locator('#post-task-template').click();await page.locator('#post-tasks [type=checkbox]').first().check();
  await chooseOption(page,'#post-state','scheduled');await page.locator('#post-form [type=submit]').click();
  assert.match(await page.locator('#post-error').innerText(),/Choose a date/);
  await page.locator('#post-date').fill(date);await page.locator('#post-time').fill('15:30');
  await page.locator('#tab-production').click();await page.locator('#post-url').fill('https://example.test/assets');await page.locator('#post-form [type=submit]').click();
  await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.row.payload.items[0].tasks.filter(t=>t.done).length,1);
  assert.equal(state.row.payload.items[0].format,'Short');assert.equal(state.row.payload.items[0].time,'15:30');
  await page.locator('[data-pl-view=list]').click();await page.locator('#pl-search').fill('Outline the story');
  assert.equal(await page.locator('.pl-item').count(),1);
  await page.locator('#pl-search').fill('Not here');assert.equal(await page.locator('.pl-item').count(),0);
  await page.locator('[data-clear]').click();await page.locator('[data-summary=week]').click();assert.equal(await page.locator('.pl-item').count(),1);
  await page.locator('.pl-open').click();await page.locator('#post-duplicate').click();
  await page.locator('#post-editor').waitFor({state:'hidden'});assert.equal(state.row.payload.items.length,2);
  const copy=state.row.payload.items.find(i=>i.t.includes('(copy)'));assert.equal(copy.s,'idea');assert.equal(copy.date,'');assert.equal(copy.tasks.some(t=>t.done),false);
  await page.locator('#pl-search').fill('(copy)');await page.locator('.pl-open').click();await page.locator('#post-delete').click();
  await page.locator('#pl-undo-go').click();await page.waitForFunction(()=>dx.items.length===2);
  await page.reload();await page.waitForFunction(()=>dx.items.length===2);
  assert.equal(await page.locator('.pl-item').count(),2);
  await page.screenshot({path:path.join(__dirname,'artifacts/desktop-planner.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await noOverflow(page);
  await page.locator('[data-pl-view=list]').click();await page.screenshot({path:path.join(__dirname,'artifacts/mobile-planner.png'),fullPage:true});
  await page.locator('.pl-open').first().click();await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/mobile-post-editor.png'),fullPage:true});
  assert.deepEqual(errors,[]);
});
test('planner status controls request a date and drag moves preserve the brief',async t=>{
  const {page,state}=await setup(t,{width:1440});await open(page,'planner');
  await page.locator('#pl-t').fill('Move this idea');await page.locator('#pl-add [type=submit]').click();
  await chooseOption(page,'.pl-item [data-status]','scheduled');await page.locator('#post-editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#post-state').inputValue(),'scheduled');
  assert.equal(state.row.payload.items[0].s,'idea');await page.locator('#post-date').fill('2027-01-04');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  await page.locator('.pl-item').dragTo(page.locator('[data-drop=draft]'));
  await page.waitForFunction(()=>dx.items[0].s==='draft');assert.equal(state.row.payload.items[0].date,'2027-01-04');
});
test('Vedhem AI carries conversation context and keeps the chat safe and tab-local',async t=>{
  const {page,state,errors}=await setup(t);await open(page,'ai');
  await page.waitForFunction(()=>dx.billing.access?.aiReady&&!document.querySelector('.ai-chat').inert);
  await page.locator('#ai-brief').fill('Help with a launch');await page.locator('#ai-generate').click();await page.locator('.ai-assistant').waitFor();
  await page.locator('#ai-brief').fill('Now make it shorter');await page.locator('#ai-brief').press('Enter');
  await page.waitForFunction(()=>document.querySelectorAll('.ai-assistant').length===2);
  assert.deepEqual(state.aiMessages[1].map(m=>m.role),['user','assistant','user']);
  assert.equal(await page.locator('.ai-message>small').count(),0,'Message authors should not appear as visible tags');
  assert.equal(await page.locator('.ai-user').first().getAttribute('aria-label'),'Your message');
  assert.equal(await page.locator('#ai-form').evaluate(el=>el.nextElementSibling),null,'Nothing should sit under the chat bar');
  assert.equal(await page.locator('.ai-feedback').isVisible(),false,'An idle chat has no status footer');
  await page.locator('#ai-brief').fill('First line');await page.locator('#ai-brief').press('Shift+Enter');await page.locator('#ai-brief').press('End');await page.locator('#ai-brief').press('a');
  assert.equal(state.aiCalls,2);assert.match(await page.locator('#ai-brief').inputValue(),/First line\n/);
  await page.locator('#ai-brief').dispatchEvent('keydown',{key:'Enter',isComposing:true});assert.equal(state.aiCalls,2,'IME composition must not submit');

  assert.match(state.aiMessages[1][1].content,/useful draft/);
  assert.equal((await page.evaluate(()=>JSON.stringify(localStorage))).includes('fixture-key'),false);
  await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/mobile-ai-chat.png'),fullPage:true});
  page.once('dialog',dialog=>dialog.accept());await page.locator('#ai-new').click();assert.equal(await page.locator('.ai-message').count(),0);
  await page.screenshot({path:path.join(__dirname,'artifacts/mobile-ai-welcome.png'),fullPage:true});
  assert.deepEqual(errors,[]);
});
test('AI provider errors can be retried without duplicating the user message',async t=>{
  const {page,state}=await setup(t);state.aiError=true;await open(page,'ai');

  await page.locator('#ai-brief').fill('Try an idea');await page.locator('#ai-generate').click();await page.locator('#ai-retry').waitFor();

  const feedback=await page.locator('.ai-feedback').boundingBox(),composer=await page.locator('#ai-form').boundingBox();assert.ok(feedback.y+feedback.height<=composer.y,'Errors and retry stay above the chat bar');
  assert.match(await page.locator('#ai-status').innerText(),/Fixture failure/);state.aiError=false;await page.locator('#ai-retry').click();await page.locator('.ai-assistant').waitFor();
  assert.equal(await page.locator('.ai-user').count(),1);assert.equal(state.aiCalls,2);
});

test('calendar creates dated posts and opens their existing checklist',async t=>{
  const {page,state}=await setup(t);await open(page,'calendar');await page.locator('#cal-add').click();
  assert.ok(await page.locator('#post-date').inputValue());await page.locator('#post-title').fill('Create from the calendar');
  await page.locator('#tab-production').click();await page.locator('#post-task-template').click();await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  await page.locator('#cal-agenda [data-edit]').click();assert.equal(await page.locator('#post-tasks .task-row').count(),6);
  assert.equal(state.row.payload.items[0].t,'Create from the calendar');
});
test('post editor protects unsaved changes and detects a newer edit',async t=>{
  const {page}=await setup(t);await open(page,'planner');await page.locator('#pl-t').fill('Original post');await page.locator('#pl-add [type=submit]').click();
  await page.locator('.pl-open').click();await page.locator('#post-notes').fill('My unsaved notes');
  page.once('dialog',dialog=>dialog.dismiss());await page.locator('#editor-close').click();assert.equal(await page.locator('#post-editor').evaluate(el=>el.open),true);
  await page.evaluate(async()=>dx.saveItem({...dx.items[0],notes:'A newer account edit'}));
  await page.locator('#post-form [type=submit]').click();assert.match(await page.locator('#post-error').innerText(),/changed while you were editing/);
  assert.equal(await page.evaluate(()=>dx.items[0].notes),'A newer account edit');assert.equal(await page.locator('#post-notes').inputValue(),'My unsaved notes');
});
test('AI reply can be stopped and retried',async t=>{
  const {page,state,errors}=await setup(t);state.aiDelay=2000;await open(page,'ai');

  await page.locator('#ai-brief').fill('Find a good angle');await page.locator('#ai-generate').click();
  await page.locator('#ai-stop').click();await page.locator('#ai-retry').waitFor();assert.match(await page.locator('#ai-status').innerText(),/stopped/);
  state.aiDelay=0;await page.locator('#ai-retry').click();await page.locator('.ai-assistant').waitFor();
  assert.equal(await page.locator('.ai-user').count(),1);assert.deepEqual(errors,[]);
});
test('versioned dashboard assets and account-local posts remain available offline',async t=>{
  const {page,context,errors}=await setup(t,{serviceWorkers:'allow',cloud:false});await open(page,'planner');
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.locator('#pl-t').fill('An offline idea');await page.locator('#pl-add [type=submit]').click();
  await context.setOffline(true);await page.reload();await page.locator('.pl-open').filter({hasText:'An offline idea'}).waitFor();
  assert.equal(await page.locator('#pl-count').innerText(),'1 video in your workspace');await noOverflow(page);assert.deepEqual(errors,[]);
});

test('planner filters and full post editor fit narrow phones in dark mode',async t=>{
  const {page,errors}=await setup(t,{width:320});await open(page,'planner');
  await page.locator('.dx-top .theme').click();await page.locator('#pl-filters-toggle').click();await noOverflow(page);
  await page.locator('#pl-new').click();await page.locator('#post-title').fill('A narrow phone workflow');
  await page.locator('#tab-production').click();await page.locator('#post-task-template').click();await page.locator('#tab-brief').click();await page.locator('#post-notes').fill('A full brief');await noOverflow(page);
  assert.ok(await page.locator('#post-form [type=submit]').isEnabled());
  const save=await page.locator('#post-form [type=submit]').boundingBox();assert.ok(save.y>=0&&save.y+save.height<=844,'Save action stays in view while editing a long post');
  await page.screenshot({path:path.join(__dirname,'artifacts/narrow-dark-editor.png'),fullPage:true});assert.deepEqual(errors,[]);
});

test('public pages offer YouTube only and keep navigation usable on phones',async t=>{
  // Public/auth pages must be inspected signed out, before any account redirect.
  const {page,errors}=await setup(t,{width:390,authenticated:false});
  const otherNetworks=/instagram|linkedin|twitter|tiktok|facebook|pinterest|snapchat|threads|\bx\.com\b/i;
  for(const file of fs.readdirSync(root).filter(name=>name.endsWith('.html'))){
    assert.doesNotMatch(fs.readFileSync(path.join(root,file),'utf8'),otherNetworks,file+' must not promote another social network');
  }
  for(const file of ['index.html','about.html','contact.html','login.html','signup.html']){
    await page.goto(base+'/'+file);await noOverflow(page);
    assert.doesNotMatch(await page.locator('body').innerText(),otherNetworks);
  }
  await page.goto(base+'/index.html');await page.locator('summary').filter({hasText:'Does Vedhem support YouTube?'}).click();
  assert.match(await page.locator('details[open]').innerText(),/built for YouTube/);
  assert.deepEqual(errors,[]);
});
test('legacy posts remain editable while new posts and controls are YouTube only',async t=>{
  const {page,state,errors}=await setup(t);
  state.row={revision:1,payload:{items:[{id:'legacy',t:'My saved idea',ch:'Instagram',s:'idea',notes:'Keep this complete brief.',date:'',tasks:[{text:'Review the idea',done:false}]}]}};
  await open(page,'planner');await page.locator('.pl-open').filter({hasText:'My saved idea'}).waitFor();
  assert.equal(await page.locator('#pl-c,#pl-filter,#post-channel').count(),0);
  assert.doesNotMatch(await page.locator('#v-planner').innerText(),/Instagram|LinkedIn/);
  await page.locator('.pl-open').click();assert.equal(await page.locator('#post-notes').inputValue(),'Keep this complete brief.');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.row.payload.items[0].ch,'YouTube');assert.equal(state.row.payload.items[0].originalChannel,'Instagram');
  assert.equal(state.row.payload.items[0].tasks[0].text,'Review the idea');
  await page.locator('#pl-t').fill('A new YouTube video');await page.locator('#pl-add [type=submit]').click();
  await page.waitForFunction(()=>dx.items.length===2&&document.querySelector('#storage-status').textContent==='Synced to your account');assert.equal(state.row.payload.items[1].ch,'YouTube');
  assert.deepEqual(errors,[]);
});

test('homepage positions YouTube explicitly while custom plans stay usable',async t=>{
  const account=structuredClone(user);account.user_metadata.connections={};
  const {page,state,errors}=await setup(t,{account});
  await page.goto(base+'/index.html');assert.match(await page.locator('.hero .lead').innerText(),/YouTube/);
  assert.match(await page.locator('#features h2').innerText(),/Your YouTube workflow/);
  await page.locator('summary').filter({hasText:'Can I use Vedhem for custom ideas?'}).click();
  assert.match(await page.locator('details[open]').innerText(),/do not need to link a channel/);
  await open(page,'planner');await page.locator('#pl-new').click();await page.locator('#post-title').fill('A custom creative project');
  await chooseOption(page,'#post-format',{label:'Custom'});await page.locator('#post-notes').fill('A reusable idea and a practical checklist.');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.row.payload.items[0].format,'Other');assert.match(await page.locator('.pl-open').innerText(),/Custom/);
  await page.reload();await page.locator('.pl-open').filter({hasText:'A custom creative project'}).waitFor();
  await navigate(page,'ai');assert.equal(await page.locator('#ai-brief').isEnabled(),true);assert.deepEqual(errors,[]);
});
test('production copy guard rejects other brands, metadata and multi-platform promises',t=>{
  const {checkSiteCopy}=require('../scripts/check-site-copy.cjs');
  const temporary=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'vedhem-copy-'));t.after(()=>fs.rmSync(temporary,{recursive:true,force:true}));
  for(const text of ['<p>Instagram</p>','<meta content="LinkedIn">','<a href="https://x.com/example">Visit</a>','<h2>All social media platforms under one roof</h2>','<p>Every major platform</p>']){
    fs.writeFileSync(path.join(temporary,'page.html'),text);assert.throws(()=>checkSiteCopy(temporary),/YouTube-only copy check failed/);
  }
  fs.writeFileSync(path.join(temporary,'page.html'),'<h1>YouTube videos and Shorts</h1><p>Custom ideas welcome.</p>');
  assert.equal(checkSiteCopy(temporary),1);assert.ok(checkSiteCopy(root,{skipStudio:true})>10);
});

test('analytics uses matched counts for rates and exact view shares',async t=>{
  const {page}=await setup(t);await open(page,'analytics');
  await page.waitForFunction(()=>window.dx?.live?.videos.length===2);
  await page.evaluate(()=>window.dx.views.analytics.draw());
  const stats=await page.locator('[data-stats=an]').innerText();
  assert.match(stats,/7\.00%/); // Only the first upload has both likes and comments: (5 + 2) / 100.
  const rows=page.locator('.an-table tbody tr');
  assert.match(await rows.nth(0).innerText(),/66\.67%/);
  assert.match(await rows.nth(1).innerText(),/33\.33%/);
  assert.match(await rows.nth(1).innerText(),/6\.00%/);
  assert.match(await rows.nth(1).innerText(),/—/);
  assert.match(await page.locator('#an-summary').innerText(),/Top 5 upload view share\s+100\.00%\s+Top 2 of 2/);
  assert.equal(await page.locator('#an-details meter').count(),3);
  await page.evaluate(()=>{
    window.dx.live.videos=[5,10,50,5,20,10].map((v,i)=>({id:String(i),t:'Upload '+i,v,l:null,c:null,url:'https://example.test/'+i}));
    window.dx.views.analytics.draw();
  });
  assert.match(await page.locator('#an-summary').innerText(),/Top 5 upload view share\s+95\.00%\s+Top 5 of 6/);
});

test('analytics handles zero views, unavailable counts and empty snapshots',async t=>{
  const {page}=await setup(t);await open(page,'analytics');
  await page.waitForFunction(()=>window.dx?.live?.videos.length===2);
  await page.evaluate(()=>{
    window.dx.live.videos=[{id:'zero',t:'Zero views',v:0,l:0,c:0,url:'https://example.test/zero'},{id:'missing',t:'Missing views',v:null,l:4,c:null,url:'https://example.test/missing'}];
    window.dx.views.analytics.draw();
  });
  assert.doesNotMatch(await page.locator('#v-analytics').innerText(),/NaN|Infinity/);
  assert.equal(await page.locator('.an-table tbody tr').count(),1);
  assert.match(await page.locator('.an-table tbody').innerText(),/Zero views\s+0\s+—\s+0\s+—\s+0\s+—/);
  assert.equal(await page.locator('#an-details meter').count(),0);
  await page.evaluate(()=>{window.dx.live.videos=[];window.dx.views.analytics.draw();});
  assert.match(await page.locator('.an-table tbody').innerText(),/No upload statistics/);
  assert.doesNotMatch(await page.locator('#v-analytics').innerText(),/NaN|Infinity/);
});

test('calendar loads multiple history pages and shows old uploads on their actual dates',async t=>{
  const {page,context}=await setup(t);let requests=0;
  await context.route('**/api/uploads?**',route=>{
    requests++;const token=new URL(route.request().url()).searchParams.get('pageToken');
    return route.fulfill({contentType:'application/json',body:JSON.stringify({videos:[{id:token?'oldest':'older',t:token?'Oldest public video':'Older public video',date:token?'2019-02-28T12:00:00Z':'2020-02-29T12:00:00Z',url:'https://www.youtube.com/watch?v='+'c'.repeat(11)}],nextPageToken:token?null:'page-two'})});
  });
  await open(page,'calendar');
  await page.waitForFunction(()=>document.querySelector('#cal-history-load').textContent==='Upload history loaded');
  assert.equal(requests,2);
  assert.match(await page.locator('#cal-history-status').innerText(),/2 public uploads loaded/);
  await page.locator('#cal-oldest').click();
  assert.equal(await page.locator('#cal-date').inputValue(),'2019-02-28');
  await page.locator('#cal-prev').click();
  assert.equal(await page.locator('#cal-date').inputValue(),'2019-01-28');
  assert.equal(await page.locator('#cal [aria-pressed=true]').getAttribute('data-date'),'2019-01-28');
  await page.locator('#cal-next').click();
  assert.match(await page.locator('#cal-agenda').innerText(),/Oldest public video/);
  await page.locator('#cal-date').fill('2020-02-29');await page.locator('#cal-date').dispatchEvent('change');
  assert.equal(await page.locator('#cal [data-date]').count(),29);
  assert.match(await page.locator('#cal-agenda').innerText(),/Older public video/);
  await page.locator('#cal-date').fill('2019-02-28');await page.locator('#cal-date').dispatchEvent('change');
  assert.equal(await page.locator('#cal [data-date]').count(),28);
  assert.match(await page.locator('#cal-agenda').innerText(),/Oldest public video/);
  await noOverflow(page);
  await page.evaluate(()=>{window.dx.connections.youtube=null;window.dx.views.calendar.draw();});
  assert.doesNotMatch(await page.locator('#cal-agenda').innerText(),/Oldest public video/);
  assert.equal(await page.locator('#cal-history-load').innerText(),'Load all past uploads');
});

test('calendar keeps loaded history after failure and retries the failed page',async t=>{
  const {page,context}=await setup(t);let fail=true;const tokens=[];
  await context.route('**/api/uploads?**',route=>{
    const token=new URL(route.request().url()).searchParams.get('pageToken');tokens.push(token);
    if(token&&fail)return route.fulfill({status:503,contentType:'application/json',body:'{}'});
    return route.fulfill({contentType:'application/json',body:JSON.stringify({videos:token?[]:[{id:'historical',t:'Kept video',date:'2018-01-05T12:00:00Z'}],nextPageToken:token?null:'continue-here'})});
  });
  await open(page,'calendar');
  await page.waitForFunction(()=>document.querySelector('#cal-history-status').textContent.includes('Could not load'));
  await page.locator('#cal-date').fill('2018-01-05');await page.locator('#cal-date').dispatchEvent('change');
  assert.match(await page.locator('#cal-agenda').innerText(),/Kept video/);
  fail=false;await page.locator('#cal-history-load').click();
  await page.waitForFunction(()=>document.querySelector('#cal-history-load').textContent==='Upload history loaded');
  assert.deepEqual(tokens,[null,'continue-here','continue-here']);
});

test('YouTube video brief, guided production and publish tabs persist and drive the next step',async t=>{
  const {page,state,errors}=await setup(t,{width:1440});await open(page,'planner');
  await page.locator('#pl-new').click();await page.locator('#post-title').fill('Build a better home studio');
  await page.locator('#post-audience').fill('Creators recording in small rooms');
  await page.locator('#post-hook').fill('This one change makes a tiny room sound like a studio.');
  await page.locator('#post-thumbnail').fill('Before / after room, one light, big contrast');
  await page.locator('#post-notes').fill('Compare the untreated room with the final setup.');
  await chooseOption(page,'#post-state','draft');
  await page.locator('#tab-brief').focus();await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#tab-production').getAttribute('aria-selected'),'true');
  await page.locator('#post-task-template').click();await page.locator('#post-tasks [type=checkbox]').first().check();
  await chooseOption(page,'#post-priority','high');
  await page.locator('#post-url').fill('not-a-url');await page.locator('#tab-brief').click();await page.locator('#post-form [type=submit]').click();
  assert.equal(await page.locator('#tab-production').getAttribute('aria-selected'),'true','Invalid fields on a hidden tab must become visible');
  await page.locator('#post-url').fill('https://example.test/studio-script');
  await page.locator('#tab-publish').click();assert.match(await page.locator('#post-readiness').innerText(),/1 of 6.*complete/s);
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.match(await page.locator('.pl-next-task').innerText(),/Write the script & opening hook/);
  assert.match(await page.locator('#pl-focus').innerText(),/KEEP CREATING/);
  await page.reload();await page.locator('.pl-open').waitFor();await page.locator('#pl-focus button').click();
  assert.equal(await page.locator('#tab-production').getAttribute('aria-selected'),'true');
  await page.locator('#tab-brief').click();assert.equal(await page.locator('#post-audience').inputValue(),'Creators recording in small rooms');
  assert.equal(await page.locator('#post-thumbnail').inputValue(),'Before / after room, one light, big contrast');
  assert.equal(state.row.payload.items[0].hook,'This one change makes a tiny room sound like a studio.');
  await page.locator('#tab-production').click();for(const box of await page.locator('#post-tasks [type=checkbox]').all())await box.check();
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.match(await page.locator('.pl-next-task').innerText(),/Production complete/);
  await page.locator('#pl-search').fill('tiny room');assert.equal(await page.locator('.pl-item').count(),1);
  await page.locator('#pl-filters-toggle').click();await chooseOption(page,'#pl-format','Short');assert.equal(await page.locator('.pl-item').count(),0);
  await page.locator('#pl-clear').click();assert.equal(await page.locator('.pl-item').count(),1);
  assert.deepEqual(errors,[]);
});

test('dropdown arrows stay inset across dashboard, dialogs, themes and viewport sizes',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'planner');
  await page.evaluate(async()=>{
    const date=new Date();date.setDate(date.getDate()+3);
    for(const item of [
      {t:'A week without my phone',s:'idea',format:'Video'},
      {t:'My simple desk setup for better videos',s:'draft',format:'Video',tasks:[{text:'Record the desk tour',done:false}],priority:'high'},
      {t:'Three lighting fixes in 30 seconds',s:'scheduled',date:dx.day(date),time:'18:00',format:'Short',tasks:[{text:'Check captions',done:false}]},
      {t:'What I learned from my first 20 videos',s:'published',date:dx.day(),format:'Video'}
    ])await dx.saveItem({...item,ch:'YouTube'});
  });
  const checkSelects=async()=>{
    assert.equal(await page.locator('select:visible').count(),0,'System dropdowns must not be visible');
    const metrics=await page.locator('.glass-select-trigger:visible').evaluateAll(els=>els.map(el=>{const box=el.getBoundingClientRect(),arrow=el.querySelector('svg').getBoundingClientRect();return {id:el.id,inset:box.right-arrow.right,gap:arrow.left-el.querySelector('.glass-select-value').getBoundingClientRect().right};}));
    assert.ok(metrics.length);for(const m of metrics){assert.ok(m.inset>=16,m.id+' must have a 16px arrow inset');assert.ok(m.gap>=7,m.id+' text must not touch the arrow');}
  };
  await page.locator('#pl-filters-toggle').click();await checkSelects();await noOverflow(page);
  fs.mkdirSync(path.join(__dirname,'artifacts'),{recursive:true});
  await page.locator('#pl-filters-toggle').click();await page.screenshot({path:path.join(__dirname,'artifacts/youtube-planner-desktop.png'),fullPage:true});
  for(const theme of ['light','dark']){
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    for(const width of [1440,768,390,320]){
      await page.setViewportSize({width,height:900});await checkSelects();await noOverflow(page);
      await page.locator('#pl-new').click();
      for(const tab of ['brief','production','publish']){await page.locator('#tab-'+tab).click();await checkSelects();await noOverflow(page);assert.ok(await page.locator('#post-editor').evaluate(el=>el.scrollWidth<=el.clientWidth),'Dialog must fit its width');}
      await page.locator('#editor-close').click();
    }
  }
  await page.setViewportSize({width:390,height:844});await page.locator('[data-pl-view=list]').click();
  await page.screenshot({path:path.join(__dirname,'artifacts/youtube-planner-mobile-dark.png'),fullPage:true});
  await navigate(page,'ai');await noOverflow(page);
  assert.deepEqual(errors,[]);
});

test('custom matte menus support keyboard, dialog Escape, outside dismissal and mobile placement',async t=>{
  const {page,errors}=await setup(t,{width:390});await open(page,'planner');
  await page.locator('#pl-new').click();await page.locator('#post-title').fill('A video with a custom menu');
  const trigger=page.locator('#post-format-control'),menu=page.locator('#post-format-options');
  await trigger.click();assert.equal(await trigger.getAttribute('aria-expanded'),'true');
  assert.equal(await menu.locator('[role=option]').count(),3,'Legacy formats are preserved but not offered for new plans');
  assert.equal(await menu.locator('[aria-selected=true]').innerText(),'Video\n✓');
  const bounds=await menu.boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=390);assert.ok(bounds.y>=0&&bounds.y+bounds.height<=844);
  assert.notEqual(await menu.evaluate(el=>getComputedStyle(el).backdropFilter),'none');
  await page.keyboard.press('ArrowDown');assert.equal(await page.locator('#post-format').inputValue(),'Video','Arrows do not commit until Enter');
  await page.keyboard.press('Enter');assert.equal(await page.locator('#post-format').inputValue(),'Short');assert.equal(await menu.isVisible(),false);
  await trigger.click();await page.keyboard.press('Escape');assert.equal(await page.locator('#post-editor').evaluate(el=>el.open),true);assert.equal(await menu.isVisible(),false);
  await trigger.focus();await page.keyboard.press('c');await page.keyboard.press('Enter');assert.equal(await page.locator('#post-format').inputValue(),'Other');
  await trigger.click();await page.locator('#post-title').click();assert.equal(await menu.isVisible(),false);
  await trigger.click();await page.keyboard.press('Tab');assert.equal(await menu.isVisible(),false);
  await chooseOption(page,'#post-state','draft');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  await page.locator('.pl-card-actions .glass-select-trigger').click();await page.waitForTimeout(100);
  assert.equal(await page.locator('.pl-card-actions .glass-menu').isVisible(),true,'Menu stays open after the trigger scrolls into view');
  await page.screenshot({path:path.join(__dirname,'artifacts/custom-menu-mobile.png')});
  await page.keyboard.press('Escape');await page.locator('#pl-filters-toggle').click();await chooseOption(page,'#pl-format','Short');
  await page.locator('#pl-clear').click();assert.equal(await page.locator('#pl-format-control .glass-select-value').innerText(),'All formats');
  await page.evaluate(()=>document.documentElement.dataset.theme='dark');await page.locator('#pl-format-control').click();
  await page.waitForTimeout(100);assert.equal(await page.locator('#pl-format-options').isVisible(),true);await page.screenshot({path:path.join(__dirname,'artifacts/custom-menu-dark.png')});
  assert.deepEqual(errors,[]);
});

test('every planner card can be deleted directly and undo restores the complete saved plan',async t=>{
  const {page,state,errors}=await setup(t,{width:1440});await open(page,'planner');
  // These assertions inspect the cloud row; wait for initial sync before seeding it.
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent==='Synced to your account');
  await page.evaluate(async()=>{
    for(const s of ['idea','draft','scheduled','published'])await dx.saveItem({t:'Video in '+s,s,date:s==='scheduled'?'2027-01-04':'',hook:'Keep the hook',notes:'Keep the notes',tasks:[{text:'Keep the checklist',done:true}]});
  });
  assert.equal(await page.locator('.pl-delete').count(),4);
  const before=structuredClone(state.row.payload.items.find(i=>i.s==='draft'));
  await page.locator('.pl-delete').nth(1).click();
  await page.locator('#pl-undo').waitFor();assert.equal(await page.locator('#post-editor').evaluate(el=>el.open),false);
  assert.equal(await page.locator('.pl-item').count(),3);assert.ok(!state.row.payload.items.some(i=>i.id===before.id));
  await page.locator('#pl-undo-go').click();await page.waitForFunction(()=>dx.items.length===4);await page.locator('#pl-undo').waitFor({state:'hidden'});
  const restored=state.row.payload.items.find(i=>i.id===before.id);assert.equal(restored.hook,before.hook);assert.deepEqual(restored.tasks,before.tasks);assert.equal(restored.s,'draft');
  await page.locator('[data-pl-view=list]').click();await page.locator('#pl-search').fill('published');
  assert.equal(await page.locator('.pl-delete').count(),1);await page.locator('.pl-delete').click();await page.locator('#pl-undo').waitFor();
  assert.equal(await page.locator('.pl-item').count(),0);await page.locator('#pl-undo-go').click();await page.waitForFunction(()=>dx.items.length===4);await page.locator('#pl-undo').waitFor({state:'hidden'});
  await page.reload();await page.waitForFunction(()=>dx.items.length===4);assert.equal(await page.locator('.pl-delete').count(),4);
  assert.deepEqual(errors,[]);
});


test('consecutive card deletions can each be undone in order',async t=>{
  const {page,state}=await setup(t);await open(page,'planner');
  await page.evaluate(async()=>{for(const t of ['First idea','Second idea','Third idea'])await dx.saveItem({t,s:'idea'});});
  for(const title of ['First idea','Second idea']){
    await page.getByRole('button',{name:'Delete '+title,exact:true}).click();
    await page.waitForFunction(title=>document.querySelector('#pl-undo-text').textContent.includes(title),title);
  }
  assert.equal(await page.locator('.pl-item').count(),1);
  await page.locator('#pl-undo-go').click();await page.waitForFunction(()=>document.querySelector('#pl-undo-text').textContent.includes('First idea'));
  assert.equal(await page.locator('.pl-item').count(),2);
  await page.locator('#pl-undo-go').click();await page.locator('#pl-undo').waitFor({state:'hidden'});
  assert.deepEqual(state.row.payload.items.map(i=>i.t).sort(),['First idea','Second idea','Third idea']);
});

async function newScript(page,template='blank') {
  if(await page.locator('#sc-editor').isVisible()) await page.locator('#sc-back').click();
  await page.locator('#sc-new').click();await page.locator('[data-sc-template="'+template+'"]').click();
  await page.locator('#sc-editor').waitFor({state:'visible'});
}
async function scriptAction(page,id) {
  await page.locator('.sc-more summary').click();await page.locator(id).click();
}
test('dashboard theme control matches the homepage square shape and retains its theme',async t=>{
  const {page}=await setup(t,{width:1440});await page.goto(base+'/index.html');
  const shape=()=>page.locator('.theme').evaluate(el=>{const s=getComputedStyle(el);return [s.width,s.height,s.borderRadius,s.borderWidth];});
  const home=await shape();await open(page,'scripts');assert.deepEqual(await shape(),home);
  await page.locator('.theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.reload();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
});
test('scripts save the complete brief, support native undo and replacement, and estimate only spoken words',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'scripts');await newScript(page,'video');
  assert.equal(await page.locator('#sc-outline button').count(),5);
  await page.locator('#sc-title').fill('The first useful video');
  await page.locator('#sc-details-toggle').click();await page.locator('#sc-audience').fill('New creators');
  await page.locator('#sc-takeaway').fill('Make a useful first video');await page.locator('#sc-notes').fill('B-roll: desk and camera');
  await page.locator('#sc-body').fill('## Hook\n[Close-up of camera]\nOne two three four five six seven.\n\n## Story\nEight nine ten eleven twelve thirteen fourteen.');
  assert.equal(await page.locator('#sc-words').innerText(),'14 words');assert.equal(await page.locator('#sc-duration').innerText(),'~0:06 spoken');
  await chooseOption(page,'#sc-stage','ready');await page.locator('#sc-pin').click();
  await page.locator('#sc-pace').fill('210');assert.equal(await page.locator('#sc-duration').innerText(),'~0:04 spoken');
  const before=await page.locator('#sc-body').inputValue();await page.locator('#sc-body').focus();await page.keyboard.press('Control+End');
  await page.locator('[data-sc-insert=cue]').click();assert.match(await page.locator('#sc-body').inputValue(),/Visual: describe/);
  await page.keyboard.press('Control+z');assert.equal(await page.locator('#sc-body').inputValue(),before);
  await page.locator('#sc-find-toggle').click();await page.locator('#sc-find').fill('One');await page.locator('#sc-replacement').fill('$& First');
  await page.locator('#sc-replace').click();assert.match(await page.locator('#sc-body').inputValue(),/\$& First two/);
  await page.keyboard.press('Control+z');assert.equal(await page.locator('#sc-body').inputValue(),before);
  await page.reload();await page.locator('#sc-editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#sc-body').inputValue(),before);assert.equal(await page.locator('#sc-title').inputValue(),'The first useful video');
  assert.equal(await page.locator('#sc-audience').inputValue(),'New creators');assert.equal(await page.locator('#sc-notes').inputValue(),'B-roll: desk and camera');
  assert.equal(await page.locator('#sc-stage').inputValue(),'ready');assert.equal(await page.locator('#sc-pin').getAttribute('aria-pressed'),'true');
  await navigate(page,'planner');await navigate(page,'scripts');assert.equal(await page.locator('#sc-body').inputValue(),before);
  await page.screenshot({path:path.join(__dirname,'artifacts/desktop-scripts.png'),fullPage:true});assert.deepEqual(errors,[]);
});
test('script library supports search, filtering, duplication, delete undo, exports and backup import',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'scripts');await newScript(page);
  await page.locator('#sc-title').fill('Original script');await page.locator('#sc-body').fill('A useful original idea.');
  await scriptAction(page,'#sc-duplicate');assert.equal(await page.locator('.sc-list-item').count(),2);
  assert.equal(await page.locator('#sc-title').inputValue(),'Original script (copy)');
  await page.locator('#sc-back').click();
  await page.locator('#sc-search').fill('unmatched phrase');assert.equal(await page.locator('.sc-list-item').count(),0);
  await page.locator('#sc-search').fill('');await chooseOption(page,'#sc-filter','ready');assert.equal(await page.locator('.sc-list-item').count(),0);
  await chooseOption(page,'#sc-filter','all');await page.locator('.sc-list-item').filter({hasText:'Original script (copy)'}).click();page.once('dialog',d=>d.accept());await scriptAction(page,'#sc-delete');
  assert.equal(await page.locator('.sc-list-item').count(),1);await page.locator('#sc-undo-button').click();assert.equal(await page.locator('.sc-list-item').count(),2);
  const exporting=page.waitForEvent('download');await scriptAction(page,'#sc-markdown');const exported=await exporting;
  assert.equal(exported.suggestedFilename(),'Original script copy.md');assert.match(fs.readFileSync(await exported.path(),'utf8'),/# Original script \(copy\)\n\nA useful original idea\./);
  await page.locator('#sc-back').click();await page.locator('.sc-library-menu summary').click();
  const backup=page.waitForEvent('download');await page.locator('#sc-backup').click();const saved=await backup;
  const data=JSON.parse(fs.readFileSync(await saved.path(),'utf8'));assert.equal(data.scripts.length,2);
  await page.locator('#sc-import-file').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await page.waitForFunction(()=>document.querySelector('#sc-count').textContent==='4');
  const ids=await page.locator('.sc-list-item').evaluateAll(els=>els.map(el=>el.dataset.scId));assert.equal(new Set(ids).size,4);
  await page.locator('#sc-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{invalid')});
  await page.waitForFunction(()=>document.querySelector('#workspace-status').textContent.includes('not a valid JSON'));
  assert.equal(await page.locator('.sc-list-item').count(),4);assert.deepEqual(errors,[]);
});
test('scripts fit narrow screens and dark focus mode, and the rehearsal scroll pauses and restarts',async t=>{
  const {page,errors}=await setup(t,{width:320});await open(page,'scripts');await newScript(page,'short');
  await page.locator('#sc-title').fill('A small-screen story');await page.locator('#sc-body').fill('## Opening\n[An invisible cue]\n'+('This is a line to practise aloud.\n\n'.repeat(40)));
  await page.locator('.theme').click();await noOverflow(page);await page.locator('#sc-focus').click();await noOverflow(page);
  assert.equal(await page.locator('#dx-side').evaluate(el=>el.inert),true);
  await page.screenshot({path:path.join(__dirname,'artifacts/mobile-scripts-focus.png'),fullPage:true});
  await page.keyboard.press('Escape');assert.equal(await page.locator('#sc-focus').getAttribute('aria-pressed'),'false');
  await page.locator('#sc-read').click();await page.locator('#sc-prompter').waitFor({state:'visible'});
  assert.doesNotMatch(await page.locator('#sc-prompter-text').innerText(),/invisible cue|Opening/);
  assert.equal(await page.locator('#sc-prompter-scroll').evaluate(el=>el.scrollTop),0);
  await page.locator('#sc-speed').fill('10');await page.locator('#sc-play').click();
  await page.waitForFunction(()=>document.querySelector('#sc-prompter-scroll').scrollTop>3);
  await page.locator('#sc-play').click();const paused=await page.locator('#sc-prompter-scroll').evaluate(el=>el.scrollTop);
  await page.waitForTimeout(120);assert.equal(await page.locator('#sc-prompter-scroll').evaluate(el=>el.scrollTop),paused);
  await page.locator('#sc-restart').click();assert.equal(await page.locator('#sc-prompter-scroll').evaluate(el=>el.scrollTop),0);
  await page.keyboard.press('Escape');assert.equal(await page.locator('#sc-prompter').evaluate(el=>el.open),false);
  await page.screenshot({path:path.join(__dirname,'artifacts/mobile-scripts.png'),fullPage:true});assert.deepEqual(errors,[]);
});
test('scripts isolate accounts and preserve both versions when another tab changes storage',async t=>{
  const {page,context,errors}=await setup(t,{width:1440});await open(page,'scripts');await newScript(page);
  await page.locator('#sc-title').fill('My script');await page.locator('#sc-body').fill('My first version');
  const other=await context.newPage();await open(other,'scripts');await other.locator('.sc-list-item').first().click();await other.locator('#sc-body').fill('The version from another tab');
  await page.locator('#sc-recovery').waitFor({state:'visible'});assert.equal(await page.locator('#sc-body').inputValue(),'My first version');
  await page.locator('#sc-body').fill('Keep this local version too');
  await page.locator('#sc-recover-copy').click();assert.equal(await page.locator('.sc-list-item').count(),2);
  const docs=await page.evaluate(id=>JSON.parse(localStorage.getItem('vedhem-scripts-v1:'+id)).scripts,user.id);
  assert.deepEqual(docs.map(d=>d.body).sort(),['Keep this local version too','The version from another tab']);
  const account=structuredClone(user);account.id='33333333-3333-4333-8333-333333333333';
  const isolated=await setup(t,{account});await isolated.context.addInitScript(({id,docs})=>localStorage.setItem('vedhem-scripts-v1:'+id,JSON.stringify({version:1,scripts:docs})),{id:user.id,docs});
  await open(isolated.page,'scripts');assert.equal(await isolated.page.locator('.sc-list-item').count(),0);assert.deepEqual(errors,[]);
});
test('script storage failures retain the draft and offer a usable export without claiming it is saved',async t=>{
  const {page,context}=await setup(t,{width:1440});
  await context.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key.startsWith('vedhem-scripts-v1:'))throw new DOMException('Full','QuotaExceededError');return set.call(this,key,value);};});
  await open(page,'scripts');await newScript(page);await page.locator('#sc-body').fill('Words that must not disappear');
  assert.match(await page.locator('#sc-save-state').innerText(),/Not saved/);
  const download=page.waitForEvent('download');await scriptAction(page,'#sc-export');const exported=await download;
  assert.match(fs.readFileSync(await exported.path(),'utf8'),/Words that must not disappear/);
  await navigate(page,'planner');await navigate(page,'scripts');assert.equal(await page.locator('#sc-body').inputValue(),'Words that must not disappear');
});


test('scripts separate library browsing from writing and keep details optional on desktop and phones',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'scripts');
  assert.equal(await page.locator('#sc-library-screen').isVisible(),true);
  await newScript(page);await page.locator('#sc-title').fill('The story behind the first video');
  await page.locator('#sc-body').fill('## A small beginning\nThe first video was not perfect. But it taught me something I could never learn by waiting.\n\n## What changed\nI stopped trying to make everything look finished. I started paying attention to what was useful.\n\n[Visual: the first rough sketch next to the finished result]\n\nThe real progress came from making one thing, sharing it, and listening.');
  assert.equal(await page.locator('#sc-library-screen').isVisible(),false);
  assert.equal(await page.locator('#sc-details').isVisible(),false);
  await page.locator('#sc-details-toggle').click();await chooseOption(page,'#sc-stage','ready');
  await page.locator('#sc-audience').fill('Creators making their first video');
  await page.locator('#sc-details-close').click();
  await page.screenshot({path:path.join(__dirname,'artifacts/scripts-redesign-editor.png'),fullPage:true});
  await newScript(page);await page.locator('#sc-title').fill('Three ways to find your next idea');
  await page.locator('#sc-body').fill('Start with the questions people keep asking you. A useful idea is often hiding in plain sight.');
  await page.locator('#sc-back').click();await noOverflow(page);
  assert.equal(await page.locator('.sc-list-item').count(),2);
  const columns=await page.locator('.sc-column-head>span').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().x));
  const row=await page.locator('.sc-list-item').first().locator(':scope>span').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().x));
  assert.equal(row.length,4);row.forEach((x,i)=>assert.ok(Math.abs(x-columns[i])<2,'Library columns must align with their headings'));
  await page.screenshot({path:path.join(__dirname,'artifacts/scripts-redesign-library.png'),fullPage:true});
  await page.reload();await page.locator('#sc-library-screen').waitFor({state:'visible'});
  await page.locator('.sc-list-item').filter({hasText:'The story behind the first video'}).click();
  await page.locator('#sc-details-toggle').click();assert.match(await page.locator('#sc-stage-control').innerText(),/Ready to record/);
  await page.locator('#sc-details-close').click();await page.setViewportSize({width:390,height:844});
  await page.locator('.theme').click();await noOverflow(page);
  await page.waitForFunction(()=>{const title=document.querySelector('#sc-title');return title.clientHeight>=title.scrollHeight;});
  await page.screenshot({path:path.join(__dirname,'artifacts/scripts-redesign-mobile.png'),fullPage:true});
  await page.locator('#sc-details-toggle').click();assert.equal(await page.locator('.sc-page').isVisible(),false);
  await noOverflow(page);await page.locator('#sc-notes').fill('Keep the opening shot simple.');
  await page.keyboard.press('Escape');assert.equal(await page.locator('.sc-page').isVisible(),true);
  assert.equal(await page.locator('#sc-details-toggle').evaluate(el=>el===document.activeElement),true);
  await page.locator('#sc-back').click();await page.reload();await page.locator('#sc-library-screen').waitFor({state:'visible'});
  await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/scripts-redesign-mobile-library.png'),fullPage:true});
  await page.locator('.sc-list-item').filter({hasText:'The story behind the first video'}).click();
  assert.equal(await page.locator('#sc-notes').inputValue(),'Keep the opening shot simple.');
  assert.deepEqual(errors,[]);
});

test('a video plan creates one linked script, carries its brief, and completes only the script task when ready',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'planner');
  await page.locator('#pl-new').click();await page.locator('#post-title').fill('My first YouTube setup');
  await page.locator('#post-audience').fill('Creators filming their first video');await page.locator('#post-hook').fill('You can start with the camera you already own.');
  await page.locator('#post-notes').fill('Show the lighting, sound, and camera placement.');
  await page.locator('#tab-production').click();await page.locator('#post-task-template').click();
  await page.locator('#post-script-open').click();await page.locator('#v-scripts').waitFor({state:'visible'});
  assert.equal(await page.locator('#post-editor').evaluate(el=>el.open),false);
  assert.equal(await page.locator('#sc-title').inputValue(),'My first YouTube setup');
  assert.match(await page.locator('#sc-body').inputValue(),/camera you already own/);assert.match(await page.locator('#sc-body').inputValue(),/lighting, sound/);
  assert.equal(await page.locator('#sc-audience').inputValue(),'Creators filming their first video');
  const firstId=await page.evaluate(()=>JSON.parse(localStorage.getItem('vedhem-scripts-v1:'+dx.user.id)).scripts[0].id);
  await page.locator('#sc-body').fill('A complete spoken script that belongs to this video.');
  await page.locator('#sc-view-plan').click();await page.locator('#post-editor').waitFor({state:'visible'});
  assert.equal(await page.locator('#post-script-open').innerText(),'Open script');
  await page.locator('#post-script-open').click();await page.locator('#v-scripts').waitFor({state:'visible'});
  assert.equal(await page.locator('#sc-body').inputValue(),'A complete spoken script that belongs to this video.');
  await page.locator('#sc-details-toggle').click();await chooseOption(page,'#sc-stage','ready');
  await page.waitForFunction(()=>dx.items[0]?.tasks?.find(t=>t.text==='Write the script & opening hook')?.done);
  const tasks=await page.evaluate(()=>dx.items[0].tasks);assert.equal(tasks.filter(t=>t.done).length,1);assert.equal(tasks.length,6);
  await page.reload();await page.locator('#sc-editor').waitFor({state:'visible'});
  const scripts=await page.evaluate(()=>JSON.parse(localStorage.getItem('vedhem-scripts-v1:'+dx.user.id)).scripts);
  assert.equal(scripts.length,1);assert.equal(scripts[0].id,firstId);assert.equal(scripts[0].planId,await page.evaluate(()=>dx.items[0].id));
  await page.setViewportSize({width:390,height:844});await noOverflow(page);await page.locator('#sc-view-plan').click();
  await page.locator('#post-editor').waitFor({state:'visible'});await noOverflow(page);assert.equal(await page.locator('#post-title').inputValue(),'My first YouTube setup');
  assert.deepEqual(errors,[]);
});

test('existing scripts link without copying, reject occupied plans, and survive plan deletion and undo',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page,'scripts');await newScript(page);
  await page.locator('#sc-title').fill('An existing script');await page.locator('#sc-body').fill('Keep these original words.');
  await page.evaluate(async()=>{await dx.saveItem({t:'The linked video',s:'draft'});await dx.saveItem({t:'Another video',s:'idea'});});
  await page.locator('#sc-link-plan').click();
  const planId=await page.evaluate(()=>dx.items.find(i=>i.t==='The linked video').id);
  await chooseOption(page,'#sc-link-video',planId);await page.locator('#sc-link-form [type=submit]').click();
  await page.locator('#sc-link-dialog').waitFor({state:'hidden'});assert.match(await page.locator('#sc-plan-label').innerText(),/The linked video/);
  assert.equal(await page.locator('#sc-body').inputValue(),'Keep these original words.');
  await scriptAction(page,'#sc-duplicate');assert.equal(await page.locator('#sc-view-plan').isVisible(),false);
  await page.locator('#sc-link-plan').click();await chooseOption(page,'#sc-link-video',planId);await page.locator('#sc-link-form [type=submit]').click();
  assert.match(await page.locator('#sc-link-error').innerText(),/already has a script/);await page.locator('#sc-link-close').click();
  await page.locator('#sc-back').click();await page.locator('.sc-list-item').filter({hasText:'An existing script'}).filter({hasNotText:'(copy)'}).click();
  await page.locator('#sc-view-plan').click();await page.locator('#post-editor').waitFor({state:'visible'});await page.locator('#post-delete').click();
  await page.locator('#post-editor').waitFor({state:'hidden'});await navigate(page,'scripts');
  assert.match(await page.locator('#sc-plan-label').innerText(),/plan removed/);assert.equal(await page.locator('#sc-body').inputValue(),'Keep these original words.');
  await page.locator('#pl-undo-go').click();await page.waitForFunction(()=>dx.items.some(i=>i.t==='The linked video'));
  assert.equal(await page.locator('#sc-view-plan').isVisible(),true);
  await page.locator('#sc-unlink-plan').click();assert.equal(await page.locator('#sc-view-plan').isVisible(),false);
  assert.equal(await page.evaluate(()=>dx.items.length),2);assert.equal(await page.locator('#sc-body').inputValue(),'Keep these original words.');
  assert.deepEqual(errors,[]);
});

test('planner can attach an existing ready script and invalid video plans create no dangling scripts',async t=>{
  const {page,errors}=await setup(t,{width:390});await open(page,'scripts');await newScript(page);
  await page.locator('#sc-title').fill('A finished script');await page.locator('#sc-body').fill('A finished recording script.');
  await page.locator('#sc-details-toggle').click();await chooseOption(page,'#sc-stage','ready');await page.locator('#sc-details-close').click();
  await navigate(page,'planner');await page.locator('#pl-new').click();await page.locator('#post-title').fill('Video to connect');
  await page.locator('#post-script-link').click();await page.locator('#sc-link-dialog').waitFor({state:'visible'});
  const scriptId=await page.evaluate(()=>JSON.parse(localStorage.getItem('vedhem-scripts-v1:'+dx.user.id)).scripts[0].id);
  await chooseOption(page,'#sc-link-script',scriptId);await page.locator('#sc-link-form [type=submit]').click();
  await page.locator('#sc-link-dialog').waitFor({state:'hidden'});await page.waitForFunction(()=>dx.items[0]?.tasks?.some(t=>t.done));
  assert.equal(await page.locator('#sc-body').inputValue(),'A finished recording script.');
  await navigate(page,'planner');await page.locator('#pl-new').click();await page.locator('#post-title').fill('Missing date');
  await chooseOption(page,'#post-state','scheduled');await page.locator('#post-script-open').click();
  assert.match(await page.locator('#post-error').innerText(),/Choose a date/);
  assert.equal(await page.evaluate(()=>dx.items.length),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('vedhem-scripts-v1:'+dx.user.id)).scripts.length),1);
  assert.deepEqual(errors,[]);
});

async function setupTeam(t,{role='owner'}={}){
 const fixture=await setup(t,{width:390}),{context}=fixture;
 const team={workspace:{id:'shared-workspace',name:'Creator team',owner_id:role==='owner'?user.id:'someone-else',created_at:new Date().toISOString()},projects:[],comments:[],invites:[],conflict:false};
 await context.route('**/rest/v1/**',async route=>{
  const req=route.request(),url=new URL(req.url()),name=url.pathname.split('/').at(-1),args=req.method()==='POST'?req.postDataJSON():{};
  const json=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(name==='team_workspaces')return json([team.workspace]);if(name==='team_projects')return json(team.projects);if(name==='team_invites')return json(team.invites);if(name==='team_comments')return json(team.comments);
  if(name==='team_people')return json([{user_id:user.id,email:user.email,role}]);
  if(name==='team_invite'){team.invites.push({id:'invite',email:args.invite_email,role:args.invite_role,expires_at:'2099-01-01'});return json(null);}
  if(name==='team_project_save'){
   if(team.conflict)return json({message:'Project changed or was removed. Copy your draft, then reload the project.'},409);
   const row={id:args.project_id||'project-1',workspace_id:team.workspace.id,data:args.project_data,revision:2,updated_at:new Date().toISOString()};team.projects=team.projects.filter(p=>p.id!==row.id).concat(row);return json(row);
  }
  if(name==='team_comment'){team.comments.push({id:'comment',project_id:args.project_id,user_id:user.id,body:args.comment_body,created_at:new Date().toISOString()});return json(null);}
  return route.fallback();
 });return {...fixture,team};
}
test('team workspace supports owner invitations, shared scripts, assignments and discussion on phones',async t=>{
 const {page,team,errors}=await setupTeam(t);await open(page,'workspace');await page.locator('[data-workspace]').click();
 await page.locator('#team-owner').waitFor({state:'visible'});await page.locator('#team-email').fill('writer@example.test');await page.locator('#team-invite [type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#team-pending').textContent.includes('writer@example.test'));assert.equal(team.invites[0].role,'editor');
 await page.locator('#team-new-project').click();await page.locator('#team-project-title').fill('A shared video');await page.locator('#team-script').fill('A script the team can edit.');
 await chooseOption(page,'#team-assignee',user.id);await page.locator('#team-task-add').click();await page.getByLabel('Production task 1',{exact:true}).fill('Write script');await page.getByLabel('Complete task 1',{exact:true}).check();await page.locator('#team-task-add').click();await page.getByLabel('Production task 2',{exact:true}).fill('Record video');await page.locator('#team-project-save').click();
 await page.locator('#team-editor').waitFor({state:'hidden'});await page.locator('[data-project]').click();
 assert.equal(await page.locator('#team-script').inputValue(),'A script the team can edit.');assert.equal(team.projects[0].data.assignee,user.id);assert.equal(team.projects[0].data.tasks[0].done,true);
 await page.locator('#team-comment-body').fill('The opening is ready for review.');await page.locator('#team-comment-form [type=submit]').click();
 await page.waitForFunction(()=>document.querySelector('#team-comment-list').textContent.includes('ready for review'));await noOverflow(page);
 await page.screenshot({path:path.join(__dirname,'artifacts/team-project-mobile.png'),fullPage:true});assert.deepEqual(errors,[]);
});
test('team revision conflicts preserve editable text and provide draft export',async t=>{
 const {page,team}=await setupTeam(t);team.projects=[{id:'project-1',revision:1,data:{title:'Concurrent video',script:'Original',tasks:[],stage:'draft'}}];await open(page,'workspace');await page.locator('[data-workspace]').click();await page.locator('[data-project]').click();
 await page.locator('#team-script').fill('My unsaved draft');team.conflict=true;await page.locator('#team-project-save').click();
 await page.waitForFunction(()=>document.querySelector('#team-project-error').textContent.includes('Project changed'));assert.match(await page.locator('#team-project-error').innerText(),/Project changed/);assert.equal(await page.locator('#team-script').inputValue(),'My unsaved draft');
 const downloading=page.waitForEvent('download');await page.locator('#team-draft-export').click();const downloaded=await downloading;assert.match(fs.readFileSync(await downloaded.path(),'utf8'),/My unsaved draft/);
 page.once('dialog',d=>d.dismiss());await page.locator('#team-editor-close').click();assert.equal(await page.locator('#team-editor').evaluate(el=>el.open),true);
});
test('team viewers can read scripts and comment while editing and owner controls stay unavailable',async t=>{
 const {page,team}=await setupTeam(t,{role:'viewer'});team.projects=[{id:'project-1',revision:1,data:{title:'Read and review',script:'Review this script',tasks:[],stage:'review'}}];await open(page,'workspace');await page.locator('[data-workspace]').click();await page.locator('[data-project]').click();
 assert.equal(await page.locator('#team-project-fields').evaluate(el=>el.disabled),true);assert.equal(await page.locator('#team-project-save').isVisible(),false);assert.equal(await page.locator('#team-owner').isVisible(),false);
 await page.locator('#team-comment-body').fill('A viewer can give feedback');await page.locator('#team-comment-form [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#team-comment-list').textContent.includes('give feedback'));
});
test('unconfigured team storage shows a setup message and personal planner remains usable',async t=>{
 const {page}=await setup(t);await open(page,'workspace');await page.waitForFunction(()=>document.querySelector('#team-status').textContent.includes('not enabled'));
 await navigate(page,'planner');await page.locator('#pl-t').fill('My personal video');await page.locator('#pl-add [type=submit]').click();await page.waitForFunction(()=>dx.items.some(i=>i.t==='My personal video'));
});

 test('free accounts see the Pro lock and verified admin entitlement unlocks AI',async t=>{const {page,state}=await setup(t);state.pro=false;await open(page,'ai');await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});assert.equal(await page.locator('.ai-chat').evaluate(el=>el.inert),true);await navigate(page,'settings');await page.waitForFunction(()=>document.querySelector('#billing-plan').textContent==='Vedhem Free');state.admin=true;state.pro=true;await page.locator('#billing-refresh').click();await page.waitForFunction(()=>document.querySelector('#billing-plan').textContent.includes('Admin'));await navigate(page,'ai');await page.locator('.ai-chat').waitFor({state:'visible'});});

 test('AI pricing modal blurs the background and paid chat presents a quiet canvas and working suggestions',async t=>{const {page,state,errors}=await setup(t,{width:390});state.pro=false;await open(page,'ai');await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});assert.match(await page.locator('#ai-pricing-dialog').innerText(),/₹2,999/);assert.match(await page.locator('#ai-pricing-dialog').evaluate(el=>getComputedStyle(el,'::backdrop').backdropFilter),/blur/);await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/ai-pricing-mobile.png'),fullPage:true});await page.locator('#ai-pricing-view').click();await page.locator('#v-settings').waitFor({state:'visible'});assert.equal(await page.locator('#ai-pricing-dialog').evaluate(el=>el.open),false);state.pro=true;await navigate(page,'ai');await page.waitForFunction(()=>!document.querySelector('.ai-chat').inert);assert.match(await page.locator('.ai-welcome h2').innerText(),/What are we creating today/);assert.equal(await page.locator('#v-ai [data-name],#v-ai .ai-mark').count(),0);await page.locator('.ai-prompts [data-prompt]').nth(1).click();assert.match(await page.locator('#ai-brief').inputValue(),/hook/);await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/ai-chat-mobile.png'),fullPage:true});state.aiReady=false;assert.deepEqual(errors,[]);});

test('unverified access stays neutral until Free is confirmed and free chat never paints',async t=>{
 const {page,context,state,errors}=await setup(t);state.pro=false;
 let release;const pending=new Promise(resolve=>release=resolve);t.after(()=>release());
 await context.route('**/api/billing/status',async route=>{await pending;await route.fulfill({contentType:'application/json',body:JSON.stringify({pro:false,admin:false})});});
 await context.addInitScript(()=>{
  window.chatFrames=0;
  const sample=()=>{for(const el of document.querySelectorAll('#v-ai .ai-heading,#v-ai .ai-chat'))if(el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'){window.chatFrames++;break;}requestAnimationFrame(sample);};requestAnimationFrame(sample);
 });
 await open(page,'ai');await page.locator('#ai-lock').waitFor({state:'visible'});
 assert.equal(await page.locator('#ai-pricing-dialog').evaluate(el=>el.open),false,'Unknown access must not display pricing');
 assert.equal(await page.locator('.ai-chat').isVisible(),false);assert.equal(await page.locator('.ai-heading').isVisible(),false);
 release();await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#ai-pricing-status').textContent.includes('Free'));
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await page.evaluate(()=>window.chatFrames),0,'A free account must never paint the chat, including the first frame');
 await page.locator('#ai-pricing-close').click();await page.locator('#v-overview').waitFor({state:'visible'});
 await navigate(page,'ai');await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});
 await page.locator('#ai-pricing-refresh').click();await page.waitForFunction(()=>!document.querySelector('#ai-pricing-refresh').disabled);
 assert.equal(await page.evaluate(()=>window.chatFrames),0);assert.deepEqual(errors,[]);
});

for(const admin of [false,true])test((admin?'Admin':'Paid')+' cold load and repeat AI entry never open pricing',async t=>{
 const {page,context,errors}=await setup(t);
 let release;const pending=new Promise(resolve=>release=resolve);t.after(()=>release());
 await context.route('**/api/billing/status',async route=>{await pending;await route.fulfill({contentType:'application/json',body:JSON.stringify({pro:true,admin,aiReady:true})});});
 await context.addInitScript(()=>{window.pricingOpens=0;const show=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){if(this.id==='ai-pricing-dialog')window.pricingOpens++;return show.call(this);};});
 await open(page,'ai');await page.locator('#ai-lock').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>window.pricingOpens),0);assert.equal(await page.locator('.ai-chat').isVisible(),false);
 release();await page.locator('.ai-chat').waitFor({state:'visible'});
 await navigate(page,'overview');await navigate(page,'ai');await page.locator('.ai-chat').waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>window.pricingOpens),0,'Pricing must never open, even transiently, for verified Pro or admin');assert.deepEqual(errors,[]);
});

test('failed AI access verification offers retry without pricing or chat',async t=>{
 const {page,context,errors}=await setup(t);
 await context.route('**/api/billing/status',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Plan check unavailable.'})}));
 await context.route('**/rest/v1/rpc/billing_access',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({message:'Unavailable'})}));
 await open(page,'ai');await page.locator('#ai-access-retry').waitFor({state:'visible'});
 assert.equal(await page.locator('#ai-pricing-dialog').evaluate(el=>el.open),false);assert.equal(await page.locator('.ai-chat').isVisible(),false);assert.match(await page.locator('#ai-lock-message').innerText(),/unavailable/i);assert.deepEqual(errors,[]);
});

test('returning to AI hides an earlier Pro chat until the new access check completes',async t=>{
 const {page,context,errors}=await setup(t);await open(page,'ai');await page.locator('.ai-chat').waitFor({state:'visible'});await navigate(page,'overview');
 let release;const pending=new Promise(resolve=>release=resolve);t.after(()=>release());
 await context.route('**/api/billing/status',async route=>{await pending;await route.fulfill({contentType:'application/json',body:JSON.stringify({pro:false,admin:false})});});
 await navigate(page,'ai');assert.equal(await page.locator('.ai-chat').isVisible(),false);assert.equal(await page.locator('.ai-heading').isVisible(),false);
 release();await page.locator('#ai-pricing-dialog').waitFor({state:'visible'});assert.equal(await page.locator('.ai-chat').isVisible(),false);assert.deepEqual(errors,[]);
});

test('verified database admin can open chat when billing backend is unavailable',async t=>{const {page,context,errors}=await setup(t);await context.route('**/api/billing/status',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:'Billing is not configured yet.'})}));await context.route('**/rest/v1/rpc/billing_access',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({pro:true,admin:true,used:0,limit:100,expiresAt:null})}));await open(page,'settings');await page.waitForFunction(()=>document.querySelector('#billing-plan').textContent.includes('Admin'));await navigate(page,'ai');await page.waitForFunction(()=>!document.querySelector('.ai-chat').inert);assert.equal(await page.locator('#ai-pricing-dialog').evaluate(el=>el.open),false);await page.locator('#ai-brief').fill('My draft');await page.locator('#ai-generate').click();await page.waitForFunction(()=>document.querySelector('#ai-status').textContent.includes('Replies will be available'));assert.equal(await page.locator('#ai-brief').inputValue(),'My draft');assert.deepEqual(errors,[]);});

test('black dark-mode canvas keeps layered cards and controls consistent across every page',async t=>{
 const contrast=(fg,bg)=>{const l=s=>{const rgb=s.match(/[\d.]+/g).slice(0,3).map(n=>{const v=Number(n)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};return (Math.max(l(fg),l(bg))+.05)/(Math.min(l(fg),l(bg))+.05);};
 const publicPages=['index','about','contact','privacy','login','signup','forgot','reset'];
 const {page,context,errors}=await setup(t,{width:1440,authenticated:false});await context.addInitScript(()=>localStorage.setItem('vedhem-theme','dark'));
 let sharedBackground;
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const name of publicPages){
   await page.goto(base+'/'+name+'.html');await page.locator('body').waitFor({state:'visible'});
   const colors=await page.evaluate(()=>{const s=getComputedStyle(document.body),card=document.querySelector('.au-card,.pv-card,.ct-form,.ab-box,.card');return{background:s.backgroundColor,text:s.color,card:card?getComputedStyle(card).backgroundColor:null};});
   assert.equal(colors.background,'rgb(0, 0, 0)',name+' must use a pure-black base');
   sharedBackground??=colors.background;assert.equal(colors.background,sharedBackground,'Every page must use the same dark canvas');
   assert.ok(contrast(colors.text,colors.background)>=4.5,name+' body text must have readable contrast');
   if(colors.card){assert.notEqual(colors.card,colors.background,name+' cards must be distinct from the page');assert.ok(contrast(colors.text,colors.card)>=4.5);}
   await noOverflow(page);
   if(width===1440&&name==='index')await page.screenshot({path:path.join(__dirname,'artifacts/dark-home-desktop.png')});
   if(width===390&&name==='login')await page.screenshot({path:path.join(__dirname,'artifacts/dark-login-mobile.png'),fullPage:true});
  }
 }
 const account=structuredClone(user);account.user_metadata.onboarded=false;const onboarding=await setup(t,{account});await onboarding.context.addInitScript(()=>localStorage.setItem('vedhem-theme','dark'));await onboarding.page.goto(base+'/onboarding.html');await onboarding.page.locator('.ob').waitFor({state:'visible'});assert.equal(await onboarding.page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),sharedBackground);
 const dashboard=await setup(t,{width:1440});await dashboard.context.addInitScript(()=>localStorage.setItem('vedhem-theme','dark'));await open(dashboard.page,'overview');
 const layers=await dashboard.page.evaluate(()=>{const color=s=>getComputedStyle(document.querySelector(s)).backgroundColor;return {page:color('.dx-main'),card:color('.db-card'),nav:color('.dx-side')};});
 assert.equal(layers.page,sharedBackground);assert.notEqual(layers.page,layers.card);assert.notEqual(layers.nav,layers.card);
 await dashboard.page.screenshot({path:path.join(__dirname,'artifacts/dark-dashboard-desktop.png'),fullPage:true});
 for(const section of ['overview','analytics','planner','scripts','ai','map','calendar','workspace','settings']){
  await navigate(dashboard.page,section);await noOverflow(dashboard.page);
  const selected=dashboard.page.locator('.dx-nav a[aria-current=page]');await selected.hover();
  assert.equal(await selected.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(56, 56, 56)','Selected sections must stay grey on hover');
  await dashboard.page.mouse.move(1000,0);
 }
 await navigate(dashboard.page,'planner');await dashboard.page.locator('#pl-new').click();
 const dialog=await dashboard.page.locator('#post-editor').evaluate(el=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el).color}));assert.notEqual(dialog.background,layers.page);assert.ok(contrast(dialog.text,dialog.background)>=4.5);
 await dashboard.page.setViewportSize({width:390,height:844});await noOverflow(dashboard.page);await dashboard.page.screenshot({path:path.join(__dirname,'artifacts/dark-project-dialog-mobile.png'),fullPage:true});
 await dashboard.page.locator('#editor-close').click();await dashboard.page.locator('.theme').click();assert.equal(await dashboard.page.locator('html').getAttribute('data-theme'),'light');assert.notEqual(await dashboard.page.locator('.dx-main').evaluate(el=>getComputedStyle(el).backgroundColor),sharedBackground);
 assert.deepEqual(errors,[]);assert.deepEqual(dashboard.errors,[]);assert.deepEqual(onboarding.errors,[]);
});


test('Studio button connects the original agency files with homepage and dashboard',async t=>{
 const {page,context,errors}=await setup(t,{width:390});
 for(const width of [320,390,900,1440]){
  await page.setViewportSize({width,height:900});await page.goto(base+'/index.html');
  assert.equal(await page.locator('nav.links a[href="https://vedhem.vercel.app/studio"]').count(),1);
  assert.equal(await page.locator('nav.links a').nth(4).innerText(),'About');assert.equal(await page.locator('nav.links a').nth(5).innerText(),'Studio');
  assert.equal(await page.locator('nav.mnav a[href="https://vedhem.vercel.app/studio"]').count(),1);
  assert.equal(await page.locator('.hero .cta a[href="https://vedhem.vercel.app/studio"]').innerText(),'Explore Studio');
  await page.waitForFunction(()=>document.querySelector('.acts a[href="/dashboard"]')?.textContent==='Dashboard');
  assert.equal(await page.locator('header .acts a[href="/dashboard"]').count(),1,'Only one header button may become Dashboard');
  assert.equal(await page.locator('header .acts .studio-nav-btn').count(),0);
  assert.equal(await page.locator('header .login').isVisible(),false,'Signed-in headers must not offer logout');
  assert.equal(await page.locator('header').getByText('Log out',{exact:true}).count(),0);
  await noOverflow(page);
  await page.locator('header').screenshot({path:path.join(__dirname,'artifacts/studio-header-'+width+'.png')});
  await page.locator('#studio').screenshot({path:path.join(__dirname,'artifacts/studio-home-'+width+'.png')});
  await page.locator('.hero .cta a[href="https://vedhem.vercel.app/studio"]').click();await page.waitForURL('**/studio');
  const original=fs.readFileSync(path.resolve(__dirname,'../studio/index.html'),'utf8');
  assert.equal(await (await page.request.get(page.url())).text(),original,'Studio must serve the unchanged uploaded HTML');
  for(const file of ['style.css','script.js'])assert.equal(await (await page.request.get(base+'/studio/'+file)).text(),fs.readFileSync(path.resolve(__dirname,'../studio',file),'utf8'),'Studio must load its own '+file);
  await page.locator('#heroClapper').waitFor({state:'visible'});
  assert.equal((await page.locator('#siteNav').boundingBox()).height,64);
  assert.equal(await page.locator('#siteNav').evaluate(el=>getComputedStyle(el).borderRadius),'0px');
  await page.locator('.nav-wrap').screenshot({path:path.join(__dirname,'artifacts/studio-nav-'+width+'.png')});
  assert.equal(await page.locator('.services-grid .card').count(),6);
  const first=await page.locator('#marqueeTrack1 .testimonial-card:not([aria-hidden]) .testimonial-name').allTextContents(),second=await page.locator('#marqueeTrack2 .testimonial-card:not([aria-hidden]) .testimonial-name').allTextContents();
  assert.equal(first.length,4);assert.equal(second.length,4);assert.equal(first.some(name=>second.includes(name)),false);
  assert.match(await page.locator('#testimonials .testimonial-disclosure').innerText(),/fictional/);
  assert.equal(await page.locator('.studio-button-arrow').count(),0);
  assert.equal(await page.locator('#studioTheme').isVisible(),true);
  assert.equal(await page.locator('.nav-links a[href="/"]').textContent(),'Home');
  assert.equal(await page.locator('#navMobile a[href="/"]').textContent(),'Home');await noOverflow(page);
  if(width===390){await page.locator('#navToggle').click();assert.equal(await page.locator('#navToggle').getAttribute('aria-expanded'),'true');await page.locator('#navMobile a[href="/"]').click();await page.waitForURL('**/');await page.locator('.hero .cta a[href="https://vedhem.vercel.app/studio"]').click();await page.waitForURL('**/studio');}
 }
 await context.addInitScript(()=>localStorage.setItem('vedhem-theme','dark'));await page.setViewportSize({width:390,height:844});await open(page,'studio');
 assert.deepEqual(await page.locator('.dx-nav a').evaluateAll(els=>els.slice(-3).map(el=>el.dataset.v)),['studio','workspace','settings']);
 await noOverflow(page);
 assert.equal(await page.locator('.dx-side .js-out').count(),0);
 await navigate(page,'settings');assert.equal(await page.locator('#v-settings .js-out').count(),1);await navigate(page,'studio');
 await page.screenshot({path:path.join(__dirname,'artifacts/studio-dashboard-mobile.png'),fullPage:true});
 await page.locator('#v-studio a').first().click();await page.waitForURL('**/studio');assert.match(await page.locator('h1').innerText(),/Grow Fast,[\s\S]*Get Leads/);
 assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await page.locator('#studioTheme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 assert.equal(await page.evaluate(()=>localStorage.getItem('vedhem-theme')),'light');
 await page.screenshot({path:path.join(__dirname,'artifacts/studio-light-mobile.png'),fullPage:true});
 await page.locator('#studioTheme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await page.screenshot({path:path.join(__dirname,'artifacts/studio-agency-mobile.png'),fullPage:true});
 assert.deepEqual(errors,[]);
});


test('homepage grid stays visible and Studio typography has no arrow',async t=>{
 const {page,context}=await setup(t,{width:1440,authenticated:false});
 for(const theme of ['light','dark']){
  await page.goto(base+'/index.html');await page.evaluate(theme=>{localStorage.setItem('vedhem-theme',theme);document.documentElement.dataset.theme=theme;},theme);
  const grid=await page.locator('main>.hero').evaluate(el=>({lines:getComputedStyle(el).getPropertyValue('--gls').trim(),image:getComputedStyle(el,'::after').backgroundImage,opacity:getComputedStyle(el,'::after').opacity}));
  assert.notEqual(grid.image,'none');assert.equal(grid.opacity,'1');assert.ok(Number(grid.lines.match(/,\s*([.\d]+)\)$/)[1])>=.12,'Grid lines must retain enough contrast to remain visible');
  assert.equal(await page.locator('header .studio-button-arrow').count(),0);
  assert.equal(await page.locator('header nav.links a[href="https://vedhem.vercel.app/studio"]').getAttribute('class'),null);
  assert.match(await page.locator('h1').innerText(),/YouTube content.[\s\S]*A clearer plan/);
  await page.locator('[data-hcar]').waitFor({state:'visible'});
  const title=await page.locator('.hero h1').boundingBox(),showcase=await page.locator('.hview').boundingBox();assert.ok(title.x+title.width<=showcase.x,'Desktop slideshow must remain beside the text');
  await page.locator('.hdots button').nth(1).click();assert.match(await page.locator('.hslide.on').getAttribute('aria-label'),/Plan/);
  await page.screenshot({path:path.join(__dirname,'artifacts/home-grid-'+theme+'.png')});
 }
});


test('Studio header icon stays compact when the main stylesheet is unavailable',async t=>{
 const {page,context}=await setup(t,{authenticated:false,width:390});
 await context.route('**/style.css?v=header-stable-1',route=>route.fulfill({contentType:'text/css',body:''}));
 await page.goto(base+'/about.html');const icon=await page.locator('header .studio-button-mark').boundingBox(),button=await page.locator('header .studio-nav-btn').boundingBox();
 assert.equal(icon.width,22);assert.equal(icon.height,13);assert.ok(button.width<140&&button.height<50,'A missing or stale stylesheet must not create an oversized Studio button');
});


test('AI canvas is minimal, theme-aware, animated on request and still with reduced motion',async t=>{
 const {page,errors}=await setup(t,{width:1440});await open(page,'ai');await page.locator('.ai-chat').waitFor({state:'visible'});
 assert.equal(await page.locator('#v-ai .eyebrow,#v-ai [data-name],#v-ai .ai-mark,#v-ai .ai-access-mark').count(),0);
 assert.equal(await page.locator('.ai-prompts button').count(),3);assert.equal(await page.locator('.ai-conversation-tools').isVisible(),false);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const still=await page.locator('#ai-wave').evaluate(el=>el.toDataURL());
 assert.equal(await page.locator('#ai-wave').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some((value,index)=>index%4===3&&value>0)),true,'The wave must contain visible dots');
 await page.waitForTimeout(120);assert.equal(await page.locator('#ai-wave').evaluate(el=>el.toDataURL()),still,'Reduced motion must stay still');
 await page.screenshot({path:path.join(__dirname,'artifacts/ai-canvas-light-desktop.png')});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(before=>document.querySelector('#ai-wave').toDataURL()!==before,still);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.theme').click();await page.screenshot({path:path.join(__dirname,'artifacts/ai-canvas-dark-desktop.png')});
 for(const width of [390,320]){await page.setViewportSize({width,height:844});await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/ai-canvas-dark-'+width+'.png')});}
 await navigate(page,'planner');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
 const hidden=await page.locator('#ai-wave').evaluate(el=>el.toDataURL());await page.waitForTimeout(120);assert.equal(await page.locator('#ai-wave').evaluate(el=>el.toDataURL()),hidden);
 assert.deepEqual(errors,[]);
});

test('Studio clients send enquiries and staff use a protected inbox with assignment and notes',async t=>{
 const {page,context,errors}=await setup(t,{width:390});let role='client',rows=[],messages=[],failure=false,deleteMissing=false,deleteWait=null;
 const employee={id:'22222222-2222-4222-8222-222222222222',email:'designer@example.test'};
 await context.route('**/rest/v1/rpc/studio_*',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop(),body=route.request().postDataJSON();let data=null;
  if(name==='studio_bootstrap')data={role,staff:role==='admin'?[employee]:[]};
  if(name==='studio_list')data=rows;
  if(name==='studio_history')data=messages;
  if(name==='studio_create'){const id='11111111-1111-4111-8111-111111111123';rows=[{id,subject:body.title,client_id:user.id,service:body.category,status:'new',assigned_to:null,client_email:'client@example.test',unread:0}];messages=[{id:1,body:body.message,kind:'message',author:'client',sender_id:user.id,created_at:new Date().toISOString()}];data=id;}
  if(name==='studio_send'){if(failure)return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({message:'Try again shortly.'})});messages.push({id:messages.length+1,body:body.message,kind:body.private_note?'note':'message',author:role==='client'?'client':'agency',sender_id:user.id,created_at:new Date().toISOString()});data=messages.length;}
  if(name==='studio_update'){rows[0].status=body.new_status;rows[0].assigned_to=body.assignee;}
  if(name==='studio_delete'){if(deleteWait)await deleteWait;if(deleteMissing)return route.fulfill({status:404,contentType:'application/json',body:JSON.stringify({code:'PGRST202',message:'Could not find function'})});if(failure)return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({message:'Please retry deletion.'})});rows=rows.filter(q=>q.id!==body.enquiry);messages=[];}
  return route.fulfill({contentType:'application/json',body:JSON.stringify(data)});
 });
 await open(page,'studio');await page.locator('#st-new').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#st-new').disabled);
 await page.locator('#st-new').click();await page.locator('#st-subject').fill('Thumbnail design');await page.locator('#st-first').fill('I need three thumbnails. <script>unsafe()</script>');await page.locator('#st-create [type=submit]').click();await page.locator('#st-chat').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#st-messages').textContent.includes('three thumbnails'));
 assert.equal(await page.locator('#st-messages script').count(),0);assert.equal(await page.locator('#st-note-label').isVisible(),false);
 failure=true;await page.locator('#st-body').fill('My follow-up');await page.locator('#st-reply [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#st-status').textContent.includes('Try again'));assert.equal(await page.locator('#st-body').inputValue(),'My follow-up');failure=false;await page.locator('#st-reply [type=submit]').click();await page.waitForFunction(()=>document.querySelector('#st-body').value==='');
 assert.equal(await page.locator('#st-delete').isVisible(),true);rows[0].client_id=employee.id;
 role='staff';await navigate(page,'overview');await navigate(page,'studio');await page.waitForFunction(()=>document.querySelector('#st-heading').textContent==='Studio inbox');await page.locator('[data-st-thread]').click();assert.equal(await page.locator('#st-delete').isVisible(),false);await page.locator('#st-take').click();await page.waitForFunction(()=>!document.querySelector('#st-body').disabled);await page.locator('#st-note').check();await page.locator('#st-body').fill('Private design handoff');await page.locator('#st-reply [type=submit]').click();await page.waitForFunction(()=>document.querySelector('.st-message.note'));
 await noOverflow(page);await page.screenshot({path:path.join(__dirname,'artifacts/studio-staff-chat-mobile.png'),fullPage:true});
 role='admin';await navigate(page,'overview');await navigate(page,'studio');await page.locator('#st-admin').waitFor({state:'visible'});await page.locator('#st-admin summary').click();assert.match(await page.locator('#st-staff-list').innerText(),/designer@example.test/);
 for(const width of [390,1440,320]){await page.setViewportSize({width,height:844});await noOverflow(page);const header=await page.locator('.st-chat-heading').boundingBox(),log=await page.locator('#st-messages').boundingBox();assert.ok(header.y+header.height<=log.y,'Assignment and status must stay above the chat');assert.equal(await page.locator('.st-chat-heading #st-assignment').count(),1);await page.locator('.st-chat-heading').screenshot({path:path.join(__dirname,'artifacts/studio-chat-controls-'+width+'.png')});}
 assert.equal(await page.locator('#st-delete').isVisible(),true);
 page.once('dialog',dialog=>dialog.dismiss());await page.locator('#st-delete').click();assert.equal(await page.locator('[data-st-thread]').count(),1);
 failure=true;page.once('dialog',dialog=>dialog.accept());await page.locator('#st-delete').click();await page.waitForFunction(()=>document.querySelector('#st-status').textContent.includes('retry deletion'));assert.equal(await page.locator('[data-st-thread]').count(),1);
 assert.equal(await page.locator('#st-delete-status').isVisible(),true);assert.equal(await page.locator('#st-delete-status').evaluate(el=>el===document.activeElement),true);assert.match(await page.locator('#st-delete-status').innerText(),/retry deletion/);
 failure=false;deleteMissing=true;page.once('dialog',dialog=>dialog.accept());await page.locator('#st-delete').click();await page.waitForFunction(()=>document.querySelector('#st-delete-status').textContent.includes('Studio deletion migration'));assert.equal(await page.locator('[data-st-thread]').count(),1);assert.equal(await page.locator('#st-delete').isEnabled(),true);
 deleteMissing=false;let releaseDelete;deleteWait=new Promise(resolve=>{releaseDelete=resolve;});page.once('dialog',dialog=>dialog.accept());await page.locator('#st-delete').click();await page.waitForFunction(()=>document.querySelector('#st-delete-label').textContent==='Deleting…');assert.equal(await page.locator('#st-delete').isDisabled(),true);assert.equal(await page.locator('#st-delete-status').innerText(),'Deleting enquiry…');releaseDelete();await page.waitForFunction(()=>document.querySelector('#st-status').textContent==='Enquiry deleted.');assert.equal(await page.locator('[data-st-thread]').count(),0);assert.equal(await page.locator('#st-chat').isVisible(),false);
 assert.deepEqual(errors,[]);
});


test('Studio contact login opens the inbox for existing sessions and survives new-account onboarding',async t=>{
 const existing=await setup(t,{width:320});await existing.page.goto(base+'/studio/index.html#contact');
 const button=existing.page.locator('#contact .studio-login');assert.equal(await button.locator('svg').count(),1);
 await noOverflow(existing.page);await button.scrollIntoViewIfNeeded();await button.screenshot({path:path.join(__dirname,'artifacts/studio-contact-login-light.png')});
 await existing.page.locator('#studioTheme').click();await button.screenshot({path:path.join(__dirname,'artifacts/studio-contact-login-dark.png')});
 await button.click();await existing.page.waitForURL('**/dashboard#studio');await existing.page.locator('#v-studio').waitFor({state:'visible'});
 const account=structuredClone(user);account.user_metadata.onboarded=false;const fresh=await setup(t,{account});
 // Keep fixture storage in step with the profile update, just as the real SDK does.
 await fresh.context.addInitScript(()=>{if(location.pathname==='/dashboard'&&sessionStorage.getItem('finished-onboarding')){const key='sb-czkmhptdwjspmjwbyhoc-auth-token',session=JSON.parse(localStorage.getItem(key));session.user.user_metadata.onboarded=true;localStorage.setItem(key,JSON.stringify(session));}});
 await fresh.page.goto(base+'/login.html?next=studio');await fresh.page.waitForURL('**/onboarding?next=studio');await fresh.page.locator('.ob').waitFor({state:'visible'});
 await fresh.page.locator('[data-step=welcome] [data-next]').click();await fresh.page.locator('[data-step=plans] [data-next]').click();await fresh.page.evaluate(()=>sessionStorage.setItem('finished-onboarding','1'));await fresh.page.locator('#ob-skip').click();await fresh.page.waitForURL('**/dashboard#studio');await fresh.page.locator('#v-studio').waitFor({state:'visible'});
 assert.equal(fresh.state.profile.user_metadata.onboarded,true);assert.deepEqual(existing.errors,[]);assert.deepEqual(fresh.errors,[]);
});

test('Studio auth preserves a fixed return destination through password, OAuth and signup and rejects external destinations',async t=>{
 const {page,context,errors}=await setup(t,{authenticated:false});
 const encoded=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
 const session={access_token:encoded({alg:'HS256',typ:'JWT'})+'.'+encoded({sub:user.id,exp:Math.floor(Date.now()/1000)+3600})+'.fixture',refresh_token:'fixture',expires_in:3600,token_type:'bearer',user};
 let oauthReturn=null,confirmationReturn=null;
 await context.route('**/auth/v1/token?*',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(session)}));
 await context.route('**/auth/v1/authorize?*',route=>{oauthReturn=new URL(route.request().url()).searchParams.get('redirect_to');return route.fulfill({contentType:'text/html',body:'Provider fixture'});});
 await context.route('**/auth/v1/signup?*',route=>{confirmationReturn=new URL(route.request().url()).searchParams.get('redirect_to');return route.fulfill({contentType:'application/json',body:JSON.stringify({user:{...user,identities:[{id:'fixture'}]},session:null})});});
 await page.goto(base+'/login.html?next=studio');assert.match(await page.locator('.au-switch a').getAttribute('href'),/signup\?next=studio$/);
 await page.locator('[data-provider=google]').click();await page.waitForURL('**/auth/v1/authorize?*');assert.equal(oauthReturn,base+'/login.html?next=studio');
 await page.goto(base+'/signup.html?next=studio');await page.locator('#name').fill('Creator');await page.locator('#email').fill(user.email);await page.locator('#password').fill('StrongPass123');await page.locator('.au-submit').click();await page.waitForFunction(()=>document.querySelector('.au-note').textContent.includes('Check your email'));assert.equal(confirmationReturn,base+'/login.html?next=studio');
 await page.goto(base+'/login.html?next=studio');await page.locator('#email').fill(user.email);await page.locator('#password').fill('StrongPass123');await page.locator('.au-submit').click();await page.waitForURL('**/dashboard#studio');await page.locator('#v-studio').waitFor({state:'visible'});
 await page.goto(base+'/login.html?next=https://example.test/steal');await page.waitForURL('**/dashboard');await page.locator('#v-overview').waitFor({state:'visible'});assert.deepEqual(errors,[]);
});


test('Enter paints an accepted AI message synchronously without waiting for a billing round trip',async t=>{
 const {page,context,state,errors}=await setup(t,{width:390});await open(page,'ai');await page.waitForFunction(()=>dx.billing.access?.aiReady&&!document.querySelector('.ai-chat').inert);
 let planRequests=0;await context.route('**/api/billing/status',route=>{planRequests++;return route.fulfill({status:503,contentType:'application/json',body:'{"error":"Plan endpoint is slow"}'});});
 state.aiDelay=1500;await page.locator('#ai-brief').fill('Send this instantly');
 const immediate=await page.locator('#ai-brief').evaluate(el=>{el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));return {draft:el.value,message:document.querySelector('.ai-user .ai-message-text')?.textContent,pending:!!document.querySelector('.ai-thinking'),disabled:document.querySelector('#ai-generate').disabled};});
 assert.deepEqual(immediate,{draft:'',message:'Send this instantly',pending:true,disabled:true});assert.equal(planRequests,0);
 await page.locator('#ai-brief').press('Enter');await page.locator('.ai-assistant').waitFor();assert.equal(state.aiCalls,1);assert.equal(await page.locator('.ai-user').count(),1);
 for(const theme of ['light','dark']){await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await noOverflow(page);const material=await page.locator('#ai-form').evaluate(el=>{const layer=getComputedStyle(el,'::before');return {blur:layer.backdropFilter||layer.webkitBackdropFilter,color:layer.backgroundColor};});assert.match(material.blur,/blur\(18px\)/);assert.match(material.color,theme==='dark'?/44, 44, 44, 0.7/:/255, 255, 255, 0.68/);await page.screenshot({path:path.join(__dirname,'artifacts/ai-matte-'+theme+'-mobile.png')});}
 assert.deepEqual(errors,[]);
});


test('Clean public routes preserve legacy queries and fragments and load Studio assets on direct refresh',async t=>{
 const {page,errors}=await setup(t,{authenticated:false});
 for(const [old,clean] of [['/index.html','/'],['/about.html','/about'],['/login.html','/login'],['/reset.html','/reset'],['/studio/index.html','/studio'],['/studio/index','/studio'],['/studio/','/studio']]){
 const response=await fetch(base+old+'?next=studio',{redirect:'manual'});assert.equal(response.status,308);assert.equal(response.headers.get('location'),clean+'?next=studio');
 }
 for(const route of ['/','/about','/contact','/privacy','/login','/signup','/forgot','/reset','/studio'])assert.equal((await fetch(base+route)).status,200);
 await page.goto(base+'/login.html?next=studio#return-test');assert.equal(new URL(page.url()).pathname,'/login');assert.equal(new URL(page.url()).search,'?next=studio');assert.equal(new URL(page.url()).hash,'#return-test');
 await page.goto(base+'/studio');await page.locator('#heroClapper').waitFor({state:'visible'});await page.reload();await page.locator('#heroClapper').waitFor({state:'visible'});assert.equal(await page.locator('link[href^="/studio/style.css"]').count(),1);assert.equal(await page.locator('script[src^="/studio/script.js"]').count(),1);
 for(const route of ['/','/about','/studio']){await page.goto(base+route);assert.equal(await page.locator('a[href]').evaluateAll(links=>links.filter(link=>link.origin===location.origin&&link.pathname.endsWith('.html')).length),0);}
 assert.deepEqual(errors,[]);
});

test('Branded logo loaders follow AI and button lifecycles and respect reduced motion',async t=>{
 const {page,context,state,errors}=await setup(t,{width:390});let releasePlan;
 const plan=new Promise(resolve=>{releasePlan=resolve;});
 await context.route('**/api/billing/status',async route=>{await plan;return route.fulfill({contentType:'application/json',body:JSON.stringify({pro:true,admin:true,aiReady:true,checkoutReady:false,used:0,limit:100})});});
 await page.goto(base+'/dashboard#ai');await page.locator('#ai-lock>.vd-loader').waitFor({state:'visible'});assert.equal(await page.locator('#dashboard-loading').isVisible(),false);
 assert.equal(await page.locator('#ai-lock .vd-loader-part').count(),2);assert.equal(await page.locator('#ai-lock>.vd-loader').getAttribute('aria-hidden'),'true');
 await page.emulateMedia({reducedMotion:'no-preference'});
 assert.match(await page.locator('#ai-lock .vd-loader-part').first().evaluate(el=>getComputedStyle(el).animationName),/vd-logo-resolve/);
 for(const theme of ['light','dark']){await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await page.screenshot({path:path.join(__dirname,'artifacts/logo-loading-ai-'+theme+'.png')});}
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('#ai-lock .vd-loader-part').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 releasePlan();await page.locator('.ai-chat').waitFor({state:'visible'});await page.waitForFunction(()=>!document.querySelector('#ai-lock>.vd-loader'));
 state.aiDelay=1000;await page.locator('#ai-brief').fill('A logo loading test');await page.locator('#ai-brief').press('Enter');await page.locator('.ai-thinking>.vd-loader').waitFor({state:'visible'});await page.locator('.ai-assistant').waitFor({state:'visible'});assert.equal(await page.locator('.ai-thinking').count(),0);
 await page.locator('#ai-export').evaluate(el=>el.setAttribute('aria-busy','true'));await page.locator('#ai-export>.vd-loader').waitFor({state:'visible'});await page.locator('#ai-export').evaluate(el=>el.removeAttribute('aria-busy'));await page.waitForFunction(()=>!document.querySelector('#ai-export>.vd-loader'));
 await noOverflow(page);assert.deepEqual(errors,[]);
});

test('Public sign-in shows the same logo while pending and removes it on failure',async t=>{
 const {page,context}=await setup(t,{authenticated:false});let release;
 const pending=new Promise(resolve=>{release=resolve;});
 await context.route('**/auth/v1/token?*',async route=>{await pending;return route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:'invalid_grant',error_description:'Invalid login credentials'})});});
 await page.goto(base+'/login');await page.locator('#email').fill('creator@example.test');await page.locator('#password').fill('Example123');await page.locator('.au-submit').click();await page.locator('.au-submit>.vd-loader').waitFor({state:'visible'});
 assert.match(await page.locator('.au-submit').innerText(),/Logging in/);release();await page.waitForFunction(()=>!document.querySelector('.au-submit>.vd-loader'));assert.match(await page.locator('.au-note').innerText(),/Wrong email or password/);assert.equal(await page.locator('.au-submit').isEnabled(),true);
 await context.route('**/auth/v1/signup?*',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({user:{id:user.id,identities:[{id:'fixture'}]},session:null})}));
 await page.goto(base+'/signup');await page.locator('#name').fill('Creator');await page.locator('#email').fill('creator@example.test');await page.locator('#password').fill('Example123');await page.locator('.au-submit').click();await page.waitForFunction(()=>document.querySelector('.au-note').textContent.includes('Check your email'));await page.waitForFunction(()=>!document.querySelector('.au-submit>.vd-loader'));assert.equal(await page.locator('.au-submit').isDisabled(),true,'Completed signup stays locked without looking busy');
});

test('Shared theme ripple covers public, account, Studio and dashboard pages without shifting scroll',async t=>{
 const {page,context,errors}=await setup(t,{authenticated:false,width:1440});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await context.addInitScript(()=>{
  const start=document.startViewTransition.bind(document);
  document.startViewTransition=callback=>window.themeTestTransition=start(callback);
 });
 const routes=['/','/about','/contact','/privacy','/login','/signup','/forgot','/reset','/studio',...['first-pour','gaming-video','quiet-city','ridge-supply','salt-hour','stride-after-dark'].map(slug=>'/studio/work/'+slug)];
 for(const route of routes){
  await page.goto(base+route);
  const toggle=page.locator('.theme, #studioTheme').first();
  const previous=await page.locator('html').getAttribute('data-theme');
  await toggle.click();
  await page.evaluate(()=>window.themeTestTransition.ready);
  const during=await page.evaluate(()=>({
   sweeping:document.documentElement.classList.contains('theme-sweeping'),
   animation:getComputedStyle(document.documentElement,'::view-transition-new(root)').animationName,
   overflow:document.body.style.overflow,
   mask:getComputedStyle(document.documentElement,'::view-transition-new(root)').maskImage,
   originX:parseFloat(document.documentElement.style.getPropertyValue('--vd-theme-x')),
   originY:parseFloat(document.documentElement.style.getPropertyValue('--vd-theme-y')),
   duration:getComputedStyle(document.documentElement,'::view-transition-new(root)').animationDuration
  }));
  assert.equal(during.sweeping,true,route);
  assert.equal(during.animation,'vd-theme-ripple',route);
  assert.match(during.mask,/radial-gradient/);
  const bounds=await toggle.boundingBox();
  assert.ok(Math.abs(during.originX-(bounds.x+bounds.width/2))<1,route+' ripple starts at button x');
  assert.ok(Math.abs(during.originY-(bounds.y+bounds.height/2))<1,route+' ripple starts at button y');
  assert.equal(during.duration,'0.52s');assert.notEqual(during.overflow,'hidden');
  await page.evaluate(()=>window.themeTestTransition.finished);
  await page.waitForFunction(()=>!document.documentElement.classList.contains('theme-sweeping'));
  assert.equal(await page.locator('html').getAttribute('data-theme'),previous==='dark'?'light':'dark');
  assert.match(await toggle.getAttribute('aria-label'),previous==='dark'?/dark/:/light/);
 }
 assert.deepEqual(errors,[]);
 const dashboard=await setup(t,{width:1440});await open(dashboard.page);
 await dashboard.page.emulateMedia({reducedMotion:'no-preference'});
 await dashboard.page.evaluate(()=>{
  const start=document.startViewTransition.bind(document);
  document.startViewTransition=callback=>window.themeTestTransition=start(callback);
 });
 await navigate(dashboard.page,'settings');
 await dashboard.page.locator('#set-theme').click();
 await dashboard.page.evaluate(()=>window.themeTestTransition.ready);
 assert.equal(await dashboard.page.locator('html').getAttribute('data-theme'),'dark');
 const origin=await dashboard.page.evaluate(()=>({x:parseFloat(document.documentElement.style.getPropertyValue('--vd-theme-x')),y:parseFloat(document.documentElement.style.getPropertyValue('--vd-theme-y'))}));
 const button=await dashboard.page.locator('#set-theme').boundingBox();
 assert.ok(Math.abs(origin.x-button.x-button.width/2)<1);assert.ok(Math.abs(origin.y-button.y-button.height/2)<1);
 await dashboard.page.evaluate(()=>window.themeTestTransition.finished);
 await noOverflow(dashboard.page);
});

test('Theme ripple keeps the last rapid choice, syncs tabs, and falls back safely',async t=>{
 const {page,context,errors}=await setup(t,{authenticated:false});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.goto(base+'/about');
 await page.evaluate(()=>{
  window.themeTestStarts=0;
  const start=document.startViewTransition.bind(document);
  document.startViewTransition=callback=>{window.themeTestStarts++;return window.themeTestTransition=start(callback);};
  const button=document.querySelector('.theme');button.click();button.click();button.click();
 });
 await page.evaluate(()=>window.themeTestTransition.finished);
 await page.waitForFunction(()=>!document.documentElement.classList.contains('theme-sweeping'));
 assert.equal(await page.evaluate(()=>window.themeTestStarts),1,'Rapid input must not queue snapshots');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 assert.equal(await page.evaluate(()=>localStorage.getItem('vedhem-theme')),'dark');
 await page.evaluate(()=>scrollTo({top:250,behavior:'instant'}));
 const scroll=await page.evaluate(()=>scrollY);
 await page.locator('.theme').evaluate(el=>el.click());await page.evaluate(()=>window.themeTestTransition.finished);
 assert.equal(await page.evaluate(()=>scrollY),scroll,'Theme changes preserve scroll position');
 await page.emulateMedia({reducedMotion:'reduce'});
 const starts=await page.evaluate(()=>window.themeTestStarts);
 await page.locator('.theme').click();
 assert.equal(await page.evaluate(()=>window.themeTestStarts),starts,'Reduced motion must bypass snapshots');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 const second=await context.newPage();await second.goto(base+'/privacy');
 await second.locator('.theme').click();
 await page.waitForFunction(()=>document.documentElement.dataset.theme==='light');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>{document.startViewTransition=undefined;});
 await page.locator('.theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 await page.evaluate(()=>{document.startViewTransition=()=>{throw new Error('Capture unavailable');};});
 await page.locator('.theme').click();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
 assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('theme-sweeping')),false);
 assert.deepEqual(errors,[]);
});

test('Theme ripple interpolates a soft radial mask and releases temporary styles',async t=>{
 const {page,context}=await setup(t,{authenticated:false,width:390});
 await page.emulateMedia({reducedMotion:'no-preference'});
 await context.addInitScript(()=>{
  const start=document.startViewTransition.bind(document);
  document.startViewTransition=callback=>window.themeTestTransition=start(callback);
 });
 await page.goto(base+'/');await page.locator('.theme').click();
 await page.evaluate(async()=>{
  await window.themeTestTransition.ready;
  window.rippleAnimation=document.getAnimations().find(a=>a.animationName==='vd-theme-ripple');
  window.rippleAnimation.pause();window.rippleAnimation.currentTime=80;
 });
 const radius=()=>page.evaluate(()=>parseFloat(getComputedStyle(document.documentElement,'::view-transition-new(root)').getPropertyValue('--vd-theme-radius')));
 const early=await radius();assert.ok(early>0,'Radius must interpolate rather than jump at the midpoint');
 await page.evaluate(()=>window.rippleAnimation.currentTime=180);
 const middle=await radius();assert.ok(middle>early);
 const effect=await page.evaluate(()=>{const s=getComputedStyle(document.documentElement,'::view-transition-new(root)');return {mask:s.maskImage,clip:s.clipPath,filter:s.filter};});
 assert.match(effect.mask,/radial-gradient/);assert.equal(effect.clip,'none');assert.equal(effect.filter,'none','Do not blur the full page');
 await page.screenshot({path:path.join(__dirname,'artifacts/theme-ripple-mobile.png')});
 await page.evaluate(()=>window.rippleAnimation.finish());
 await page.evaluate(()=>window.themeTestTransition.finished);
 await page.waitForFunction(()=>!document.documentElement.classList.contains('theme-sweeping'));
 assert.equal(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--vd-theme-reach')),'');
 // Older View Transition implementations should dissolve instead of jumping.
 await page.evaluate(()=>{CSS.registerProperty=undefined;});
 await page.locator('.theme').click();await page.evaluate(()=>window.themeTestTransition.ready);
 assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement,'::view-transition-new(root)').animationName),'vd-theme-dissolve');
 await page.evaluate(()=>window.themeTestTransition.finished);
});

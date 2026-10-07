// Browser integration checks use the actual frontend and Supabase SDK, with
// deterministic HTTP fixtures. No real accounts or provider keys are used.
const test=require('node:test');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..'),id='UC'+'a'.repeat(22);
const user={id:'11111111-1111-4111-8111-111111111111',email:'creator@example.test',aud:'authenticated',role:'authenticated',user_metadata:{name:'Creator',onboarded:true,connections:{youtube:{channelId:id,handle:'creator',name:'Creator channel'}}}};
const snapshot={channel:{id,name:'Creator channel',subscribers:42,totalViews:12345,videoCount:2},videos:[
  {id:'a'.repeat(11),t:'First real upload',ch:'YouTube',date:'2026-10-07T08:00:00Z',v:100,l:5,c:2,thumbnail:'',url:'https://www.youtube.com/watch?v='+'a'.repeat(11)},
  {id:'b'.repeat(11),t:'Second real upload',ch:'YouTube',date:'2026-09-30T08:00:00Z',v:50,l:3,c:null,thumbnail:'',url:'https://www.youtube.com/watch?v='+'b'.repeat(11)}
],fetchedAt:new Date().toISOString(),hasMore:false};
let server,browser,base;
test.before(async()=>{
  server=http.createServer((req,res)=>{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const file=path.join(root,pathname==='/'?'index.html':decodeURIComponent(pathname));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
    const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg'}[path.extname(file)]||'text/plain';
    res.writeHead(200,{'Content-Type':type});fs.createReadStream(file).pipe(res);
  }).listen(0,'127.0.0.1');
  await new Promise(r=>server.on('listening',r));base='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),args:['--no-sandbox']});
});
test.after(async()=>{await browser?.close();if(server)await new Promise(r=>server.close(r));});
async function setup(t,{width=390,cloud=true,account=user,channelError=false,syncDelay=0,insertDelay=0}={}) {
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
  t.after(()=>context.close());
  const state={row:null,channelError,requests:0,profile:structuredClone(account),writes:0,aiCalls:0};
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
      if(url.pathname==='/api/channel'){state.requests++;return state.channelError?json(route,{error:'Temporary quota failure'},503):json(route,snapshot);}
      if(url.pathname==='/api/lookup')return json(route,[{channelId:id,handle:'creator',name:'Creator channel',avatar:'',subscribers:42}]);
    }
    if(url.hostname==='api.openai.com'){
      assert.equal(req.headers().authorization,'Bearer fixture-key');
      state.aiCalls++;return json(route,{choices:[{message:{content:'A clear, useful draft from the provider.'}}]});
    }
    return route.abort();
  });
  await context.addInitScript(account=>{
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
  await page.goto(base+'/dashboard.html#'+section);
  await page.locator('#v-'+section).waitFor({state:'visible'});
  await page.waitForFunction(()=>Boolean(window.dx?.user));
}
async function navigate(page,section) {
  await page.evaluate(s=>location.hash=s,section);
  await page.locator('#v-'+section).waitFor({state:'visible'});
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
  await page.getByRole('button',{name:/A product launch/}).click();
  await page.locator('#post-state').selectOption('scheduled');
  await page.locator('#post-form [type=submit]').click();
  assert.match(await page.locator('#post-error').innerText(),/Choose a date/);
  await page.locator('#post-date').fill(plannedDate);await page.locator('#post-notes').fill('A useful behind-the-scenes story.');
  await page.locator('#post-form [type=submit]').click();await page.locator('#post-editor').waitFor({state:'hidden'});
  assert.equal(state.row.payload.items[0].date,plannedDate);
  await page.reload();await page.getByRole('button',{name:/A product launch/}).waitFor();
  for(const section of ['overview','planner','calendar','map','analytics','ai','settings']){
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
  await page.reload();await page.getByRole('button',{name:/Offline idea/}).waitFor();
  assert.match(await page.locator('#storage-status').innerText(),/Device only/);
  assert.deepEqual(errors,[]);
});
test('Vedhem AI makes a provider request and saves the reviewed draft, without persisting a key',async t=>{
  const {page,state,errors}=await setup(t);await open(page,'ai');
  await page.locator('#ai-key').fill('fixture-key');await page.locator('#ai-brief').fill('A launch video for independent creators');
  await page.locator('#ai-generate').click();await page.locator('#ai-result').waitFor({state:'visible'});
  await page.locator('#ai-save').click();await page.waitForFunction(()=>window.dx.items.length===1);
  await page.waitForFunction(()=>document.querySelector('#ai-status').textContent==='Saved to your planner.');
  assert.equal(state.aiCalls,1);assert.equal(state.row.payload.items[0].s,'draft');
  assert.equal((await page.evaluate(()=>JSON.stringify(localStorage))).includes('fixture-key'),false);
  assert.deepEqual(errors,[]);
});
test('sync conflicts keep device edits and do not overwrite a newer account workspace',async t=>{
  const {page,state}=await setup(t);await open(page,'planner');
  state.row={payload:{items:[{id:'remote',t:'Saved elsewhere',ch:'YouTube',s:'idea',date:'',notes:''}]},revision:2};
  await page.locator('#pl-t').fill('My device edit');await page.locator('#pl-add [type=submit]').click();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent.includes('sync needs attention'));
  assert.equal(state.row.payload.items[0].t,'Saved elsewhere');
  await navigate(page,'settings');await page.locator('#set-sync').click();
  await page.waitForFunction(()=>document.querySelector('#storage-status').textContent.includes('Sync conflict'));
  assert.match(await page.locator('#workspace-status').innerText(),/Export/);
  await navigate(page,'planner');assert.ok(await page.getByRole('button',{name:/My device edit/}).isVisible());
  await navigate(page,'settings');page.once('dialog',dialog=>dialog.accept());await page.locator('#set-account-copy').click();
  await page.waitForFunction(()=>window.dx.items[0]?.t==='Saved elsewhere');
  await navigate(page,'planner');assert.ok(await page.getByRole('button',{name:/Saved elsewhere/}).isVisible());
});
test('fresh accounts start empty and another account’s device data is not loaded',async t=>{
  const account=structuredClone(user);account.id='22222222-2222-4222-8222-222222222222';account.user_metadata.connections={};
  const {page,context}=await setup(t,{width:320,cloud:false,account});
  await context.addInitScript(old=>localStorage.setItem('vedhem-workspace-v1:'+old,JSON.stringify({items:[{id:'private',t:'Another account draft',s:'idea',ch:'YouTube',date:'',notes:''}]})),user.id);
  await open(page,'planner');
  assert.equal(await page.locator('.pl-item').count(),0);
  for(const section of ['overview','planner','calendar','map','analytics','ai','settings']){await navigate(page,section);await noOverflow(page);}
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
  await page.locator('#ob-open').click();await page.waitForURL('**/dashboard.html');
  assert.equal(state.profile.user_metadata.onboarded,true);assert.equal(state.profile.user_metadata.connections.youtube.channelId,id);
  assert.deepEqual(errors,[]);
});
test('desktop layouts and all dashboard sections fit without horizontal scrolling',async t=>{
  const {page,errors}=await setup(t,{width:1440});await open(page);
  await page.waitForFunction(()=>Boolean(window.dx.live));
  for(const section of ['overview','planner','map','ai','calendar','analytics','settings']){await navigate(page,section);await noOverflow(page);}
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

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
test('workspace SQL enforces invitations, isolation, roles, revocation and revision conflicts',async t=>{
 t.diagnostic('Starting database permission checks');
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.user',true),'')::uuid$$;grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;`);
 t.diagnostic('Auth schema ready');
 const ids=['10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000003','40000000-0000-4000-8000-000000000004'];
 for(let i=0;i<ids.length;i++)await db.query('insert into auth.users values($1,$2,now())',[ids[i],['owner@test.com','editor@test.com','viewer@test.com','stranger@test.com'][i]]);
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/20261024_team_workspaces.sql'),'utf8'));
 t.diagnostic('Team migration applied');
 const as=async n=>{await db.exec('reset role');await db.query("select set_config('request.user',$1,false)",[ids[n]]);await db.exec('set role authenticated');};
 const rpc=async(sql,args=[])=> (await db.query(sql,args)).rows;
 await as(0);const w=(await rpc("select public.team_create('My channel') id"))[0].id;
 await rpc("select public.team_invite($1,'editor@test.com','editor')",[w]);await rpc("select public.team_invite($1,'viewer@test.com','viewer')",[w]);
 let invites=await rpc('select * from public.team_invites');const editorInvite=invites.find(i=>i.email==='editor@test.com').id,viewerInvite=invites.find(i=>i.email==='viewer@test.com').id;
 await as(3);assert.equal((await rpc('select * from public.team_workspaces')).length,0);await assert.rejects(rpc('select public.team_accept($1)',[editorInvite]),/another verified email/);
 await as(1);await rpc('select public.team_accept($1)',[editorInvite]);
 await assert.rejects(rpc("select public.team_invite($1,'stranger@test.com','editor')",[w]),/Only the owner/);
 const data={title:'Shared video',script:'The script',stage:'draft',assignee:ids[1],tasks:[{text:'Write script',done:false}]};
 let p=(await rpc('select * from public.team_project_save($1,null,null,$2)',[w,JSON.stringify(data)]))[0];
 await rpc('select * from public.team_project_save($1,$2,1,$3)',[w,p.id,JSON.stringify({...data,script:'Edited'})]);
 await assert.rejects(rpc('select * from public.team_project_save($1,$2,1,$3)',[w,p.id,JSON.stringify(data)]),/Project changed/);
 await assert.rejects(rpc("update public.team_members set role='owner' where user_id=$1",[ids[1]]),/permission denied/);
 await as(2);await rpc('select public.team_accept($1)',[viewerInvite]);assert.equal((await rpc('select * from public.team_projects')).length,1);
 await assert.rejects(rpc('select * from public.team_project_save($1,$2,2,$3)',[w,p.id,JSON.stringify(data)]),/Editing requires/);
 await assert.rejects(rpc('select public.team_project_delete($1,2)',[p.id]),/Editing requires/);
 await rpc("select public.team_comment($1,'Please shorten the opening')",[p.id]);assert.equal((await rpc('select * from public.team_comments')).length,1);
 await as(3);assert.equal((await rpc('select * from public.team_projects')).length,0);assert.equal((await rpc('select * from public.team_comments')).length,0);await assert.rejects(rpc("select public.team_comment($1,'intrusion')",[p.id]),/membership required/);
 await as(0);await assert.rejects(rpc("select public.team_member_change($1,$2,'editor')",[w,ids[0]]),/owner cannot/);
 await rpc('select public.team_member_change($1,$2,null)',[w,ids[1]]);
 await as(1);assert.equal((await rpc('select * from public.team_projects')).length,0);await assert.rejects(rpc('select * from public.team_project_save($1,$2,2,$3)',[w,p.id,JSON.stringify(data)]),/Editing requires/);
 await as(0);await rpc("select public.team_invite($1,'stranger@test.com','viewer')",[w]);let invitation=(await rpc("select id from public.team_invites where email='stranger@test.com'"))[0].id;
 await db.exec('reset role');await db.query("update public.team_invites set expires_at=now()-interval '1 day' where id=$1",[invitation]);await as(3);await assert.rejects(rpc('select public.team_accept($1)',[invitation]),/expired/);
 await db.exec('reset role;set role anon');await assert.rejects(rpc("select public.team_create('intrusion')"),/permission denied/);
 t.diagnostic('All database permission assertions completed');
 }finally{await db.close();}
});

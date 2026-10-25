const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{PGlite}=require('@electric-sql/pglite');
test('Studio SQL isolates clients, gates staff, hides notes and revokes access',async()=>{
 const db=new PGlite();const admin='10000000-0000-4000-8000-000000000001',a='20000000-0000-4000-8000-000000000002',b='30000000-0000-4000-8000-000000000003',staff='40000000-0000-4000-8000-000000000004',other='50000000-0000-4000-8000-000000000005';
 const as=async id=>{await db.exec('reset role');await db.query("select set_config('request.user',$1,false)",[id]);await db.exec('set role authenticated');};
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.user',true),'')::uuid$$;`);
 for(const [id,email] of [[admin,'evoset7@gmail.com'],[a,'a@test.com'],[b,'b@test.com'],[staff,'staff@test.com'],[other,'other@test.com']])await db.query('insert into auth.users values($1,$2,now())',[id,email]);
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/20261024_billing.sql'),'utf8'));
 const sql=fs.readFileSync(path.join(__dirname,'../supabase/migrations/20261025_studio_chat.sql'),'utf8');await db.exec(sql);await db.exec(sql);
 await as(a);const nonce='11111111-1111-4111-8111-111111111111';const e=(await db.query("select public.studio_create('Thumbnails','Graphic design','My brief',$1) id",[nonce])).rows[0].id;
 assert.equal((await db.query("select public.studio_create('Thumbnails','Graphic design','My brief',$1) id",[nonce])).rows[0].id,e,'A retried create is not duplicated');
 await assert.rejects(db.query("insert into public.studio_staff values($1,now())",[a]),/permission denied/);
 await assert.rejects(db.query("select public.studio_staff_set('a@test.com',true)"),/Admin/);
 await assert.rejects(db.query("select public.studio_send($1,'Secret note',true,gen_random_uuid())",[e]),/Staff/);
 await as(b);assert.equal((await db.query('select * from public.studio_enquiries')).rows.length,0);await assert.rejects(db.query('select public.studio_history($1)',[e]),/unavailable/);await assert.rejects(db.query("select public.studio_send($1,'Intrusion',false,gen_random_uuid())",[e]),/unavailable/);
 await as(admin);await db.query("select public.studio_staff_set('staff@test.com',true)");await db.query("select public.studio_staff_set('other@test.com',true)");
 await as(staff);assert.equal((await db.query('select public.studio_list() j')).rows[0].j.length,1);await assert.rejects(db.query("select public.studio_send($1,'Reply',false,gen_random_uuid())",[e]),/Take/);
 await db.query("select public.studio_update($1,'in_progress',$2)",[e,staff]);await db.query("select public.studio_send($1,'Agency reply',false,gen_random_uuid())",[e]);await db.query("select public.studio_send($1,'Internal instructions',true,gen_random_uuid())",[e]);
 await as(other);assert.equal((await db.query('select public.studio_list() j')).rows[0].j.length,0);await assert.rejects(db.query('select public.studio_history($1)',[e]),/unavailable/);
 await as(a);const messages=(await db.query('select public.studio_history($1) j',[e])).rows[0].j;assert.equal(messages.length,2);assert.ok(!JSON.stringify(messages).includes('Internal'));assert.equal((await db.query('select * from public.studio_messages')).rows.length,2);
 assert.equal((await db.query('select public.studio_list() j')).rows[0].j[0].unread,1);await db.query('select public.studio_read($1,$2)',[e,messages.at(-1).id]);assert.equal((await db.query('select public.studio_list() j')).rows[0].j[0].unread,0);
 await db.query("select public.studio_update($1,'closed')",[e]);await assert.rejects(db.query("select public.studio_send($1,'Again',false,gen_random_uuid())",[e]),/closed/);await db.query("select public.studio_update($1,'new')",[e]);
 await as(admin);await db.query("select public.studio_staff_set('a@test.com',true)");await as(a);assert.equal((await db.query('select public.studio_history($1) j',[e])).rows[0].j.length,2,'Staff membership must not expose private notes on their own client enquiry assigned to someone else');await assert.rejects(db.query("select public.studio_send($1,'Private intrusion',true,gen_random_uuid())",[e]),/Staff/);
 await as(admin);await db.query("select public.studio_staff_set('staff@test.com',false)");await as(staff);await assert.rejects(db.query('select public.studio_history($1)',[e]),/unavailable/);
 await as(a);await assert.rejects(db.query("update public.studio_enquiries set assigned_to=$1 where id=$2",[a,e]),/permission denied/);
 }finally{await db.close();}
});

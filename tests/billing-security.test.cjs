const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{PGlite}=require('@electric-sql/pglite');
test('billing SQL protects verified admin access, paid expiry, refunds and request allowance',async()=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.user',true),'')::uuid$$;`);
 const admin='10000000-0000-4000-8000-000000000001',user='20000000-0000-4000-8000-000000000002';await db.query('insert into auth.users values($1,$2,now()),($3,$4,now())',[admin,'evoset7@gmail.com',user,'free@test.com']);
 await db.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/20261024_billing.sql'),'utf8'));
 await db.query("select set_config('request.user',$1,false)",[user]);await db.exec('set role authenticated');assert.equal((await db.query('select public.billing_access() a')).rows[0].a.pro,false);
 await assert.rejects(db.query("insert into public.billing_admins values('free@test.com')"),/permission denied/);await assert.rejects(db.query('select public.billing_consume($1)',[user]),/permission denied/);
 await db.exec('reset role');await db.query("select set_config('request.user',$1,false)",[admin]);assert.equal((await db.query('select public.billing_access() a')).rows[0].a.admin,true);
 await db.query('update auth.users set email_confirmed_at=null where id=$1',[admin]);assert.equal((await db.query('select public.billing_access() a')).rows[0].a.admin,false);
 await db.query('insert into public.billing_orders(id,user_id) values($1,$2)',['order_test',user]);await db.query("select public.billing_record('pay_test','order_test','captured',now()+interval '30 days')");
 for(let i=0;i<100;i++)await db.query('select public.billing_consume($1)',[user]);await assert.rejects(db.query('select public.billing_consume($1)',[user]),/allowance/);
 await db.query("select public.billing_record('pay_test','order_test','refunded',now())");await db.query("select public.billing_record('pay_test','order_test','captured',now()+interval '30 days')");await assert.rejects(db.query('select public.billing_consume($1)',[user]),/membership/);
 await db.query("update public.billing_payments set status='captured',valid_until=now()-interval '1 second'");await assert.rejects(db.query('select public.billing_consume($1)',[user]),/membership/);
 }finally{await db.close();}
});

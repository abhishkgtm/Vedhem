-- Run after the billing migration. Safe to run again.
begin;
create table if not exists public.studio_staff(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create table if not exists public.studio_enquiries(id uuid primary key default gen_random_uuid(),client_id uuid not null references auth.users(id) on delete cascade,subject text not null check(length(subject) between 1 and 160),service text not null check(service in ('Graphic design','Video editing','Social media management','Advertising','Website building','Animation','Other')),status text not null default 'new' check(status in ('new','in_progress','closed')),assigned_to uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table if not exists public.studio_messages(id bigint generated always as identity primary key,enquiry_id uuid not null references public.studio_enquiries(id) on delete cascade,sender_id uuid not null references auth.users(id) on delete cascade,body text not null check(length(body) between 1 and 5000),kind text not null default 'message' check(kind in ('message','note')),created_at timestamptz not null default now(),request_id uuid not null,unique(sender_id,request_id));
create table if not exists public.studio_reads(enquiry_id uuid references public.studio_enquiries(id) on delete cascade,user_id uuid references auth.users(id) on delete cascade,last_id bigint not null default 0,primary key(enquiry_id,user_id));
create index if not exists studio_messages_thread on public.studio_messages(enquiry_id,id desc);
create index if not exists studio_enquiries_client on public.studio_enquiries(client_id,updated_at desc);
create or replace function public.studio_role() returns text language sql stable security definer set search_path='' as $$select case when public.billing_is_admin(auth.uid()) then 'admin' when exists(select 1 from public.studio_staff where user_id=auth.uid()) then 'staff' else 'client' end$$;
create or replace function public.studio_can_read(e uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from public.studio_enquiries q where q.id=e and (q.client_id=auth.uid() or public.studio_role()='admin' or (public.studio_role()='staff' and (q.assigned_to is null or q.assigned_to=auth.uid()))))$$;
create or replace function public.studio_can_staff_read(e uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from public.studio_enquiries q where q.id=e and (public.studio_role()='admin' or (public.studio_role()='staff' and (q.assigned_to is null or q.assigned_to=auth.uid()))))$$;
alter table public.studio_staff enable row level security;
alter table public.studio_enquiries enable row level security;
alter table public.studio_messages enable row level security;
alter table public.studio_reads enable row level security;
drop policy if exists studio_enquiries_read on public.studio_enquiries;
create policy studio_enquiries_read on public.studio_enquiries for select to authenticated using(public.studio_can_read(id));
drop policy if exists studio_messages_read on public.studio_messages;
create policy studio_messages_read on public.studio_messages for select to authenticated using(public.studio_can_read(enquiry_id) and (kind='message' or public.studio_can_staff_read(enquiry_id)));
revoke all on public.studio_staff,public.studio_enquiries,public.studio_messages,public.studio_reads from public,anon,authenticated;
grant select on public.studio_enquiries,public.studio_messages to authenticated;
create or replace function public.studio_bootstrap() returns jsonb language sql stable security definer set search_path='' as $$select jsonb_build_object('role',public.studio_role(),'staff',case when public.studio_role()='admin' then coalesce((select jsonb_agg(jsonb_build_object('id',u.id,'email',u.email)) from auth.users u where u.id in(select user_id from public.studio_staff) or u.id=auth.uid()),'[]'::jsonb) else '[]'::jsonb end)$$;
create or replace function public.studio_staff_set(email_address text,enabled boolean) returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if auth.uid() is null or public.studio_role()<>'admin' then raise exception 'Admin access required';end if;
 select id into target from auth.users where lower(email)=lower(trim(email_address)) and email_confirmed_at is not null;
 if target is null then raise exception 'That person must sign up and verify their email first';end if;
 if public.billing_is_admin(target) then raise exception 'Admin access is managed separately';end if;
 if enabled then insert into public.studio_staff(user_id) values(target) on conflict do nothing;
 else delete from public.studio_staff where user_id=target;update public.studio_enquiries set assigned_to=null,updated_at=now() where assigned_to=target;end if;
end$$;
create or replace function public.studio_list() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(row_to_json(t) order by t.updated_at desc),'[]'::jsonb) from (
 select q.*,case when public.studio_role() in ('admin','staff') then u.email else null end as client_email,
 (select count(*) from public.studio_messages m where m.enquiry_id=q.id and m.sender_id<>auth.uid() and m.id>coalesce(r.last_id,0) and (m.kind='message' or public.studio_can_staff_read(m.enquiry_id))) as unread
 from public.studio_enquiries q join auth.users u on u.id=q.client_id left join public.studio_reads r on r.enquiry_id=q.id and r.user_id=auth.uid() where public.studio_can_read(q.id) order by q.updated_at desc limit 100
) t$$;
create or replace function public.studio_create(title text,category text,message text,nonce uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare e uuid;
begin
 if auth.uid() is null then raise exception 'Sign in to contact Studio';end if;
 -- Serialize per client so concurrent requests cannot bypass the enquiry cap.
 perform 1 from auth.users where id=auth.uid() for update;
 select enquiry_id into e from public.studio_messages where sender_id=auth.uid() and request_id=nonce;if found then return e;end if;
 if (select count(*) from public.studio_enquiries where client_id=auth.uid() and status<>'closed')>=20 then raise exception 'Please continue an existing enquiry or close one first';end if;
 if length(trim(message)) not between 1 and 5000 then raise exception 'Write a message of up to 5000 characters';end if;
 insert into public.studio_enquiries(client_id,subject,service) values(auth.uid(),trim(title),category) returning id into e;
 insert into public.studio_messages(enquiry_id,sender_id,body,request_id) values(e,auth.uid(),trim(message),nonce);return e;
end$$;
create or replace function public.studio_history(enquiry uuid,before_id bigint default null) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.studio_can_read(enquiry) then raise exception 'Conversation unavailable';end if;
 return (select coalesce(jsonb_agg(row_to_json(t) order by t.id),'[]'::jsonb) from (
 select m.id,m.body,m.kind,m.created_at,m.sender_id,case when m.sender_id=q.client_id then 'client' else 'agency' end as author
 from public.studio_messages m join public.studio_enquiries q on q.id=m.enquiry_id where m.enquiry_id=enquiry and (before_id is null or m.id<before_id) and (m.kind='message' or public.studio_can_staff_read(m.enquiry_id)) order by m.id desc limit 100
 )t);
end$$;
create or replace function public.studio_send(enquiry uuid,message text,private_note boolean,nonce uuid) returns bigint language plpgsql security definer set search_path='' as $$
declare q public.studio_enquiries;n bigint;role_name text;
begin
 -- Lock staff membership through commit so revocation cannot race a reply.
 perform 1 from public.studio_staff where user_id=auth.uid() for share;
 role_name:=public.studio_role();
 select * into q from public.studio_enquiries where id=enquiry for update;
 if not found or not public.studio_can_read(enquiry) then raise exception 'Conversation unavailable';end if;
 select id into n from public.studio_messages where sender_id=auth.uid() and request_id=nonce;if found then return n;end if;
 if q.status='closed' then raise exception 'This enquiry is closed. Reopen it before replying';end if;
 if length(trim(message)) not between 1 and 5000 then raise exception 'Write a message of up to 5000 characters';end if;
 if private_note and not public.studio_can_staff_read(enquiry) then raise exception 'Staff access required for private notes';end if;
 if q.client_id<>auth.uid() and role_name='staff' and q.assigned_to is distinct from auth.uid() then raise exception 'Take this enquiry before replying';end if;
 if (select count(*) from public.studio_messages where enquiry_id=enquiry)>=5000 then raise exception 'Conversation limit reached. Please start a new enquiry';end if;
 insert into public.studio_messages(enquiry_id,sender_id,body,kind,request_id) values(enquiry,auth.uid(),trim(message),case when private_note then 'note' else 'message' end,nonce) returning id into n;
 update public.studio_enquiries set updated_at=now(),status=case when role_name in ('admin','staff') then 'in_progress' else status end where id=enquiry;return n;
end$$;
create or replace function public.studio_update(enquiry uuid,new_status text,assignee uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare q public.studio_enquiries;r text;
begin
 perform 1 from public.studio_staff where user_id=auth.uid() for share;r:=public.studio_role();
 select * into q from public.studio_enquiries where id=enquiry for update;
 if not found or not public.studio_can_read(enquiry) then raise exception 'Conversation unavailable';end if;
 if r='client' then
  if new_status not in ('closed','new') then raise exception 'Invalid status';end if;
 elsif r='staff' then
  if q.assigned_to is not null and q.assigned_to<>auth.uid() then raise exception 'Enquiry assigned to another employee';end if;
  if assignee is distinct from auth.uid() then raise exception 'Employees can only assign enquiries to themselves';end if;
 elsif assignee is not null and not exists(select 1 from public.studio_staff where user_id=assignee) and not public.billing_is_admin(assignee) then raise exception 'Choose a current employee';end if;
 update public.studio_enquiries set status=new_status,assigned_to=case when r='client' then assigned_to else assignee end,updated_at=now() where id=enquiry;
end$$;
create or replace function public.studio_read(enquiry uuid,through_id bigint) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.studio_can_read(enquiry) then raise exception 'Conversation unavailable';end if;
 if not exists(select 1 from public.studio_messages where enquiry_id=enquiry and id=through_id and (kind='message' or public.studio_can_staff_read(enquiry_id))) then return;end if;
 insert into public.studio_reads values(enquiry,auth.uid(),through_id) on conflict(enquiry_id,user_id) do update set last_id=greatest(public.studio_reads.last_id,excluded.last_id);
end$$;
revoke all on function public.studio_role(),public.studio_can_read(uuid),public.studio_can_staff_read(uuid),public.studio_bootstrap(),public.studio_staff_set(text,boolean),public.studio_list(),public.studio_create(text,text,text,uuid),public.studio_history(uuid,bigint),public.studio_send(uuid,text,boolean,uuid),public.studio_update(uuid,text,uuid),public.studio_read(uuid,bigint) from public,anon;
grant execute on function public.studio_role(),public.studio_can_read(uuid),public.studio_can_staff_read(uuid),public.studio_bootstrap(),public.studio_staff_set(text,boolean),public.studio_list(),public.studio_create(text,text,text,uuid),public.studio_history(uuid,bigint),public.studio_send(uuid,text,boolean,uuid),public.studio_update(uuid,text,uuid),public.studio_read(uuid,bigint) to authenticated;
do $$begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime') then
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='studio_enquiries') then alter publication supabase_realtime add table public.studio_enquiries;end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='studio_messages') then alter publication supabase_realtime add table public.studio_messages;end if;
 end if;
end$$;
commit;

begin;
create table public.billing_admins(email text primary key);
insert into public.billing_admins values('evoset7@gmail.com');
create table public.billing_orders(id text primary key,user_id uuid references auth.users(id) on delete set null,created_at timestamptz not null default now());
create table public.billing_payments(id text primary key,order_id text not null unique references public.billing_orders(id),status text not null check(status in ('captured','refunded')),valid_until timestamptz not null);
create table public.billing_usage(user_id uuid references auth.users(id) on delete cascade,month date not null,requests integer not null default 0,primary key(user_id,month));
alter table public.billing_admins enable row level security;
alter table public.billing_orders enable row level security;
alter table public.billing_payments enable row level security;
alter table public.billing_usage enable row level security;
revoke all on public.billing_admins,public.billing_orders,public.billing_payments,public.billing_usage from public,anon,authenticated;
grant all on public.billing_admins,public.billing_orders,public.billing_payments,public.billing_usage to service_role;
create function public.billing_is_admin(u uuid) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from auth.users a join public.billing_admins b on lower(a.email)=b.email where a.id=u and a.email_confirmed_at is not null)$$;
create function public.billing_access() returns jsonb language sql stable security definer set search_path='' as $$
select jsonb_build_object('admin',public.billing_is_admin(auth.uid()),'pro',public.billing_is_admin(auth.uid()) or exists(select 1 from public.billing_payments p join public.billing_orders o on o.id=p.order_id where o.user_id=auth.uid() and p.status='captured' and p.valid_until>now()),'expiresAt',(select max(p.valid_until) from public.billing_payments p join public.billing_orders o on o.id=p.order_id where o.user_id=auth.uid() and p.status='captured'),'used',coalesce((select requests from public.billing_usage where user_id=auth.uid() and month=date_trunc('month',now() at time zone 'UTC')::date),0),'limit',100)
$$;
create function public.billing_record(payment text,order_ref text,payment_status text,until_date timestamptz) returns void language plpgsql security definer set search_path='' as $$
begin
 if payment_status not in ('captured','refunded') or until_date is null then raise exception 'Invalid payment';end if;
 insert into public.billing_payments values(payment,order_ref,payment_status,until_date) on conflict(id) do update set status=case when billing_payments.status='refunded' then 'refunded' else excluded.status end;
end$$;
create function public.billing_consume(u uuid) returns void language plpgsql security definer set search_path='' as $$
declare m date:=date_trunc('month',now() at time zone 'UTC')::date; used integer;
begin
 if public.billing_is_admin(u) then return;end if;
 if not exists(select 1 from public.billing_payments p join public.billing_orders o on o.id=p.order_id where o.user_id=u and p.status='captured' and p.valid_until>now()) then raise exception 'Pro membership required';end if;
 insert into public.billing_usage values(u,m,1) on conflict(user_id,month) do update set requests=billing_usage.requests+1 where billing_usage.requests<100 returning requests into used;
 if used is null then raise exception 'Monthly AI allowance reached';end if;
end$$;
revoke all on function public.billing_is_admin(uuid),public.billing_access(),public.billing_record(text,text,text,timestamptz),public.billing_consume(uuid) from public,anon,authenticated;
grant execute on function public.billing_access() to authenticated;
grant execute on function public.billing_is_admin(uuid),public.billing_record(text,text,text,timestamptz),public.billing_consume(uuid) to service_role;
commit;

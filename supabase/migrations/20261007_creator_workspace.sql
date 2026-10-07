-- Run once in the project's Supabase SQL editor. No service-role key goes in the browser.
create table if not exists public.creator_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{"items":[]}'::jsonb,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now(),
  constraint workspace_payload_shape check (
    jsonb_typeof(payload) = 'object'
    and payload ? 'items'
    and jsonb_typeof(payload->'items') = 'array'
    and jsonb_array_length(payload->'items') <= 100
    and octet_length(payload::text) <= 262144
  )
);
alter table public.creator_workspaces enable row level security;
revoke all on public.creator_workspaces from anon;
grant select, insert, update, delete on public.creator_workspaces to authenticated;
drop policy if exists own_workspace on public.creator_workspaces;
create policy own_workspace on public.creator_workspaces
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create or replace function public.touch_creator_workspace()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists workspace_updated_at on public.creator_workspaces;
create trigger workspace_updated_at before update on public.creator_workspaces
  for each row execute function public.touch_creator_workspace();

-- Only the authenticated caller can delete their own account. Cascades remove
-- the account workspace. The browser confirms intent before invoking this RPC.
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

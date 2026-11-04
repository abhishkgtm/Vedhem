begin;

create table if not exists public.creator_script_libraries (
  user_id uuid primary key references auth.users(id) on delete cascade,
  scripts jsonb not null default '[]'::jsonb,
  revision bigint not null default 1 check (revision > 0),
  constraint script_library_shape check (
    jsonb_typeof(scripts) = 'array'
    and jsonb_array_length(scripts) <= 100
    and octet_length(scripts::text) <= 8388608
  )
);

alter table public.creator_script_libraries enable row level security;
revoke all on public.creator_script_libraries from public, anon, authenticated;
grant select, insert, update on public.creator_script_libraries to authenticated;

drop policy if exists own_script_library on public.creator_script_libraries;
create policy own_script_library on public.creator_script_libraries
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;

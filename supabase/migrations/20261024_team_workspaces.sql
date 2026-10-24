-- Run after 20261007_creator_workspace.sql. All mutations go through checked RPCs.
begin;
create table public.team_workspaces(id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 1 and 80), owner_id uuid not null references auth.users(id), created_at timestamptz not null default now());
create table public.team_members(workspace_id uuid references public.team_workspaces(id) on delete cascade,user_id uuid references auth.users(id),role text not null check(role in ('owner','editor','viewer')),primary key(workspace_id,user_id));
create table public.team_invites(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.team_workspaces(id) on delete cascade,email text not null check(length(email)<=254),role text not null check(role in ('editor','viewer')),expires_at timestamptz not null default now()+interval '7 days',unique(workspace_id,email));
create table public.team_projects(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.team_workspaces(id) on delete cascade,data jsonb not null,revision bigint not null default 1,updated_at timestamptz not null default now(),check(jsonb_typeof(data)='object' and octet_length(data::text)<=160000));
create table public.team_comments(id uuid primary key default gen_random_uuid(),project_id uuid not null references public.team_projects(id) on delete cascade,user_id uuid not null references auth.users(id),body text not null check(length(body) between 1 and 3000),created_at timestamptz not null default now());
create function public.team_role(w uuid) returns text language sql stable security definer set search_path='' as $$select role from public.team_members where workspace_id=w and user_id=auth.uid()$$;
create function public.team_verified_email() returns text language sql stable security definer set search_path='' as $$select lower(email) from auth.users where id=auth.uid() and email_confirmed_at is not null$$;
alter table public.team_workspaces enable row level security;
alter table public.team_members enable row level security;
alter table public.team_invites enable row level security;
alter table public.team_projects enable row level security;
alter table public.team_comments enable row level security;
create policy member_read on public.team_workspaces for select to authenticated using(public.team_role(id) is not null);
create policy member_read on public.team_members for select to authenticated using(public.team_role(workspace_id) is not null);
create policy invite_read on public.team_invites for select to authenticated using(public.team_role(workspace_id)='owner' or email=public.team_verified_email());
create policy member_read on public.team_projects for select to authenticated using(public.team_role(workspace_id) is not null);
create policy member_read on public.team_comments for select to authenticated using(exists(select 1 from public.team_projects p where p.id=project_id and public.team_role(p.workspace_id) is not null));
revoke all on public.team_workspaces,public.team_members,public.team_invites,public.team_projects,public.team_comments from anon,authenticated;
grant select on public.team_workspaces,public.team_members,public.team_invites,public.team_projects,public.team_comments to authenticated;
create function public.team_create(workspace_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare w uuid;
begin
 if auth.uid() is null then raise exception 'Sign in first';end if;
 if length(trim(workspace_name)) not between 1 and 80 then raise exception 'Use a workspace name of 1–80 characters';end if;
 if (select count(*) from public.team_workspaces where owner_id=auth.uid())>=10 then raise exception 'Workspace limit reached';end if;
 insert into public.team_workspaces(name,owner_id) values(trim(workspace_name),auth.uid()) returning id into w;
 insert into public.team_members values(w,auth.uid(),'owner');return w;
end$$;
create function public.team_invite(w uuid,invite_email text,invite_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if public.team_role(w) is distinct from 'owner' then raise exception 'Only the owner can invite people';end if;
 if invite_role not in ('editor','viewer') or invite_role is null or invite_email is null or length(invite_email)>254 or trim(invite_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Choose a valid email and role';end if;
 if (select count(*) from public.team_members where workspace_id=w)+(select count(*) from public.team_invites where workspace_id=w)>=50 then raise exception 'Team limit reached';end if;
 insert into public.team_invites(workspace_id,email,role) values(w,lower(trim(invite_email)),invite_role) on conflict(workspace_id,email) do update set role=excluded.role,expires_at=now()+interval '7 days';
end$$;
create function public.team_accept(invitation uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare i public.team_invites;
begin
 select * into i from public.team_invites where id=invitation for update;
 if not found or i.expires_at<=now() or i.email is distinct from public.team_verified_email() then raise exception 'This invitation is expired or belongs to another verified email';end if;
 insert into public.team_members values(i.workspace_id,auth.uid(),i.role) on conflict do nothing;
 delete from public.team_invites where id=i.id;return i.workspace_id;
end$$;
create function public.team_member_change(w uuid,member_id uuid,new_role text) returns void language plpgsql security definer set search_path='' as $$
begin
 if public.team_role(w) is distinct from 'owner' then raise exception 'Only the owner can manage members';end if;
 if exists(select 1 from public.team_members where workspace_id=w and user_id=member_id and role='owner') then raise exception 'The owner cannot be removed or demoted';end if;
 if new_role is null then delete from public.team_members where workspace_id=w and user_id=member_id;
 elsif new_role in ('editor','viewer') then update public.team_members set role=new_role where workspace_id=w and user_id=member_id;
 else raise exception 'Invalid role';end if;
end$$;
create function public.team_cancel_invite(invitation uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 delete from public.team_invites where id=invitation and public.team_role(workspace_id)='owner';
end$$;
create function public.team_people(w uuid) returns table(user_id uuid,email text,role text) language sql stable security definer set search_path='' as $$
 select m.user_id,u.email::text,m.role from public.team_members m join auth.users u on u.id=m.user_id where m.workspace_id=w and public.team_role(w) is not null
$$;
create function public.team_project_save(w uuid,project_id uuid,expected_revision bigint,project_data jsonb) returns public.team_projects language plpgsql security definer set search_path='' as $$
declare p public.team_projects;
begin
 -- Lock membership until this transaction commits; revocation cannot race a write.
 perform 1 from public.team_members where workspace_id=w and user_id=auth.uid() and role in ('owner','editor') for share;
 if not found then raise exception 'Editing requires owner or editor access';end if;
 if jsonb_typeof(project_data) is distinct from 'object' or length(trim(coalesce(project_data->>'title',''))) not between 1 and 160 or length(coalesce(project_data->>'script',''))>100000 or coalesce(project_data->>'stage','') not in ('idea','draft','review','ready','published') or jsonb_typeof(project_data->'tasks') is distinct from 'array' or jsonb_array_length(project_data->'tasks')>20 then raise exception 'Invalid project data';end if;
 if coalesce(project_data->>'assignee','')<>'' and not exists(select 1 from public.team_members where workspace_id=w and user_id::text=project_data->>'assignee') then raise exception 'Assign this project to a current member';end if;
 if project_id is null then
  if (select count(*) from public.team_projects where workspace_id=w)>=100 then raise exception 'Workspace holds 100 projects';end if;
  insert into public.team_projects(workspace_id,data) values(w,project_data) returning * into p;
 else
  update public.team_projects set data=project_data,revision=revision+1,updated_at=now() where id=project_id and workspace_id=w and revision=expected_revision returning * into p;
  if not found then raise exception 'Project changed or was removed. Copy your draft, then reload the project.';end if;
 end if;return p;
end$$;
create function public.team_project_delete(project_id uuid,expected_revision bigint) returns void language plpgsql security definer set search_path='' as $$
declare w uuid;
begin
 select workspace_id into w from public.team_projects where id=project_id;
 perform 1 from public.team_members where workspace_id=w and user_id=auth.uid() and role in ('owner','editor') for share;
 if not found then raise exception 'Editing requires owner or editor access';end if;
 delete from public.team_projects where id=project_id and revision=expected_revision;
 if not found then raise exception 'Project changed. Reload before deleting.';end if;
end$$;
create function public.team_comment(project_id uuid,comment_body text) returns void language plpgsql security definer set search_path='' as $$
declare w uuid;
begin
 select workspace_id into w from public.team_projects where id=project_id;
 perform 1 from public.team_members where workspace_id=w and user_id=auth.uid() for share;
 if not found then raise exception 'Workspace membership required';end if;
 insert into public.team_comments(project_id,user_id,body) values(project_id,auth.uid(),trim(comment_body));
end$$;
-- PostgreSQL grants function execution to PUBLIC by default: close that explicitly.
revoke all on function public.team_role(uuid),public.team_verified_email(),public.team_create(text),public.team_invite(uuid,text,text),public.team_accept(uuid),public.team_member_change(uuid,uuid,text),public.team_cancel_invite(uuid),public.team_people(uuid),public.team_project_save(uuid,uuid,bigint,jsonb),public.team_project_delete(uuid,bigint),public.team_comment(uuid,text) from public,anon;
grant execute on function public.team_role(uuid),public.team_verified_email(),public.team_create(text),public.team_invite(uuid,text,text),public.team_accept(uuid),public.team_member_change(uuid,uuid,text),public.team_cancel_invite(uuid),public.team_people(uuid),public.team_project_save(uuid,uuid,bigint,jsonb),public.team_project_delete(uuid,bigint),public.team_comment(uuid,text) to authenticated;
commit;

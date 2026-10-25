-- Run after 20261025_studio_chat.sql. Safe to run again.
begin;
create or replace function public.studio_delete(enquiry uuid)
returns void language plpgsql security definer set search_path='' as $$
declare q public.studio_enquiries;
begin
 if auth.uid() is null then raise exception 'Sign in to manage enquiries';end if;
 select * into q from public.studio_enquiries where id=enquiry for update;
 if not found then return;end if;
 if q.client_id<>auth.uid() and public.studio_role()<>'admin' then
  raise exception 'Only the client or an admin can delete this enquiry';
 end if;
 -- Message history and read markers are removed by the existing cascade constraints.
 delete from public.studio_enquiries where id=enquiry;
end$$;
revoke all on function public.studio_delete(uuid) from public,anon;
grant execute on function public.studio_delete(uuid) to authenticated;
commit;

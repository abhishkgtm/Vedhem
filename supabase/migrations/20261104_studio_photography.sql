begin;
alter table public.studio_enquiries
  drop constraint if exists studio_enquiries_service_check,
  add constraint studio_enquiries_service_check
    check (service in ('Graphic design', 'Video editing',
      'Social media management', 'Advertising', 'Website building',
      'Animation', 'Photography', 'Other'));
commit;

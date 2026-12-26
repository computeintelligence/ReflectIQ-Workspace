-- Every workflow that went live, so an earlier one can be brought back. Written
-- by the server when an automation is published; the browser only reads.

create table public.automation_versions (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  number integer not null,
  graph jsonb not null,
  note text not null default '' check (char_length(note) <= 200),
  created_date timestamptz not null default now(),
  -- Also the index the version list is read through.
  unique (automation_id, number)
);
create index automation_versions_owner on public.automation_versions (user_id);

alter table public.automation_versions enable row level security;
create policy "owner select" on public.automation_versions for select to authenticated using (user_id = auth.uid());

revoke all on public.automation_versions from public, anon, authenticated;
grant select on public.automation_versions to authenticated;
grant all on public.automation_versions to service_role;

notify pgrst, 'reload schema';

-- The workspace a person sees at the head of the menu: a name, whether it stands
-- for an organization or one person, and the logo that represents it — the same
-- logo the profile icon shows. A person can keep more than one workspace and
-- switch between them; `is_current` marks the one the app speaks for.

alter table public.workspaces add column if not exists type text not null default 'individual';
alter table public.workspaces add column if not exists logo_url text;
alter table public.workspaces add column if not exists is_current boolean not null default false;

alter table public.workspaces drop constraint if exists workspaces_type_check;
alter table public.workspaces add constraint workspaces_type_check check (type in ('individual', 'organization'));

-- The workspace someone has had longest becomes the current one until they pick.
with first_workspace as (
  select distinct on (user_id) id
  from public.workspaces
  order by user_id, created_date, id
)
update public.workspaces set is_current = true
where id in (select id from first_workspace);

notify pgrst, 'reload schema';

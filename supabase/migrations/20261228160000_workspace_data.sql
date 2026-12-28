-- Each workspace keeps its own work. Files, written documents, their chapters and
-- the assistant's conversations carry the workspace they belong to, so switching
-- workspace in the menu shows that workspace's work and nothing else.
--
-- A row still belongs to the person who made it (row-level security is unchanged);
-- `workspace_id` decides which workspace it is filed under.

alter table public.doc_files add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.books add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.chapters add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;
alter table public.assistant_chats add column if not exists workspace_id uuid references public.workspaces (id) on delete cascade;

-- Everything that already exists moves to the workspace its owner had selected,
-- so no file disappears the first time the app starts scoping by workspace.
with current_workspace as (
  select distinct on (user_id) id, user_id
  from public.workspaces
  order by user_id, is_current desc, created_date, id
)
update public.doc_files row set workspace_id = workspace.id
from current_workspace workspace
where workspace.user_id = row.user_id and row.workspace_id is null;

with current_workspace as (
  select distinct on (user_id) id, user_id
  from public.workspaces
  order by user_id, is_current desc, created_date, id
)
update public.books row set workspace_id = workspace.id
from current_workspace workspace
where workspace.user_id = row.user_id and row.workspace_id is null;

with current_workspace as (
  select distinct on (user_id) id, user_id
  from public.workspaces
  order by user_id, is_current desc, created_date, id
)
update public.chapters row set workspace_id = workspace.id
from current_workspace workspace
where workspace.user_id = row.user_id and row.workspace_id is null;

with current_workspace as (
  select distinct on (user_id) id, user_id
  from public.workspaces
  order by user_id, is_current desc, created_date, id
)
update public.assistant_chats row set workspace_id = workspace.id
from current_workspace workspace
where workspace.user_id = row.user_id and row.workspace_id is null;

-- Anything created from here on — by the browser, by an editor saving a file or by
-- an automation running on its own — is filed under the owner's current workspace
-- without every caller having to remember to send it.
create or replace function public.set_row_workspace() returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.workspace_id is null then
    select id into new.workspace_id
    from public.workspaces
    where user_id = coalesce(new.user_id, auth.uid())
    order by is_current desc, created_date, id
    limit 1;
  end if;
  return new;
end;
$$;

drop trigger if exists set_workspace on public.doc_files;
create trigger set_workspace before insert on public.doc_files for each row execute function public.set_row_workspace();
drop trigger if exists set_workspace on public.books;
create trigger set_workspace before insert on public.books for each row execute function public.set_row_workspace();
drop trigger if exists set_workspace on public.chapters;
create trigger set_workspace before insert on public.chapters for each row execute function public.set_row_workspace();
drop trigger if exists set_workspace on public.assistant_chats;
create trigger set_workspace before insert on public.assistant_chats for each row execute function public.set_row_workspace();

create index if not exists doc_files_workspace_idx on public.doc_files (workspace_id, updated_date desc);
create index if not exists books_workspace_idx on public.books (workspace_id, updated_date desc);
create index if not exists chapters_workspace_idx on public.chapters (workspace_id, position);
create index if not exists assistant_chats_workspace_idx on public.assistant_chats (workspace_id, updated_date desc);

notify pgrst, 'reload schema';

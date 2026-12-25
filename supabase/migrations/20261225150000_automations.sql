-- Automations: workflows people build on a canvas, the runs they produce, and the
-- background runner that starts them. The browser may only edit a draft (name,
-- description, graph); going live, running and recording results happen on the
-- server with the service role, after it has checked the owner.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create table public.automations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default 'Untitled automation' check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  graph jsonb not null default '{"nodes":[],"edges":[]}'::jsonb check (pg_column_size(graph) < 400000),
  published_graph jsonb,
  published_at timestamptz,
  active boolean not null default false,
  trigger_kind text,
  trigger_config jsonb not null default '{}'::jsonb,
  trigger_state jsonb not null default '{}'::jsonb,
  webhook_key text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  next_run_at timestamptz,
  last_run_at timestamptz,
  last_status text,
  consecutive_failures integer not null default 0,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create index automations_owner on public.automations (user_id, updated_date desc);
create index automations_due on public.automations (next_run_at) where active;
create index automations_trigger on public.automations (trigger_kind, user_id) where active;

create table public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'running', 'waiting', 'succeeded', 'failed', 'cancelled')),
  trigger_kind text,
  trigger_data jsonb not null default '{}'::jsonb,
  graph jsonb not null,
  state jsonb not null default '{}'::jsonb,
  is_test boolean not null default false,
  error text,
  dedupe_key text,
  resume_at timestamptz,
  lease_token uuid,
  lease_until timestamptz,
  recoveries integer not null default 0,
  started_at timestamptz,
  finished_at timestamptz,
  created_date timestamptz not null default now(),
  unique (automation_id, dedupe_key)
);
create index automation_runs_owner on public.automation_runs (user_id, created_date desc);
create index automation_runs_automation on public.automation_runs (automation_id, created_date desc);
create index automation_runs_pending on public.automation_runs (created_date)
  where status in ('queued', 'waiting', 'running');

create table public.automation_run_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.automation_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  node_id text not null,
  kind text not null,
  label text not null default '',
  iteration integer,
  status text not null check (status in ('running', 'succeeded', 'failed', 'waiting')),
  input jsonb,
  output jsonb,
  error text,
  attempts integer not null default 1,
  duration_ms integer,
  started_at timestamptz not null default clock_timestamp()
);
create index automation_run_steps_run on public.automation_run_steps (run_id, started_at);

-- Where the background runner calls the app, and the secret it proves itself with.
create table public.automation_runtime (
  id boolean primary key default true check (id),
  app_url text not null default '',
  secret text not null default encode(extensions.gen_random_bytes(32), 'hex')
);
insert into public.automation_runtime default values;

alter table public.automations enable row level security;
alter table public.automation_runs enable row level security;
alter table public.automation_run_steps enable row level security;
alter table public.automation_runtime enable row level security;

create policy "owner select" on public.automations for select to authenticated using (user_id = auth.uid());
create policy "owner insert" on public.automations for insert to authenticated with check (user_id = auth.uid());
create policy "owner update" on public.automations for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner delete" on public.automations for delete to authenticated using (user_id = auth.uid());
create policy "owner select" on public.automation_runs for select to authenticated using (user_id = auth.uid());
create policy "owner select" on public.automation_run_steps for select to authenticated using (user_id = auth.uid());

revoke all on public.automations, public.automation_runs, public.automation_run_steps, public.automation_runtime from anon, authenticated;
grant select, delete on public.automations to authenticated;
grant insert (name, description, graph) on public.automations to authenticated;
grant update (name, description, graph) on public.automations to authenticated;
grant select on public.automation_runs, public.automation_run_steps to authenticated;
grant all on public.automations, public.automation_runs, public.automation_run_steps, public.automation_runtime to service_role;

-- Only a person's own edits move an automation up their list, not every run.
create function public.automations_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if (new.name, new.description, new.graph, new.active) is distinct from (old.name, old.description, old.graph, old.active) then
    new.updated_date := now();
  end if;
  return new;
end $$;
create trigger automations_touch before update on public.automations
  for each row execute function public.automations_touch();

-- Wakes the app when there is something to do; an idle workspace is never called.
create function public.automation_kick() returns void language plpgsql security definer set search_path = '' as $$
declare target public.automation_runtime;
begin
  select * into target from public.automation_runtime limit 1;
  if coalesce(target.app_url, '') = '' then return; end if;
  if not exists (select 1 from public.automations where active and next_run_at <= now())
     and not exists (
       select 1 from public.automation_runs
       where (status in ('queued', 'waiting') and coalesce(resume_at, created_date) <= now())
          or (status = 'running' and lease_until < now())
     ) then
    return;
  end if;
  perform net.http_post(
    url := target.app_url || '/api/public-routes/automations/tick',
    body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'x-automation-secret', target.secret),
    timeout_milliseconds := 110000
  );
end $$;

-- Starts a live automation from an event. The dedupe key makes a repeated event
-- harmless, and the hourly cap stops a loop or a flood from running away.
create function public.enqueue_automation_run(p_automation uuid, p_data jsonb, p_dedupe text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare target public.automations; run_id uuid;
begin
  select * into target from public.automations where id = p_automation and active and published_graph is not null;
  if not found then return null; end if;
  if (select count(*) from public.automation_runs
      where automation_id = p_automation and created_date > now() - interval '1 hour') >= 120 then
    return null;
  end if;
  insert into public.automation_runs (automation_id, user_id, trigger_kind, trigger_data, graph, dedupe_key)
  values (target.id, target.user_id, target.trigger_kind, coalesce(p_data, '{}'::jsonb), target.published_graph, p_dedupe)
  on conflict (automation_id, dedupe_key) do nothing
  returning id into run_id;
  if run_id is not null then perform public.automation_kick(); end if;
  return run_id;
end $$;

-- An event trigger must never stop the form answer or the file from being saved.
create function public.automation_on_form_response() returns trigger language plpgsql security definer set search_path = '' as $$
declare target record;
begin
  for target in
    select id from public.automations
    where active and trigger_kind = 'trigger.form' and user_id = new.owner_id
      and trigger_config ->> 'formId' = new.form_id
  loop
    perform public.enqueue_automation_run(target.id, jsonb_build_object('response_id', new.id), 'form:' || new.id);
  end loop;
  return new;
exception when others then
  raise warning 'automation form trigger: %', sqlerrm;
  return new;
end $$;
create trigger automation_form_response after insert on public.form_responses
  for each row execute function public.automation_on_form_response();

create function public.automation_on_file() returns trigger language plpgsql security definer set search_path = '' as $$
declare target record;
begin
  for target in
    select id from public.automations
    where active and trigger_kind = 'trigger.file' and user_id = new.user_id
      and coalesce(trigger_config ->> 'fileKind', 'any') in ('any', new.kind)
  loop
    perform public.enqueue_automation_run(target.id, jsonb_build_object('file_id', new.id), 'file:' || new.id);
  end loop;
  return new;
exception when others then
  raise warning 'automation file trigger: %', sqlerrm;
  return new;
end $$;
create trigger automation_file_added after insert on public.doc_files
  for each row execute function public.automation_on_file();

-- Hands each due automation to exactly one caller. The five minutes is a lease:
-- the caller replaces it with the real next time once the run is queued.
create function public.claim_due_automations(p_limit integer default 20)
returns setof public.automations language sql security definer set search_path = '' as $$
  with due as (
    select id, next_run_at from public.automations
    where active and next_run_at <= now()
    order by next_run_at limit p_limit
    for update skip locked
  ), held as (
    update public.automations a set next_run_at = now() + interval '5 minutes'
    from due where a.id = due.id
    returning a.*, due.next_run_at as due_at
  )
  select id, user_id, name, description, graph, published_graph, published_at, active, trigger_kind, trigger_config,
         trigger_state, webhook_key, due_at, last_run_at, last_status, consecutive_failures, created_date, updated_date
  from held;
$$;

-- Hands each ready run to exactly one caller, under a lease that caller renews.
-- A run whose caller died is picked up again, at most three times.
create function public.claim_automation_runs(p_limit integer default 5)
returns setof public.automation_runs language plpgsql security definer set search_path = '' as $$
begin
  return query
  with ready as (
    select id from public.automation_runs
    where (status in ('queued', 'waiting') and coalesce(resume_at, created_date) <= now())
       or (status = 'running' and lease_until < now() and recoveries < 3)
    order by created_date limit p_limit
    for update skip locked
  )
  update public.automation_runs r
  set recoveries = r.recoveries + (case when r.status = 'running' then 1 else 0 end),
      status = 'running', resume_at = null, lease_token = gen_random_uuid(),
      lease_until = now() + interval '3 minutes', started_at = coalesce(r.started_at, now())
  from ready where r.id = ready.id
  returning r.*;
end $$;

create function public.automation_housekeeping() returns void language sql security definer set search_path = '' as $$
  update public.automation_runs set status = 'failed', finished_at = now(), lease_token = null,
    error = 'The run was interrupted several times and was stopped.'
  where status = 'running' and lease_until < now() and recoveries >= 3;
  delete from public.automation_runs where created_date < now() - interval '30 days' and status in ('succeeded', 'failed', 'cancelled');
$$;

revoke execute on function public.automation_kick(), public.enqueue_automation_run(uuid, jsonb, text),
  public.claim_due_automations(integer), public.claim_automation_runs(integer), public.automation_housekeeping(),
  public.automation_on_form_response(), public.automation_on_file(), public.automations_touch()
  from public, anon, authenticated;
grant execute on function public.automation_kick(), public.enqueue_automation_run(uuid, jsonb, text),
  public.claim_due_automations(integer), public.claim_automation_runs(integer) to service_role;

select cron.schedule('automations-tick', '* * * * *', 'select public.automation_kick()');
select cron.schedule('automations-housekeeping', '17 * * * *', 'select public.automation_housekeeping()');

notify pgrst, 'reload schema';

-- The SaaS layer: the account someone onboards as (an individual or an
-- organization), the plan that account is on, the team around it and the AI
-- credits it spends. The browser may read its own rows; every write that decides
-- a plan, a credit balance or a teammate goes through a server function with the
-- service role, after it has checked the caller.

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('individual', 'organization')),
  -- the person behind the account, collected on both forms
  full_name text,
  job_title text,
  phone text,
  country text,
  city text,
  timezone text,
  -- the company, collected on the organization form
  company_name text,
  company_size text,
  industry text,
  website text,
  registration_number text,
  billing_email text,
  address text,
  -- how the assistant answers for this account
  ai_settings jsonb not null default '{}'::jsonb,
  onboarded_at timestamptz,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create unique index if not exists accounts_user_id_key on public.accounts (user_id);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  plan text not null default 'free' check (plan in ('free', 'premium', 'ultra')),
  status text not null default 'active' check (status in ('active', 'past_due', 'cancelled')),
  -- credits bought on top of the plan, and what has been spent this period
  extra_credits integer not null default 0 check (extra_credits >= 0),
  credits_used integer not null default 0 check (credits_used >= 0),
  requests_today integer not null default 0 check (requests_today >= 0),
  usage_day date not null default (now() at time zone 'utc')::date,
  period_start timestamptz not null default now(),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create unique index if not exists subscriptions_user_id_key on public.subscriptions (user_id);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete cascade,
  email text not null,
  name text,
  role text not null default ('member') check (role in ('admin', 'member', 'viewer')),
  status text not null default 'invited' check (status in ('invited', 'active', 'removed')),
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create unique index if not exists team_members_owner_email_key on public.team_members (owner_id, lower(email));

create table if not exists public.credit_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pack text not null,
  credits integer not null,
  amount_cents integer not null default 0,
  created_date timestamptz not null default now()
);

-- Every AI call a signed-in person makes, so a daily limit can be applied
-- without counting rows in a log the browser can reach.
create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  credits integer not null default 0,
  requests integer not null default 0,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now()
);
create unique index if not exists ai_usage_user_day_key on public.ai_usage (user_id, day);

drop trigger if exists set_updated_date on public.accounts;
create trigger set_updated_date before update on public.accounts for each row execute function public.set_updated_date();
drop trigger if exists set_updated_date on public.subscriptions;
create trigger set_updated_date before update on public.subscriptions for each row execute function public.set_updated_date();
drop trigger if exists set_updated_date on public.team_members;
create trigger set_updated_date before update on public.team_members for each row execute function public.set_updated_date();

alter table public.accounts enable row level security;
alter table public.subscriptions enable row level security;
alter table public.team_members enable row level security;
alter table public.credit_purchases enable row level security;
alter table public.ai_usage enable row level security;

-- The account's own details: the browser reads them and may correct them, but
-- only the server decides which account it is and whether it is onboarded.
drop policy if exists "owner select" on public.accounts;
create policy "owner select" on public.accounts for select using (user_id = auth.uid());
drop policy if exists "owner update" on public.accounts;
create policy "owner update" on public.accounts for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "owner select" on public.subscriptions;
create policy "owner select" on public.subscriptions for select using (user_id = auth.uid());

-- An owner sees their team; a teammate sees the row they were added on, so the
-- workspace can tell them which organization invited them.
drop policy if exists "owner select" on public.team_members;
create policy "owner select" on public.team_members for select using (owner_id = auth.uid() or lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists "owner select" on public.credit_purchases;
create policy "owner select" on public.credit_purchases for select using (user_id = auth.uid());

-- ai_usage has no policy at all: it is written and read by the server only.

-- Storage an account is using, across the files it created and the assets it
-- uploaded. Runs as the caller, so row-level security decides the rows.
create or replace view public.account_storage with (security_invoker = true) as
select user_id, coalesce(sum(size_bytes), 0)::bigint as storage_bytes
from (
  select user_id, size_bytes from public.doc_files
  union all
  select user_id, size_bytes from public.assets
) files
group by user_id;

notify pgrst, 'reload schema';

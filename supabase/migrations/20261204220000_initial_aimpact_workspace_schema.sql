create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  description text,
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','cancelled')),
  task jsonb not null default '{}'::jsonb,
  result jsonb,
  selected_provider text,
  selected_model text,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  unique (user_id, idempotency_key)
);
create table public.provider_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider_id text not null check (provider_id in ('openrouter','gemini','anthropic','deepseek','mistral','ollama')),
  enabled boolean not null default false,
  priority integer not null default 100 check (priority between 1 and 10000),
  allowed_models text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider_id)
);
create table public.mission_events (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_type text not null check (char_length(event_type) between 1 and 80),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  foreign key (mission_id, user_id) references public.missions(id, user_id) on delete cascade
);
create table public.usage_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mission_id uuid,
  provider_id text not null,
  model text,
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  estimated_cost_usd numeric(14,6) not null default 0 check (estimated_cost_usd >= 0),
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  status text not null check (status in ('succeeded','failed','rate_limited','timeout','cancelled')),
  fallback_reason text,
  created_at timestamptz not null default now(),
  foreign key (mission_id, user_id) references public.missions(id, user_id) on delete cascade
);
create index missions_user_created_idx on public.missions(user_id, created_at desc);
create index missions_user_status_idx on public.missions(user_id, status);
create index mission_events_user_mission_idx on public.mission_events(user_id, mission_id, created_at);
create index usage_events_user_created_idx on public.usage_events(user_id, created_at desc);
create index provider_preferences_user_idx on public.provider_preferences(user_id);
alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.provider_preferences enable row level security;
alter table public.mission_events enable row level security;
alter table public.usage_events enable row level security;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);
create policy "missions_select_own" on public.missions for select to authenticated using ((select auth.uid()) = user_id);
create policy "missions_insert_own" on public.missions for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "missions_update_own" on public.missions for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "missions_delete_own" on public.missions for delete to authenticated using ((select auth.uid()) = user_id);
create policy "provider_preferences_select_own" on public.provider_preferences for select to authenticated using ((select auth.uid()) = user_id);
create policy "provider_preferences_insert_own" on public.provider_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "provider_preferences_update_own" on public.provider_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "provider_preferences_delete_own" on public.provider_preferences for delete to authenticated using ((select auth.uid()) = user_id);
create policy "mission_events_select_own" on public.mission_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "mission_events_insert_own" on public.mission_events for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "usage_events_select_own" on public.usage_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "usage_events_insert_own" on public.usage_events for insert to authenticated with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.missions to authenticated;
grant select, insert, update, delete on public.provider_preferences to authenticated;
grant select, insert on public.mission_events to authenticated;
grant select, insert on public.usage_events to authenticated;

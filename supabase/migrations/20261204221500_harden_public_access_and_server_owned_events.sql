revoke all privileges on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

drop policy if exists "usage_events_insert_own" on public.usage_events;
revoke insert, update, delete on public.usage_events from authenticated;
grant select on public.usage_events to authenticated;

drop policy if exists "mission_events_insert_own" on public.mission_events;
revoke insert, update, delete on public.mission_events from authenticated;
grant select on public.mission_events to authenticated;

revoke update on public.missions from authenticated;
grant update (title, description, task, idempotency_key) on public.missions to authenticated;
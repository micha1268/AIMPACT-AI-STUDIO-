alter table public.usage_events drop constraint usage_events_mission_id_user_id_fkey;
alter table public.usage_events add constraint usage_events_mission_id_user_id_fkey
  foreign key (mission_id, user_id) references public.missions(id, user_id) on delete cascade;
create index if not exists mission_events_mission_user_idx on public.mission_events(mission_id, user_id);
create index if not exists usage_events_mission_user_idx on public.usage_events(mission_id, user_id);

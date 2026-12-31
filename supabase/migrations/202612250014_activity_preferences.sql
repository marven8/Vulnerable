-- Opt-in activity summaries, not push notifications or an external delivery service.
alter table public.community_notification_preferences add column member_activity boolean not null default false;
alter table public.community_notification_preferences add column provider_activity boolean not null default false;
create function public.get_activity_preferences(p_expected_actor uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 return coalesce((select jsonb_build_object('messages',member_activity,'providers',provider_activity) from public.community_notification_preferences where user_id=actor),'{"messages":false,"providers":false}'::jsonb);
end $$;
create function public.set_activity_preference(p_kind text,p_enabled boolean,p_expected_actor uuid) returns void language plpgsql security definer set search_path='' as $$
declare actor uuid:=public.community_require_actor(p_expected_actor);
begin
 if p_enabled is null or p_kind is null or p_kind not in ('messages','providers') then raise exception 'Invalid preference';end if;
 insert into public.community_notification_preferences(user_id,member_activity,provider_activity)
 values(actor,p_kind='messages' and p_enabled,p_kind='providers' and p_enabled)
 on conflict(user_id) do update set member_activity=case when p_kind='messages' then p_enabled else community_notification_preferences.member_activity end,
 provider_activity=case when p_kind='providers' then p_enabled else community_notification_preferences.provider_activity end;
end $$;
revoke all on function public.get_activity_preferences(uuid),public.set_activity_preference(text,boolean,uuid) from public,anon,authenticated;
grant execute on function public.get_activity_preferences(uuid),public.set_activity_preference(text,boolean,uuid) to authenticated;

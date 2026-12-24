-- Milestone 2: explicit access privileges and safe public projections.
-- Do not expose the owner UUID embedded in private storage paths.
revoke all on public.profiles from public, anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
revoke all on public.post_identity_snapshots from public, anon, authenticated;
grant select, insert on public.post_identity_snapshots to authenticated;

alter table public.profiles drop constraint if exists profile_photo_owned_path;
alter table public.profiles add constraint profile_photo_owned_path check (
  photo_url is null or photo_url ~ ('^' || user_id::text || '/[0-9]+[.](jpg|png|webp)$')
) not valid;
-- Existing rows must be reviewed and the constraint validated before a production rollout.
-- New and changed rows are already checked.

create or replace function public.get_public_profile(target_user_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case
    when p.visibility = 'private' then null
    when p.visibility = 'members' and auth.uid() is null then null
    when p.identity_mode = 'anonymous' then jsonb_build_object('identityMode','anonymous','username',null,'displayName',null,'photoUrl',null,'bio',null,'interests','[]'::jsonb,'supportTopics','[]'::jsonb)
    when p.identity_mode = 'pseudonymous' then jsonb_build_object('identityMode',p.identity_mode,'username',p.username,'displayName',null,'photoUrl',null,'bio',p.bio,'interests',to_jsonb(p.interests),'supportTopics',to_jsonb(p.support_topics))
    else jsonb_build_object('identityMode',p.identity_mode,'username',null,'displayName',p.display_name,'photoUrl',null,'bio',p.bio,'interests',to_jsonb(p.interests),'supportTopics',to_jsonb(p.support_topics))
  end
  from public.profiles p where p.user_id = target_user_id;
$$;
revoke all on function public.get_public_profile(uuid) from public, anon, authenticated;
grant execute on function public.get_public_profile(uuid) to anon, authenticated;

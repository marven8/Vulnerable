-- The RPC is a public-view projection, including when called by the profile owner.
-- Private profiles must preview as hidden; members-only profiles are visible to signed-in members.
create or replace function public.get_public_profile(target_user_id uuid)
returns jsonb language sql stable security definer set search_path = public, auth as $$
  select case
    when p.user_id is null then null
    when p.visibility = 'private' then null
    when p.visibility = 'members' and auth.uid() is null then null
    when p.identity_mode = 'anonymous' then jsonb_build_object('identityMode','anonymous','username',null,'displayName',null,'photoUrl',null,'bio',null,'interests','[]'::jsonb,'supportTopics','[]'::jsonb)
    when p.identity_mode = 'pseudonymous' then jsonb_build_object('identityMode',p.identity_mode,'username',p.username,'displayName',null,'photoUrl',null,'bio',p.bio,'interests',to_jsonb(p.interests),'supportTopics',to_jsonb(p.support_topics))
    else jsonb_build_object('identityMode',p.identity_mode,'username',null,'displayName',p.display_name,'photoUrl',p.photo_url,'bio',p.bio,'interests',to_jsonb(p.interests),'supportTopics',to_jsonb(p.support_topics))
  end
  from public.profiles p where p.user_id = target_user_id;
$$;
revoke all on function public.get_public_profile(uuid) from public;
grant execute on function public.get_public_profile(uuid) to anon, authenticated;

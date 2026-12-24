create or replace function public.get_public_profile(target_user_id uuid)
returns jsonb language sql stable security definer set search_path = public, auth as $$
  select case
    when p.user_id is null then null
    when auth.uid() is distinct from p.user_id and p.visibility = 'private' then null
    when auth.uid() is distinct from p.user_id and p.visibility = 'members' and auth.uid() is null then null
    when p.identity_mode = 'anonymous' then jsonb_build_object('identity_mode','anonymous','username',null,'display_name',null,'photo_url',null,'bio',null,'interests','[]'::jsonb,'support_topics','[]'::jsonb)
    when p.identity_mode = 'pseudonymous' then jsonb_build_object('identity_mode',p.identity_mode,'username',p.username,'display_name',null,'photo_url',null,'bio',p.bio,'interests',to_jsonb(p.interests),'support_topics',to_jsonb(p.support_topics))
    else jsonb_build_object('identity_mode',p.identity_mode,'username',null,'display_name',p.display_name,'photo_url',p.photo_url,'bio',p.bio,'interests',to_jsonb(p.interests),'support_topics',to_jsonb(p.support_topics))
  end
  from public.profiles p where p.user_id = target_user_id;
$$;
revoke all on function public.get_public_profile(uuid) from public;
grant execute on function public.get_public_profile(uuid) to anon, authenticated;

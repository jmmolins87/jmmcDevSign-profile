update storage.buckets
set allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']::text[]
where id = 'post-covers';

grant select, insert on public.cover_assets to service_role;

create function private.editorial_account_available(p_user_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users
    where id = p_user_id and not is_anonymous
      and (banned_until is null or banned_until <= statement_timestamp())
  );
$$;

revoke all on function private.editorial_account_available(uuid) from public, anon, authenticated, service_role;
grant execute on function private.editorial_account_available(uuid) to authenticated, service_role;

create function public.editorial_session_available()
returns boolean language sql stable security invoker set search_path = ''
as $$ select private.editorial_account_available((select auth.uid())); $$;

revoke all on function public.editorial_session_available() from public, anon, authenticated, service_role;
grant execute on function public.editorial_session_available() to authenticated;

create or replace function private.is_active_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.editorial_account_available((select auth.uid())) and exists (
    select 1 from public.memberships
    where user_id = (select auth.uid()) and role = 'admin' and status = 'active'
  );
$$;

create or replace function private.can_edit_posts()
returns boolean language sql stable security definer set search_path = ''
as $$
  select private.editorial_account_available((select auth.uid())) and exists (
    select 1 from public.memberships
    where user_id = (select auth.uid()) and status = 'active'
  );
$$;

create policy memberships_admin_read on public.memberships for select to authenticated
  using ((select private.is_active_admin()));

create or replace function public.create_registration_request(p_requested_role text, p_full_name text, p_locale text)
returns uuid language plpgsql security invoker set search_path = ''
as $$
begin
  if not private.editorial_account_available((select auth.uid())) then
    raise exception using errcode = '42501', message = 'Account unavailable';
  end if;
  return private.create_registration_request(p_requested_role, p_full_name, p_locale);
end;
$$;

create or replace function public.verify_registration_code(p_digest text)
returns text language sql security invoker set search_path = ''
as $$
  select case when private.editorial_account_available((select auth.uid()))
    then private.verify_registration_code(p_digest) else 'not-eligible' end;
$$;

create or replace function public.resend_verification_code(p_actor_id uuid, p_digest text, p_encrypted_code text)
returns text language sql security invoker set search_path = ''
as $$
  select case when private.editorial_account_available(p_actor_id)
    then private.resend_verification_code(p_actor_id, p_digest, p_encrypted_code) else 'not-eligible' end;
$$;

create function private.record_editorial_user_action(p_actor_id uuid, p_user_id uuid, p_action text, p_result text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_actor_id = p_user_id or not private.editorial_account_available(p_actor_id) or not exists (
    select 1 from public.memberships where user_id = p_actor_id and role = 'admin' and status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'Active administrator required';
  end if;

  if p_action not in ('block-user', 'unblock-user', 'delete-user', 'resend-user-code')
    or p_result not in ('applied', 'cooldown', 'not-eligible', 'unavailable') then
    raise exception using errcode = '22023', message = 'Invalid account audit event';
  end if;

  insert into private.audit_events (actor_id, entity_id, action, result)
    values (p_actor_id, p_user_id, p_action, p_result);
end;
$$;

create function public.record_editorial_user_action(p_actor_id uuid, p_user_id uuid, p_action text, p_result text)
returns void language sql security invoker set search_path = ''
as $$ select private.record_editorial_user_action(p_actor_id, p_user_id, p_action, p_result); $$;

revoke all on function private.record_editorial_user_action(uuid, uuid, text, text),
  public.record_editorial_user_action(uuid, uuid, text, text) from public, anon, authenticated, service_role;
grant execute on function private.record_editorial_user_action(uuid, uuid, text, text),
  public.record_editorial_user_action(uuid, uuid, text, text) to service_role;

create or replace function private.editorial_post(p_post public.posts, p_revision public.post_revisions)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'version', p_post.version,
    'slugLocked', p_post.slug is not null,
    'scheduledTitle', (
      select r.snapshot ->> 'title' from public.post_revisions as r
      where r.post_id = p_post.id and r.id = p_post.scheduled_revision_id
    ),
    'post', p_revision.snapshot || jsonb_build_object(
      'id', p_post.id,
      'slug', coalesce(p_post.slug, p_revision.snapshot ->> 'slug'),
      'status', case
        when p_post.scheduled_revision_id is not null then 'scheduled'
        when p_post.published_revision_id = p_revision.id then 'published'
        else p_revision.stage::text
      end,
      'publishMode', case when p_post.scheduled_revision_id is not null then 'scheduled' else 'immediate' end,
      'scheduledAt', p_post.scheduled_at, 'publishedAt', p_post.published_at,
      'access', 'public', 'rights', 'CC-BY-4.0', 'createdAt', p_post.created_at, 'updatedAt', p_post.updated_at
    )
  ));
$$;

-- Own aggregated analytics for the admin panel.
-- No IP addresses, user agents or visitor identifiers are stored: only daily
-- counters grouped by page / referrer group / device / country, and daily
-- blog link-click counters. Rows older than 24 months are deleted on write.

create table public.analytics_daily_pageviews (
  day date not null,
  path text not null check (char_length(path) between 1 and 300),
  locale text not null check (locale in ('es', 'en')),
  referrer_group text not null check (referrer_group in ('direct', 'search', 'social', 'other')),
  device text not null check (device in ('mobile', 'tablet', 'desktop')),
  country text not null default 'unknown' check (country = 'unknown' or country ~ '^[A-Z]{2}$'),
  views bigint not null default 0 check (views >= 0),
  visits bigint not null default 0 check (visits >= 0),
  primary key (day, path, locale, referrer_group, device, country)
);

create index analytics_daily_pageviews_day_idx
  on public.analytics_daily_pageviews (day desc);

create table public.analytics_daily_clicks (
  day date not null,
  post_slug text not null check (char_length(post_slug) between 1 and 200),
  target_url text not null check (char_length(target_url) between 1 and 500),
  target_host text not null check (char_length(target_host) between 1 and 200),
  link_kind text not null check (link_kind in ('internal', 'youtube', 'external')),
  clicks bigint not null default 0 check (clicks >= 0),
  primary key (day, post_slug, target_url, link_kind)
);

create index analytics_daily_clicks_day_idx
  on public.analytics_daily_clicks (day desc);

alter table public.analytics_daily_pageviews enable row level security;
alter table public.analytics_daily_clicks enable row level security;

revoke all on public.analytics_daily_pageviews, public.analytics_daily_clicks
  from public, anon, authenticated, service_role;
grant select, insert, update, delete
  on public.analytics_daily_pageviews, public.analytics_daily_clicks to service_role;

create function public.record_analytics_pageview(
  p_path text,
  p_locale text,
  p_referrer_group text,
  p_device text,
  p_country text,
  p_is_visit boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.analytics_daily_pageviews
    (day, path, locale, referrer_group, device, country, views, visits)
  values
    (current_date, p_path, p_locale, p_referrer_group, p_device, p_country, 1,
     case when p_is_visit then 1 else 0 end)
  on conflict (day, path, locale, referrer_group, device, country)
  do update set
    views = public.analytics_daily_pageviews.views + 1,
    visits = public.analytics_daily_pageviews.visits + case when p_is_visit then 1 else 0 end;

  delete from public.analytics_daily_pageviews
  where day < current_date - interval '24 months';
end;
$$;

create function public.record_analytics_click(
  p_post_slug text,
  p_target_url text,
  p_target_host text,
  p_link_kind text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.analytics_daily_clicks
    (day, post_slug, target_url, target_host, link_kind, clicks)
  values
    (current_date, p_post_slug, p_target_url, p_target_host, p_link_kind, 1)
  on conflict (day, post_slug, target_url, link_kind)
  do update set clicks = public.analytics_daily_clicks.clicks + 1;

  delete from public.analytics_daily_clicks
  where day < current_date - interval '24 months';
end;
$$;

revoke all on function public.record_analytics_pageview(text, text, text, text, text, boolean)
  from public, anon, authenticated, service_role;
revoke all on function public.record_analytics_click(text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_analytics_pageview(text, text, text, text, text, boolean)
  to service_role;
grant execute on function public.record_analytics_click(text, text, text, text)
  to service_role;

-- Role changes from the admin panel (editor <-> revisor). The single admin
-- account is protected: it cannot be demoted here and nobody can be promoted
-- to admin through this function.
create function public.change_editorial_role(
  p_actor_id uuid,
  p_user_id uuid,
  p_role text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_role not in ('editor', 'revisor') then
    raise exception using errcode = '22023', message = 'Invalid role';
  end if;
  if p_actor_id = p_user_id or not exists (
    select 1 from public.memberships
    where user_id = p_actor_id and role = 'admin' and status = 'active'
  ) then
    raise exception using errcode = '42501', message = 'Active administrator required';
  end if;
  if exists (
    select 1 from public.memberships where user_id = p_user_id and role = 'admin'
  ) then
    return 'protected';
  end if;

  update public.memberships
  set role = p_role::public.membership_role
  where user_id = p_user_id and status = 'active';

  if not found then
    return 'not-eligible';
  end if;

  insert into private.audit_events (actor_id, entity_id, action, result)
  values (p_actor_id, p_user_id, 'change-role', 'applied');
  return 'applied';
end;
$$;

revoke all on function public.change_editorial_role(uuid, uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.change_editorial_role(uuid, uuid, text)
  to service_role;

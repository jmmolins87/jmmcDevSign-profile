-- Bilingual blog posts: each revision snapshot may carry an optional
-- "english" object (title, excerpt, bodyMarkdown, category, tags, coverAlt).
-- Missing or blank English fields fall back to the Spanish source at render
-- time, so existing snapshots stay valid without a backfill.

create or replace function private.insert_post_revision(p_post public.posts, p_snapshot jsonb, p_version integer)
returns public.post_revisions language plpgsql set search_path = ''
as $$
declare
  revision public.post_revisions;
  chosen_cover text := p_snapshot ->> 'coverAssetId';
  english jsonb := p_snapshot -> 'english';
begin
  if jsonb_typeof(p_snapshot) is distinct from 'object'
    or exists (
      select 1 from unnest(array['title', 'slug', 'excerpt', 'bodyMarkdown', 'category']) as k(key)
      where jsonb_typeof(p_snapshot -> k.key) is distinct from 'string'
    )
    or jsonb_typeof(p_snapshot -> 'tags') is distinct from 'array' then
    raise exception using errcode = '22023', message = 'Invalid editorial snapshot';
  end if;

  if exists (
    select 1 from jsonb_array_elements(p_snapshot -> 'tags') as tag
    where jsonb_typeof(tag) <> 'string'
  ) or (p_post.slug is not null and p_post.slug is distinct from p_snapshot ->> 'slug') then
    raise exception using errcode = '22023', message = 'Invalid editorial snapshot or locked slug';
  end if;

  if english is not null and (
    jsonb_typeof(english) is distinct from 'object'
    or exists (
      select 1 from unnest(array['title', 'excerpt', 'bodyMarkdown', 'category', 'coverAlt']) as k(key)
      where english -> k.key is not null and jsonb_typeof(english -> k.key) is distinct from 'string'
    )
    or (english -> 'tags' is not null and jsonb_typeof(english -> 'tags') is distinct from 'array')
    or exists (
      select 1 from jsonb_array_elements(coalesce(english -> 'tags', '[]'::jsonb)) as tag
      where jsonb_typeof(tag) <> 'string'
    )
  ) then
    raise exception using errcode = '22023', message = 'Invalid editorial snapshot translation';
  end if;

  if chosen_cover is not null and (
    jsonb_typeof(p_snapshot -> 'coverAssetId') <> 'string'
    or not exists (select 1 from public.cover_assets where id = chosen_cover)
  ) then
    raise exception using errcode = '22023', message = 'Unknown cover asset';
  end if;

  insert into public.post_revisions (post_id, version, author_id, stage, snapshot, cover_asset_id)
  values (p_post.id, p_version, (select auth.uid()),
    case when p_snapshot ->> 'status' = 'review' then 'review'::public.revision_stage else 'draft' end,
    jsonb_strip_nulls(jsonb_build_object(
      'title', p_snapshot -> 'title', 'slug', p_snapshot -> 'slug', 'excerpt', p_snapshot -> 'excerpt',
      'bodyMarkdown', p_snapshot -> 'bodyMarkdown', 'category', p_snapshot -> 'category',
      'tags', p_snapshot -> 'tags', 'coverAssetId', chosen_cover,
      'english', case when english is null then null else jsonb_strip_nulls(jsonb_build_object(
        'title', english -> 'title', 'excerpt', english -> 'excerpt',
        'bodyMarkdown', english -> 'bodyMarkdown', 'category', english -> 'category',
        'tags', english -> 'tags', 'coverAlt', english -> 'coverAlt'
      )) end
    )), chosen_cover)
  returning * into revision;
  return revision;
end;
$$;

create or replace function private.assert_publishable(p_snapshot jsonb)
returns void language plpgsql set search_path = ''
as $$
begin
  if not coalesce(
    (p_snapshot ->> 'title') ~ '[^[:space:]]'
    and (p_snapshot ->> 'slug') ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and (p_snapshot ->> 'slug') not in ('editor', 'not-found')
    and (p_snapshot ->> 'category') ~ '[^[:space:]]'
    and char_length(p_snapshot ->> 'excerpt') <= 160
    and coalesce(char_length(p_snapshot #>> '{english,excerpt}'), 0) <= 160
    and exists (
      select 1 from jsonb_array_elements_text(p_snapshot -> 'tags') as tag
      where tag ~ '[^[:space:]]'
    ), false
  ) then
    raise exception using errcode = '22023', message = 'Editorial validation failed';
  end if;
end;
$$;

-- -- Keep profiles.email synchronized with auth.users.email
-- -- 1) Function to upsert into profiles when auth.users changes
-- create or replace function public.sync_profile_email_from_auth()
-- returns trigger
-- language plpgsql
-- security definer
-- set search_path = public
-- as $$
-- begin
--   if (tg_op = 'INSERT') then
--     insert into public.profiles (id, email)
--     values (new.id, new.email)
--     on conflict (id) do update set email = excluded.email;
--     return new;
--   elsif (tg_op = 'UPDATE') then
--     update public.profiles p
--       set email = new.email,
--           updated_at = coalesce(p.updated_at, now())
--     where p.id = new.id;
--     return new;
--   elsif (tg_op = 'DELETE') then
--     -- If you want cascade handled by FK, skip; otherwise ensure cleanup here
--     delete from public.profiles where id = old.id;
--     return old;
--   end if;
--   return new;
-- end;
-- $$;

-- -- 2) Triggers on auth.users to drive sync
-- drop trigger if exists t_sync_profile_email_insert on auth.users;
-- create trigger t_sync_profile_email_insert
-- after insert on auth.users
-- for each row execute function public.sync_profile_email_from_auth();

-- drop trigger if exists t_sync_profile_email_update on auth.users;
-- create trigger t_sync_profile_email_update
-- after update of email on auth.users
-- for each row execute function public.sync_profile_email_from_auth();

-- -- Optional: delete path (only if you do not rely on FK ON DELETE CASCADE)
-- -- drop trigger if exists t_sync_profile_email_delete on auth.users;
-- -- create trigger t_sync_profile_email_delete
-- -- after delete on auth.users
-- -- for each row execute function public.sync_profile_email_from_auth();

-- -- 3) Backfill to align existing rows (safe to run multiple times)
-- update public.profiles p
-- set email = u.email
-- from auth.users u
-- where p.id = u.id and (p.email is distinct from u.email);

-- -- 4) Enforce uniqueness on profiles.email if not already in place
-- do $$
-- begin
--   if not exists (select 1 from pg_constraint where conname = 'profiles_email_key') then
--     alter table public.profiles add constraint profiles_email_key unique (email);
--   end if;
-- end$$;



-- MIGRATION: normalize schema, constraints, indexes, and RLS (idempotent)

create extension if not exists pgcrypto;

-- 0) Enum types (optional but recommended)
do $$
begin
  if not exists (select 1 from pg_type where typname = 'gender_t') then
    create type gender_t as enum ('male','female');
  end if;
  if not exists (select 1 from pg_type where typname = 'seeking_t') then
    create type seeking_t as enum ('male','female');
  end if;
  if not exists (select 1 from pg_type where typname = 'marital_status_t') then
    create type marital_status_t as enum ('single','divorced','widowed');
  end if;
  if not exists (select 1 from pg_type where typname = 'country_t') then
    create type country_t as enum ('Philippines','Thailand');
  end if;
  if not exists (select 1 from pg_type where typname = 'message_type_t') then
    create type message_type_t as enum ('text','image');
  end if;
  if not exists (select 1 from pg_type where typname = 'astro_system_t') then
    create type astro_system_t as enum ('western','chinese','vedic');
  end if;
end$$;

-- 1) profiles: fix arrays, optional enums, indexes
-- NOTE: The actual alterations are performed below after safely dropping the dependent view
-- to avoid: "cannot alter type of a column used by a view or rule"

-- Optional: drop duplicate email (uncomment if desired)
-- alter table if exists public.profiles drop column if exists email;

-- Optional: convert to enums

-- Safely drop dependent view, alter columns, then recreate the view
do $$
declare
  v_def text;
begin
  -- Capture current definition of the dependent view (if it exists)
  select definition
  into v_def
  from pg_views
  where schemaname = 'public' and viewname = 'profiles_with_computed';

  -- Drop the view to remove dependency, if present
  if v_def is not null then
    execute 'drop view public.profiles_with_computed';
  end if;

  -- Perform the column type/default fixes (idempotent)
  alter table if exists public.profiles
    alter column photos type text[] using photos::text[],
    alter column photos set default '{}'::text[],
    alter column hotlist type uuid[] using hotlist::uuid[],
    alter column hotlist set default '{}'::uuid[];

  -- NOTE: Skipping enum conversions for profiles.* to avoid conflicts with existing views/checks.

  -- Recreate the view as it was
  if v_def is not null then
    execute 'create or replace view public.profiles_with_computed as ' || v_def;
  end if;
end$$;

create index if not exists profiles_created_at_idx on public.profiles (created_at desc);
create index if not exists profiles_western_sign_idx on public.profiles (western_sign);
create index if not exists profiles_chinese_sign_idx on public.profiles (chinese_sign);
create index if not exists profiles_vedic_sign_idx on public.profiles (vedic_sign);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'conversations_distinct_participants') then
    alter table public.conversations
      add constraint conversations_distinct_participants check (participant_a <> participant_b);
  end if;
end$$;

create unique index if not exists conversations_pair_unique
on public.conversations (least(participant_a, participant_b), greatest(participant_a, participant_b));

create index if not exists conversations_participant_a_idx on public.conversations (participant_a);
create index if not exists conversations_participant_b_idx on public.conversations (participant_b);
create index if not exists conversations_updated_at_idx on public.conversations (updated_at desc);

-- Keep message_type as text; enforce integrity via constraint below

alter table if exists public.messages
  drop constraint if exists messages_content_image_exclusive;

alter table if exists public.messages
  add constraint messages_content_image_exclusive check (
    (message_type = 'text' and content is not null and image_url is null) or
    (message_type = 'image' and image_url is not null and content is null)
  );

create index if not exists messages_conv_created_idx on public.messages (conversation_id, created_at);
create index if not exists messages_recipient_unread_idx on public.messages (recipient_id, is_read);

-- 4) profile_views: helpful indexes
create index if not exists profile_views_viewed_time_idx on public.profile_views (viewed_user_id, viewed_at desc);
create index if not exists profile_views_viewer_idx on public.profile_views (viewer_id, viewed_at desc);

-- 5) reports: indexes
create index if not exists reports_reported_status_idx on public.reports (reported_user_id, status);
create index if not exists reports_reporter_time_idx on public.reports (reporter_id, created_at);

-- 6) astrology tables: uniqueness and indexes (no enum conversion)
-- astrology_descriptions: unique (system, sign_name)
alter table if exists public.astrology_descriptions
  drop constraint if exists astrology_descriptions_unique_system_sign;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'astrology_descriptions_unique_system_sign') then
    alter table public.astrology_descriptions
      add constraint astrology_descriptions_unique_system_sign unique (astrology_system, sign_name);
  end if;
end$$;

-- Keep astrology_system as text/varchar; do not convert to enum to avoid dependent view/constraint issues

create index if not exists astrology_desc_system_sign_idx on public.astrology_descriptions (astrology_system, sign_name);

-- sign_descriptions: keep as is; no enum conversion

-- astrology_quotes: prevent per-day duplicates
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'astrology_quotes_unique_daily') then
    alter table public.astrology_quotes
      add constraint astrology_quotes_unique_daily unique (user_id, astrology_system, date, category, time_of_day, sign);
  end if;
end$$;

-- 7) user_compatibility: distinct pair + canonical unique, indexes
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_compat_distinct_pair') then
    alter table public.user_compatibility
      add constraint user_compat_distinct_pair check (user_a <> user_b);
  end if;
end$$;

create unique index if not exists user_compat_pair_unique
on public.user_compatibility (least(user_a, user_b), greatest(user_a, user_b));

create index if not exists user_compat_user_a_idx on public.user_compatibility (user_a);
create index if not exists user_compat_user_b_idx on public.user_compatibility (user_b);
create index if not exists user_compat_calculated_idx on public.user_compatibility (calculated_at desc);

-- 8) user_notification_preferences: JSONB GIN
create index if not exists user_notif_prefs_gin on public.user_notification_preferences using gin (preferences);

-- 9) user_push_tokens: uniqueness + indexes
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'user_push_tokens_user_token_unique') then
    alter table public.user_push_tokens add constraint user_push_tokens_user_token_unique unique (user_id, token);
  end if;
end$$;

create index if not exists user_push_tokens_user_active_idx on public.user_push_tokens (user_id, is_active);
create index if not exists user_push_tokens_platform_idx on public.user_push_tokens (platform);

-- 10) updated_at auto-touch trigger for tables that have updated_at
create or replace function public.touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  r record;
begin
  for r in
    select c.table_schema, c.table_name
    from information_schema.columns c
    join information_schema.tables t
      on t.table_schema = c.table_schema and t.table_name = c.table_name
    where c.column_name = 'updated_at'
      and c.table_schema = 'public'
      and t.table_type = 'BASE TABLE'
  loop
    execute format('drop trigger if exists t_touch_updated_at on %I.%I', r.table_schema, r.table_name);
    execute format('create trigger t_touch_updated_at before update on %I.%I for each row execute function public.touch_updated_at()', r.table_schema, r.table_name);
  end loop;
end$$;

-- 11) RLS baseline policies

-- PROFILES: owner-only
alter table if exists public.profiles enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_owner_select') then
    create policy profiles_owner_select on public.profiles for select to authenticated using (id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_owner_insert') then
    create policy profiles_owner_insert on public.profiles for insert to authenticated with check (id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profiles' and policyname='profiles_owner_update') then
    create policy profiles_owner_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
  end if;
end$$;

-- CONVERSATIONS: participants only
alter table if exists public.conversations enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='conversations' and policyname='conv_participants_select') then
    create policy conv_participants_select on public.conversations for select to authenticated using (participant_a = auth.uid() or participant_b = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='conversations' and policyname='conv_participants_insert') then
    create policy conv_participants_insert on public.conversations for insert to authenticated with check (participant_a = auth.uid() or participant_b = auth.uid());
  end if;
end$$;

-- MESSAGES: participants only
alter table if exists public.messages enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='messages' and policyname='msg_participants_select') then
    create policy msg_participants_select on public.messages for select to authenticated using (sender_id = auth.uid() or recipient_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='messages' and policyname='msg_participants_insert') then
    create policy msg_participants_insert on public.messages for insert to authenticated with check (sender_id = auth.uid());
  end if;
end$$;

-- PROFILE_VIEWS: viewer inserts; viewer or viewed can read
alter table if exists public.profile_views enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profile_views' and policyname='profile_views_owner_insert') then
    create policy profile_views_owner_insert on public.profile_views for insert to authenticated with check (viewer_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='profile_views' and policyname='profile_views_viewable') then
    create policy profile_views_viewable on public.profile_views for select to authenticated using (viewer_id = auth.uid() or viewed_user_id = auth.uid());
  end if;
end$$;

-- REPORTS: owner-only (add moderator policies separately if needed)
alter table if exists public.reports enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reports' and policyname='reports_owner_insert') then
    create policy reports_owner_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='reports' and policyname='reports_owner_select') then
    create policy reports_owner_select on public.reports for select to authenticated using (reporter_id = auth.uid());
  end if;
end$$;

-- USER_ACTIVITY_PATTERNS: owner-only
alter table if exists public.user_activity_patterns enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_activity_patterns' and policyname='uact_owner') then
    create policy uact_owner on public.user_activity_patterns for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end$$;

-- USER_COMPATIBILITY: participants only
alter table if exists public.user_compatibility enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_compatibility' and policyname='ucompat_participants_select') then
    create policy ucompat_participants_select on public.user_compatibility for select to authenticated using (user_a = auth.uid() or user_b = auth.uid());
  end if;
end$$;

-- USER_NOTIFICATION_PREFERENCES: owner-only
alter table if exists public.user_notification_preferences enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_notification_preferences' and policyname='unotif_owner') then
    create policy unotif_owner on public.user_notification_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end$$;

-- USER_PUSH_TOKENS: owner-only
alter table if exists public.user_push_tokens enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='user_push_tokens' and policyname='upush_owner') then
    create policy upush_owner on public.user_push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
  end if;
end$$;

-- 12) Storage policies for profile-photos (private with owner access)
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='profile-photos-owner-select') then
    create policy "profile-photos-owner-select"
    on storage.objects for select to authenticated
    using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='profile-photos-owner-insert') then
    create policy "profile-photos-owner-insert"
    on storage.objects for insert to authenticated
    with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);
  end if;
end$$;

-- If you want public read instead, add a public select policy (omit above select policy):
-- create policy "profile-photos-public-select" on storage.objects for select to public using (bucket_id = 'profile-photos');

-- 13) Astrology tables: public read access
alter table if exists public.astrology_descriptions enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='astrology_descriptions' and policyname='astrology_desc_public_read') then
    create policy astrology_desc_public_read on public.astrology_descriptions for select to authenticated, anon using (true);
  end if;
end$$;

alter table if exists public.sign_descriptions enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='sign_descriptions' and policyname='sign_desc_public_read') then
    create policy sign_desc_public_read on public.sign_descriptions for select to authenticated, anon using (true);
  end if;
end$$;

-- 14) Astrology quotes: user can insert and read their own quotes
alter table if exists public.astrology_quotes enable row level security;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='astrology_quotes' and policyname='astrology_quotes_user_select') then
    create policy astrology_quotes_user_select on public.astrology_quotes for select to authenticated using (user_id = auth.uid() or user_id is null);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='astrology_quotes' and policyname='astrology_quotes_user_insert') then
    create policy astrology_quotes_user_insert on public.astrology_quotes for insert to authenticated with check (user_id = auth.uid() or user_id is null);
  end if;
end$$;
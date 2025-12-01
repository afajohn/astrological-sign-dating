-- Add nullable cached insights to profiles (non-breaking)
alter table public.profiles
  add column if not exists astro_insights jsonb,
  add column if not exists astro_insights_updated_at timestamptz;

-- Unified daily cache for horoscope/quote content
create table if not exists public.astrology_daily_cache (
  id uuid primary key default gen_random_uuid(),
  sign text not null,
  date date not null,
  type text not null check (type in ('horoscope','quote')),
  content text not null,
  source text,
  created_at timestamptz not null default now(),
  unique(sign, date, type)
);

-- RLS: read for authenticated, write by service role only
alter table public.astrology_daily_cache enable row level security;
do $$ begin
  create policy "astrology_daily_cache_select_auth"
    on public.astrology_daily_cache for select
    to authenticated using (true);
exception when duplicate_object then null; end $$;

-- Optional: if you want anon read access, uncomment below
-- do $$ begin
--   create policy "astrology_daily_cache_select_anon"
--     on public.astrology_daily_cache for select
--     to anon using (true);
-- exception when duplicate_object then null; end $$;

-- No insert/update/delete policies (write via service role only)


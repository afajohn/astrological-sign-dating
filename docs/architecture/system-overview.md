# System Architecture Overview

```mermaid
graph LR
  UserDevice["React Native App\n(Android / iOS)"]
  Cache["AsyncStorage\n(Local Deck + Media Cache)"]
  Supabase[("Supabase Project")]
  Auth["Supabase Auth"]
  PostgREST["PostgREST API\n(profiles, conversations, messages)"]
  Storage["Supabase Storage\n(profile-photos bucket)"]
  EdgeFn["Supabase Edge Function\n(schedules & scraping)"]
  CafeAstrology[("CafeAstrology.com")]

  UserDevice -- session tokens --> Auth
  Auth --> UserDevice
  UserDevice -- REST RPC --> PostgREST
  UserDevice -- signed URL request --> Storage
  Storage -- HTTPS signed URL --> UserDevice
  UserDevice -- hydrate / persist --> Cache
  EdgeFn -- daily scrape --> CafeAstrology
  EdgeFn -- upsert horoscopes --> PostgREST
```

## Client Application
- **Framework**: React Native + Expo runtime.
- **Navigation & UI**: Custom UI components styled with Tailwind-like utility classes, iconography via `react-native-vector-icons` (MaterialCommunityIcons, FontAwesome5).
- **State & Caching**:
  - `AsyncStorage` caches explore deck pages, hotlist data, horoscope copy, and signed photo URLs.
  - Card imagery prefetched via `Image.prefetch` + throttled cache writes to keep the JS thread responsive.
  - `InteractionManager` defers non-critical work (signing URLs, writing to storage) until after swipes and gestures complete.

## Backend (Supabase)
- **Authentication**: Email/password and social providers handled by Supabase Auth; session tokens stored in Expo-secure storage with auto-refresh enabled.
- **Database**: PostgreSQL tables exposed through Supabase PostgREST.
  - `profiles`: core user attributes, zodiac info, hotlist array, horoscope cache columns.
  - `conversations` & `messages`: match lifecycle and chat history.
  - `astrology_daily_cache`: daily horoscope text scraped from CafeAstrology.
- **Storage**: Supabase Storage bucket `profile-photos` stores original uploads; signed URLs issued client-side and cached.
- **Edge Functions**: `scrape-daily-cafe` runs on a cron (05:00 UTC) to collect daily horoscopes, sanitize content, and upsert into `astrology_daily_cache`.

## Matching & Messaging Pipeline
1. Explore deck fetches candidate profiles filtered by country, gender, age range, and user preferences.
2. Compatibility percentile derived from a 12×12 sun-sign matrix and stored on the card.【25:30:mainsrc/lib/compatibility.ts】
3. Swipe actions:
   - Left: discard card, schedule background preload when stack < 6 cards.
   - Right: update hotlist, trigger mutual-like check, and create or reuse a conversation row if both users liked each other.【381:414:mainsrc/screens/ExploreScreen.tsx】【18:39:mainsrc/lib/matches/api.ts】
4. Conversations stream messages via Supabase channels; optimistic sends cache locally and reconcile on server acknowledgement.【155:220:mainsrc/screens/ConversationScreen.tsx】

## Data Storage Strategy
- **Profiles**: Supabase `profiles` table (normalized) with JSON fields for insights.
- **Media assets**: Stored in Supabase Storage; signed URLs cached for six hours to avoid re-fetching.
- **Deck snapshots**: `AsyncStorage` persists first two pages per filter set; invalidated when filter changes or TTL (6 h) passes.
- **Horoscopes**: Supabase `astrology_daily_cache` + local cache keyed by `sign + date`.
- **Hotlist & matches**: Supabase arrays; local cache mirrors last fetch for offline mode.

## Testing & QA
- **Unit-level**: Core utilities (`compatibility`, caching helpers) rely on TypeScript typings; add Jest coverage for pure functions (planned extension).
- **Integration**:
  - Manual device matrix (older Android + modern Android + iOS) for swiping, caching, photo uploads, messaging.
  - Supabase SQL verification scripts ensure migrations (e.g., horoscope cache table) execute before release.
  - Edge function smoke test (`supabase functions invoke`) after deployment.
- **Performance checks**: Profile swipes instrumented via React Native Profiler; caching strategy tuned to avoid JS thread stalls.
- **Future automation**: Detox/E2E scenarios for explore swiping, login, and message flows queued for upcoming iterations.

## Tech Stack Summary
- **Frontend**: React Native (Expo SDK), TypeScript, AsyncStorage, InteractionManager, react-native-vector-icons.
- **Backend**: Supabase Auth, PostgREST, Storage, Edge Functions (Deno runtime).
- **Third-party content**: CafeAstrology daily horoscopes (scraped + sanitized).



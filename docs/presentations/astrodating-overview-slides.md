# Slide Deck Outline – AstroDating

> Copy each “Slide” section into Google Slides, Keynote, or PowerPoint. One section = one slide.

---

## Slide 1 – Title
- **AstroDating – Product & Tech Overview**
- Subtitle: *Cosmic chemistry meets swipe-first dating*
- Presenter(s) / team names

---

## Slide 2 – Problem & Vision
- Dating fatigue: endless swiping without signal
- Astrology fans want meaning in matches
- Vision: Tinder-level interactivity with horoscope intelligence

---

## Slide 3 – Product Pillars
- Instant swiping with preloaded decks
- Compatibility percent on every card
- Mutual-like messaging with real-time feel
- Daily guidance hub powered by curated horoscopes

---

## Slide 4 – Key User Journeys
| Journey | Touchpoints |
| --- | --- |
| Discover | Swipe Explore cards, read compatibility |
| Like & Match | Heart profiles, mutual match opens chat |
| Daily Guidance | Quotes tab, today’s horoscope + all 12 signs |
| Profile | Edit bio/photos, view calculated signs |

---

## Slide 5 – Feature Snapshot
- Explore deck with cached imagery
- Hotlist (liked profiles)
- Conversations with optimistic sends
- Profile editor & photo management
- Guided onboarding (sign calculation, preferences)

---

## Slide 6 – Technology Stack
- React Native (Expo) – single code base for iOS & Android
- Supabase – Auth, Postgres, Storage, Edge Functions
- AsyncStorage + InteractionManager – local caching & smooth UX
- CafeAstrology – daily scrape via Supabase Edge Function

---

## Slide 7 – Architecture Diagram
*(Insert Mermaid diagram export from `docs/architecture/system-overview.md`)*
- Client ↔ Supabase Auth / PostgREST
- Storage bucket for photos
- Edge Function scraping horoscopes
- Local cache for offline readiness

---

## Slide 8 – Matching & Compatibility
- Sun-sign matrix → 0–100 % score
- Immediate feedback on Explore cards
- Hotlist array stores likes
- Mutual like triggers conversation creation

---

## Slide 9 – Data & Storage
- Profiles, conversations, messages in Supabase Postgres
- Photos in Supabase Storage (signed URLs)
- Horoscopes in `astrology_daily_cache`
- Explore decks & guidance cached locally (AsyncStorage)

---

## Slide 10 – Performance & Reliability
- Prefetch next-page decks, throttle disk writes
- InteractionManager defers heavy tasks
- Offline-first caching (decks, horoscopes, hotlist)
- Edge Function cron (05:00 UTC) keeps guidance fresh

---

## Slide 11 – Testing & QA
- Manual matrix: older Android, flagship Android, iOS simulator
- Supabase migration smoke tests & function invoke
- React Native performance profiling for swipes
- Upcoming Detox end-to-end suite (login, explore, chat)

---

## Slide 12 – Roadmap Highlights
- Push notifications for likes/matches/messages
- Richer compatibility (Chinese zodiac, behavioural signals)
- Voice/video intros post-match
- Automated Detox coverage & CI gating

---

## Slide 13 – KPIs (Sample Metrics)
- Daily active swipers
- Match conversion rate
- Message response time
- Horoscope engagement (opens, dwell time)

---

## Slide 14 – Call to Action
- Feedback channels (product, QA, marketing)
- Next milestone date / beta timeline
- Support needed (design assets, budget, testers)

---

## Slide 15 – Q&A / References
- Team contact info / Slack channels
- Key docs:
  - Tech architecture: `docs/architecture/system-overview.md`
  - Matching algorithm: `docs/architecture/matching-algorithm.md`
  - Plain-language overview: `docs/introductions/product-overview.md`



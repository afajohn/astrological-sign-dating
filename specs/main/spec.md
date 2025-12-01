## Overview / Context

AstroDating is a mobile-first dating application built with Expo (React Native + TypeScript) that leverages Supabase for authentication, database, and file storage. Users create rich profiles with astrological data (birth details, chart-derived placements, zodiac sign) and photos. The app enables discovery and matching informed by astrological compatibility and descriptive content seeded from SQL.

## Functional Requirements

1. Authentication and Accounts
   - Users can sign up, sign in, and sign out using Supabase Auth (email/password initially).
   - The app persists sessions securely and restores them on app launch.
   - Users can delete their accounts; data and media are cleaned up per policy.

2. User Profile
   - Users can create and edit a profile with: display name, birth date, birth time (optional), birth place (optional), gender, interests, location, short bio.
   - Users can set astrological attributes derived from birth details (e.g., sun, moon, rising) once computed.
   - Users can upload a profile photo; stored in Supabase Storage under RLS policies so only the owner can write; controlled read access for other users.

3. Astrology Data
   - Seed descriptive content for zodiac signs, houses, aspects, and placements from provided SQL files.
   - Provide read APIs/queries in-app to fetch sign/placement descriptions for UX.

4. Matching and Explore
   - Users can browse an Explore feed of other profiles with basic filters (age range, distance, zodiac sign).
   - The system computes a simple compatibility score using available placements (initially sign-based heuristics; extensible to synastry).
   - Users can like/pass; mutual likes create a match entity.

5. Media Handling
   - Users can select and upload one or more profile images (start with primary photo) to Supabase Storage.
   - Upload progress and error handling are surfaced in the UI.

6. Security and Privacy
   - Enforce Supabase RLS for all profile and storage access.
   - Never expose secret keys in the client; use anon key only and secure policies.
   - PII minimization: collect only necessary data; allow users to hide birth time/place.

7. Observability and QA
   - Include a light-weight diagnostics screen (dev-only) to validate Supabase connectivity and storage policies.
   - Linting and type-checking must pass in CI and local.

## Non-Functional Requirements

- Platform: Expo-managed workflow, iOS/Android support, EAS build config.
- Performance: Initial screens render under 1s on mid-tier devices; image uploads under 10MB with client-side size limits.
- Accessibility: Interactive elements have accessible labels and keyboard/focus semantics where applicable.
- Reliability: Offline-tolerant UI for read-mostly views; graceful error states for network failures.
- Security: Strict RLS on profiles and storage; authenticated reads limited to required fields.
- Privacy: Configurable visibility for sensitive birth fields.

## User Stories

1. As a new user, I can sign up, verify my email (if enabled), and land on onboarding.
2. As a user, I can complete my profile with birth details and see derived sun/moon/rising.
3. As a user, I can upload a profile photo and see it on my profile.
4. As a user, I can browse profiles in Explore with basic filters and see a compatibility hint.
5. As a user, I can like or pass; if we both like, a match is created.
6. As a user, I can edit my profile at any time.
7. As a user, I can delete my account and associated media.

## Edge Cases

- Birth time unknown: compute placements that do not require exact time; mark uncertainty.
- Storage failures: show retry and allow cancel; never block profile save due to image failure.
- Incomplete profiles: hide compatibility score until enough data is present.
- RLS denials: surface friendly errors and log diagnostics (dev-only).
- Large images: enforce client-side size/dimension limits before upload.



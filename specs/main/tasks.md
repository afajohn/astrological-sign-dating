# Tasks

## Phase 1 – Foundation

- T1: Configure Supabase client and env loader
- T2: Implement session bootstrap and auth guard
- T3: Build sign-in and sign-up screens with validation [P]

## Phase 2 – Profile & Media

- T4: Profile table CRUD helpers and types
- T5: Profile editor UI (name, bio, birth details)
- T6: Image picker + upload to Storage with progress and error handling [P]
  - AC: Accept JPEG/PNG/WebP; reject >10MB or >2048x2048; show progress, retry, cancel.
  - AC: Store in user bucket/path with owner-only write; public read per policy; no secrets in client.
- T7: Profile viewer screen with RLS-safe image fetching

## Phase 3 – Astrology Content

- T8: Seed/read zodiac and placement descriptions
- T9: UI components to show sign/placement info in profile and explore

## Phase 4 – Explore & Matching

- T10: Explore list query with filters (age, distance, sign)
- T11: Compatibility scoring utility (sign-based baseline)
  - AC: Deterministic pure function; initial matrix-based sign compatibility + weights; unit tests with 5 fixtures.
- T12: Like/Pass interactions and match creation

## Phase 5 – Diagnostics & Polish

- T13: Diagnostics screen for Supabase/storage checks (dev only)
  - AC: Verify session, select from RLS-protected table, list signed URL for owned image, error display.
- T14: Accessibility pass and empty/error state polish [P]
  - AC: All tappables have accessible labels/roles and hitSlop; color contrast meets WCAG AA for text.

## Phase 6 – Account Deletion & Cleanup

- T15: Account deletion flow and media cleanup
  - AC: Confirm flow; delete profile row; delete owned media paths; sign out; verify post-conditions.



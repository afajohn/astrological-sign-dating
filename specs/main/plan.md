## Architecture / Stack

- Client: Expo (React Native) + TypeScript, file-based routing under `app/`.
- Backend: Supabase (Auth, Postgres, Storage) with RLS enforced.
- Build/Release: EAS (`eas.json`), `.easignore` for artifact trimming.
- Linting/Quality: ESLint config in repo; type-check via `tsconfig.json`.

## Key Modules

- Auth module: session bootstrap, guard, sign-in/up/out flows.
- Profile module: CRUD for profile table, image upload to Storage, optimistic UI.
- Astrology data module: read-only content for signs/houses/aspects populated by SQL seeds.
- Explore/Matching: list queries with filters; compatibility scoring util.
- Diagnostics: dev screen to validate Supabase connectivity and storage permissions.

## Data Model References

- Use provided SQL files:
  - `supabase-advanced-astrology-schema.sql` for domain schema (signs, placements, relationships).
  - `supabase-astrology-descriptions.sql` for descriptive text.
  - Storage policies from `supabase-storage-*.sql` scripts.
  - `add-profile-photo-column.sql` for profile photo reference.

## Technical Constraints

- Only the Supabase anon key lives in the client; all operations must pass RLS.
- Profile reads should select only necessary columns to limit exposure.
- Image uploads limited to <=10MB and validated client-side for dimensions.
- Keep compatibility scoring deterministic and side-effect free; no server secrets.

## Phases

1. Foundation
   - Configure Supabase client, env handling, and session restore.
   - Implement authentication screens and routing guards.
2. Profile & Media
   - Build profile editor and viewer screens.
   - Implement image pick/upload, progress UI, and RLS-safe reads.
3. Astrology Content
   - Seed and read sign/placement descriptions; integrate into profile and explore UI.
4. Explore & Matching
   - Implement Explore list with filters and basic compatibility scoring.
   - Implement like/pass and match creation.
5. Diagnostics & Polish
   - Add diagnostics screen; improve accessibility; finalize error states and empty screens.

## Risks / Mitigations

- RLS misconfiguration → Use test scripts and diagnostics screen; iterate policies with least privilege.
- Large asset sizes → Client-side validation and compression before upload.
- Timezone/birth-time accuracy → Allow unknown time; clearly indicate uncertainty.



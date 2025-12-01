# Matching & Compatibility Guide

## Profile Inputs
- `profiles` table stores each member’s `birth_date`, `western_sign`, `chinese_sign`, gender, seeking preference, country, bio, and hotlist array.
- Explore fetches the current user, then queries candidate profiles filtered by:
  - Country (exact match unless filter set to `All`).
  - Display gender filter (`All`, Men, Women) applied server-side.
  - Age range enforced client-side by calculating age from `birth_date`.
- Results are cached locally; signed photo URLs are fetched lazily and cached with the card deck for offline reuse.

## Compatibility Scoring
- `getSunCompatibilityPercent` maps the couple’s Western sun signs into a 12×12 matrix with weights 0–3, then normalises to a percentage.【25:30:mainsrc/lib/compatibility.ts】
- Score interpretation:
  - `3` → 100 % (highest affinity)
  - `2` → ~67 %
  - `1` → ~33 %
  - `0` → 0 %
- If either sign is missing/unknown, the function returns the baseline 33 % to avoid punishing incomplete profiles.【25:30:mainsrc/lib/compatibility.ts】
- The percent is displayed on cards, stored with cached decks, and passed into downstream experiences (e.g., conversation intro gating).

## Explore Deck Assembly
1. Load the current member to capture their own sign, hotlist, and location filters.【129:145:mainsrc/screens/ExploreScreen.tsx】
2. Query candidate profiles under the active filters and convert each row into an `ExploreCard` with:
   - Precomputed age and compatibility percent.
   - Hotlist flag (whether the user already liked the profile).【165:208:mainsrc/screens/ExploreScreen.tsx】
3. Push the first page into the visible deck and schedule a background image-signing task for each card (`resolveCardMedia`).【188:208:mainsrc/screens/ExploreScreen.tsx】
4. Persist the deck snapshot to `AsyncStorage` using a throttled writer so a reopened session hydrates instantly while writes never block the UI thread.【204:254:mainsrc/screens/ExploreScreen.tsx】
5. When the stack shrinks to ~6 cards, prefetch the next page and append placeholder cards while photos stream in. The warm queue keeps swipes “Tinder-fast” even on slower hardware.【345:363:mainsrc/screens/ExploreScreen.tsx】

## Interaction Flow
- **Swipe Left / Skip:** removes the top card and schedules a background fetch if the remaining stack is low.【395:416:mainsrc/screens/ExploreScreen.tsx】
- **Swipe Right / Heart:** adds the profile to the member’s hotlist and optimistically updates the card state. A background check determines if the like is mutual.【381:414:mainsrc/screens/ExploreScreen.tsx】【4:29:mainsrc/lib/hotlist/api.ts】
- **Mutual Like:** `checkAndCreateMatch` inspects the other member’s hotlist; if both sides liked each other, it creates (or reuses) a conversation row and unlocks messaging.【18:39:mainsrc/lib/matches/api.ts】
- **Intro Messaging:** When no mutual like exists, the app still allows a first message if the compatibility percentile has been computed (used as a “warm lead”). Conversation creation is deferrable until reciprocity is detected.【72:95:mainsrc/screens/ConversationScreen.tsx】

## Hotlist & Match Persistence
- Each like writes the target user ID into the acting member’s `hotlist` array with optimistic UI feedback.【4:28:mainsrc/lib/hotlist/api.ts】
- Hotlist data is cached locally for offline access; removals update both UI state and cache snapshot.【20:48:mainsrc/screens/HotlistScreen.tsx】
- Match creation is idempotent: even if two likes arrive concurrently, `findOrCreateConversation` ensures only one conversation row exists.【45:75:mainsrc/lib/matches/api.ts】

## Reliability & Realtime Considerations
- Decks and photos cache on-device to keep the experience responsive during network hiccups.
- Background `InteractionManager` tasks prefetch media and persist decks without blocking swipes.
- Compatibility calculations run synchronously—matrix lookup and normalisation—so they’re effectively free and can be reused for analytics or ranking experiments later.

## Future Enhancements
- Layer additional signals (Chinese zodiac, birth chart houses, engagement metrics) into a weighted score atop the existing matrix.
- Backfill a recommendation service that sorts the candidate query by match probability instead of raw Supabase order.
- Stream mutual-like alerts via Supabase Realtime to surface matches the moment they happen.



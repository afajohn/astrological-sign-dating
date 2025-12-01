# AstroDating App – Plain-Language Guide

## What the Product Does
- **Daily discovery**: Swipe through matches curated by age range, country, and who you’re seeking.
- **Astrology at the centre**: Every profile shows their Western & Chinese zodiac signs plus a compatibility score so you can see instant cosmic chemistry.
- **Mutual likes become chats**: Heart someone you’re into. If they like you back, the app opens a private conversation immediately.
- **Daily guidance**: The Quotes tab shows a personal horoscope (scraped and cleaned from CafeAstrology) plus guidance for all 12 signs.
- **Profile hub**: Upload photos, edit your bio, and see your calculated signs in one place.
- **Hotlist**: A quick list of everyone you’ve liked so you can revisit or un-heart at any time.

## How the Experience Works
1. **Sign in** → the app syncs your profile and saves it locally so it loads instantly next time.
2. **Explore** → cards are preloaded (with photos cached in the background) so swiping feels as fast as Tinder or Bumble.
3. **Compatibility** → we look up both sun signs in a matrix and turn the result into a % (0–100). That score shows on the card and in chats.
4. **Likes & matches** → the moment two people like each other, a chat opens. If only one person likes, their heart sits in the hotlist until the other responds.
5. **Daily Quotes** → every sunrise, our Supabase function gathers fresh horoscopes, stores them, and the app caches today’s copy for instant reading.

## Technology (in friendly terms)
- **The app** is built with React Native, the same tech used by Instagram and Airbnb, so it feels native on both Android and iOS.
- **Our “cloud brain”** is Supabase (PostgreSQL + auth + storage). It’s where profiles, messages, and photos live.
- **Images** are stored once in the cloud; the app keeps a short-lived link so it doesn’t re-download the same photo every swipe.
- **Offline resilience**: explore decks, hotlist, and horoscopes are written to encrypted local storage so the app still feels fast if your connection flickers.

## Data & Privacy Snapshot
- **Profiles**: name, birth date (for sign calculation), location country, gender & seeking preference, and bio.
- **Photos**: saved in a secure Supabase bucket; only signed URLs with expiry reach the device.
- **Messages**: simple text stored in Supabase tables (no images yet, planned for later).
- **Horoscopes**: stored server-side after we remove CafeAstrology branding.
- **Local cache**: device keeps a copy of decks, guidance, and hotlist to speed up load times; these caches auto-expire.

## How We Test
- **Multi-device QA**: every release runs through an older Android handset, a new flagship Android, and iOS simulator to ensure smooth swipes, photo loading, and chats.
- **Performance profiling**: we record swiping sessions to spot any frame drops, then adjust caching/animations accordingly.
- **Backend verification**: database migrations and the daily scraping function are run in staging before production. Manual SQL checks confirm data integrity.
- **Future automation**: end-to-end tests (Detox) are on the roadmap to cover login, explore, hotlist, and messaging flows automatically.

## Roadmap Highlights
- Voice & video intro snippets once mutual matches are confirmed.
- Push notifications (Supabase + Expo) for hearts, matches, and new messages.
- Rich horoscope analytics combining Western and Chinese signs for deeper insights.

Questions? The architecture doc (`docs/architecture/system-overview.md`) dives into the technical details. For feature ideas or business questions, reach out to the product team—we’d love your input!



# AstroDating V1002

A React Native + Expo mobile application that blends astrology-driven insights with dating discovery. Users create rich profiles, browse potential matches with compatibility scoring derived from both western and Chinese zodiac systems, and receive daily guidance scraped from trusted astrology sources.

## ✨ Key Features

- **Astrology-rich profiles** – capture birth data, display western & Chinese signs, show curated descriptions.
- **Explore & hotlist** – swipeable deck with cached loading, filters, hotlist management, and blended compatibility (western + Chinese averages).
- **Daily quotes & guidance** – dedicated screen for transit-based quotes plus scraped western/Chinese horoscopes, cached locally and server-side.
- **Supabase integration** – auth, Postgres, Storage, and Edge Functions for scheduled scraping.
- **Offline-aware caching** – AsyncStorage-powered layers for explore deck, quotes, and horoscope guidance.

## 🛠️ Tech Stack

- **Frontend:** Expo 54, React 19, React Native 0.81, TypeScript
- **Data & Auth:** Supabase (`@supabase/supabase-js`)
- **Native modules:** `expo-image-picker`, `expo-file-system`, `expo-secure-store`, `@react-native-async-storage/async-storage`
- **Scraping & scheduling:** Supabase Edge Functions (Deno) targeting CafeAstrology and AstroSage sources
- **Build tooling:** EAS CLI for native builds, Supabase CLI for Edge deployments

## 📁 Project Structure

```
AstrologicalDatingV1002/
├─ mainsrc/                 # Expo project (app code)
│  ├─ components/           # Reusable UI components
│  ├─ screens/              # Screen implementations (Explore, Hotlist, DailyQuotes, etc.)
│  ├─ lib/                  # Domain libraries (astrology, cache, profiles, matches)
│  ├─ assets/               # Images/fonts
│  ├─ App.tsx               # App root
│  └─ exampleenv.txt        # Sample environment variables
├─ supabase/functions/      # Edge Functions (CafeAstrology, AstroSage, orchestrator)
├─ docs/                    # Deployment guides & presentations
├─ specs/                   # Product specs & compatibility matrices
├─ SETUP_GUIDE.md           # Detailed onboarding instructions
└─ README.md                # (this file)
```

## 🚀 Quick Start

1. **Install prerequisites**
   - Node.js 18+, npm
   - Expo CLI (via `npx`) & EAS CLI (`npm install -g eas-cli`)
   - Supabase CLI (`npm install -g supabase`)
   - Git, plus Android Studio/Xcode if you plan to run native emulators
2. **Clone the repo**
   ```bash
   git clone <your-github-url>/AstrologicalDatingV1002.git
   cd AstrologicalDatingV1002
   ```
3. **Install app dependencies**
   ```bash
   cd mainsrc
   npm install
   ```
4. **Configure environment**
   ```bash
   cp exampleenv.txt .env   # edit with your Supabase + Astrologer keys
   ```
5. **Run the app**
   ```bash
   npm run start            # Expo dev server
   # or target specific platforms
   npm run android
   npm run ios
   npm run web
   ```

> Need the full deployment flow? See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for step-by-step instructions (Supabase linking, Edge Function schedules, EAS builds, troubleshooting).

## 🔐 Environment Variables

Set the following keys in `mainsrc/.env` (Expo auto loads them):

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_ASTROLOGER_API_URL`
- Optional: `EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_HOST`, `EXPO_PUBLIC_ASTROLOGER_RAPIDAPI_KEY`

Backend Edge Functions require `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` stored as Supabase secrets.

## 🧾 Supabase Edge Functions

| Function | Purpose | Schedule |
| --- | --- | --- |
| `scrape-daily-cafe` | Pull western horoscopes from CafeAstrology | `0 5 * * *` (configurable) |
| `scrape-chinese-astrosage` | Pull Chinese horoscopes from AstroSage | `30 5 * * *` |
| `scrape-daily-orchestrator` | Sequentially runs both scrapers | `45 5 * * *` |

Deploy with:
```bash
supabase functions deploy <function-name>
```
Re-run schedules via `supabase functions schedule set ...`. Detailed notes live in `docs/astrology/`.

## 🧮 Compatibility Model

- Western sign compatibility: matrix-based scoring across 12 zodiac signs.
- Chinese sign compatibility: sign matrix covering 12 animals.
- Composite score: average of western and Chinese percentages; UI surfaces individual values in Explore, Hotlist, and Profile Detail screens.

## 🧩 Additional Resources

- [SETUP_GUIDE.md](./SETUP_GUIDE.md) – full onboarding checklist
- `specs/main/` – product specs, task breakdown, compatibility matrices
- `docs/` – scraping deployment guides and presentations

## 🤝 Contributing

1. Fork & clone the repository.
2. Create a branch: `git checkout -b feature/your-change`.
3. Install dependencies & ensure the app runs (`npm run start`).
4. Commit with descriptive messages and open a PR.

Please keep code accessible (labels, keyboard support), avoid committing secrets, and run linting before submitting.

## 📄 License

Project status: internal/private. Add your chosen license text here before publishing publicly.


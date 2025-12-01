# Project Setup Guide

Use this guide to onboard a fresh machine after cloning the repository into a new GitHub repo.

## 1. Prerequisites

Install the following tools before continuing:

- **Node.js 18.x or newer** (bundled with npm). We recommend using `nvm` to manage versions.
- **Expo CLI runtime** (used via `npx`, no global install required).
- **EAS CLI** `npm install -g eas-cli` – needed for local builds.
- **Supabase CLI** `npm install -g supabase` – required to deploy scheduled Edge Functions.
- **Git** for version control.
- (Optional) **Deno** ≥1.37 if you want to run Edge Functions locally; Supabase CLI bundles a runtime when deploying.

## 2. Clone the Repository

```bash
git clone <your-github-url>/AstrologicalDatingV1002.git
cd AstrologicalDatingV1002
```

## 3. Install App Dependencies

All React Native dependencies live in `mainsrc/`. From that folder run:

```bash
cd mainsrc
npm install
```

Key runtime libraries:

| Package | Purpose |
| --- | --- |
| `expo@^54` | Expo runtime and dev tooling |
| `react@19`, `react-native@0.81` | Core UI framework |
| `@supabase/supabase-js@^2.78` | Supabase Auth/DB/Storage client |
| `@react-native-async-storage/async-storage` | Local caching (quotes, explore deck) |
| `expo-image-picker`, `expo-file-system`, `expo-secure-store` | Media upload + secure storage |
| `@react-native-community/datetimepicker` | Profile birth-date selector |

TypeScript and types are included as dev dependencies.

## 4. Configure Environment Variables

Create a `.env` file under `mainsrc/` (Expo loads this automatically). Start from `exampleenv.txt` and replace values with your Supabase project credentials and Astrologer API keys.

```bash
cp mainsrc/exampleenv.txt mainsrc/.env
# edit mainsrc/.env with your secrets
```

Required keys:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_ASTROLOGER_API_URL` (and RapidAPI overrides if applicable)

> Do **not** commit `.env`. The repo’s `.gitignore` already excludes it.

## 5. Supabase Back-end

1. Link your local CLI to the Supabase project at the repo root:
   ```bash
   supabase login            # one-time
   supabase link --project-ref <your-project-ref>
   ```
2. Review SQL migrations under `docs/supabase_migrations/` and apply them through Supabase Studio or CLI as needed (they create `astrology_daily_cache`, profile columns, etc.).
3. Edge Functions (Deno) live in `supabase/functions/`. Deploy them after configuring secrets:
   ```bash
   supabase functions deploy scrape-daily-cafe
   supabase functions deploy scrape-chinese-astrosage
   supabase functions deploy scrape-daily-orchestrator
   ```
   Each function requires `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets in Supabase (set once via `supabase secrets set ...`).
4. Optional: schedule them (UTC crons) using `supabase functions schedule set ...` as documented in `docs/astrology/*.md`.

## 6. Run the App

From `mainsrc/` start Expo:

```bash
npm run start          # opens Expo Dev Tools
# or target specific platforms
npm run android
npm run ios
npm run web
```

Expo generates a QR code for testing on physical devices via the Expo Go app. For Android emulators or iOS simulators, use the corresponding npm scripts.

## 7. Building Binaries

EAS profiles are already defined (`eas.json`). To trigger a local Android build:

```bash
eas build --platform android --profile preview --local
```

Use other profiles (`development`, etc.) as needed.

## 8. Tech Stack Summary

- **Front-end:** Expo + React Native, TypeScript, AsyncStorage, Expo Secure Store
- **Back-end:** Supabase (Postgres, Auth, Storage), Supabase Edge Functions (Deno)
- **Astrology Integrations:** Astrologer API (transit/quote generation), AstroSage scrapers (Chinese daily cache)
- **Tooling:** EAS CLI for builds, Supabase CLI for deployments, Expo CLI for development

## 9. Project Structure Highlights

- `mainsrc/` – Expo app (screens, components, libs)
- `mainsrc/lib/astrology/` – quote generation, caching, API clients
- `supabase/functions/` – Edge function source (CafeAstrology, AstroSage, orchestrator)
- `docs/astrology/` – deployment guides for scrapers
- `specs/` – product specs and compatibility matrices

## 10. Troubleshooting Tips

- **Missing daily guidance** – ensure Edge Functions have run and `astrology_daily_cache` contains rows for the current date/sign.
- **Astrologer API errors** – double-check `EXPO_PUBLIC_ASTROLOGER_*` keys; RapidAPI plans may rate-limit.
- **Supabase auth issues** – confirm `EXPO_PUBLIC_SUPABASE_ANON_KEY` matches the current anon key and RLS policies allow the operations.
- **Build failures** – verify you’re on Node 18+, and Android Studio/iOS Xcode tooling is installed when building locally.

You’re ready to collaborate: commit the `.env` sample updates (but not secrets), push to GitHub, and share this guide with contributors. Happy hacking!


# Build Guide - Astrological Dating App

This guide explains how to:
1. Run the app with Expo Go using tunnel mode (works from any network)
2. Build a standalone debug APK for testing

## Prerequisites

1. **Node.js** installed (v18 or higher)
2. **Expo CLI** installed globally: `npm install -g expo-cli`
3. **EAS CLI** installed: `npm install -g eas-cli` (or use `npx eas-cli`)
4. **Android Studio** (for local builds) or EAS account (for cloud builds)
5. **Environment variables** set up (see below)

## Environment Setup

### 1. Create `.env` file

Create a `.env` file in the `mainsrc/` directory with your Supabase credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url_here
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

**Note:** The `.env` file is already in `.gitignore` and won't be committed to git.

### 2. Install Dependencies

```bash
cd mainsrc
npm install
```

## Option 1: Using Expo Go with Tunnel Mode

This allows you to test the app from any network (different WiFi, mobile data, etc.) using Expo Go.

### Steps:

1. **Start Expo with tunnel mode:**
   ```bash
   npm run start:tunnel
   ```
   
   Or for Android specifically:
   ```bash
   npm run android:tunnel
   ```

2. **Wait for tunnel to establish:**
   - Expo will create a tunnel using `ngrok` or similar service
   - You'll see a URL like: `exp://abc123.ngrok.io:8081`
   - This works from any network!

3. **Open in Expo Go:**
   - Install **Expo Go** app on your Android device from Google Play Store
   - Scan the QR code shown in terminal/Expo DevTools
   - Or manually enter the URL in Expo Go

### Benefits of Tunnel Mode:
- ✅ Works from any network (different WiFi, mobile data)
- ✅ No need to be on same network as development machine
- ✅ Fast iteration during development
- ✅ No build required

### Limitations:
- ⚠️ Some native modules may not work in Expo Go
- ⚠️ Performance may be slightly slower than standalone build

## Option 2: Building Standalone Debug APK

This creates a standalone APK file that you can install directly on Android devices without Expo Go.

### Method A: Using EAS Build (Recommended)

#### Prerequisites:
- EAS account (free tier available): https://expo.dev
- Login: `eas login`

#### Steps:

1. **Initialize EAS (if not already done):**
   ```bash
   eas build:configure
   ```

2. **Build debug APK locally:**
   ```bash
   npm run build:android:debug
   ```
   
   This will:
   - Build a development client APK
   - Output location will be shown in terminal
   - Usually: `android/app/build/outputs/apk/debug/app-debug.apk`

3. **Build preview APK (standalone, no dev client):**
   ```bash
   npm run build:android:apk
   ```

#### Using Cloud Build (Alternative):

If you prefer cloud builds (no local Android Studio needed):

```bash
eas build --platform android --profile development
```

This will:
- Upload your code to Expo servers
- Build in the cloud
- Provide download link when complete

### Method B: Using Local Android Build

If you have Android Studio installed:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Generate native Android project:**
   ```bash
   npx expo prebuild --platform android
   ```

3. **Build debug APK:**
   ```bash
   cd android
   ./gradlew assembleDebug
   ```

4. **Find APK:**
   - Location: `android/app/build/outputs/apk/debug/app-debug.apk`

### Installing the APK

1. **Transfer APK to device:**
   - Via USB: `adb install app-debug.apk`
   - Via file transfer: Copy APK to device and open it
   - Via email/cloud: Send APK to yourself and download on device

2. **Enable Unknown Sources:**
   - Settings → Security → Unknown Sources (enable)
   - Or Settings → Apps → Special Access → Install Unknown Apps

3. **Install:**
   - Open the APK file on your device
   - Follow installation prompts

## Troubleshooting

### Tunnel Mode Issues

**Problem:** Tunnel connection fails
- **Solution:** Make sure you have internet connection. Try `npm run start:tunnel` again.

**Problem:** Expo Go can't connect
- **Solution:** Check that the tunnel URL is correct. Restart Expo with `npm run start:tunnel`.

### Build Issues

**Problem:** `eas: command not found`
- **Solution:** Install EAS CLI: `npm install -g eas-cli` or use `npx eas-cli build ...`

**Problem:** Build fails with environment variable errors
- **Solution:** Make sure `.env` file exists in `mainsrc/` with correct values.

**Problem:** APK install fails
- **Solution:** 
  - Uninstall existing app first
  - Enable "Install from Unknown Sources"
  - Check Android version compatibility

### Environment Variables Not Loading

**Problem:** App crashes with "Missing required env: EXPO_PUBLIC_SUPABASE_URL"
- **Solution:** 
  - Ensure `.env` file is in `mainsrc/` directory
  - Restart Expo server after creating/modifying `.env`
  - For standalone builds, environment variables are embedded at build time

## Quick Commands Reference

```bash
# Development with tunnel (works from any network)
npm run start:tunnel

# Android with tunnel
npm run android:tunnel

# Build debug APK locally (EAS)
npm run build:android:debug

# Build preview APK locally (EAS)
npm run build:android:apk

# Build in cloud (EAS)
eas build --platform android --profile development

# Regular development (same network only)
npm start
```

## Next Steps

After building and testing:
1. Test all core features (auth, profile, explore, hotlist)
2. Check performance on real devices
3. Test on different Android versions
4. Gather feedback for improvements

## Notes

- **Debug APK** is larger and includes development tools
- **Preview APK** is closer to production build
- Tunnel mode uses Expo's infrastructure (ngrok) - may have rate limits on free tier
- For production builds, use `eas build --platform android --profile production`


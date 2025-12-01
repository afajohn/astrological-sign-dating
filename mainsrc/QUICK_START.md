# Quick Start Guide

## 🚀 Testing with Expo Go (Tunnel Mode)

**Best for:** Quick testing from any network

```bash
cd mainsrc
npm install
npm run start:tunnel
```

Then:
1. Install **Expo Go** app on your Android device
2. Scan the QR code shown in terminal
3. App will load in Expo Go - works from any WiFi/mobile data!

## 📦 Building Standalone APK

**Best for:** Testing without Expo Go, distributing to testers

### Option 1: Quick Local Build (if you have Android Studio)

```bash
cd mainsrc
npm install
npx expo prebuild --platform android
cd android
./gradlew assembleDebug
```

APK will be at: `android/app/build/outputs/apk/debug/app-debug.apk`

### Option 2: EAS Build (Cloud or Local)

```bash
cd mainsrc
npm install -g eas-cli  # if not installed
eas login
eas build:configure
npm run build:android:debug
```

## ⚙️ Environment Setup

Create `.env` file in `mainsrc/` directory:

```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

Copy from `.env.example` as a template.

## 📱 Installing APK

1. Transfer `app-debug.apk` to your Android device
2. Enable "Install from Unknown Sources" in Settings
3. Open the APK file and install

---

**For detailed instructions, see [BUILD_GUIDE.md](./BUILD_GUIDE.md)**


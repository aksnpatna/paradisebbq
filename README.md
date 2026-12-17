# Paradise - The Barbeque (Android + Web Unified Project)

A unified **Android (Kotlin + Jetpack Compose)** and **Web (React + TypeScript + Vite)** codebase for **Paradise - The Barbeque** (Kankarbagh, Patna), powered by a single shared restaurant entity.

## Single Source of Truth (`shared/`)
Both platforms read from the exact same canonical data file:
- `shared/restaurant_data.json` — restaurant profile, hours, buffet packages, signature dishes, full 6-category menu, prices, gallery metadata, review highlights, offers, and reservation options.
  - **Android** packages `shared/` directly into APK assets via `sourceSets.main.assets.srcDirs("src/main/assets", "../shared")` in `app/build.gradle.kts` and parses it in `RestaurantData.kt`.
  - **Web** imports `../../shared/restaurant_data.json` directly in `web/src/data.ts`.

Updating a dish price, buffet range, offer, phone number, or opening hour in `shared/restaurant_data.json` automatically updates **both** the Android app and the Web app.

## Project Structure
```text
paradisebbq/
├── shared/
│   └── restaurant_data.json        # Common entity shared by Android & Web
├── app/                            # Native Android app (Kotlin + Jetpack Compose)
│   └── src/main/
│       ├── java/com/paradisethebarbeque/app/
│       └── res/drawable-nodpi/     # Bundled offline BBQ & restaurant imagery
└── web/                            # Responsive Web app (Vite + React + TypeScript)
    ├── public/images/              # Same bundled imagery for Web
    └── src/
```

## Features (Identical Across Android & Web)
- **Hero & Live-Grill Experience**: `4.8 ★ (732 Google reviews)`, live hours, quick CTAs (`Reserve a Table`, `See Menu`, `Directions`), tabletop grill & fireplace highlights.
- **All-You-Can-Eat Buffet**: Pure Veg Spread & Grill & Meat Spread (`₹600–800 per person, approx.`).
- **Signatures & Full Interactive Menu**: 6 categories (`From the Grill`, `Starters`, `Mains & Biryani`, `Chinese`, `Breads & Rice`, `Desserts & Drinks`), instant search, **Veg Only** filter, and interactive cart with **WhatsApp Checkout** (Delivery / Pickup).
- **Inside Paradise Gallery**: Tap-to-zoom full-screen lightbox.
- **What Patna Says**: Rating summary & direct link to Google Reviews.
- **Reserve a Table**: WhatsApp booking form + **Reserve via Google** + local saved bookings (`SharedPreferences` on Android, `localStorage` on Web).
- **Visit Us & Offers**: Full Kankarbagh address, dynamic **today** highlight in weekly hours, Google Maps directions, Save/Bookmark, Share, Website link, and Happy-Hour/Celebration offers.

## Running the Web App
```bash
cd web
npm install
npm run dev       # Local dev server (http://localhost:5173)
npm run build     # Production build -> web/dist/
```

## Running the Android App
1. Open `/home/aksai/projects/paradisebbq` in **Android Studio** (Ladybug / 2024.2+, JDK 17).
2. Let Gradle sync (`gradle-8.10.2`, Android SDK 35).
3. Click **Run** (`Shift + F10`) on an Android Emulator or physical device (API 24+).

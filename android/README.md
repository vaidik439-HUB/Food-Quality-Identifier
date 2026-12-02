# Food Quality Identifier — Native Android Companion App (Kotlin + Jetpack Compose)

Native Android companion project sharing the same Firebase Authentication project, Cloud Firestore schema (`users/{uid}/pantry`, `users/{uid}/scanHistory`), and Express / Cloudflare Worker `/api/*` endpoints as the Food Quality Identifier web application.

## Architecture & Package Layout
- **Application ID / Package**: `com.foodquality.identifier`
- **UI**: Jetpack Compose + Material 3 (`ui/theme/Theme.kt`, `ui/screens/*`)
- **State Management**: `MainViewModel` (`ui/viewmodel/MainViewModel.kt`) with `StateFlow<AppUiState>`
- **Networking**: Retrofit + OkHttp (`data/network/ApiClient.kt`) attaching Firebase ID tokens via `Authorization: Bearer <idToken>`
- **Storage & Sync**: Offline `SharedPreferences` JSON cache + Cloud Firestore live sync (`data/local/PantryRepository.kt`)
- **Domain Parity**:
  - Produce image analysis (`POST /api/analyze`) with category & storage condition hints
  - Public barcode nutrition & preliminary FSSAI format lookup (`GET /api/barcode/{code}`)
  - Local Ingredient & INS/E-Number Lab (`data/IngredientCatalog.kt`)
  - Food Safety Research Centre dossiers & official agency portals
  - Smart Pantry with local timezone countdown (`ZoneId.systemDefault()`)

## Setup Instructions (Android Studio Ladybug / Meerkat+)
1. Open the `/android` directory in **Android Studio** (JDK 17, Android SDK 35).
2. Download your project's `google-services.json` from Firebase Console (matching the Android package `com.foodquality.identifier`) and place it at `/android/app/google-services.json` (use `/android/app/google-services.json.example` as a structural reference).
3. Configure your backend URL in `/android/app/build.gradle.kts`:
   - `debug` builds default to `http://10.0.2.2:3000/` for Android Emulator against local `npm run dev` on host port 3000.
   - `release` builds point to your deployed HTTPS Worker/backend origin (`API_BASE_URL`).
4. Sync Gradle and run on an emulator or physical Android device (`minSdk 26`, `targetSdk 35`).

> **Note**: Gradle and Android SDK build tools are not installed in this Linux web sandbox environment, so APK compilation must be run locally in Android Studio or via `./gradlew assembleDebug`.

# Food Quality Identifier — Native Android Companion App (Kotlin + Jetpack Compose)

Native Android companion project sharing the same Firebase Authentication project, Cloud Firestore schema (`users/{uid}/pantry`, `users/{uid}/scanHistory`), and Express / Cloudflare Worker `/api/*` endpoints as the Food Quality Identifier web application. Designed with the unified **Botanical Precision** visual language (`Theme.kt`).

## Architecture & Screens
- **Application ID / Package**: `com.foodquality.identifier`
- **Design System**: `ui/theme/Theme.kt` (`BotanicalCanvas`, `ForestPrimary`, `EmeraldPrimaryDark`, `FoodQualityTypography`, `FqiCard`, `FqiMetricTile`, `FqiSectionHeader`)
- **Screens (`ui/screens/*`)**:
  - `HomeDashboardScreen` — Live pantry KPIs, workspace shortcuts, and priority shelf-life queue
  - `ScannerScreen` — Photo AI food screening & packaged GS1/EAN barcode lookup + FoSCoS syntax link
  - `IngredientLabScreen` — Interactive INS/E-Number statement tokenizer & reference catalog
  - `ResearchCentreScreen` — Searchable scientific dossiers & visual-vs-lab limits
  - `PantryScreen` — Search, zone filters (`fridge`/`freezer`/`pantry`), edit item dialog, and timezone countdown
  - `AnalyticsScreen` — Native Canvas trend chart, category breakdown bars, and range filter (`7d`/`30d`/`All`)
  - `HistoryScreen` — Dedicated scan archive with search, type filter, detail modal, and record removal
  - `ProfileScreen` — Firebase account badge, display name editor, stats, and Sign Out
  - `SettingsScreen` — Appearance selector (`System`/`Light`/`Dark`), timezone picker, and reminder scope
  - `AdminScreen` — Protected admin console calling `/api/admin/health`, `/api/admin/telemetry`, and `/api/admin/security-events`
  - `MoreHubScreen` — Directory tab linking Analytics, Research, History, Profile, Settings, and Admin
- **State Management**: `MainViewModel` (`ui/viewmodel/MainViewModel.kt`) with `StateFlow<AppUiState>`
- **Networking**: Retrofit + OkHttp (`data/network/ApiClient.kt`) attaching Firebase ID tokens via `Authorization: Bearer <idToken>`

## Setup Instructions (Android Studio Ladybug / Meerkat+)
1. Open the `/android` directory in **Android Studio** (JDK 17, Android SDK 35).
2. Download your project's `google-services.json` from Firebase Console (matching `com.foodquality.identifier`) and place it at `/android/app/google-services.json`.
3. Configure your backend URL in `/android/app/build.gradle.kts` (`debug` uses `http://10.0.2.2:3000/`, `release` uses your deployed HTTPS origin).
4. Sync Gradle and run on an emulator or physical Android device (`minSdk 26`, `targetSdk 35`).

> **Note**: Gradle and Android SDK build tools are not installed in this Linux web sandbox environment, so APK compilation must be run locally in Android Studio or via `./gradlew assembleDebug`.

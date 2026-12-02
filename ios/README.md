# Food Quality Identifier — Native iOS Companion App (SwiftUI)

Native iOS companion application built with SwiftUI (`iOS 17.0+`) reusing the Food Quality Identifier `/api/*` backend, Firebase Authentication (`Authorization: Bearer <idToken>`), and Cloud Firestore (`users/{uid}/pantry`, `users/{uid}/scanHistory`). Designed with the unified **Botanical Precision** design system (`Theme/DesignSystem.swift`).

## Architecture & Screens
- **Bundle Identifier**: `com.foodquality.identifier`
- **Design System**: `Theme/DesignSystem.swift` (`BotanicalColor`, `FqiCard`, `FqiMetricTile`, `FqiSectionHeader`)
- **Entry & Navigation**: `App/FoodQualityIdentifierApp.swift`, `Views/ContentView.swift` (5-tab `TabView`: Home, Scan, Lab, Pantry, More)
- **Views (`Views/*`)**:
  - `HomeDashboardView` — Live pantry KPIs, workspace shortcuts, and priority shelf-life queue
  - `ScannerView` — Photo AI food screening & packaged GS1/EAN barcode lookup + FoSCoS link
  - `IngredientLabView` — Interactive INS/E-Number statement analyzer & catalog
  - `ResearchCentreView` — Searchable food chemistry & lab-limit dossiers
  - `PantryView` — Search, zone filters, add/edit sheet, and timezone countdown
  - `AnalyticsView` — Native SwiftUI scan trend chart, category bars, and range filter (`7d`/`30d`/`All`)
  - `HistoryView` — Dedicated scan archive with search, type filter, detail sheet, and removal
  - `ProfileView` — Firebase account badge, display name editor, stats, and Sign Out
  - `SettingsView` — Appearance (`System`/`Light`/`Dark`), timezone picker, and reminder scope
  - `AdminView` — Protected admin console calling `/api/admin/health`, `/api/admin/telemetry`, and `/api/admin/security-events`
  - `MoreHubView` — Directory hub navigating to Analytics, Research, History, Profile, Settings, and Admin
- **Networking**: `Services/APIClient.swift` (`URLSession` async/await calling `/api/analyze`, `/api/barcode/:code`, and `/api/admin/*`)
- **Offline Cache & Cloud Sync**: `Services/PantryStore.swift` (`UserDefaults` JSON persistence + timezone-aware expiry countdown + live `FirebaseFirestore` sync)

## Setup Instructions (Xcode 15.4+ on macOS)
1. Open `/ios/FoodQualityIdentifier.xcodeproj` in **Xcode**.
2. Add the official Firebase iOS SDK via **File -> Add Package Dependencies**:
   - Package URL: `https://github.com/firebase/firebase-ios-sdk`
   - Select products: `FirebaseCore`, `FirebaseAuth`, `FirebaseFirestore`
   *(Note: Auth & Firestore bindings automatically activate via `#if canImport(...)` once linked.)*
3. Download your iOS `GoogleService-Info.plist` from Firebase Console (bundle ID `com.foodquality.identifier`) and copy it into `/ios/FoodQualityIdentifier/GoogleService-Info.plist` (see `GoogleService-Info.plist.example`).
4. Update `FQIAPIBaseURL` inside `/ios/FoodQualityIdentifier/Info.plist` to your deployed HTTPS backend URL when testing on a physical iPhone (defaults to `http://127.0.0.1:3000` for Simulator testing).
5. Press **Cmd + R** to build and run on iOS Simulator or device.

> **Note**: Xcode (`xcodebuild` / `swift`) is macOS-only and unavailable inside this Linux web container, so iOS compilation must be verified in Xcode on macOS.

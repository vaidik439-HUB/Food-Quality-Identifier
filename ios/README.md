# Food Quality Identifier — Native iOS Companion App (SwiftUI)

Native iOS companion application built with SwiftUI (`iOS 17.0+`) reusing the Food Quality Identifier `/api/*` backend, Firebase Authentication (`Authorization: Bearer <idToken>`), and Cloud Firestore (`users/{uid}/pantry`, `users/{uid}/scanHistory`).

## Architecture
- **Bundle Identifier**: `com.foodquality.identifier`
- **Entry & Navigation**: `App/FoodQualityIdentifierApp.swift`, `Views/ContentView.swift` (5-tab `TabView`: Home, Scan, Lab, Research, Pantry)
- **Networking**: `Services/APIClient.swift` (`URLSession` async/await calling `/api/analyze` and `/api/barcode/:code` using `FQIAPIBaseURL` from `Info.plist`)
- **Offline Cache & Cloud Sync**: `Services/PantryStore.swift` (`UserDefaults` JSON persistence + `Calendar.current` expiry countdown + optional live `FirebaseFirestore` sync)
- **Scientific Modules**: `Services/IngredientCatalog.swift`, `Views/IngredientLabView.swift`, `Views/ResearchCentreView.swift`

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

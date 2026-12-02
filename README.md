# Food Quality Identifier 2.0 (BioVeritas Food Intelligence)

A multi-page web application, installable Progressive Web App (PWA), and native Android/iOS companion platform for visual food quality screening, barcode & FSSAI preliminary format lookup, INS/E-number ingredient analysis, smart pantry shelf-life tracking, and timezone-aware expiry reminders.

## Key Web Modules
- **Editorial Landing & Quick-Scan Launcher (`/`)**: Modular entry point routing cleanly to Photo AI Inspection, Barcode/Label Lookup, Ingredient Lab, Food Safety Research Centre, and Workspace dashboards.
- **Dual-Mode Scanner (`/scanner`, `/results`)**:
  - **Photo AI Screening**: Category hint (`Auto-Detect`, `Produce`, `Dairy & Eggs`, `Bakery`, `Packaged Food`) and storage condition controls, Gemini Vision inspection, transparent scoring metrics, and explicit **Observable Surface Cues vs. Requires Lab Testing** boundaries.
  - **Barcode, FSSAI & Nutrition Lookup**: Optical scanning (`@zxing/browser` + `BarcodeDetector`), external non-food QR URL blocking, GS1 Mod-10 verification, 14-digit FSSAI preliminary format validation with official `foscos.fssai.gov.in` verification link.
- **Ingredient & Additive Intelligence Lab (`/ingredients`)**: Live ingredient statement tokenizer, package label OCR extraction, and searchable INS/E-number library explaining dose, ADI, and hazard-vs-risk concepts without alarmism.
- **Food Safety Research Centre (`/research`)**: Evidence-based dossiers covering artificial ripening (ethylene vs. calcium carbide), 4°C cold-chain microbiology, adulteration lab test boundaries, and direct official agency links (`FSSAI`, `ICMR-NIN`, `Codex`, `USDA`, `FDA`).
- **Smart Pantry, Calendar, Insights, Assistant & History (`/inventory`, `/calendar`, `/insights`, `/assistant`, `/history`, `/notifications`)**: Timezone-aware local/Firestore expiry tracking (`Asia/Kolkata` default), in-app Notification Centre, waste/CO2e analytics, and PDF export.
- **Authentication & Admin (`/login`, `/register`, `/forgot-password`, `/verify-email`, `/admin`)**: Google Sign-In, Email/Password with mandatory verification, Local Guest mode, and role-gated Admin monitoring.

## Companion Native Mobile Projects
- **Android (`/android`)**: Kotlin + Jetpack Compose + Material 3 app (`com.foodquality.identifier`) integrating Firebase Auth, Firestore live sync, and Retrofit `/api/*` calls. See `/android/README.md`.
- **iOS (`/ios`)**: SwiftUI (`FoodQualityIdentifier.xcodeproj`, iOS 17+) integrating conditional Firebase Auth/Firestore SDK bindings, `URLSession` `/api/*` client, and local `UserDefaults` pantry persistence. See `/ios/README.md`.

## Local Development (Web)
```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production Vite + PWA Workbox bundle -> dist/
```

See `OWNER_ACTIONS_REQUIRED.md`, `android/README.md`, and `ios/README.md` for Firebase Console, Cloudflare Workers KV/Secrets, and native IDE setup steps.

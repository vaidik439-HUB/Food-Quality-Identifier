# Food Quality Identifier 2.0 (BioVeritas Food Intelligence)

A zero-cost-first, multilingual SaaS web platform and installable Progressive Web App (PWA) for visual food screening, barcode & FSSAI lookup, smart pantry shelf-life tracking, timezone-aware expiry reminders, waste rescue, and small-business receiving quality control.

## Key Capabilities
- **Dual-Mode Scanner (`/scanner`)**:
  - **Photo AI Screening**: Crop/rotate/compress photos in-browser, inspect via Gemini Vision (`gemini-4-hydrogen` primary, `gemini-3.1-flash-lite` fallback), surface freshness scores, defect indicators, confidence/inconclusive warnings, and strict visual microbiological safety disclaimers.
  - **Barcode & Packaged Food Lookup**: Live camera scanning (`@zxing/browser`) with torch toggle, GS1 prefix & check-digit inspection, 14-digit Indian FSSAI FoSCoS format decoding, Open Food Facts / Open Products Facts lookup waterfall with IndexedDB cache, and mandatory user confirmation (`dateConfirmed`) for AI-read packaging dates.
- **Smart Pantry 2.0 (`/inventory`, `/calendar`)**: List & expiry calendar views, storage zone organization (`fridge`, `crisper`, `freezer`, `pantry`, `counter`), explicit `best_before` / `expiry` / `use_by` date types, CSV export.
- **Timezone-Aware Expiry Alerts (`/notifications`)**: Default `Asia/Kolkata` timezone engine with `3_days`, `1_day`, `today`, and `overdue` reminder windows, deterministic deduplication (`rem_{itemId}_{window}_{localDate}`), in-app Notification Centre, and Web Notification opt-in.
- **Dashboard, History, Storage Guide & Insights (`/dashboard`, `/history`, `/storage-guide`, `/settings`)**: Saved scan log, waste/CO2e analytics, dietary rescue recipes, and food storage best practices.
- **Full Authentication (`/login`, `/register`, `/forgot-password`, `/verify-email`)**: Google Sign-In, Email/Password registration + email verification + password reset, and explicit Local Guest mode.
- **Admin Monitoring (`/admin`)**: Bootstrap admin portal (`thakorharesh62613@gmail.com`) with User Directory, Support Inbox, Feedback Moderation, Newsletter Export, AI Telemetry & Quotas, Security Event Log, and System Health.
- **Installable PWA**: `vite-plugin-pwa` Workbox `injectManifest` service worker (`/sw.js`), strict `NetworkOnly` exclusion on `/api/*` and Firebase Auth/Firestore hosts, offline shell + `/offline.html` fallback, Android/Desktop install button, and iOS Safari installation guide.

## Supported Languages
English (`en`), Hindi (`hi`), Gujarati (`gu`), Spanish (`es`), French (`fr`), and Arabic (`ar` with RTL layout).

## Local Development
```bash
npm install
npm run dev      # Starts Express + Vite dev server on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production Vite + PWA Workbox bundle -> dist/
```

See `OWNER_ACTIONS_REQUIRED.md` for live Firebase Console, Cloudflare Workers KV/Secrets, and device verification steps.

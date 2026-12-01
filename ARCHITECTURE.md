# Food Quality Identifier 2.0 — System Architecture

## 1. Platform Overview
**Food Quality Identifier (BioVeritas Food Intelligence)** is a privacy-first, multi-language (`en`, `hi`, `gu`, `es`, `fr`, `ar` with RTL support), zero-cost-first FoodTech web application and installable Progressive Web App (PWA).

- **Live Reference Production Target (Untouched by local dev):** `https://food-quality-identifier.vaidikmakwana2009.workers.dev`
- **GitHub Repository:** `https://github.com/vaidik439-HUB/Food-Quality-Identifier`
- **Firebase Project:** `fine-dispatch-10z9n`
- **Firestore Database ID:** `ai-studio-bioveritasfoodin-a1d841aa-ef4b-48ee-a901-d62acfdc25f1`

## 2. High-Level Topology

```
+-------------------------------------------------------------------+
|                        Browser / Installed PWA                    |
|  React 19 + TypeScript + Vite + Tailwind CSS v4 + Motion + Recharts|
|  - Service Worker (public/sw.js / VitePWA injectManifest)         |
|  - Offline Fallback (/offline.html) + IndexedDB Local Pantry Cache |
|  - Firebase Web SDK (Google Sign-In + Email/Password + Reset)     |
|  - Barcode Scanner (@zxing/browser) + Safe Edge Helpers           |
+-------------------------------+-----------------------------------+
                                | HTTPS + Bearer Firebase ID Token + HMAC CSRF
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-----------------------------+       +-----------------------------+
| Local Dev / Node Runtime    |       | Cloudflare Workers Edge     |
| server.ts (Express, :3000)  |       | worker.ts + wrangler.jsonc  |
| - @google/genai SDK         |       | - Direct Gemini REST fetch  |
| - Vite dev middleware       |       | - ASSETS SPA binding        |
| - Parity endpoints          |       | - scheduled() Cron trigger  |
+--------------+--------------+       +--------------+--------------+
               |                                     |
               +------------------+------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
|                     Shared Runtime-Agnostic Core                   |
|  shared/backendCore.ts          — Prompts, Schemas, Magic Bytes   |
|  shared/firebaseAuthVerifier.ts — RS256 JWT + Email + Admin Check |
|  shared/rateLimitAndQuota.ts    — Per-IP/User Limits + Quotas     |
|  shared/telemetry.ts            — AI Latency/Quota/Sec Metrics    |
|  shared/expiryReminders.ts      — Asia/Kolkata TZ & Deduplication |
+---------------------------------+---------------------------------+
                                  |
         +------------------------+------------------------+
         |                                                 |
         v                                                 v
+-------------------------+                     +------------------------+
| Google Gemini API       |                     | Firebase Firestore     |
| Primary:                |                     | /users/{uid}           |
|  gemini-4-hydrogen      |                     |   /pantryItems/{id}    |
| Fallback:               |                     |   /scanHistory/{id}    |
|  gemini-3.1-flash-lite  |                     |   /notifications/{id}  |
|                         |                     |   /pushSubscriptions/  |
| Keyless Public APIs:    |                     |   /chatMessages/{id}   |
|  openFDA, OpenFoodFacts |                     |   /directMessages/{id} |
|  TheMealDB, UPCitemdb   |                     | /feedback/{id}         |
+-------------------------+                     | /newsletterSignups/{id}|
                                                +------------------------+
```

## 3. Core Architectural Principles
1. **Dual Backend Parity:** Every API endpoint, security check, validation rule, rate limit, prompt injection defense, and JSON shape is shared via `/shared/*` between `server.ts` (Express) and `worker.ts` (Cloudflare Workers).
2. **Server-Verified Authentication & Authorization:** Firebase ID tokens are cryptographically verified via RS256 against Google's JWK set (`shared/firebaseAuthVerifier.ts`). Admin endpoints verify `claims.admin === true` or verified admin identity server-side.
3. **Honest AI & Food Safety Guardrails:**
   - Cloud Gemini Vision is the primary visual food inspection engine.
   - Generic ImageNet TensorFlow.js MobileNet weights are explicitly **disabled** for spoilage/freshness scoring (`EDGE_FRESHNESS_MODEL_AVAILABLE = false`) so fake safety scores are never fabricated.
   - AI visual inspection explicitly states it **cannot detect invisible pathogens, toxins, or chemical contamination** and never infers an exact printed expiration date solely from food appearance.
   - Package dates extracted via OCR/AI require explicit user confirmation before saving (`dateConfirmed`).
   - Shelf-life items distinguish `expiry` ("Use By / Expiry Date"), `best_before` ("Best Before"), and `use_by` dates.
4. **Timezone-Accurate Reminders:** Expiry reminders default to `Asia/Kolkata` (configurable per user), compute day-bucket transitions (`3 days before`, `1 day before`, `Due today`, `Expired`), deduplicate per `(itemId, triggerWindow, localDate)` key, and surface in the In-App Notification Centre + optional Browser Push / documented email hook.
5. **Offline-First Progressive Web App:** Installable on Android, iOS, Windows, macOS, and Linux via Web App Manifest, Service Worker precaching of static shell assets, `/offline.html` fallback, IndexedDB pantry cache, and strict **network-only** exclusion for `/api/*`, Firebase Auth, and tokens.

## 4. Future Mobile App Architecture — Android & iOS Readiness
No native Android or iOS apps are built yet, **and** the website's backend and domain logic are structured for clean reuse by future native mobile clients:

### Reusable REST API Contract (`/api/*`)
All endpoints accept `Authorization: Bearer <Firebase ID Token>` directly from native Android (`FirebaseAuth`) and iOS (`Auth.auth()`) SDKs without browser cookies or HTML dependencies:

| Endpoint | Purpose | Request Payload Highlights | Guardrails |
|---|---|---|---|
| `GET /api/health` | Runtime readiness & capability flags | Public health check | Returns `edgeFreshnessModelAvailable: false` |
| `POST /api/analyze` | Visual surface food screening | `imageBase64`, `mimeType`, `storageCondition`, `language` | 5 MB cap, magic bytes, Bearer JWT + rate limits |
| `POST /api/recalibrate` | Recompute storage degradation curve | `itemName`, `category`, `freshnessScore`, `targetStorage` | Bearer JWT + per-user quota |
| `POST /api/recipes` | Waste-rescue recipe suggestions | `priorityItems`, `allActiveItems`, `dietaryPreference` | Bearer JWT + deterministic fallback |
| `POST /api/assistant` | Multilingual kitchen Q&A | `messages`, `mode`, `pantryContext`, `language` | Prompt-injection sanitized |
| `POST /api/safety-search` | Public recall & advisory check | `itemName`, `language` | Grounded on openFDA/FSIS public feeds |
| `GET /api/barcode-lookup?code=` | Barcode & 14-digit FSSAI waterfall | EAN/UPC/GTIN/FSSAI + `forceFssai` | Validated `isSafeHttpUrl` images & GS1/FSSAI parser |
| `POST /api/barcode-vision` | Package label OCR + expiry check | `imageBase64`, `mimeType`, `language` | Enforces `requiresUserConfirmation: true` |
| `POST /api/reminders/evaluate` | Timezone-aware alert generation | `items`, `preferences`, `existingDedupeKeys` | Reusable for APNs / FCM dispatchers |

### Platform-Agnostic Shared TypeScript Modules
- `/shared/*` (`backendCore.ts`, `firebaseAuthVerifier.ts`, `rateLimitAndQuota.ts`, `expiryReminders.ts`, `telemetry.ts`) contains zero DOM/Node/Vite globals and can power mobile edge workers unchanged.
- `src/data/ingredientKnowledge.ts` and `src/utils/qualityIndicators.ts` are pure TypeScript with zero browser/UI dependencies, making it straightforward to port or share via React Native / Kotlin Multiplatform / Swift packages later.


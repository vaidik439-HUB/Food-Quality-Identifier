# Platform Walkthrough & Security Summary

**Verified Components**: Multi-page React + Vite web platform (`/src/*`), shared Cloudflare Worker & Express backend (`/shared/*`, `server.ts`, `worker.ts`), Firestore rules (`firestore.rules`), native Android companion (`/android/*`), and native iOS companion (`/ios/*`).

## Verified Safeguards
| Area | Files | How It's Protected |
|---|---|---|
| API Keys & Secrets | `worker.ts`, `server.ts`, `.env.example` | `GEMINI_API_KEY` and runtime secrets are read strictly server-side from environment bindings and never embedded in web bundles or native clients. |
| Firebase ID Token Auth | `shared/firebaseAuthVerifier.ts`, `android/.../ApiClient.kt`, `ios/.../APIClient.swift` | Protected `/api/*` routes verify RS256 Firebase ID tokens (`Authorization: Bearer <idToken>`), check `email_verified`, and enforce ownership on private resources. Native apps authenticate identically without browser CSRF cookies/Origin headers. |
| Per-User & Per-IP Quotas | `shared/rateLimitAndQuota.ts` | Sliding-window rate limiting backed by KV/memory returns HTTP `429` safely without leaking secrets. |
| Upload & URL Safety | `shared/backendCore.ts`, `src/utils/barcodeDecoder.ts`, `src/services/openFoodFacts.ts` | Enforces image size/MIME/magic-byte verification, validates external `imageUrl` fields via `isSafeHttpUrl`, and blocks arbitrary external promotional/phishing QR links. |
| Scientific Accuracy | `ScannerView.tsx`, `IngredientLabView.tsx`, `ResearchCentreView.tsx` | Separates observable surface cues from laboratory-only pathogen/adulteration testing, marks 14-digit FSSAI checks as preliminary format validation with `foscos.fssai.gov.in` links, and frames INS/E-numbers around ADI and dietary context. |
| Firestore Access Rules | `firestore.rules` | Enforces `isSignedIn()`, verified email, and `uid == userId` isolation; validated with `npx eslint firestore.rules` (0 errors). |

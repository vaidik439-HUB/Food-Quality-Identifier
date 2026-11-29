# Codebase Audit Report — Food Quality Identifier

**Audit Date:** 2026-11-29  
**Baseline Backup:** `/app/backups/food-quality-identifier-m0-2026-11-29/` & `.tar.gz`  
**Git Status:** Workspace is not initialized with `.git` locally (manual Git connection notes included in `OWNER_ACTIONS_REQUIRED.md`).

---

## 1. Security & Backend Audit (Completed in Milestone 2)
- **Authentication:** `shared/firebaseAuthVerifier.ts` performs full RS256 JWT signature verification against Google `securetoken@system.gserviceaccount.com` JWKs, checking `aud`, `iss`, `exp`, `iat`, `sub`, and `email_verified`.
- **Upload Hardening:** `shared/backendCore.ts` enforces 8 MB JSON limit, 5 MB decoded media limit, allowed MIME types (`jpeg/png/webp/gif`), and actual binary magic bytes while blocking `<svg>`, `<html>`, `<script>`, `<?xml` spoofs.
- **Rate Limits & Quotas:** `shared/rateLimitAndQuota.ts` enforces per-IP (`cf-connecting-ip` on Workers) and per-user burst limits plus daily free-tier caps (`DAILY_VISION_QUOTA_PER_USER=25`, `DAILY_AI_QUOTA_PER_USER=100`) and a 60s upstream 429 cooldown circuit breaker.
- **Prompt Injection & Secret Protection:** Untrusted inputs wrapped in `<untrusted_*>` delimiters; `<script>` and unsafe URL schemes stripped; `AIza...` keys and Bearer tokens scrubbed from logs/errors.
- **TF.js Integrity:** `EDGE_FRESHNESS_MODEL_AVAILABLE = false` prevents misleading freshness numbers from generic MobileNet ImageNet weights.

## 2. Gaps Identified for Food Quality Identifier 2.0 Upgrade
1. **PWA Infrastructure Missing:** No `vite-plugin-pwa`, no `manifest.webmanifest`, no Service Worker (`sw.js`), no PNG `192x192` / `512x512` / `maskable` / `180x180` icons, no `PWAInstallButton`, and no `/offline.html`.
2. **Authentication UX Incomplete:** Currently supports only Google popup sign-in + local guest mode. Missing full **Email/Password Registration**, **Email/Password Login**, **Password Reset**, **Email Verification prompt/resend**, and **User Profile/Settings** management.
3. **18-Page Navigation Structure:** Current app groups everything into a landing scroll + 7 tabs. Missing dedicated accessible views/routes for: Login, Register, Password Reset, Email Verification, User Dashboard, Expiry Calendar (standalone/integrated), Notification Centre, Scan History, Storage Guide, User Settings (with `Asia/Kolkata` timezone & reminder toggles), Privacy Policy, Terms & Conditions, and 404/Error fallback.
4. **Inventory & Firestore Schema Mismatch:** `PantryItem` holds `expiryDate`, `quantity`, `unit`, `storageZone`, and `notes` only in local IndexedDB (`mergeItemLocalFields`), NOT yet in `firebase-blueprint.json` or `firestore.rules`. Also missing `dateType` (`expiry` | `best_before` | `use_by`) and `dateConfirmed` for AI-extracted dates.
5. **Expiry Reminder Engine Missing:** No automated `Asia/Kolkata` date calculation, deduplication store, Cloudflare Worker `scheduled()` cron handler, Notification Centre, or Web Push subscription flow.
6. **AI Telemetry & Admin API Missing:** `AdminDashboardView.tsx` reads Firestore client collections directly via email check, but lacks server-side `/api/admin/*` endpoints, server telemetry (requests, latency, quota hits, fallback rates, error counts, security events), and system health diagnostics.
7. **Design System Polish:** TopNav currently has 6 section links + 3 dropdown/toggle/auth widgets that need careful alignment with the 3-zone Top Bar contract and zero-pill visual discipline, plus dedicated contrast and responsive verification.
8. **Handover Documentation Incomplete:** Missing the full 20-document student-friendly specification, setup, testing, cost, and rollback documentation suite.

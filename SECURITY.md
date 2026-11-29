# Security Architecture & Verification

## 1. Zero-Trust Server Verification (`shared/firebaseAuthVerifier.ts`)
- All AI endpoints (`/api/analyze`, `/api/recalibrate`, `/api/recipes`, `/api/assistant`, `/api/chat`, `/api/safety-search`, `/api/tts`, `/api/transcribe`, `/api/barcode-vision`), notification/push endpoints (`/api/reminders/evaluate`, `/api/push/subscribe`, `/api/push/unsubscribe`), and `/api/admin/*` require `Authorization: Bearer <Firebase ID Token>`.
- Verifies RS256 signatures against Google's JWK endpoint using Web Crypto API (`RSASSA-PKCS1-v1_5` + SHA-256), validating `aud`, `iss`, `exp`, `iat`, `sub`, and `email_verified === true`.
- Unverified Email/Password users receive HTTP `403` on protected cloud endpoints and are guided cleanly to `/verify-email` on the frontend.

## 2. Role-Based Access Control (RBAC)
- Backend admin enforcement checks verified `email_verified === true` AND either custom claim `admin === true` / `role === 'admin'` OR bootstrap `ADMIN_EMAIL` (`thakorharesh62613@gmail.com`).
- Non-admin users hitting `/api/admin/*` receive `403` and trigger a `NON_ADMIN_REJECTED` entry in `securityEvents`.
- `firestore.rules` enforces default-deny globally, verified-email ownership checks (`ownerId == request.auth.uid`) on `/users/{uid}` and all subcollections (`pantry`, `chats`, `directMessages`, `settings`, `notifications`, `pushSubscriptions`, `scanHistory`), and `isAdmin()` claim checks for admin reads.

## 3. Input Validation, Upload & Prompt-Injection Defense
- Strict 8 MB JSON body ceiling (`413`), magic-byte signature validation (JPEG, PNG, WebP) preventing disguised SVG/HTML/script uploads (`400`).
- Cross-user `uid` / `userId` / `ownerId` body/query spoofing blocked with `403`.
- HMAC-SHA256 CSRF double-submit cookies + Same-Origin `Origin` checks on mutating `POST` requests.
- `sanitizePlainText`, `sanitizeMultilineText`, and explicit prompt delimiters prevent prompt injection; `scrubSecretsFromText` strips accidental key fragments from error paths.

## 4. Rate Limits, Quotas & Telemetry
- Dual Per-IP and Per-User sliding/fixed windows plus Daily AI/Vision caps stored in Cloudflare KV (`RATE_LIMIT_KV`, with Express/in-memory parity).
- Automatic upstream cooldown recording on `429` quota exhaustion.
- Live counters (`authFailureCount`, `rateLimitBlockedCount`, `quotaExhaustedCount`, latency, model split) and masked security event ring buffer exposed strictly via `/api/admin/telemetry` and `/api/admin/security-events`.

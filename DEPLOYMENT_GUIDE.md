# Deployment Guide (Owner-Controlled Release)

## Pre-Deployment Checklist
1. Ensure all steps in `OWNER_ACTIONS_REQUIRED.md` are finished (Firebase Email/Password enabled, `firestore.rules` pushed, Cloudflare `RATE_LIMIT_KV` ID updated in `wrangler.jsonc`, Cloudflare secrets set).
2. Confirm local milestone backup exists outside the build directory (`/app/backups/food-quality-identifier-m0-2026-11-29/`).
3. Run verification locally:
   ```bash
   npx eslint firestore.rules
   npm run lint
   npm run build
   ```

## Step 1: Deploy Firestore Rules
```bash
firebase deploy --only firestore:rules --project fine-dispatch-10z9n
```

## Step 2: Deploy Cloudflare Worker + PWA Static Assets
```bash
npx wrangler deploy
```

## Step 3: Post-Deploy Verification
1. Visit `/api/health` -> verify `ok: true`.
2. Sign in with verified admin account and visit `/admin` -> check **System Health** (`kvBound: true`, `aiConfigured: true`, `edgeFreshnessModelAvailable: false`).
3. Test Android Chrome PWA installability and DevTools Application -> Service Workers & Manifest checks.

# Deployment & Optional API Guide

## Optional vs. Keyless Services
All core features run cleanly at **₹0 / $0** even without optional paid API keys:
- **`GEMINI_API_KEY` (Optional server-side secret):** Enables Gemini Vision (`gemini-4-hydrogen` / `gemini-3.1-flash-lite`), Storage Recalibration, Rescue Recipes, Assistant Chat/Search Grounding, TTS, and Voice Transcription. **Offline/Keyless Fallbacks:** When `GEMINI_API_KEY` is unset or rate-limited, endpoints return `{ fallbackToEdge: true }` and the browser automatically runs `@tensorflow/tfjs` + MobileNet v2 + pixel heuristics, keyless openFDA recall queries, TheMealDB rescue recipes, and browser Web Speech API synthesis/recognition.
- **Keyless Public APIs (No API key required):** Open Food Facts (`world.openfoodfacts.org`), Open Products Facts (`world.openproductsfacts.org`), UPCitemdb trial proxy, openFDA Food Enforcement (`api.fda.gov`), and TheMealDB (`www.themealdb.com`).
- **`VITE_GA_MEASUREMENT_ID` (Optional):** Opt-in Google Analytics 4 measurement ID, initialized strictly after cookie consent.

## 1. Node.js + Express Deployment
```bash
npm install
npm run build       # Compiles frontend SPA into ./dist
npm run start       # Runs production server.ts on port 3000 (or process.env.PORT)
```
Set environment variables in your host's secret manager (never commit `.env`):
- `GEMINI_API_KEY` (optional)
- `CSRF_SECRET` (recommended persistent 32+ byte hex secret for multi-instance deployments)
- `APP_URL` (canonical origin URL for CSRF same-origin validation, `robots.txt`, and `sitemap.xml`)

## 2. Cloudflare Workers Edge Deployment
`wrangler.jsonc` routes `/api/*`, `/robots.txt`, and `/sitemap.xml` directly through `worker.ts` before serving static `./dist` assets via Cloudflare `ASSETS`:
```bash
npm run build
npx wrangler secret put GEMINI_API_KEY   # Optional
npx wrangler secret put CSRF_SECRET      # Recommended
npx wrangler deploy
```

## 3. Firebase & Firestore Rules Verification
Validate Firestore rules locally with ESLint and deploy via Firebase CLI:
```bash
npx eslint firestore.rules
firebase deploy --only firestore:rules
```

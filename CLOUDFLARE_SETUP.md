# Cloudflare Workers Setup (`worker.ts` & `wrangler.jsonc`)

## Runtime Architecture
- **Entry Point**: `worker.ts` (`handleWorkerRequest` + `scheduled` cron handler)
- **Static SPA Assets**: Bound via `ASSETS` (`directory = "./dist"`, `not_found_handling = "single-page-application"`, `run_worker_first = ["/api/*", "/robots.txt", "/sitemap.xml"]`)
- **Rate Limiting & Telemetry Store**: `RATE_LIMIT_KV` KV namespace binding declared in `wrangler.jsonc`.
- **Daily Cron Trigger**: `"0 2 * * *"` (`crons` in `wrangler.jsonc`) invokes `scheduled()` to stamp reminder evaluation telemetry.

## Required Cloudflare Environment Secrets & Vars
Set these using Wrangler or the Cloudflare Dashboard (never commit secrets to Git):
- `GEMINI_API_KEY` (Secret): Google AI Studio Gemini API key
- `CSRF_SECRET` (Secret): High-entropy random string for HMAC-SHA256 CSRF tokens
- `CRON_SECRET` (Secret): Secret header value for `/api/cron/run-reminders` (`x-cron-secret`)
- `ADMIN_EMAIL` (Var in `wrangler.jsonc`): `thakorharesh62613@gmail.com`
- `FIREBASE_PROJECT_ID` (Var in `wrangler.jsonc`): `fine-dispatch-10z9n`
- `RATE_LIMIT_KV`: Provision a KV namespace and replace the placeholder ID in `wrangler.jsonc` before running `wrangler deploy` (see `OWNER_ACTIONS_REQUIRED.md`).

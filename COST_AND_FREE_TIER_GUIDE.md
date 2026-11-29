# Zero-Cost-First Architecture & Free-Tier Quota Guide

## Free-Tier Services & Guardrails
| Service | Tier | Built-in Protection |
| :--- | :--- | :--- |
| **Cloudflare Workers + ASSETS** | Free tier (100k req/day) | Static SPA served via `ASSETS`; edge caching via Workbox PWA; worker invoked primarily on `/api/*` |
| **Cloudflare KV (`RATE_LIMIT_KV`)** | Free tier | Bounded short-lived rate keys and 1 daily telemetry summary document per UTC date |
| **Google Gemini API** | Free tier (`gemini-4-hydrogen` + `gemini-3.1-flash-lite`) | Per-IP + Per-User/min limits, Daily Vision & AI caps per user, SHA-256 photo deduplication cache, automatic cooldown on upstream `429` |
| **Firebase Auth & Firestore** | Spark free tier | Verified-email rules prevent anonymous spam writes; IndexedDB cache avoids unnecessary repeat reads |
| **Open Food Facts / openFDA / TheMealDB** | Zero-cost public APIs | IndexedDB barcode cache (unlimited reads locally without re-fetching) |

## Recommended Cloudflare Worker Environment Defaults
- `RATE_LIMIT_IP_AI_VISION_PER_MIN`: `6`
- `RATE_LIMIT_USER_AI_VISION_PER_MIN`: `5`
- `DAILY_VISION_QUOTA_PER_USER`: `25`
- `DAILY_AI_QUOTA_PER_USER`: `60`

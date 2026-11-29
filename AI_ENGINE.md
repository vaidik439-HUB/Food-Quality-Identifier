# AI Engine, Vision Screening & Honesty Guardrails

## Model Routing
- **Primary Visual & Reasoning Model**: `gemini-4-hydrogen`
- **Bounded Fallback Model**: `gemini-3.1-flash-lite` (invoked at most once per request on transient 503/504/timeout or upstream 429)
- **Speech & Transcription**: `gemini-3.8-flash-lite-tts` (`/api/tts`), `gemini-3.5-transcribe` (`/api/transcribe`)
- Node.js (`server.ts`) uses `@google/genai`; Cloudflare Workers (`worker.ts`) uses direct REST `fetch` against `generativelanguage.googleapis.com` with `x-goog-api-key` and AbortController timeouts.

## Honest Offline Status (TensorFlow.js Audit)
- `EDGE_FRESHNESS_MODEL_AVAILABLE = false` (`src/services/edgeAiAnalyzer.ts`).
- Generic ImageNet MobileNet weights classify object categories, not food spoilage or microbial risk, and HSV pixel heuristics cannot verify biological safety.
- The app explicitly reports this instead of fabricating synthetic freshness scores when offline or unauthenticated. Storage recalibration curves, openFDA recall lookups, rescue recipes (TheMealDB), and the food-storage Q&A knowledge base provide deterministic offline fallbacks.

## Food Safety & Date Confirmation Guardrails
- Visual AI screening responses explicitly display: visual screening cannot prove microbiological or chemical safety.
- Low-confidence scans trigger `isInconclusive` warnings advising caution.
- Packaging dates read by `/api/barcode-vision` return `extractedExpiryDateIso`, `detectedDateType`, and `requiresUserConfirmation: true` so the user must inspect and confirm the date before saving to the pantry.

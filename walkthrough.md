# Security Summary

**Reviewed Files**: 22 (frontend components/utilities, `/shared/*` backend modules, `worker.ts`, `firestore.rules`, and `package.json` / `bun.lock`)
**Issues Resolved**: 3

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Untrusted Catalog Image URLs | `shared/backendCore.ts` | 1064, 1364 | External Open Food Facts and UPCitemdb `image_url` fields were passed into responses without strict `http:` / `https:` protocol validation. | Medium | Fixed | Wrapped candidate image URLs in `isSafeHttpUrl(candidate) ? candidate : ''` before mapping catalog records. |
| Untrusted Client Image URLs | `src/services/openFoodFacts.ts` | 118 | Direct browser catalog fallback mapped `image_front_small_url` / `image_url` without verifying `http:` / `https:` URL schemes. | Medium | Fixed | Imported and applied `isSafeHttpUrl` to reject `javascript:`, `data:`, or malformed image URLs. |
| Untrusted External QR Code URLs | `src/utils/barcodeDecoder.ts` & `src/components/BarcodeScannerPanel.tsx` | 180, 330, 383 | 2D QR codes containing arbitrary external links without a food barcode or FSSAI license fell through without an explicit link-safety warning or block state. | Medium | Fixed | Added `inspectScannedBarcodePayload` to flag `blockedExternalUrl` on non-food external URLs and stop camera/upload processing before lookup or AI fallback. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `worker.ts`, `server.ts`, `.env.example` | `GEMINI_API_KEY` and Firebase/Worker runtime secrets are read strictly server-side from environment bindings and never embedded in browser responses or client bundles. |
| Firebase ID Token Verification | `shared/firebaseAuthVerifier.ts` | Verifies RS256 signatures against Google Secure Token JWKS keys, checks `aud`, `iss`, `exp`, `email_verified`, and rejects `alg=none` or tampered tokens. |
| Per-User & Per-IP Rate Limiting | `shared/rateLimitAndQuota.ts` | Enforces sliding-window per-user and per-IP quotas backed by KV/Durable Object storage in Cloudflare Workers and returns `429` safely without leaking stack traces. |
| Upload Validation | `shared/backendCore.ts` | Enforces strict base64 size limits, allowed image MIME types, magic-byte file signature verification, and bounded Gemini request timeouts/retries. |
| Firestore Access Rules | `firestore.rules` | Enforces `isSignedIn()`, `email_verified`, strict `uid == userId` owner scoping on `users/{userId}/pantryItems`, `settings`, `notifications`, `scanHistory`, `chatMessages`, and `directMessages`, validated by `npx eslint firestore.rules`. |
| Transitive Dependency Audit | `package.json`, `bun.lock` | `bun audit` flagged 5 transitive advisories (`cross-spawn@7.0.6`, `glob@11.1.0`, `minimatch` in build/lint CLI tooling, and `@grpc/grpc-js@1.9.16` under `firebase` compat, unused in browser/Worker runtime). Documented as `Needs Follow-Up` during future major SDK upgrades. |

## PoC Verification

### Unsafe Image URL Rejection in Catalog Records

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing URL Protocol Validation on External Catalog Metadata |
| Impact | Medium |
| Affected File | `shared/backendCore.ts:1064`, `src/services/openFoodFacts.ts:118` |
| Test Scenario | Simulated Open Food Facts / UPCitemdb record containing `image_url: "javascript:alert(1)"` |

#### How It Was Fixed
Catalog mappers now pass `image_front_small_url` / `image_url` / `images[0]` through `isSafeHttpUrl()`, stripping non-`http:` / non-`https:` schemes to `""`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Untrusted external API returns `image_url: "javascript:alert(1)"`. | Input enters `mapOffProductRecord` / `mapOffJsonToProduct`. |
| 2 | Reaches safeguard at `shared/backendCore.ts:1066` and `src/services/openFoodFacts.ts:120`. | `isSafeHttpUrl` parses URL and rejects non-HTTP(S) protocol. |
| 3 | Mapper sets `imageUrl: ""`. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unsafe URL schemes returned by third-party barcode catalogs cannot reach UI `<img>` tags or pantry records.

### External Promotional / Phishing QR Code Blocking

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated 2D QR Link Payload Handling |
| Impact | Medium |
| Affected File | `src/utils/barcodeDecoder.ts:180`, `src/components/BarcodeScannerPanel.tsx:330` |
| Test Scenario | Camera or uploaded QR image decoding to `"https://evil.example/claim-prize"` with no GS1 `/01/` GTIN or 14-digit FSSAI license |

#### How It Was Fixed
`inspectScannedBarcodePayload` inspects decoded strings first, distinguishes valid GS1 Digital Links / FSSAI URLs from unrelated external links, and sets `blockedExternalUrl`. `BarcodeScannerPanel.tsx` aborts scanning and avoids sending the image to AI Vision fallback.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Optical decoder extracts `"https://evil.example/claim-prize"` with symbology `QR Code`. | Enters `inspectScannedBarcodePayload`. |
| 2 | `extractBarcodeCandidate` returns `null`; link pattern matches `https://`. | Sets `blockedExternalUrl` and keeps `code: null`. |
| 3 | `BarcodeScannerPanel` stops scan, preserves `detectedSymbology = "QR Code"`, skips lookup & AI fallback, and renders security warning. | **Handled Safely** |

#### Conclusion
**Fix Verified** - Arbitrary external QR links without food identifiers are blocked locally and never opened or forwarded.

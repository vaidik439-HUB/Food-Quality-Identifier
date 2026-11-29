# Progressive Web App (PWA) Architecture

## Implementation (`vite.config.ts` & `src/sw.ts`)
- Powered by `vite-plugin-pwa` using `strategies: 'injectManifest'`, compiling `src/sw.ts` into `dist/sw.js` and generating `dist/manifest.webmanifest`.
- **Icons Generated (`public/`)**:
  - `pwa-192x192.png` (192x192 any)
  - `pwa-512x512.png` (512x512 any)
  - `pwa-maskable-512x512.png` (512x512 maskable safe-zone)
  - `apple-touch-icon.png` (180x180)
  - `icon.svg`
- **Caching & Privacy Isolation Rules (`src/sw.ts`)**:
  - `NetworkOnly`: Mandatory for `/api/*`, all non-`GET` requests, `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, `firestore.googleapis.com`, and `firebaseinstallations.googleapis.com` so private responses and tokens are never cached.
  - `CacheFirst` (`fqi-images-v1`): Bounded cache (max 60 images, 30 days) for UI imagery.
  - `NetworkFirst` (`fqi-pages-v1`): App-shell navigation with `/offline.html` offline fallback (`setCatchHandler`).
- **CSP Headers (`public/_headers` & `shared/backendCore.ts`)**: Includes `worker-src 'self'` and `manifest-src 'self'`.

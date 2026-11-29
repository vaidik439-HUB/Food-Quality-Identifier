# PWA Installation Guide (Android, Desktop & iPhone)

## Installing on Android (Chrome / Edge)
1. Open the HTTPS app URL in Google Chrome.
2. Tap the **Install App** button in the top navigation bar or inside **Settings (`/settings`)**.
3. Confirm **Install** in the system prompt to add **Food Quality** to your home screen as a standalone app.

## Installing on iPhone / iPad (Safari)
1. Open the HTTPS app URL in Apple **Safari** (required by iOS for web app installation).
2. Tap the **Share** button (square with upward arrow) in Safari's toolbar.
3. Scroll down and tap **Add to Home Screen**, then confirm **Add**.

## Installing on Desktop (Chrome / Edge)
1. Open the app URL in Chrome or Edge.
2. Click the **Install App** icon in the address bar or top navigation bar.

## Updating & Offline Behavior
- When a new version is published, an **Update App** banner appears (`OfflineBanner.tsx`) so you can reload cleanly.
- Saved pantry items, scan history, storage guides, and in-app notifications remain accessible offline via IndexedDB (`BioVeritasLocalDb`).

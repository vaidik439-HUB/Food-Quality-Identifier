# Firebase Setup & Schema Reference

## Project Identifiers
- **Firebase Project ID**: `fine-dispatch-10z9n`
- **Named Firestore Database**: `ai-studio-bioveritasfoodin-a1d841aa-ef4b-48ee-a901-d62acfdc25f1`
- **Blueprint & Rules Files**: `firebase-blueprint.json` and `firestore.rules`

## Firestore Collections (All Verified-User Isolated)
- `/users/{uid}`: User profile, role metadata.
- `/users/{uid}/pantry/{itemId}`: Saved produce/packaged food items including `purchaseDate`, `expiryDate`, `dateType` (`expiry` | `best_before` | `use_by`), `dateConfirmed`, `quantity`, `unit`, `storageZone`, `barcode`, `brand`, `nutriScore`, `novaGroup`, `allergens`, `notes`.
- `/users/{uid}/settings/preferences`: Timezone (default `Asia/Kolkata`), reminder windows (`days3Before`, `day1Before`, `dayOfExpiry`, `overdueNotice`), and channel toggles (`inAppEnabled`, `pushEnabled`, `emailEnabled`).
- `/users/{uid}/notifications/{notifId}`: Deduplicated expiry reminders keyed by `dedupeKey`.
- `/users/{uid}/pushSubscriptions/{subId}`: Web Notification / Push endpoint records.
- `/users/{uid}/scanHistory/{entryId}`: Photo AI & Barcode scan log.
- `/users/{uid}/chats/{msgId}` & `/users/{uid}/directMessages/{msgId}`: Assistant & support inbox history.
- `/feedback/{id}` & `/newsletter/{id}`: User feedback & newsletter signups.

## Rules & Deployment Note
- `firestore.rules` validates with zero ESLint errors (`npx eslint firestore.rules`).
- Rules and indexes have NOT been pushed automatically to production; see `OWNER_ACTIONS_REQUIRED.md` for deploying `firestore.rules` safely.

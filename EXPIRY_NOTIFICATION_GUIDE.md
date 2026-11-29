# Expiry Notification Engine & Settings

## How Expiry Reminders Work (`shared/expiryReminders.ts`)
- **Default Timezone**: `Asia/Kolkata` (configurable per user in `/settings` across common IANA timezones).
- **Reminder Windows**:
  - `3_days`: Exactly 3 local days remaining before the saved date
  - `1_day`: Tomorrow (`1` local day remaining)
  - `today`: Reaches `Use-By` / `Best-Before` / `Expiry` date today (`0` days remaining)
  - `overdue`: Passed date up to 7 days ago (`< 0` days remaining)
- **Idempotent Deduplication**: Notifications use deterministic key `rem_{itemId}_{window}_{localDate}` so repeated evaluations or page refreshes never spam duplicate alerts.
- **Safety Disclaimer Included**: Every generated alert clarifies that package dates and visual cues do not prove invisible microbiological safety.

## Channels (`/notifications` & `/settings`)
- **In-App Notification Centre**: Always works offline + syncs to Firestore (`/users/{uid}/notifications`) for verified accounts.
- **Browser Notifications / Web Push Opt-In**: Triggered manually by user gesture in `/notifications` via **Enable Browser Alerts**, saving subscription state to `/api/push/subscribe` and Firestore. Automated background push delivery requires owner VAPID key provisioning (see `OWNER_ACTIONS_REQUIRED.md`).

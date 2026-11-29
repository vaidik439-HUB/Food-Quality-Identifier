# Food Quality Identifier Firestore Security Specification

## 1. Data Invariants
1. All `/users/{userId}` documents contain PII (`email`) and are strictly readable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or the verified bootstrapped admin (`request.auth.token.admin == true` or `thakorharesh62613@gmail.com` with `email_verified == true`). Only the verified admin may `list` `/users`.
2. Every subcollection document under `/users/{userId}/pantryItems/{itemId}`, `/users/{userId}/settings/{settingId}`, `/users/{userId}/notifications/{notificationId}`, `/users/{userId}/pushSubscriptions/{subId}`, `/users/{userId}/scanHistory/{scanId}`, `/users/{userId}/chatMessages/{messageId}`, and `/users/{userId}/directMessages/{messageId}` enforces strict owner isolation (`ownerId == userId == request.auth.uid` and `email_verified == true`).
3. Subcollections `/pantryItems`, `/chatMessages`, and `/directMessages` require parent `/users/{userId}` document existence before writes.
4. In `/users/{userId}/directMessages/{messageId}`, users can only create messages with `senderRole == 'user'` (and `ownerId == request.auth.uid`), while only the verified admin can create messages with `senderRole == 'admin'`. Users can only update `readByUser` (+ `updatedAt`) on their own messages.
5. In `/users/{userId}/notifications/{notificationId}`, verified owners can read/list/create/delete their own deduplicated alerts and update ONLY `['read', 'updatedAt']`.
6. In `/users/{userId}/settings/{settingId}`, verified owners manage their timezone (`Asia/Kolkata` default) and expiry reminder toggles with bounded fields and `updatedAt == request.time`.
7. In `/feedback/{feedbackId}` and `/newsletterSignups/{signupId}`, signed-in verified users can only create documents with `ownerId == request.auth.uid` and read their own records; only the verified admin can list/read all records or delete entries.
8. `createdAt` is immutable and strictly validated against `request.time`; `updatedAt` is strictly validated against `request.time`.
9. All IDs (`userId`, `itemId`, `settingId`, `notificationId`, `subId`, `scanId`, `messageId`, `feedbackId`, `signupId`) must match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
10. All string lengths, enums (`dateType` in `['expiry', 'best_before', 'use_by']`, `storageZone` in `['fridge', 'crisper', 'freezer', 'pantry', 'counter']`), numeric bounds, and array sizes are strictly bounded.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1`, `/users/uid1/notifications/n1`, `/feedback/fb1`, or `/newsletterSignups/ns1`.
2. Email spoofing (`email: "thakorharesh62613@gmail.com"` with `email_verified: false`) attempting to list `/users`, call `/api/admin/*`, or write an `admin` reply.
3. Non-admin verified user attempting `list` on `/users`, `/feedback`, or `/newsletterSignups` without `ownerId == request.auth.uid`.
4. Non-admin user creating a `DirectMessage` under `/users/{uid1}/directMessages/{msg1}` with `senderRole: "admin"`.
5. Cross-user read/list (`uid2` reading or listing `/users/uid1/pantryItems`, `/users/uid1/notifications`, `/users/uid1/settings`, or `/users/uid1/pushSubscriptions`).
6. Identity spoofing (`uid1` creating `feedback`, `notifications`, or `newsletterSignups` with `ownerId: "uid2"`).
7. Shadow field injection (`directMessages`, `notifications`, `settings`, or `feedback` create with extra field `isAdmin: true` or `role: "admin"`).
8. Oversized ID injection (`messageId` / `notificationId` length > 128 or containing `/` / `$`).
9. Oversized string DoS (`directMessages.text` > 4000 chars, `notifications.message` > 600 chars, or `feedback.comment` > 1000 chars).
10. Backdated timestamp spoofing (`createdAt != request.time`).
11. Immutable field mutation (`notifications` update altering `window` / `title` / `dedupeKey`, or `directMessages` update altering `text` / `senderRole`).
12. Orphaned subcollection write (`directMessages` or `feedback` write before parent `/users/{uid}` profile exists).

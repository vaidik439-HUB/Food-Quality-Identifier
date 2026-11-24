# Food Quality Identifier Firestore Security Specification

## 1. Data Invariants
1. All `/users/{userId}` documents contain PII (`email`) and are strictly readable only by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) or the verified bootstrapped admin (`thakorharesh62613@gmail.com` with `email_verified == true`). Only the verified admin may `list` `/users`.
2. Every subcollection document under `/users/{userId}/pantryItems/{itemId}`, `/users/{userId}/chatMessages/{messageId}`, and `/users/{userId}/directMessages/{messageId}` MUST reference an existing parent `/users/{userId}` profile and enforce `ownerId == userId`.
3. In `/users/{userId}/directMessages/{messageId}`, users can only create messages with `senderRole == 'user'` (and `ownerId == request.auth.uid`), while only the verified admin can create messages with `senderRole == 'admin'`. Users can only update `readByUser` (+ `updatedAt`) on their own messages.
4. In `/feedback/{feedbackId}` and `/newsletterSignups/{signupId}`, signed-in verified users can only create documents with `ownerId == request.auth.uid` and read their own records; only the verified admin can list/read all records or delete entries.
5. `createdAt` is immutable and strictly validated against `request.time`; `updatedAt` is strictly validated against `request.time`.
6. All IDs (`userId`, `itemId`, `messageId`, `feedbackId`, `signupId`) must match `^[a-zA-Z0-9_\-]+$` and stay `<= 128` characters.
7. All string lengths, enums, and array sizes are strictly bounded.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/uid1`, `/feedback/fb1`, or `/newsletterSignups/ns1`.
2. Email spoofing (`email: "thakorharesh62613@gmail.com"` with `email_verified: false`) attempting to list `/users` or write an `admin` reply.
3. Non-admin verified user attempting `list` on `/users`, `/feedback`, or `/newsletterSignups` without `ownerId == request.auth.uid`.
4. Non-admin user creating a `DirectMessage` under `/users/{uid1}/directMessages/{msg1}` with `senderRole: "admin"`.
5. Cross-user read/list (`uid2` reading or listing `/users/uid1/directMessages` or `/users/uid1/pantryItems`).
6. Identity spoofing (`uid1` creating `feedback` or `newsletterSignups` with `ownerId: "uid2"`).
7. Shadow field injection (`directMessages` or `feedback` create with extra field `isAdmin: true`).
8. Oversized ID injection (`messageId` length > 128 or containing `/` / `$`).
9. Oversized string DoS (`directMessages.text` > 4000 chars or `feedback.comment` > 1000 chars).
10. Backdated timestamp spoofing (`createdAt != request.time`).
11. Immutable field mutation (`directMessages` update altering `text`, `senderRole`, `ownerId`, or `createdAt`).
12. Orphaned subcollection write (`directMessages` or `feedback` write before parent `/users/{uid}` profile exists).

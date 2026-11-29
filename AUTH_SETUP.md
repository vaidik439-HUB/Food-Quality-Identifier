# Authentication Setup & User Lifecycle

## Supported Sign-In Flows (`src/components/AuthViews.tsx` & `src/App.tsx`)
1. **Google Sign-In (`signInWithPopup`)**: Instant verified cloud session syncing Firestore pantry, settings, notifications, scan history, and AI endpoints.
2. **Email / Password Registration (`/register`)**:
   - Enforces minimum 8-character password and confirmation match.
   - Calls `createUserWithEmailAndPassword` + `updateProfile` + `sendEmailVerification`.
   - Routes newly created unverified accounts to `/verify-email` without triggering Firestore permission errors (Firestore listeners remain detached until `user.emailVerified === true`).
3. **Email / Password Sign-In (`/login`)**: Uses `signInWithEmailAndPassword` with user-friendly error mapping and direct recovery links.
4. **Password Reset (`/forgot-password`)**: Sends `sendPasswordResetEmail`.
5. **Email Verification Gate (`/verify-email`)**: Lets users resend the verification link (`sendEmailVerification`) or refresh (`user.reload()`) before entering cloud `/dashboard`.
6. **Local Guest Mode**: Explicit offline-local session persisted in IndexedDB + `localStorage` without accessing private cloud APIs or Firestore.

## Owner Requirement in Firebase Console
If Email/Password registration returns `auth/operation-not-allowed`, enable the **Email/Password** sign-in provider in Firebase Console -> Authentication -> Sign-in method (see `OWNER_ACTIONS_REQUIRED.md`).

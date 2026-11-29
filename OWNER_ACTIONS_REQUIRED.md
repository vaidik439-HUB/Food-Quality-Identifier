# Account-Owner Actions Required (Beginner-Friendly Checklist)

Nothing in your live production Firebase project or Cloudflare account was changed automatically. Complete these quick steps in order before deploying:

## 1. Enable Email/Password Login in Firebase Console
1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`fine-dispatch-10z9n`**.
2. Go to **Authentication -> Sign-in method**.
3. Click **Add new provider -> Email/Password**, toggle **Enable** ON, and click **Save**.
4. Confirm Google Sign-In is enabled and your production domain (`food-quality-identifier.vaidikmakwana2009.workers.dev`) is listed under **Settings -> Authorized domains**.

## 2. Deploy Updated Firestore Security Rules
Your database rules (`firestore.rules`) now cover the 2.0 user settings, notifications, push subscriptions, and scan history collections. Push them via CLI:
```bash
firebase deploy --only firestore:rules --project fine-dispatch-10z9n
```
*(Or paste `firestore.rules` into Firebase Console -> Firestore Database -> Rules -> Publish.)*

## 3. Connect Cloudflare KV Namespace & Set Secrets
1. Create the rate-limit KV namespace:
   ```bash
   npx wrangler kv namespace create RATE_LIMIT_KV
   ```
2. Copy the printed `id` into `wrangler.jsonc` replacing `"REPLACE_WITH_PRODUCTION_KV_NAMESPACE_ID"`.
3. Store your private secrets cleanly in Cloudflare (never paste keys into files):
   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put CSRF_SECRET
   npx wrangler secret put CRON_SECRET
   ```

## 4. Connect GitHub Backup & Deploy (When Ready)
This workspace has no `.git` folder locally. Connect your repo before pushing:
```bash
git init
git checkout -b release/v2.0
git remote add origin https://github.com/vaidik439-HUB/Food-Quality-Identifier.git
git add . && git commit -m "Food Quality Identifier 2.0"
npm run build && npx wrangler deploy
```

## 5. Verify PWA Installation on Android / iPhone
1. Open your HTTPS site in Chrome (Android) or Safari (iOS).
2. Tap **Install App** (Android) or **Share -> Add to Home Screen** (iOS).
3. Test offline pantry viewing by enabling Airplane Mode after loading once.

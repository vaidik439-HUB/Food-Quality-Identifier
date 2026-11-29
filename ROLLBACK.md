# Rollback Guide

## Restoring Code from Milestone 0 Backup
An untouched archive of the project prior to 2.0 changes was preserved during Milestone 0:
- Directory: `/app/backups/food-quality-identifier-m0-2026-11-29/`
- Compressed Archive: `/app/backups/food-quality-identifier-m0-2026-11-29.tar.gz`

To revert the workspace cleanly if needed:
```bash
tar -xzf /app/backups/food-quality-identifier-m0-2026-11-29.tar.gz -C /app/applet
```

## Rolling Back Cloudflare Workers Production
If a live Cloudflare release causes issues, redeploy the previous known-good deployment directly from Cloudflare Dashboard (**Workers & Pages -> Deployments -> Rollback**) or via Wrangler:
```bash
npx wrangler deployments list
npx wrangler rollback <DEPLOYMENT_ID>
```

## Rolling Back Firestore Security Rules
In Firebase Console -> **Firestore Database -> Rules -> History**, select the previous rules revision and click **Restore**.

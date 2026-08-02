# Railway deployment guide

## Important

This project is prepared for Railway, but **no Railway project/service has been created yet**.

Before any external action, confirm:

1. Create a **new** Railway project named e.g. `kontext`
2. Do **not** modify or delete existing Railway projects
3. Provision a **new** PostgreSQL database in that project
4. Deploy this GitHub repository as a new web service

Railway CLI auth was not available in the current environment (`railway login` required).

## Steps (when approved)

1. Push the repo to GitHub
2. In Railway: New Project → Deploy from GitHub repo
3. Add PostgreSQL
4. Copy `DATABASE_URL` from Postgres into the web service
5. Set:
   - `AUTH_SECRET` (long random)
   - `AUTH_URL` (public HTTPS URL)
   - `AI_PROVIDER` (`mock` or `nvidia`)
   - optional `NVIDIA_API_KEY`
   - optional `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD`
6. Deploy
7. Run seed once (Railway shell or one-off job): `npm run db:seed`
8. Verify `GET /api/health`
9. Attach custom domain if desired

## Updates & rollback

- Updates: push to main; Railway rebuilds
- App rollback: redeploy previous deployment in Railway UI
- DB: prefer additive migrations; avoid destructive down-migrations in production

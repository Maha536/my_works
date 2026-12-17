# Deploy to Azure App Service

Public URL format: **`https://<app-name>.azurewebsites.net`**  
Example: `https://manapeddireddypalli.azurewebsites.net` (name must be **globally unique** in Azure).

This guide publishes the current Next.js app from this folder. You need an **Azure account** (free tier works for a pilot).

---

## What you need before go-live

| Item | Why |
|------|-----|
| Azure subscription | Create the Web App |
| App name (e.g. `manapeddireddypalli`) | Becomes `*.azurewebsites.net` |
| `AUTH_SECRET` | Session security — `openssl rand -base64 32` |
| `AUTH_URL` | **Exact** site URL with `https://` |
| Google OAuth (recommended) | Production login — dev login **off** |
| Database | **Pilot:** SQLite on `/home/site/data` (included). **Real traffic:** PostgreSQL (see below) |

---

## Option A — Quick pilot (SQLite on Azure)

Good to show the village site online quickly. **Not** ideal long-term (single file DB, no easy backups). Prisma stays `provider = "sqlite"`.

1. **Create Web App** (Azure Portal → Create resource → **Web App**):
   - Publish: **Code**
   - Runtime: **Node 20 LTS**
   - OS: **Linux**
   - Region: closest to Andhra Pradesh (e.g. Central India / South India if available)
   - App name: `manapeddireddypalli` (or another if taken)

2. **Deployment** (pick one):
   - **ZIP deploy** (no git): run `npm ci` and `npm run build` on your PC, zip the project **without** `node_modules` or `.next`, upload via Portal → **Advanced Tools (Kudu)** → zip push, **or** use VS Code **Azure App Service** extension.
   - **GitHub**: push this repo to GitHub → Web App → **Deployment Center** → GitHub → build on server (`SCM_DO_BUILD_DURING_DEPLOYMENT=true`).

3. **Configuration** → **Environment variables** (Application settings):

   ```env
   NODE_ENV=production
   WEBSITE_NODE_DEFAULT_VERSION=~20
   SCM_DO_BUILD_DURING_DEPLOYMENT=true
   NPM_CONFIG_PRODUCTION=false

   DATABASE_URL=file:/home/site/data/app.db

   AUTH_SECRET=<long-random-string>
   AUTH_URL=https://manapeddireddypalli.azurewebsites.net
   NEXT_PUBLIC_SITE_URL=https://manapeddireddypalli.azurewebsites.net

   AUTH_DEV_LOGIN=false

   AUTH_GOOGLE_ID=<from Google Cloud Console>
   AUTH_GOOGLE_SECRET=<from Google Cloud Console>

   FIRST_ADMIN_EMAIL=manapeddireddypalli@gmail.com
   RUN_DB_SEED_ON_START=true
   ```

   After the **first successful start**, set `RUN_DB_SEED_ON_START` to **false** (or remove it) so seed does not run every restart.

4. **Configuration** → **General settings** → **Startup command**:

   ```bash
   bash startup.sh
   ```

5. **Google OAuth** ([Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials):
   - Authorized JavaScript origins: `https://manapeddireddypalli.azurewebsites.net`
   - Authorized redirect URI: `https://manapeddireddypalli.azurewebsites.net/api/auth/callback/google`

6. Sign in with the committee Gmail, then confirm `FIRST_ADMIN_EMAIL` matches and seed ran (or run once in **SSH** / Kudu console: `npm run db:seed`).

7. Open **`https://manapeddireddypalli.azurewebsites.net`**.

---

## Option B — Production (PostgreSQL)

Recommended when real registrations and admins use the site. See also `docs/PRODUCTION.md`.

1. Create **Azure Database for PostgreSQL** (Flexible Server). Copy the connection string.

2. In `prisma/schema.prisma`, change:

   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

3. Set App Service `DATABASE_URL` to PostgreSQL (with `?sslmode=require`).

4. **Remove** `RUN_DB_SEED_ON_START` after first deploy; run `npm run db:seed` once from SSH against production.

5. Redeploy. `startup.sh` runs `prisma db push` on each start (or switch to `prisma migrate deploy` when you add migrations).

Local dev can keep SQLite by **not** committing the postgres change until you are ready, or use a local Postgres Docker container with the same provider.

---

## Build on your PC (verify before Azure)

```powershell
cd "c:\Users\DELL\My Works\manapeddireddypalli-web"
# Stop `npm run dev` first (fixes Prisma EPERM on Windows)
npm run db:sync
npm run build
```

If build passes, Azure’s build step should succeed too.

---

## Uploads (photos)

Admin uploads go under `public/*/uploads/`. On Azure, new files live on the app disk. For production, plan **Azure Blob Storage** later so images survive redeploys. For a pilot, avoid deleting the app slot if you need to keep uploaded photos.

---

## Custom domain (later)

1. Buy domain → DNS **CNAME** to `manapeddireddypalli.azurewebsites.net`
2. App Service → **Custom domains** → add domain + managed certificate
3. Update `AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, and Google OAuth URLs to `https://yourdomain.com`

DNS is **not** instant (often minutes, sometimes up to 48 hours).

---

## Troubleshooting

| Symptom | Check |
|---------|--------|
| 502 / app not starting | Log stream; startup command `bash startup.sh`; Node 20 |
| Login redirect error | `AUTH_URL` must match browser URL exactly (https, no trailing slash) |
| Google “redirect_uri_mismatch” | OAuth redirect URI matches `/api/auth/callback/google` |
| Prisma errors | `DATABASE_URL` set; for SQLite, path `file:/home/site/data/app.db` |
| No admin | `FIRST_ADMIN_EMAIL` + `npm run db:seed` once |
| Old code after deploy | Clear deployment cache or redeploy; confirm branch in Deployment Center |

---

## Security reminder

- Never commit `.env`
- `AUTH_DEV_LOGIN=false` in production
- HTTPS only (Azure provides TLS on `*.azurewebsites.net`)
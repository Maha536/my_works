# Mana PeddiReddyPalli (local / Azure)

Single-repo **Next.js 15 + TypeScript + Prisma + SQLite (local)**. Use **PostgreSQL** on Azure by changing `DATABASE_URL` in `prisma/schema.prisma` provider and env.

## What's included (v0)

- Public **/village** page (Census 2011 / LGD, geography, emergency, official links)
- **/village/member** after sign-in (registrations, notifications)
- **Sankranthi Sambaralu** with per-event counts (registered = pending + approved)
- **Rangoli** self-registration (2 members) → pending → manager/admin approve
- **Lottery / cricket** — members **register interest** (volunteers call on phone); **admin** adds official list entries + audit
- **International phone** (+country) on profile and forms
- Roles: USER, MANAGER, ADMIN
- In-app notifications + **browser push** when `VAPID_*` env is set (`/notifications`)
- Registration deadline seeded: **13 Jan 2027** IST

See **[docs/PRODUCTION.md](docs/PRODUCTION.md)** for database URL, first admin, domain/DNS, security, and WhatsApp.

## Local setup

```bash
cd manapeddireddypalli-web
cp .env.example .env   # if .env missing
npm install
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run dev` automatically clears a broken `.next` cache (and after production builds). If issues persist, run **`npm run dev:clean`**. Avoid `npm run build` while dev is still running on Windows.

### Dev login (no Google required)

With `AUTH_DEV_LOGIN=true` in `.env`, go to **/login** and choose:

| Account | Role |
|---------|------|
| user@local.test | USER |
| manager@local.test | MANAGER |
| admin@local.test | ADMIN |

Complete profile at **/profile/complete**, then test rangoli at **/sankranthi/rangoli**.

### Google OAuth (optional local)

Set `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and add redirect URI  
`http://localhost:3000/api/auth/callback/google` in Google Cloud Console.

Generate `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

### Browser push (optional local)

```bash
npx web-push generate-vapid-keys
```

Copy keys into `.env` as `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and set `VAPID_SUBJECT=mailto:you@example.com`. Then open **/notifications** and click **Enable push notifications** (HTTPS required in production; `localhost` works for dev).

## Azure App Service

Step-by-step: **[docs/AZURE-DEPLOY.md](docs/AZURE-DEPLOY.md)** — `https://<your-app>.azurewebsites.net`, env vars, Google OAuth, `startup.sh`.

Quick pilot uses SQLite on Azure persistent storage; production should use PostgreSQL (`docs/PRODUCTION.md`).

## Project path

`c:\Users\DELL\My Works\manapeddireddypalli-web`
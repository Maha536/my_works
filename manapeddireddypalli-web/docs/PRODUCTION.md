# Production guide — Mana PeddiReddyPalli

## Where is `DATABASE_URL`?

| Environment | File / place |
|---------------|----------------|
| **Local** | Project root `.env` → `DATABASE_URL="file:./dev.db"` (SQLite under `prisma/dev.db`) |
| **Hosting (Azure, Vercel, VPS)** | Host **Environment variables** / **Configuration** — same name `DATABASE_URL` |

For production use **PostgreSQL**, not SQLite:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
```

In `prisma/schema.prisma`, set `provider = "postgresql"`, then run `npx prisma migrate deploy` (or `db push` once) on the server.

`.env` is gitignored; never commit secrets. Copy from `.env.example`.

---

## Who is the first admin?

There is **no built-in admin account** until someone signs in and is promoted.

**Recommended (production):**

1. Set Google OAuth (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`).
2. Set `AUTH_DEV_LOGIN=false` (or unset) on the server.
3. Sign in once with the **committee Google account** (e.g. `manapeddireddypalli@gmail.com`).
4. On the server (or locally against prod DB), set in `.env`:
   ```env
   FIRST_ADMIN_EMAIL=manapeddireddypalli@gmail.com
   ```
5. Run: `npm run db:seed`  
   This sets that user’s `role` to **ADMIN**.

**Managers:** after you are ADMIN, open **`/admin/users`** and set role to MANAGER or ADMIN (or use seed / SQL as below).

**Managers (SQL fallback):** `UPDATE User SET role = 'MANAGER' WHERE email = '...'`.

**Local only:** `AUTH_DEV_LOGIN=true` → `/login` → `admin@local.test` (never use in production).

---

## Domain — is it instant?

**No.** Typical flow:

1. Deploy the app (Azure App Service, VM, etc.).
2. Point DNS **A / CNAME** to the host.
3. **TLS certificate** (Let’s Encrypt or host-managed).
4. Set `AUTH_URL=https://yourdomain.com` (and Google OAuth redirect URI to match).
5. DNS propagation: **minutes to 48 hours** (often &lt; 1 hour).

The site is live only after deploy + DNS + `AUTH_URL` + database are correct.

---

## Is member data secure?

Reasonable protections for a community site (not a bank, but organiser-grade):

| Layer | What we do |
|-------|------------|
| Sign-in | Google OAuth or secure session (`AUTH_SECRET`); dev login **off** in production |
| Transport | HTTPS on Azure (required for cookies & push) |
| Access | `/admin` and admin APIs require MANAGER or ADMIN; events/lottery/cricket official APIs require **ADMIN** only |
| Data | Phone and registrations visible only to signed-in users (own entries) or staff (admin screens) |
| Secrets | `DATABASE_URL`, OAuth keys, `AUTH_SECRET` only in server env — never in the repo |
| Approvals | Registration changes are audited; rejection reasons stored server-side |

Gaps to plan for: formal privacy policy page, API rate limits, PostgreSQL backups on Azure, and optional field-level encryption for phones (not implemented today).

---

## Security checklist

| Item | Action |
|------|--------|
| `AUTH_SECRET` | Long random string (`openssl rand -base64 32`) |
| `AUTH_DEV_LOGIN` | **Off** in production |
| HTTPS | Enforce at host / reverse proxy |
| Admin routes | Middleware + API checks (MANAGER/ADMIN) |
| SQLite | **Do not** use for multi-user production |
| Uploads | Admin-only; images under `public/events/uploads/` |
| Secrets | `.env` only on server; rotate if leaked |

Optional next steps: rate limiting on APIs, CAPTCHA on login, audit log reviews, dependency updates (Next.js advisory).

---

## WhatsApp on approval (manual + semi-auto)

**Not** the WhatsApp Business API (no auto-send without Meta approval and cost).

On **`/admin/pending`**:

- **WhatsApp — approval text** opens `wa.me` with a pre-filled message and link to `/my/registrations`.
- **Open WhatsApp after Approve** opens the same after you click Approve.
- Rejection has a separate pre-filled template.

Organisers send from **their** WhatsApp app. Members also get **in-app notification** (+ browser push if enabled).

**Birthdays:** profiles do not store date of birth yet. Use `birthdayGreetingMessage()` in `lib/whatsapp.ts` from a future admin tool, or copy a `wa.me` link manually from member phone on `/admin/members`.

---

## WhatsApp / push — what we have

| Channel | Status |
|---------|--------|
| In-app notifications | Yes |
| Web Push (`VAPID_*`) | Optional |
| WhatsApp auto API | **No** — deep links only |
| SMS | **No** |

---

## Known gaps (roadmap)

- Date of birth + birthday WhatsApp helper in admin UI  
- Automated WhatsApp Business templates (Meta Business)  
- Rate limits / abuse protection on registration APIs  
- PostgreSQL migrations workflow for Azure  
- Replace stock event photos with village photos  
- Cricket / lottery exact schedule in DB  
- HTTPS-only cookies (`AUTH_URL` must match domain)  
- Manager role assignment UI — **`/admin/users`** (ADMIN only)  
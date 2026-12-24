# TripShare India — Production Deployment Checklist

This is the exact, ordered checklist to take TripShare India live.
Work top to bottom; each section says what **you (Rahul)** must do
manually (accounts, keys, dashboard clicks) vs. what is already in
the repo.

## Architecture (recommended: one service)

```
GitHub repo
   └── Render web service (render.yaml)
         ├── build: client (Vite) -> client/dist, then server deps
         ├── Express serves client/dist + /api/* + /uploads/*
         └── MongoDB Atlas (database)
Optional split: Vercel/Netlify hosts client/, proxying /api to Render.
```

The single-service Render deploy is recommended: the Express app
(`server/app.js`, started by `server/server.js`) serves `client/dist`
with an SPA fallback, and the client calls the relative path `/api`,
so everything works same-origin. Cross-origin API access is restricted
by the `CORS_ORIGINS` allowlist (Section 5) — there is no wildcard.
The Vercel/Netlify configs exist only if you want the frontend on a
CDN separately (Section 6).

**Honest split of work:** everything in code/config below is already
in the repo. Creating the GitHub, MongoDB Atlas, Render and (optionally)
Razorpay/SMTP/AI accounts, and pasting their keys into Render, can only
be done by you (Rahul) — nobody else can create accounts or complete
KYC in your name.

**Already in the repo (done for you):**

| File | Purpose |
|---|---|
| `render.yaml` | Render Blueprint: web service with `rootDir: server`, build/start commands, `/api/health` health check, all env vars (`sync: false` = you fill them in the dashboard; no secrets in git) |
| `server/test/` | Backend tests (`cd server && npm test`): auth, buddy flow, booking amount, Razorpay signature/webhook, admin authz, helmet/CORS/rate-limit, admin-password rules. Uses an in-memory MongoDB — no real DB/keys needed |
| `client/vercel.json` | Optional Vercel frontend: `/api` + `/uploads` proxy rewrites, SPA fallback |
| `client/netlify.toml` | Optional Netlify frontend: same proxies + SPA fallback |
| `server/.env.example` | Every server env var, documented |
| `.gitignore` | `.env`, `node_modules/`, `dist/`, local credential files, uploads |

---

## 1. Push the repo to GitHub (you must do this)

Nothing can deploy until the code is on GitHub, and the GitHub
account/login is yours — this step cannot be done for you.

1. Install GitHub CLI if needed: https://cli.github.com
2. Log in (opens a browser; approve with your GitHub account):
   ```bash
   gh auth login
   ```
3. From the repo root, check what will be committed — confirm **no
   `.env` file** and no `server/.admin-credentials.local.txt` appear:
   ```bash
   git status
   ```
4. Commit and push. If the repo has no GitHub remote yet:
   ```bash
   gh repo create tripshare-india --public --source=. --remote=origin
   git add -A
   git commit -m "TripShare India: full-stack app + deploy config"
   git push -u origin main
   ```
   (Use `--private` instead of `--public` if you prefer; Render can
   deploy from a private repo after you grant it access. If your
   branch is not `main`, push that branch and select it in Render.)

> Before pushing, re-check `git status` output once more for any
> `.env` or credentials file. `.gitignore` covers them, but a file
> that was committed earlier stays in history — if that ever
> happened, rotate those secrets.

## 2. MongoDB Atlas (you must do this)

1. Create a free account: https://www.mongodb.com/cloud/atlas
2. Create a free **M0** cluster (region: Mumbai `ap-south-1` if offered).
3. **Database Access** → Add Database User: username + a strong
   password (save it in your password manager; you will paste it
   into the connection string once, in Render only).
4. **Network Access** → Add IP Address → **Allow Access From
   Anywhere** (`0.0.0.0/0`). Render's free tier has no fixed
   outbound IP, so this is required; the database user password is
   what protects the cluster. (Tighten this if you later move to a
   host with static IPs.)
5. **Connect → Drivers** → copy the connection string and add the
   database name:
   ```
   mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tripshare_india
   ```
   This full string is your `MONGO_URI`. Never commit it.

## 3. Render backend + frontend (one service)

1. Create a Render account: https://render.com (sign in with GitHub).
2. **New → Blueprint** → select the `tripshare-india` repo. Render
   reads `render.yaml` and proposes the `tripshare-india` web service
   (`rootDir: server`; its build command compiles `../client` first,
   then installs server deps, and `npm start` runs the API + client).
3. When prompted, fill in every env var (Section 5 table). Minimum
   to boot: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `APP_URL` (set after you see the service URL —
   you can edit it later and redeploy).
4. Deploy. First build takes a few minutes (client build + install).
5. Verify:
   - `https://<your-service>.onrender.com/api/health` → JSON success.
   - `https://<your-service>.onrender.com/` → the TripShare home page.
6. Set `APP_URL=https://<your-service>.onrender.com` in
   **Environment** settings if you didn't already, and append that
   same origin to `CORS_ORIGINS`, then redeploy (password-reset
   emails build their link from `APP_URL`).

Notes:

- **Free tier sleeps** after inactivity; the first request after
  sleep takes ~30–60s. Upgrade the plan for always-on.
- **Uploads are ephemeral** on Render: files in `server/uploads/`
  are lost on redeploy/restart. Fine for a demo; for real use move
  uploads to object storage (Cloudinary/S3) — not implemented yet.
- `PORT` is injected by Render. Do not set it yourself.

## 4. Seed the production database + create admin (you must run this)

The deployed app starts with an empty database. Seeding inserts the
123 destinations, stays, experiences, trips, demo users and the
admin account.

> ⚠️ `npm run seed` **deletes all existing data** in the collections
> it seeds. Run it once on a fresh production database, never again
> on a database with real users.

Easiest: run it from your own computer against Atlas (same
`MONGO_URI` you put in Render):

```bash
cd server
# create server/.env locally from .env.example with the PRODUCTION
# MONGO_URI, NODE_ENV=production, ADMIN_EMAIL and a strong
# ADMIN_PASSWORD (12+ chars) — this file is gitignored, never commit it
npm install
npm run seed
```

Or use the Render **Shell** tab for the service (paid plans) and run
`cd server && npm run seed` — env vars are already set there.

Admin only (no demo data, safe to re-run; also rotates the admin
password if the user already exists):

```bash
cd server
npm run create-admin
```

In production `ADMIN_PASSWORD` **must** be set — there is no default
or hardcoded admin password. The password you set is **fixed**:
re-running seed/create-admin keeps exactly that password, nothing is
regenerated; to rotate it, change `ADMIN_PASSWORD` and re-run
`npm run create-admin`. (Locally only, if it is blank, the password
previously saved in the gitignored
`server/.admin-credentials.local.txt` is reused with a warning, and
only generated once if none exists yet.) Demo seed users get random
discarded passwords in production, so demo accounts cannot be
logged into.

Then log in on the live site with `ADMIN_EMAIL` / `ADMIN_PASSWORD`
and open the Admin Dashboard to confirm.

## 5. Production env checklist

Set these in Render → your service → **Environment** (the blueprint
already lists them; this table is the checklist). Locally they live
in `server/.env` (copy `server/.env.example`).

| Variable | Required? | What to put |
|---|---|---|
| `NODE_ENV` | Yes | `production` (blueprint sets it) |
| `MONGO_URI` | **Yes** | Atlas connection string from Section 2 |
| `JWT_SECRET` | **Yes** | Long random string, e.g. `openssl rand -hex 32`. Changing it logs everyone out |
| `JWT_EXPIRES_IN` | No | `7d` (default in blueprint) |
| `ADMIN_NAME` | For seed | Your name / `Admin User` |
| `ADMIN_EMAIL` | For seed | Email you will log in as admin with |
| `ADMIN_PASSWORD` | **Yes, in prod** | Strong password, 12+ characters, unique to this app. Fixed across seed/create-admin runs; change it + re-run create-admin to rotate |
| `ADMIN_PHONE` | For seed | 10-digit phone |
| `ADMIN_CITY` | For seed | e.g. `Chandigarh` |
| `CORS_ORIGINS` | Yes | Comma-separated **exact** origins allowed cross-origin, e.g. `https://<your-service>.onrender.com,https://rahulkumar-devhub.github.io`. No wildcard exists (old `CLIENT_ORIGIN=*` is ignored). Blank = defaults: localhost (any port) + `https://rahulkumar-devhub.github.io`. Same-origin use works regardless |
| `TRUST_PROXY` | Yes on Render | `1` (blueprint sets it) so rate limiting sees the real client IP behind Render's proxy |
| `APP_URL` | Yes | Public site URL for password-reset links, e.g. `https://tripshare-india.onrender.com` (or the Vercel/Netlify URL in split deploy) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | For reset emails | See Section 7. Blank = reset emails disabled (warning logged, token never exposed) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | For real payments | See Section 8. Both keys blank = clearly-labelled demo payment mode (never `paid`) |
| `OPENAI_API_KEY` (+ optional `OPENAI_MODEL`) | Optional | Live GPT itineraries; blank = offline planner |
| `GEMINI_API_KEY` (+ optional `GEMINI_MODEL`) | Optional | Used only if no OpenAI key; blank = offline planner |

Do **not** set `PORT` on Render (injected), and do not set the
local-test-only `MAIL_TRANSPORT` / `MAIL_CAPTURE_FILE` in production.

## 6. Optional: frontend on Vercel or Netlify (split deploy)

Only if you want the frontend separate from Render. The backend
still runs on Render exactly as above.

**Vercel:** New Project → import repo → **Root Directory = `client`**
→ Framework = Vite → deploy. Before/after, edit `client/vercel.json`
and replace `tripshare-india.onrender.com` with your real Render URL.

**Netlify:** Add new site → import repo → **Base directory =
`client`** (build/publish come from `client/netlify.toml`). Edit
`client/netlify.toml` and replace the Render hostname the same way.

Then on Render set:

- `CORS_ORIGINS=https://<your-frontend-domain>,https://rahulkumar-devhub.github.io` (exact origins, comma-separated, no trailing slashes)
- `APP_URL=https://<your-frontend-domain>`

and redeploy the backend.

**API-base env note:** `client/src/services/api.js` calls the
relative path `/api` and reads **no** `VITE_*` variable, so setting
`VITE_API_BASE_URL` in Vercel/Netlify currently does nothing — the
proxy rewrites in `vercel.json` / `netlify.toml` are what route
`/api/*` (and `/uploads/*`) to Render. An env-driven API base would
need a small code change in `api.js`; it is intentionally not done
here.

## 7. SMTP for password-reset email (Gmail App Password)

1. On the Google account you will send from, enable **2-Step
   Verification** (Google Account → Security).
2. **Security → App passwords** → create one for "TripShare India".
   Google shows a 16-character password once — copy it.
3. In Render env:
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your.address@gmail.com
   SMTP_PASS=<the 16-character App Password, NOT your Gmail password>
   SMTP_FROM=TripShare India <your.address@gmail.com>
   ```
4. Redeploy, then test **Forgot password** on the live site with
   your admin email and confirm the reset email arrives and the
   link (built from `APP_URL`) works.

Without SMTP, forgot-password still returns a generic success
message but no email is sent — users would be locked out, so set
this up before sharing the site.

## 8. Razorpay payments (demo vs. real) + webhook status

- **Demo mode (default):** both Razorpay vars blank. Checkout is
  clearly labelled demo, orders get `demo_...` ids, payments are
  marked `demo` (never `paid`), and **no real money moves**. Safe
  for portfolio/demo use.
- **Real mode:** create a Razorpay account
  (https://dashboard.razorpay.com), complete KYC for live payments,
  then **Settings → API Keys** → generate keys. Start with **test
  keys** (`rzp_test_...`):
  ```
  RAZORPAY_KEY_ID=rzp_test_...
  RAZORPAY_KEY_SECRET=<secret from dashboard>
  ```
  Redeploy, pay a test booking with Razorpay's test card
  `4111 1111 1111 1111` (any future expiry, any CVV) or test UPI
  `success@razorpay`, confirm the booking flips to paid/confirmed
  (only after server-side signature verification), and test an admin
  refund. Only then swap in live keys
  (`rzp_live_...`). The key secret must only ever live in Render
  env / local `.env` — never in git, never in the frontend (the API
  exposes only the public key id via `GET /api/payments/config`).
- **Webhook:** endpoint exists at `POST /api/payments/webhook`
  (HMAC signature verified with `RAZORPAY_WEBHOOK_SECRET`; refunds:
  admin-only `POST /api/admin/payments/:id/refund`). In Razorpay
  dashboard → Settings → Webhooks, add
  `https://<your-service>.onrender.com/api/payments/webhook`, events
  `payment.captured`, `payment.failed`, `order.paid`, set the same
  secret in Render env `RAZORPAY_WEBHOOK_SECRET`, redeploy. This
  confirms bookings even if the user closes the tab after paying.

## 9. AI Trip Planner keys (optional)

- No key → built-in **offline planner** (rule-based itineraries for
  major Indian destinations). The feature works; answers are
  templated.
- `OPENAI_API_KEY` set → live GPT itineraries/chat
  (`OPENAI_MODEL` optional, default `gpt-4o-mini`). Get a key at
  https://platform.openai.com/api-keys and set a usage limit —
  every plan/chat call costs money.
- Else `GEMINI_API_KEY` set → Gemini (`GEMINI_MODEL` optional,
  default `gemini-1.5-flash`). Key from Google AI Studio.
- If the LLM call fails, the API automatically falls back to the
  offline planner. Keys are server-only env vars; never put them in
  the client or in git.

## 10. Go-live verification checklist

- [ ] `GET /api/health` returns success on the live URL
- [ ] Home page loads with images; Destinations shows the 123 places
- [ ] Sign up a new user, log in, log out, log back in
- [ ] Forgot-password email arrives; reset link works once
- [ ] Admin login works; Admin Dashboard shows stats/users/bookings
- [ ] Create a trip, match/connect a buddy, send a message
- [ ] Booking flow completes; payment shows **demo** (or a Razorpay
      test payment verifies as paid, if keys are set)
- [ ] AI Planner returns a plan (offline note shown if no AI key)
- [ ] No `.env`, credentials file, or real secret in the GitHub repo
      (check the repo file list on github.com)
- [ ] `APP_URL` / `CORS_ORIGINS` match the final public URL(s)

## 11. Backend security already in the code

- **Helmet** security headers on every response (CSP intentionally
  off until the client is audited for inline styles/external assets —
  a wrong CSP would blank the site).
- **Rate limiting:** 300 requests/15 min/IP on `/api/*`, stricter
  30/15 min/IP on `/api/auth/*` (login/signup/reset); the signed
  Razorpay webhook is exempt. Tune via `RATE_LIMIT_MAX` /
  `AUTH_RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`.
- **CORS allowlist** via `CORS_ORIGINS` (above); no wildcard.
- **Input validation** on signup/login/forgot/reset, booking create
  and payment create-order/verify/demo-confirm: wrong types (including
  NoSQL-injection-shaped objects like `{"email": {"$gt": ""}}`) get a
  clean 400 instead of reaching the database.
- **Payments never fake success:** a booking becomes paid/confirmed
  only after Razorpay signature (checkout) or webhook HMAC
  verification; demo mode is labelled and never marks anything paid.
- **Tests:** `cd server && npm test` (in-memory MongoDB, no real
  keys). Run them after any backend change, before deploying.

## 12. Known production limitations (honest list)

- Render free tier: cold starts after sleep; ephemeral uploads.
- JWT is stored in browser `localStorage` (standard for this app;
  be aware of the XSS trade-off).
- Seeded demo content (users/trips/stories) is sample data — remove
  or replace it before presenting the site as a real product.
- Destination coordinates in seed data default to central India for
  entries without real coordinates (see
  `server/seed/seedDestinations.js` header) — don't build a map on
  them without fixing the data first.

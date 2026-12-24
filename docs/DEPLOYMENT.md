# TripShare India — Production Deployment Checklist

This is the exact, ordered checklist to take TripShare India live.
Work top to bottom; each section says what **you (Rahul)** must do
manually (accounts, keys, dashboard clicks) vs. what is already in
the repo.

## Current live status (already deployed)

- **Frontend:** https://rahulkumar-devhub.github.io/tripshare-india/
  (GitHub Pages), built with `VITE_API_URL` from
  `client/.env.production` pointing at the backend below.
- **Backend:** https://tripshare-india-api.onrender.com (Render free
  tier; health check `/api/health`). Free instances sleep when idle,
  so the first request after sleep takes ~50 seconds to wake — the
  app shows a "server waking up" banner meanwhile.
- **Database:** MongoDB Atlas, **auto-seeded on first startup**
  (123 destinations, 5 trips, 8 stays, 6 experiences, demo users,
  admin) — no manual seed step was needed (Section 4).
- **Realtime chat:** Socket.io on the same backend service.
- **Photos:** local WebP files (hero + 123 destination photos).
- **Not yet configured on the live service:** Razorpay keys (payments
  run in clearly-labelled demo mode; the webhook endpoint is
  implemented but inactive without keys + `RAZORPAY_WEBHOOK_SECRET`),
  an OpenAI/Gemini key (AI planner runs the built-in offline
  planner), and SMTP (password-reset email needs a Gmail App
  Password, Section 7).

The sections below remain the checklist for reproducing or changing
this setup; steps already done for the live deployment are marked.

## Architecture (live: split; `render.yaml`: one service)

```
LIVE today:
  GitHub Pages (frontend) --VITE_API_URL--> Render free service
  rahulkumar-devhub.github.io/tripshare-india/   tripshare-india-api.onrender.com
                                                    ├── Express /api/* + Socket.io chat
                                                    └── MongoDB Atlas (auto-seeded)

render.yaml Blueprint (alternative, one service):
GitHub repo
   └── Render web service (render.yaml)
         ├── build: client (Vite) -> client/dist, then server deps
         ├── Express serves client/dist + /api/* + /uploads/*
         └── MongoDB Atlas (database)
Optional split: Vercel/Netlify hosts client/, proxying /api to Render.
```

> ⚠️ **Service-name mismatch:** `render.yaml` names its Blueprint
> service `tripshare-india`, but the live Render service is
> `tripshare-india-api` (https://tripshare-india-api.onrender.com).
> Applying the Blueprint as-is would create a new, differently-named
> service with a different URL. Before using it, rename the service
> in `render.yaml` (or in the Render dashboard) to match, and keep
> `VITE_API_URL` (`client/.env.production`), `CORS_ORIGINS`,
> `APP_URL` and the Razorpay webhook URL in sync with whichever URL
> is real.

In the live split deploy, the GitHub Pages build reads
`VITE_API_URL=https://tripshare-india-api.onrender.com` from
`client/.env.production`, and cross-origin API access is restricted
by the `CORS_ORIGINS` allowlist (Section 5) — there is no wildcard.
The one-service Blueprint also works: the Express app
(`server/app.js`, started by `server/server.js`) serves `client/dist`
with an SPA fallback, and with `VITE_API_URL` unset the client calls
the relative path `/api`, so everything works same-origin. The
Vercel/Netlify configs exist only if you want the frontend on a
CDN separately (Section 6).

**Honest split of work:** everything in code/config below is already
in the repo. Creating the GitHub, MongoDB Atlas, Render and (optionally)
Razorpay/SMTP/AI accounts, and pasting their keys into Render, can only
be done by you (Rahul) — nobody else can create accounts or complete
KYC in your name.

**Already in the repo (done for you):**

| File | Purpose |
|---|---|
| `render.yaml` | Render Blueprint: web service with `rootDir: server`, build/start commands, `/api/health` health check, all env vars (`sync: false` = you fill them in the dashboard; no secrets in git). **Note the name mismatch:** it declares service `tripshare-india`; the live service is `tripshare-india-api` (see Architecture) |
| `client/.env.production` | `VITE_API_URL=https://tripshare-india-api.onrender.com` — points the GitHub Pages build at the live backend |
| `server/seed/autoSeed.js` | Auto-seeds an empty DB on startup (123 destinations, 5 trips, 8 stays, 6 experiences) and ensures the admin account; opt out with `AUTO_SEED=false` |
| `server/realtime/socket.js` | Socket.io realtime chat (JWT-authenticated), attached in `server/server.js` |
| `server/test/` | Backend tests (`cd server && npm test`): auth, buddy flow, booking amount, Razorpay signature/webhook, admin authz, helmet/CORS/rate-limit, admin-password rules. Uses an in-memory MongoDB — no real DB/keys needed |
| `client/vercel.json` | Optional Vercel frontend: `/api` + `/uploads` proxy rewrites, SPA fallback |
| `client/netlify.toml` | Optional Netlify frontend: same proxies + SPA fallback |
| `server/.env.example` | Every server env var, documented |
| `.gitignore` | `.env`, `node_modules/`, `dist/`, local credential files, uploads |

---

## 1. Push the repo to GitHub (done for the live deployment)

The live repo is already on GitHub
(https://github.com/RahulKumar-devhub/tripshare-india). For a fresh
copy: nothing can deploy until the code is on GitHub, and the GitHub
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

## 3. Render backend (live service: `tripshare-india-api`)

The live backend already runs at
https://tripshare-india-api.onrender.com on Render's free tier. The
steps below reproduce it (or the one-service Blueprint variant) from
scratch. Remember the `render.yaml` service-name mismatch
(`tripshare-india` in the Blueprint vs `tripshare-india-api` live) —
align the name/URL before applying the Blueprint.

1. Create a Render account: https://render.com (sign in with GitHub).
2. **New → Blueprint** → select the `tripshare-india` repo. Render
   reads `render.yaml` and proposes a web service named
   `tripshare-india` (`rootDir: server`; its build command compiles
   `../client` first, then installs server deps, and `npm start` runs
   the API + client). The live service is named
   `tripshare-india-api` instead — rename in `render.yaml`/dashboard
   so the URL matches `VITE_API_URL`, or update `VITE_API_URL`,
   `CORS_ORIGINS`, `APP_URL` and the webhook URL to the new URL.
3. When prompted, fill in every env var (Section 5 table). Minimum
   to boot: `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`,
   `ADMIN_PASSWORD`, `APP_URL` (set after you see the service URL —
   you can edit it later and redeploy).
4. Deploy. First build takes a few minutes (client build + install).
5. Verify:
   - `https://<your-service>.onrender.com/api/health` → JSON success
     (live: https://tripshare-india-api.onrender.com/api/health).
   - The frontend loads and talks to the API (live:
     https://rahulkumar-devhub.github.io/tripshare-india/; in the
     one-service variant, `https://<your-service>.onrender.com/`
     serves the home page itself).
6. Set `APP_URL` to the public **frontend** URL in **Environment**
   settings if you didn't already (live split deploy:
   `https://rahulkumar-devhub.github.io/tripshare-india`; one-service:
   `https://<your-service>.onrender.com`), make sure the frontend
   origin is in `CORS_ORIGINS` (live:
   `https://rahulkumar-devhub.github.io`), then redeploy
   (password-reset emails build their link from `APP_URL`).

Notes:

- **Free tier sleeps** after inactivity; the first request after
  sleep takes ~50s to wake. The frontend shows a "server waking up"
  banner during this (and pings `/api/health` every 4 minutes while
  the tab is visible). Upgrade the plan for always-on.
- **Uploads are ephemeral** on Render: files in `server/uploads/`
  are lost on redeploy/restart. Fine for a demo; for real use move
  uploads to object storage (Cloudinary/S3) — not implemented yet.
- `PORT` is injected by Render. Do not set it yourself.

## 4. Seed the production database + create admin (auto-seeded)

**No manual step is needed on a fresh database:** on startup the
server auto-seeds an empty DB (`server/seed/autoSeed.js`, called from
`server/server.js`) with 123 destinations, 5 trips, 8 stays,
6 experiences, demo users and the admin account, and ensures the
admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` on every start. This is
how the live database was populated. Auto-seed is non-destructive
(it only inserts into an empty destinations collection and never
deletes); opt out with `AUTO_SEED=false`.

The manual commands below are only for forcing a re-seed or rotating
the admin password.

> ⚠️ `npm run seed` **deletes all existing data** in the collections
> it seeds. Run it once on a fresh production database, never again
> on a database with real users.

Manual re-seed (destructive — see warning above): run it from your
own computer against Atlas (same `MONGO_URI` you put in Render):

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
| `APP_URL` | Yes | Public **frontend** URL for password-reset links. Live split deploy: `https://rahulkumar-devhub.github.io/tripshare-india`. One-service deploy: `https://<your-service>.onrender.com` |
| `AUTO_SEED` | No | Unset/`true` = auto-seed an empty DB on startup (default, used live). `false` = skip startup seeding and admin-ensure |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | For reset emails | See Section 7. Blank = reset emails disabled (warning logged, token never exposed) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | For real payments | See Section 8. Keys blank = clearly-labelled demo payment mode (never `paid`) — the current live state. Webhook is implemented but inactive until keys + webhook secret are set |
| `OPENAI_API_KEY` (+ optional `OPENAI_MODEL`) | Optional | Live GPT itineraries; blank = offline planner |
| `GEMINI_API_KEY` (+ optional `GEMINI_MODEL`) | Optional | Used only if no OpenAI key; blank = offline planner |

Do **not** set `PORT` on Render (injected), and do not set the
local-test-only `MAIL_TRANSPORT` / `MAIL_CAPTURE_FILE` in production.

## 6. Optional: frontend on Vercel or Netlify (split deploy)

Only if you want the frontend separate from Render. The backend
still runs on Render exactly as above.

**Vercel:** New Project → import repo → **Root Directory = `client`**
→ Framework = Vite → deploy. Before/after, edit `client/vercel.json`
and replace the placeholder `tripshare-india.onrender.com` with your real Render URL (live: `tripshare-india-api.onrender.com`).

**Netlify:** Add new site → import repo → **Base directory =
`client`** (build/publish come from `client/netlify.toml`). Edit
`client/netlify.toml` and replace the Render hostname the same way.

Then on Render set:

- `CORS_ORIGINS=https://<your-frontend-domain>,https://rahulkumar-devhub.github.io` (exact origins, comma-separated, no trailing slashes)
- `APP_URL=https://<your-frontend-domain>`

and redeploy the backend.

**API-base env note:** `client/src/services/api.js` reads the
build-time variable **`VITE_API_URL`** (backend origin, with or
without a trailing `/api`) — this is how the live GitHub Pages build
reaches the backend (`client/.env.production` sets it to
`https://tripshare-india-api.onrender.com`). Note the name:
`VITE_API_BASE_URL` does nothing. On Vercel/Netlify you can either
set `VITE_API_URL` to the Render URL (and add the frontend origin to
`CORS_ORIGINS` on Render), or leave it unset and let the proxy
rewrites in `vercel.json` / `netlify.toml` route `/api/*` (and
`/uploads/*`) to Render same-origin. With neither, the client falls
back to the relative `/api` path.

## 7. SMTP for password-reset email (Gmail App Password — not yet configured live)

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

- **Demo mode (default, and the current live state):** Razorpay vars
  blank on the live service. Checkout is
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
- **Webhook:** implemented at `POST /api/payments/webhook`
  (HMAC signature verified over the raw body with
  `RAZORPAY_WEBHOOK_SECRET`, applied idempotently; refunds:
  admin-only `POST /api/admin/payments/:id/refund`). It is inactive
  on the live service until Razorpay keys + the webhook secret are
  configured. In Razorpay dashboard → Settings → Webhooks, add
  `https://tripshare-india-api.onrender.com/api/payments/webhook`
  (or your service URL), events
  `payment.captured`, `payment.failed`, `order.paid`, set the same
  secret in Render env `RAZORPAY_WEBHOOK_SECRET`, redeploy. This
  confirms bookings even if the user closes the tab after paying.

## 9. AI Trip Planner keys (optional)

- No key → built-in **offline planner** (rule-based itineraries for
  major Indian destinations). The feature works; answers are
  templated. **This is the current live state** (no GPT/Gemini key
  configured).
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

- Render free tier: sleeps when idle (~50s wake, shown with a
  "server waking up" banner in the app); ephemeral uploads.
- Live payments are demo mode and the live AI planner is the offline
  planner until Razorpay / OpenAI / Gemini keys are configured;
  password-reset email needs SMTP with a Gmail App Password.
- JWT is stored in browser `localStorage` (standard for this app;
  be aware of the XSS trade-off).
- Seeded demo content (users/trips/stories) is sample data — remove
  or replace it before presenting the site as a real product.
- Destination coordinates in seed data default to central India for
  entries without real coordinates (see
  `server/seed/seedDestinations.js` header) — don't build a map on
  them without fixing the data first.

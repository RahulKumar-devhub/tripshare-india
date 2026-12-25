# TripShare India

A full-stack travel platform for India: discover **123 destinations**
(Kashmir to Kanyakumari), find travel buddies heading the same way,
plan trips with an AI planner, book stays and experiences, split
group expenses, and share travel stories — with a full admin
dashboard behind it.

![TripShare India architecture and features](docs/architecture.png)

> ## 🌐 Live: https://rahulkumar-devhub.github.io/tripshare-india/
>
> Open the link — no setup needed. The frontend is live on GitHub
> Pages and is connected to the live backend at
> https://tripshare-india-api.onrender.com (Render free tier) via
> `VITE_API_URL` (see `client/.env.production`), so auth, trips,
> bookings and realtime chat run against the real API and database —
> this is not showcase/sample data. The database was auto-seeded on
> first startup (123 destinations, 5 trips, 8 stays, 6 experiences).
>
> Honest current limits: Render's free tier sleeps when idle, so the
> first request can take ~50 seconds to wake — the app shows a
> "server waking up" banner while that happens. Payments are in
> clearly-labelled **demo mode** (no Razorpay keys configured, no real
> money moves), the AI planner runs its built-in **offline planner**
> (no GPT/Gemini key configured), and password-reset email needs SMTP
> configured with a Gmail App Password (see
> [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, GSAP + ScrollTrigger (scroll reveal, card tilt, magnetic buttons, hero parallax, animated counters, page transitions) + Lenis smooth scroll (desktop), CSS marquee/skeleton shimmer, Three.js (hero globe), Lucide icons |
| Backend | Node.js + Express REST API, Socket.io (realtime chat) |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt password hashing |
| Payments | Razorpay (real mode with keys, clearly-labelled demo mode without) |
| AI planner | OpenAI or Gemini when a key is configured; built-in offline planner otherwise |
| Email | Nodemailer + SMTP (password-reset emails) |
| Uploads | Multer (admin/event images, served from `/uploads`) |
| Photos | Local WebP images (hero + 123 destination photos in `client/public/`) |
| Hosting (live) | Frontend: GitHub Pages · Backend: Render free tier (`tripshare-india-api`) · DB: MongoDB Atlas |

## Features

- **123 destinations** — searchable/filterable catalogue with detail
  pages (best season, budget per day, highlights, local WebP photos;
  image credits in [`docs/destination-image-credits.md`](docs/destination-image-credits.md))
- **Travel Buddy matcher** — match with travellers by destination and
  dates, send/accept connect requests, invite buddies to your trips
- **Trips** — create/join/leave trips, my-trips dashboard
- **AI Trip Planner + chat** — day-wise itinerary, budget split,
  packing list. Live GPT/Gemini with an API key; smart offline
  planner (knowledge map of major Indian destinations) without one
- **Stays & experiences** — browse and book through a multi-step
  booking wizard
- **Payments** — Razorpay checkout with server-side signature
  verification; demo mode (no real money) when keys are absent
- **Expense manager** — group expenses with per-person splits
- **Community** — travel stories with likes/comments, notifications,
  persistent 1:1 messaging between connected buddies with realtime
  Socket.io push (typing/read receipts, polling fallback), saved items
- **Accounts** — signup/login, profile editing, forgot/reset
  password via emailed token (never returned in the API response)
- **Admin dashboard** — platform stats/analytics, users/customers,
  bookings, payments, trips and messages (admin role only)

## Screenshots

| Home | Destinations (123) |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Destinations](docs/screenshots/destinations.png) |
| **AI Trip Planner** | **Admin dashboard** |
| ![AI Trip Planner](docs/screenshots/ai-planner.png) | ![Admin dashboard](docs/screenshots/admin.png) |
| **Explore (any Indian city)** | **Stays / Hotels** |
| ![Explore](docs/screenshots/explore.png) | ![Stays](docs/screenshots/stays.png) |
| **Travel Buddy matching** | |
| ![Buddy](docs/screenshots/buddy.png) | |

## Project structure

```
tripshare-india/
  client/                  React + Vite frontend
    index.html
    vite.config.js         dev proxy: /api and /uploads -> :5000
    vercel.json            optional Vercel frontend (proxy + SPA fallback)
    netlify.toml           optional Netlify frontend (proxy + SPA fallback)
    .env.production        VITE_API_URL -> live Render backend (GitHub Pages build)
    public/                hero.webp + 123 destination WebP photos
    src/
      App.jsx              hash routing (shareable links) + modals
      animations.js        GSAP + Lenis motion (lazy-loaded)
      components/          Navbar, Footer, cards, modals, ThreeHeroGlobe
      pages/               Home, Destinations, TravelBuddy, AITripPlanner,
                           Stays, Explore, Community, AdminDashboard, ...
      services/api.js      API client (VITE_API_URL / runtime config, demo fallback)
      data/                123-destination dataset + fallback data
  server/                  Node + Express backend
    server.js              entry: DB connect, auto-seed, Socket.io, listen
    app.js                 Express app (API routes, serves client/dist if present)
    realtime/socket.js     Socket.io realtime chat (JWT-authenticated)
    .env.example           every env var, documented (copy to .env)
    config/                db.js (Mongo), upload.js (Multer)
    models/                User, Trip, Destination, Stay, Event, Booking,
                           Payment, BuddyRequest, Message, TravelStory, ...
    routes/  controllers/  auth, trips, buddies, destinations, bookings,
                           payments, ai, admin, messages, stories, ...
    middleware/            auth (JWT), admin guard
    seed/                  seed.js, autoSeed.js (seeds an empty DB on startup),
                           createAdmin.js, destinationsList.js, seedTrips/Stays/...
    utils/                 mailer.js (SMTP), credentials.js (admin/demo passwords)
  render.yaml              Render Blueprint (one-service deploy)
  docs/
    DEPLOYMENT.md          production checklist (Atlas, Render, Razorpay, SMTP...)
    destination-image-credits.md
  README.md
```

## Local setup

Prerequisites: Node.js 20+, and MongoDB — either local
(`mongodb://127.0.0.1:27017/tripshare_india`) or a free
[MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster.

### 1. Backend

```bash
cd server
npm install
cp .env.example .env   # then fill in values (see env table below)
npm run dev            # nodemon; or: npm start
# An empty DB is auto-seeded on startup (123 destinations, 5 trips,
# 8 stays, 6 experiences, demo users, admin). `npm run seed` forces a
# manual re-seed instead — see the warning below.
```

API runs at `http://localhost:5000` — check
`http://localhost:5000/api/health`.

> ⚠️ `npm run seed` **clears and re-seeds** the collections it
> manages. Use it on a fresh/dev database, not on data you care about.

### 2. Frontend

```bash
cd client
npm install
npm run dev            # Vite at http://localhost:5173
```

The Vite dev server proxies `/api` and `/uploads` to the backend on
port 5000, so no CORS or API-URL config is needed locally. For a
production build: `npm run build` (output `client/dist`, which the
Express server serves automatically when present).

### 3. Admin account

There is **no default/hardcoded admin password**.

- Set `ADMIN_EMAIL` + a strong `ADMIN_PASSWORD` (12+ chars) in
  `server/.env`, then `npm run seed` or `npm run create-admin`.
- Local dev only: if `ADMIN_PASSWORD` is blank, a strong random
  password is generated, printed once, and saved to the gitignored
  `server/.admin-credentials.local.txt`. In production
  (`NODE_ENV=production`) `ADMIN_PASSWORD` must be set, and demo
  seed users get random discarded passwords so demo logins are off.
- `npm run create-admin` also promotes an existing user to admin and
  rotates their password — that's how you reset a forgotten/weak one.

Log in with the admin account on the site to open the Admin Dashboard.

## Environment variables

Server vars live in `server/.env` locally (template:
`server/.env.example`) and in the Render dashboard in production.
**Never commit a real `.env` or any secret value.**

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No (5000) | API port; injected by Render in production |
| `NODE_ENV` | Prod: `production` | Enables production safeguards (e.g. admin password required) |
| `MONGO_URI` | **Yes** | MongoDB connection string (local or Atlas). `MONGO_URL` also accepted |
| `JWT_SECRET` | **Yes** | JWT signing secret — long random string |
| `JWT_EXPIRES_IN` | No (`7d`) | Token lifetime |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_PHONE` / `ADMIN_CITY` | For seed/admin | Admin account created by seed / create-admin |
| `CORS_ORIGINS` | Yes (split deploy) | Comma-separated **exact** frontend origins allowed cross-origin, e.g. `https://rahulkumar-devhub.github.io`. No wildcard: legacy `CLIENT_ORIGIN=*` is ignored (a specific `CLIENT_ORIGIN` value is still honoured as a fallback). Blank = defaults: localhost (any port) + `https://rahulkumar-devhub.github.io` |
| `APP_URL` | Yes | Public frontend URL used in password-reset email links |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | For reset email | SMTP settings; Gmail needs an App Password (see DEPLOYMENT.md). Blank = reset emails disabled |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` | For real payments | Keys blank = demo payment mode (current live state). Webhook secret verifies `POST /api/payments/webhook` |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Optional | Live GPT planner (model default `gpt-4o-mini`) |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Optional | Gemini planner if no OpenAI key (model default `gemini-1.5-flash`) |

The client reads one build-time env var, `VITE_API_URL` (backend
origin, e.g. `https://tripshare-india-api.onrender.com`; a trailing
`/api` is also accepted). The GitHub Pages production build gets it
from `client/.env.production`. When it is unset the client calls the
relative `/api` path (Vite dev proxy locally, same-origin when the
Express server serves `client/dist`). Runtime overrides
(`window.__TRIPSHARE_API_URL__`, `localStorage` `ts_api_url`) are
checked first — see `client/src/services/api.js`.

## Payments: demo vs. real

- **No Razorpay keys** → demo mode: checkout is labelled demo,
  orders get `demo_...` ids, payments are marked `demo` (never
  `paid`), bookings are not marked paid, and no money moves.
- **Keys set** (`rzp_test_...` first, live keys after Razorpay KYC)
  → real Razorpay orders; the amount is computed server-side from
  the booking record, and a booking is marked paid only after the
  server verifies the Razorpay signature (HMAC SHA256) on
  `POST /api/payments/verify`.
- The Razorpay **webhook is implemented**: `POST /api/payments/webhook`
  verifies the HMAC signature over the raw body with
  `RAZORPAY_WEBHOOK_SECRET` and confirms bookings idempotently even if
  the user closes the tab after paying. It only becomes active once
  Razorpay keys + the webhook secret are configured (currently absent,
  so live payments stay in demo mode) — see `docs/DEPLOYMENT.md`
  Section 8.

## API overview

Base: `/api` · Protected routes need `Authorization: Bearer <jwt>`.

| Group | Examples |
|---|---|
| Auth | `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`, `POST /auth/forgot-password`, `POST /auth/reset-password` |
| Destinations | `GET /destinations`, `GET /destinations/:slug` |
| Trips | `GET/POST /trips`, `POST /trips/:id/join`, `GET /trips/my` |
| Buddies | `POST /buddies/match`, `POST /buddies/connect`, `GET /buddies/requests`, `GET /buddies/connected` |
| Stays / Experiences | `GET /stays`, `GET /events` |
| Bookings | `POST /bookings`, `GET /bookings/my`, `PUT /bookings/:id/cancel` |
| Payments | `GET /payments/config`, `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/demo-confirm`, `POST /payments/webhook` (Razorpay-signed) |
| AI | `POST /ai/plan`, `POST /ai/chat` (rate-limited) |
| Expenses | `POST /expenses`, `GET /expenses/my`, `GET /expenses/trip/:tripId` |
| Messages / Stories / Notifications | `/messages/*`, `/stories/*`, `/notifications/*` |
| Users | `PUT /users/profile`, `GET/POST /users/saved` |
| Admin (admin role) | `GET /admin/stats`, `/admin/customers`, `/admin/bookings`, `/admin/payments`, `/admin/trips` |
| Health | `GET /api/health` |

## Deployment

**Current live setup:** frontend on GitHub Pages
(https://rahulkumar-devhub.github.io/tripshare-india/, built with
`VITE_API_URL` from `client/.env.production`) → backend on Render
free tier (https://tripshare-india-api.onrender.com, health check
`/api/health`, sleeps when idle — ~50s wake with an in-app banner) →
MongoDB Atlas, auto-seeded on first startup.

> ⚠️ `render.yaml` still names its Blueprint service
> `tripshare-india`, but the live Render service is
> `tripshare-india-api`. Applying the Blueprint as-is would create a
> differently-named service with a different URL — rename the service
> in `render.yaml` (or in the Render dashboard) and update
> `VITE_API_URL`, `CORS_ORIGINS`, `APP_URL` and the Razorpay webhook
> URL to match before relying on it.

See **[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)** for the full
checklist: GitHub push, MongoDB Atlas, Render Blueprint
(`render.yaml`, health check `/api/health`), auto-seeding and admin
creation, SMTP Gmail App Password, Razorpay test→live keys + webhook,
AI keys, `CORS_ORIGINS`/`APP_URL`, and the optional Vercel/Netlify
split frontend (`client/vercel.json`, `client/netlify.toml`).

## Notes & honest limitations

- JWT is kept in browser `localStorage` to stay logged in across
  refreshes; all real data lives in MongoDB.
- Uploaded images are stored on the server filesystem
  (`server/uploads/`) — ephemeral on Render's free tier.
- Seed data (demo users, trips, stories, stays, experiences) is
  sample content for development/demo, not real listings; the live
  database was auto-seeded with it (123 destinations, 5 trips,
  8 stays, 6 experiences).
- Live payments are demo mode (no Razorpay keys), the live AI
  planner is the offline planner (no GPT/Gemini key), and
  password-reset email needs SMTP with a Gmail App Password
  configured on the server.
- The live backend is on Render's free tier: it sleeps when idle
  (~50s wake, shown with a "server waking up" banner).
- Forgot-password tokens are only ever emailed, never returned by
  the API or logged.

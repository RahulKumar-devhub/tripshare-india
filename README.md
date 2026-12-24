# TripShare India

A full-stack travel platform for India: discover **123 destinations**
(Kashmir to Kanyakumari), find travel buddies heading the same way,
plan trips with an AI planner, book stays and experiences, split
group expenses, and share travel stories — with a full admin
dashboard behind it.

![TripShare India architecture and features](docs/architecture.png)

> ## 🌐 Live demo: https://rahulkumar-devhub.github.io/tripshare-india/
>
> Open the link — no setup needed. The frontend is live on GitHub
> Pages with showcase data; the full backend (auth, bookings, payments)
> runs with the setup below, and [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)
> is the checklist to deploy it on Render + MongoDB Atlas.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, GSAP + Lenis (scroll/reveal motion), Three.js (hero globe), Lucide icons |
| Backend | Node.js + Express REST API |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcrypt password hashing |
| Payments | Razorpay (real mode with keys, clearly-labelled demo mode without) |
| AI planner | OpenAI or Gemini when a key is configured; built-in offline planner otherwise |
| Email | Nodemailer + SMTP (password-reset emails) |
| Uploads | Multer (admin/event images, served from `/uploads`) |

## Features

- **123 destinations** — searchable/filterable catalogue with detail
  pages (best season, budget per day, highlights, local photos;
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
  persistent 1:1 messaging between connected buddies, saved items
- **Accounts** — signup/login, profile editing, forgot/reset
  password via emailed token (never returned in the API response)
- **Admin dashboard** — platform stats/analytics, users/customers,
  bookings, payments, trips and messages (admin role only)

## Screenshots

<!-- TODO: add real screenshots before sharing publicly.
     Suggested shots (save under docs/screenshots/ and uncomment):
     1. Home hero + search            docs/screenshots/home.png
     2. Destinations grid (123)       docs/screenshots/destinations.png
     3. Destination detail            docs/screenshots/destination-detail.png
     4. Travel Buddy matcher          docs/screenshots/buddies.png
     5. AI Trip Planner result        docs/screenshots/ai-planner.png
     6. Booking wizard / payment      docs/screenshots/booking.png
     7. Admin dashboard               docs/screenshots/admin.png
-->
_Screenshots coming soon — see the TODO list in this section of the
README source for the shots to capture._

## Project structure

```
tripshare-india/
  client/                  React + Vite frontend
    index.html
    vite.config.js         dev proxy: /api and /uploads -> :5000
    vercel.json            optional Vercel frontend (proxy + SPA fallback)
    netlify.toml           optional Netlify frontend (proxy + SPA fallback)
    public/                hero image + 123 destination photos
    src/
      App.jsx              view routing (state-based) + modals
      animations.js        GSAP + Lenis motion (lazy-loaded)
      components/          Navbar, Footer, cards, modals, ThreeHeroGlobe
      pages/               Home, Destinations, TravelBuddy, AITripPlanner,
                           Stays, Explore, Community, AdminDashboard, ...
      services/api.js      API client (relative /api base)
      data/                123-destination dataset + fallback data
  server/                  Node + Express backend
    server.js              API routes + serves client/dist in production
    .env.example           every env var, documented (copy to .env)
    config/                db.js (Mongo), upload.js (Multer)
    models/                User, Trip, Destination, Stay, Event, Booking,
                           Payment, BuddyRequest, Message, TravelStory, ...
    routes/  controllers/  auth, trips, buddies, destinations, bookings,
                           payments, ai, admin, messages, stories, ...
    middleware/            auth (JWT), admin guard
    seed/                  seed.js, createAdmin.js, destinationsList.js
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
npm run seed           # seed destinations, stays, trips, demo users, admin
npm run dev            # nodemon; or: npm start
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
| `CLIENT_ORIGIN` | Yes | CORS origin: `*` same-origin, or exact frontend origin in split deploy |
| `APP_URL` | Yes | Public frontend URL used in password-reset email links |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | For reset email | SMTP settings; Gmail needs an App Password (see DEPLOYMENT.md). Blank = reset emails disabled |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | For real payments | Both blank = demo payment mode |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Optional | Live GPT planner (model default `gpt-4o-mini`) |
| `GEMINI_API_KEY` / `GEMINI_MODEL` | Optional | Gemini planner if no OpenAI key (model default `gemini-1.5-flash`) |

The client reads no env vars: it calls the relative `/api` path
(dev proxy locally, same-origin or host rewrites in production).

## Payments: demo vs. real

- **No Razorpay keys** → demo mode: checkout is labelled demo,
  orders get `demo_...` ids, payments are marked `demo` (never
  `paid`), bookings are not marked paid, and no money moves.
- **Keys set** (`rzp_test_...` first, live keys after Razorpay KYC)
  → real Razorpay orders; the amount is computed server-side from
  the booking record, and a booking is marked paid only after the
  server verifies the Razorpay signature (HMAC SHA256) on
  `POST /api/payments/verify`.
- There is **no Razorpay webhook endpoint yet** — see
  `docs/DEPLOYMENT.md` Section 8 for the implication and the plan.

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
| Payments | `GET /payments/config`, `POST /payments/create-order`, `POST /payments/verify`, `POST /payments/demo-confirm` |
| AI | `POST /ai/plan`, `POST /ai/chat` (rate-limited) |
| Expenses | `POST /expenses`, `GET /expenses/my`, `GET /expenses/trip/:tripId` |
| Messages / Stories / Notifications | `/messages/*`, `/stories/*`, `/notifications/*` |
| Users | `PUT /users/profile`, `GET/POST /users/saved` |
| Admin (admin role) | `GET /admin/stats`, `/admin/customers`, `/admin/bookings`, `/admin/payments`, `/admin/trips` |
| Health | `GET /api/health` |

## Deployment

See **[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)** for the full
checklist: GitHub push, MongoDB Atlas, Render Blueprint
(`render.yaml`, health check `/api/health`), production seeding and
admin creation, SMTP Gmail App Password, Razorpay test→live keys,
AI keys, CORS/`APP_URL`, and the optional Vercel/Netlify split
frontend (`client/vercel.json`, `client/netlify.toml`).

## Notes & honest limitations

- JWT is kept in browser `localStorage` to stay logged in across
  refreshes; all real data lives in MongoDB.
- Uploaded images are stored on the server filesystem
  (`server/uploads/`) — ephemeral on Render's free tier.
- Seed data (demo users, trips, stories, stays) is sample content
  for development/demo, not real listings.
- Forgot-password tokens are only ever emailed, never returned by
  the API or logged.

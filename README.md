# BookMe: appointment booking SaaS

A full-stack scheduling platform. Providers publish a branded booking page, customers pick a slot,
verify their email with an OTP, optionally pay through Stripe, and the booking lands on the provider's
Google Calendar. Providers track earnings in a wallet and withdraw; an admin processes payouts.

**Stack:** React 19 · Vite 8 · Tailwind CSS 4 · React Router 7 · Node.js · Express 5 · MongoDB (Mongoose) · JWT · Stripe Checkout · Google Calendar API · Brevo email

## Features

| Area | What it does |
|---|---|
| Public booking page `/book/:slug` | Branded theme + accent colour, service picker, month calendar, live slots, email OTP verification, avatar, notes, Stripe checkout |
| Smart slots | Generated from weekly hours + service duration; past times, overlaps and unpaid-checkout holds (30 min) handled server-side; the server re-validates the chosen slot |
| Provider dashboard `/app` | KPI cards, bookings chart (7d/30d/12m), upcoming list, share link (WhatsApp/email), setup checklist |
| Bookings | Search, status tabs, confirm, reschedule, cancel/restore, customer notified by email, calendar link |
| Services & availability | CRUD with icons, active toggle, multi-window weekly hours, copy to weekdays |
| Payments | 10% platform fee split, wallet ledger, payout details (only last 4 digits stored), withdrawals |
| Admin `/admin` | Platform revenue, provider list, approve / mark paid / reject withdrawals (rejects refund the wallet) |
| Security | bcrypt, JWT, Helmet, CORS allow-list, rate limits (auth + OTP), hashed + expiring + attempt-limited OTPs, Stripe webhook signature check |

## Project layout

```
bookme/
├── backend/            Express API
│   ├── server.js       app entry
│   ├── config/         DB connection
│   ├── middleware/     auth, adminAuth, rate limiters
│   ├── models/         User, Service, Availability, Booking, WalletTransaction, Withdrawal, EmailOtp
│   ├── controllers/    auth, service, availability, booking, payment, public, admin
│   ├── routes/         one file per controller
│   ├── utils/          slots, otp, stripe, wallet, Google Calendar, Brevo emails...
│   └── scripts/seed.js demo data
└── frontend/           React SPA
    └── src/
        ├── api/        axios client + endpoint modules
        ├── components/ UI kit, layouts, route guards
        ├── context/    Auth + Toast providers
        ├── pages/      landing, auth, dashboard, bookings, services, availability, payments, profile, public booking, legal
        └── admin/      admin login + dashboard
```

## Run locally

Prerequisites: **Node 20+** and **MongoDB** (local install, Docker, or a free [Atlas](https://www.mongodb.com/atlas) cluster).

```bash
# 1. Backend
cd backend
cp .env.example .env          # then edit: MONGO_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm install
npm run dev                   # http://localhost:5000  (health: /api/health)

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                   # http://localhost:5173
```

Optional demo data (login `demo@bookme.test` / `Demo@12345`, page `/book/lumen-wellness`):

```bash
cd backend && npm run seed
```

Quick MongoDB via Docker: `docker run -d -p 27017:27017 --name mongo mongo:7`

### Works with zero third-party setup
Email, Stripe and Google are all **optional**. Without Brevo, OTP codes are printed in the server log and shown in
the UI ("demo mode") outside production. Free services work end-to-end. Paid services need Stripe.

| Feature | Env vars | Notes |
|---|---|---|
| Emails (OTP + booking notices) | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Free tier at brevo.com; verify the sender address |
| Payments | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Use test keys. Local webhook: `stripe listen --forward-to localhost:5000/api/public/stripe/webhook` |
| Google Calendar | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google Cloud Console → OAuth client (Web). Enable *Google Calendar API*. Redirect URI = `<API>/api/auth/google/callback` |

## Deploy (free-tier friendly)

**1. Database: MongoDB Atlas.** Create a free M0 cluster, add a database user, allow network access `0.0.0.0/0`,
copy the connection string into `MONGO_URI` (append `/bookme`).

**2. Backend: Render** (or Railway / Fly.io). New → Web Service → connect the repo.
- Root directory `backend` · Build `npm install` · Start `npm start`
- Env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` (long random), `CLIENT_URL` (your frontend URL, no trailing slash), `ADMIN_EMAIL`, `ADMIN_PASSWORD`, plus any optional ones above.
- For a portfolio demo without email set `EXPOSE_DEV_OTP=true` so recruiters can still sign up and book. Remove it once Brevo is configured.
- `render.yaml` in the repo root does this as a Blueprint.
- Free Render services sleep when idle (first request takes ~30s). Mention it in your portfolio or use a paid instance.

**3. Frontend: Vercel** (or Netlify). Import the repo.
- Root directory `frontend` · Framework Vite · Build `npm run build` · Output `dist`
- Env var: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
- SPA fallbacks are already included (`vercel.json`, `public/_redirects`).

**4. Wire it together.** Set the backend's `CLIENT_URL` to the final Vercel URL (comma-separate multiple origins).
Redeploy the backend. In Stripe add a webhook endpoint `https://<api>/api/public/stripe/webhook` for the
`checkout.session.completed` event and copy its signing secret to `STRIPE_WEBHOOK_SECRET`.
For Google, update `GOOGLE_REDIRECT_URI` and the OAuth client's authorised redirect URI to the live API URL.

## API summary

```
POST /api/auth/register/otp | /register | /login      GET /api/auth/me      PUT /api/auth/profile
GET  /api/auth/google/url   POST /api/auth/google/disconnect
CRUD /api/services          GET|PUT /api/availability
GET  /api/bookings          PATCH /api/bookings/:id (status)   PATCH /api/bookings/:id/reschedule
GET  /api/payments/overview PUT /api/payments/payout-details   POST /api/payments/withdrawals
GET  /api/public/:slug  /:slug/slots   POST /:slug/otp  /:slug/otp/verify  /:slug/bookings
GET  /api/public/bookings/status       POST /api/public/bookings/cancel-payment
POST /api/admin/login   GET /api/admin/dashboard   PATCH /api/admin/withdrawals/:id
```

## Notes & ideas for next steps
- Refunds for cancelled paid bookings are manual via the Stripe dashboard (flagged in the UI).
- Withdrawals are approved manually by the admin; wire in Stripe Connect / RazorpayX payouts to automate.
- Add automated tests (Vitest + Supertest) and reminders via a cron job.

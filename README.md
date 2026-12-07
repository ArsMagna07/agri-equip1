# 🚜 AgriEquip Hub

Hyper-local **Buy/Rent marketplace for farm equipment** (Marathi / Hindi / English) – the working MVP of the
AgriEquip Hub entrepreneurship pitch. Connects smallholder farmers with verified equipment owners and dealers.

Built with Express, Mongoose, and MongoDB. Needs Node.js ≥ 22.13 and a reachable MongoDB database.

## Quick start
```bash
npm install
cp .env.example .env        # set MONGODB_URI to a reachable MongoDB database
npm run dev                 # http://localhost:3000 (or the PORT set in .env)
npm test
```
The page can load while MongoDB is offline, but marketplace and account APIs stay unavailable until the database connects. If your `.env` is outside the project, copy it into this folder so the app can load it.
Demo logins (password `demo123`; admin `admin123`): farmer **9000000010**, pending farmer **9000000011**,
owners **9000000001 / 2 / 3**, admin **9000000000**.

## Deck → feature map
| Pitch-deck slide | Where it lives |
|---|---|
| Problem / Solution: find modern machinery locally | Search & filters (district, category, basic/advanced, rent/buy, price, rating) – `routes/equipment.js` |
| Compare basic vs advanced machines | `#/compare` (2–3 machines side by side) |
| Marathi / Hindi interface | `public/js/i18n.js` (default Marathi, switcher in header) |
| Operational flow: booking → upfront collection → delivery/pickup → return | State machine `requested → confirmed → paid → in_use → completed` – `routes/bookings.js` |
| Rental agreements, late fees, deposit | Late fee = days late × daily rent × 1.5 (`LATE_FEE_MULTIPLIER`) + damage charge, settled against the deposit |
| Joint condition inspection | Mandatory handover notes + return notes |
| Cold start: verified local partners (FPOs / CHCs / dealers); no guaranteed payout | Admin → Verified partners (`/api/admin/fleet-partners`) |
| Cold start: partner with FPOs (500+ farmers each) | FPO table, farmer picks FPO at sign-up, `GET /api/fpos` |
| Risk: verify identity (Aadhaar / Voter ID) | Sign-up stores only last 4 digits; admin approval queue; unverified users can't list or book |
| Risk: security deposits | Collected before handover, refunded on return |
| Risk: GPS + geofencing | `POST /api/tracking/:id/ping` with per-machine device key → geofence alerts for admin |
| Risk: permanent IDs | `serial_no` (engraved ID) per machine |
| Unit economics: ₹250 fee, ₹85 variable cost, 66% margin | `PLATFORM_FEE`, `VARIABLE_COST` env; admin dashboard computes revenue, contribution and margin live |
| Milestone: onboard first 10 owners | Progress bar on admin dashboard |

## Structure
```
agriequip-hub/
├─ server/
│  ├─ index.js          entry point (creates admin, listens)
│  ├─ app.js            HTTP server, routing, JSON, static files, security headers
│  ├─ schema.sql        SQLite schema
│  ├─ seed.js           demo data
│  ├─ lib/core.js       config, DB, auth (scrypt + signed tokens), router, pricing, geo
│  └─ routes/           auth.js · equipment.js · bookings.js · admin.js (admin + GPS)
├─ public/              single-page app (vanilla JS, no build step)
│  ├─ index.html · css/styles.css
│  └─ js/app.js · js/i18n.js
├─ tests/api.test.js
├─ docs/ARCHITECTURE.md
└─ Dockerfile
```

## Key API endpoints
`POST /api/auth/register|login` · `GET /api/equipment?district=&category=&tech=&mode=&q=&sort=` ·
`GET /api/equipment/compare?ids=1,2,3` · `GET /api/quote?equipment_id=&start=&end=` ·
`POST /api/bookings` and `/:id/confirm|reject|cancel|pay|handover|return|review` ·
`POST /api/tracking/:id/ping` (header `x-device-key`) · `GET /api/admin/stats|users|alerts`

## Before real users (important)
1. **Payments are simulated** (`/pay`). Integrate Razorpay/UPI order + webhook verification in `routes/bookings.js`.
2. **Real ID verification**: admins approve manually today; consider DigiLocker / an e-KYC provider.
3. **OTP + SMS/WhatsApp** for phone verification and booking notifications.
4. Set a strong `JWT_SECRET`, change admin credentials, serve over HTTPS (Caddy/Nginx), back up `data/agriequip.db`.
5. Add rental-agreement text and acceptance at booking, plus a dispute workflow.

## Roadmap ideas
Map view of GPS pings (Leaflet) · owner payout ledger · seasonal pricing · operator hire · image uploads ·
PWA/offline mode for weak rural networks · Marathi voice search · PostgreSQL when traffic grows.

## Deploy
Any VM or Railway/Render/Fly with Node 22: `npm start`, persist the `data/` folder. A `Dockerfile` is included.

## Running (Atlas + automatic local fallback)

```
copy .env.example .env      # then paste your Atlas URI
npm install
npm run check-db            # diagnoses Atlas: DNS -> TCP -> login, prints the fix
npm start                   # Atlas if reachable, else local SQLite so the app still runs
```
`BACKEND=atlas npm start` forces Atlas, `npm run start:local` forces SQLite.
Atlas "SSL alert 80 / tlsv1 alert internal error" = your IP is not in Atlas -> Network Access.

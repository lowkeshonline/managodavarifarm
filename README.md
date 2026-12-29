# Mana Godavari Farm — Egg Ordering Website

A mobile-first ordering website for **Mana Godavari Farm** (Godavari Delta, Andhra Pradesh).
Customers browse farm-fresh country egg packs, place an order without creating an account,
pin their delivery location on a map, and pay via **UPI / PhonePe**. The farm team verifies
every payment and manages orders from a separate, authenticated admin panel.

Built with **Next.js (App Router) + TypeScript + Supabase**, designed to run on the **Vercel
free tier**. No payment gateway is used.

---

## What's included

| Area | Details |
| --- | --- |
| Storefront | Home, Our Eggs, Cart, Checkout (no login), Payment, Order Confirmation, Contact & Support |
| Checkout | Name, 10-digit Indian mobile number validation, nearest delivery hub selection before the map, delivery address with map pin (Google Maps current location / search / tap / drag, or keyless OpenStreetMap fallback), server-side road-distance check when the customer confirms the pin against the selected hub — green **Delivery Available**, red **Currently Outside Our Delivery Area** with a bulk-order WhatsApp contact option, or a fail-closed temporary error — detected address preview, delivery note; checkout stays disabled until a confirmed pin is inside the selected hub's radius |
| Payment | Mobile → PhonePe / UPI deep links with the exact amount. Desktop → dynamically generated UPI QR (to the farm's UPI ID and exact amount). Customer submits the UPI / UTR reference; payment is **never** marked paid automatically |
| Order tracking | Check order status at `/track` using the Order ID (`MGF-YYMMDD-XXXX`) — no login needed — or open the private order page; shows status progress (Pending → Confirmed → Preparing → Out for Delivery → Delivered, plus Cancelled), payment status separately, and the admin-assigned estimated delivery date (or a relevant pending message until it is assigned) |
| Admin panel | `/admin` — secure email/password sign-in, Dashboard, Orders, Payments, Support, Products, Settings. Separate from customers |
| Catalog & settings | Manage products, prices, pack sizes, availability, delivery areas / fee / estimate, configurable delivery hubs with coordinates, radius and an active toggle (add or remove hubs), business info, UPI ID and payee name, announcement bar, ordering pause |
| New-order alerts | Instant notification to the farm owner when an order is placed — WhatsApp via the free CallMeBot API (tried first) with a free Telegram bot fallback |
| Security | Zod validation on every input, server-side re-pricing and delivery re-validation from the database, parameterised queries through the Supabase client, RLS deny-all on all tables (all access is server-side), HttpOnly cookies, rate-limited delivery-check / order / UTR / support / admin login endpoints, atomic monthly Google Routes budget, security headers |

### Default catalog (seeded)

| Pack | Price |
| --- | --- |
| Regular Eggs — 6 pcs | ₹60 |
| Regular Eggs — 12 pcs | ₹110 |
| Farm Pack — 30 pcs | ₹260 |

> Seed settings include the farm's contact number (`+91 89855 54242`), Instagram page,
> delivery areas and UPI ID (`managodavarifarm@upi`). Review them in **Admin → Settings**
> before accepting real orders.

---

## Quick start (local demo mode — no Supabase needed)

Demo mode stores everything in a local JSON file (`.data/demo-db.json`, created on first write and
seeded automatically, git-ignored). A `.env.local` with demo settings is already
present in this workspace; if you are starting from a clone, create one:

```bash
npm install
cp .env.example .env.local
```

Then set these values in `.env.local`:

```dotenv
DEMO_MODE=true
ADMIN_EMAIL=admin@managodavarifarm.in
ADMIN_PASSWORD=ManaGodavari@2026
ADMIN_SESSION_SECRET=replace-with-a-long-random-string-at-least-16-chars
```

```bash
npm run dev
```

- Storefront: <http://localhost:3000>
- Admin panel: <http://localhost:3000/admin> (redirects to `/admin/login`)

Delivery availability calls the server-side `/api/delivery/check` route. Set `GOOGLE_ROUTES_API_KEY` in `.env.local` to exercise successful checks; without it (or if Google fails) the UI deliberately fails closed with a temporary availability error. The local demo store handles caching and the monthly budget in the same JSON file.

**Demo admin credentials (local demo mode only):**

```text
Email:    admin@managodavarifarm.in
Password: ManaGodavari@2026
```

These come from `.env.local` and are not shown anywhere in the website UI. Change them for
your own machine. **Never enable `DEMO_MODE` on a public deployment** — it has no database
and stores orders in a local file.

In demo mode the payment page shows a clear notice that no real money should be sent. Any
8–24 character alphanumeric reference can be submitted to exercise the verification flow in
the admin panel.

Useful scripts:

```bash
npm run dev         # start the dev server
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # production build
npm run start       # serve the production build
```

---

## Production setup (Supabase + Vercel)

### 1. Create the Supabase project and database schema

1. Create a project at <https://supabase.com>.
2. Open **SQL Editor** and run the whole contents of
   [`supabase/migrations/0001_initial.sql`](supabase/migrations/0001_initial.sql), then
   [`supabase/migrations/0002_delivery_checks.sql`](supabase/migrations/0002_delivery_checks.sql),
   then
   [`supabase/migrations/0003_order_hub_and_estimated_delivery.sql`](supabase/migrations/0003_order_hub_and_estimated_delivery.sql),
   then
   [`supabase/migrations/0004_service_role_grants.sql`](supabase/migrations/0004_service_role_grants.sql), then
   [0005_order_drafts_and_storefront.sql](supabase/migrations/0005_order_drafts_and_storefront.sql), then
   [0006_payment_consistency.sql](supabase/migrations/0006_payment_consistency.sql)
   (or link the project and run `supabase db push`).
   - `0001_initial.sql` creates enums `order_status`, `payment_status`, `support_status`;
     tables `products`, `settings`, `orders`, `order_items`, `payments`, `support_queries`,
     `admin_users`; indexes and triggers; seed products, default delivery hubs and settings.
   - `0002_delivery_checks.sql` creates `delivery_checks` (24-hour result cache) and
     `delivery_routes_usage` (monthly Google Routes counter), plus the security-definer
     `consume_delivery_routes_budget(month, limit)` function used to reserve each external
     request atomically.
   - `0003_order_hub_and_estimated_delivery.sql` adds nullable `hub_id`, `hub_name`
     and `estimated_delivery_date` columns to `orders`.
   - `0004_service_role_grants.sql` grants the server-only `service_role` DML access to
     the application tables; `anon` / `authenticated` remain deny-all.
   - `0005` adds checkout drafts. `0006` prevents number reuse and records payment references atomically.
   - RLS is enabled on every table and all privileges are revoked from `anon` /
     `authenticated` with no policies — deny-all for browser clients; all reads/writes
     happen on the server with the secret key.
   - All migrations are safe to re-run (idempotent guards).
3. In **Project Settings → API**, copy the project URL, the publishable (anon) key and the
   secret / `service_role` key.

### 2. Environment variables

Fill these in `.env.local` locally and in **Vercel → Project → Settings → Environment
Variables** for deployment:

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Publishable / anon key. Used only for admin auth cookies |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Secret / `service_role` key. **Server only** — never prefix with `NEXT_PUBLIC_`, never commit |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | No | Browser key for the Google Maps JS picker (Maps JavaScript API + Geocoding API). If empty, the keyless OpenStreetMap/Leaflet picker is used |
| `GOOGLE_ROUTES_API_KEY` | Yes (for delivery checks) | **Server only.** Google Routes API key used by `/api/delivery/check` and order creation. If missing/invalid or Google fails, delivery checks fail closed. Restrict the key to **Routes API** only |
| `GOOGLE_ROUTES_MONTHLY_BUDGET` | No | Monthly Google Routes request cap. Default `50000`, clamped to `1..69000`; the counter is stored in Supabase (`delivery_routes_usage`) and fails closed when exhausted |
| `DEMO_MODE` | No | Leave unset in production. `true` runs the local JSON demo store |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Demo only | Used only when `DEMO_MODE=true` |
| `NOTIFY_WHATSAPP_PHONE` | No | Farm owner's WhatsApp number in international format (with `+`) |
| `NOTIFY_WHATSAPP_API_KEY` | No | Free CallMeBot API key for that number |
| `NOTIFY_TELEGRAM_BOT_TOKEN` | No | Token from `@BotFather` (fallback when WhatsApp isn't configured or fails) |
| `NOTIFY_TELEGRAM_CHAT_ID` | No | Chat ID to receive order alerts |

When `DEMO_MODE` is not `true`, the Supabase store is used and all three Supabase variables
are required; the app fails fast with a clear error otherwise.

Use **two separate Google Cloud API keys** with billing enabled and the APIs below enabled:
a browser key for `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (restricted by HTTP referrer to your
domains and to **Maps JavaScript API** + **Geocoding API**) and a server key for
`GOOGLE_ROUTES_API_KEY` (restricted to **Routes API** only; set it in Vercel environment
variables, never `NEXT_PUBLIC_`). The app caps **Routes API** calls atomically at
`GOOGLE_ROUTES_MONTHLY_BUDGET` (default 50,000; maximum 69,000 per UTC month). To keep total
Google Maps-family usage under 70,000 requests/month, also set a Google Cloud quota of
20,000/day or lower (or a monthly budget alert) for Maps JavaScript API + Geocoding API;
the Routes budget leaves that headroom and never exceeds 69,000 Routes requests by itself.

#### Free new-order alerts

When a customer submits their payment UTR via `/api/orders/[id]/payment-reference`, a
best-effort alert is sent after the response. WhatsApp is tried first when configured; if it
fails or isn't set up, Telegram is used. Notification failures are logged and never block or
fail the customer's order.

- **WhatsApp (CallMeBot, free):** save the CallMeBot number shown at
  <https://www.callmebot.com/blog/free-api-whatsapp-messages/> and send it the message
  `I allow callmebot to send me messages`; it replies with an API key. Set
  `NOTIFY_WHATSAPP_PHONE` and `NOTIFY_WHATSAPP_API_KEY`.
- **Telegram (free):** create a bot with `@BotFather`, send your bot a message (or add it to
  the group that should receive alerts), then set `NOTIFY_TELEGRAM_BOT_TOKEN` and
  `NOTIFY_TELEGRAM_CHAT_ID`.

### 3. Create the admin user

Admin accounts are **not** public sign-ups. They are Supabase Auth users listed in
`admin_users`:

```bash
# uses the Supabase values from .env.local (or pass them in the shell)
npm run create-admin -- owner@yourfarm.in 'a-strong-password-at-least-8-chars'
```

The script creates (or updates) the Auth user with a confirmed email and grants admin access
by upserting into `admin_users`. Sign in at `/admin/login`.

- Sign-in requires both a valid Supabase Auth session and a matching `admin_users` row.
- All database tables have RLS deny-all and revoked privileges for `anon`/`authenticated`,
  so even a signed-in Supabase user cannot read or write data directly with the anon key.
- Admin pages and server actions verify the session on the server; privileged keys only
  ever exist in server code (`lib/supabase/admin.ts` is marked `server-only`).

### 4. Deploy to Vercel

1. Push the repository to GitHub/GitLab and import it in Vercel (framework preset: Next.js).
2. Add the environment variables above for Production (and Preview if desired).
3. Deploy. No cron jobs, queues or extra services are needed.

The `NEXT_PUBLIC_*` values are inlined at build time — redeploy after changing them.

---

## How ordering and payments work

1. **Cart** lives in the browser (`localStorage`, key `mgf-cart-v1`). Prices shown are
   display-only.
2. **Checkout** posts name, mobile number, address, map pin coordinates, notes and cart
   items to `POST /api/orders`. The server:
   - validates everything with Zod (Indian mobile format, address length, coordinates inside
     India, quantities 1–20 per product),
   - re-checks the pin's road distance to every active delivery hub in the server (shared
     Google Routes checker + cache). Orders outside every hub's radius are rejected; Google
     errors, timeouts, quota exhaustion or cache/budget failures fail closed with HTTP 503,
   - re-prices every line from the **active** products in the database (client prices are
     never trusted),
   - checks the farm is accepting orders and applies the configured delivery fee,
   - inserts the `orders` row, its `order_items`, and a `payments` row with status `pending`
     in one atomic nested insert,
   - generates an order number like `MGF-261223-AB12`.
3. **Payment page** (`/order/<id>/pay`):
   - Mobile user agents see **PhonePe** and generic **UPI** buttons (`phonepe://pay?...`,
     `upi://pay?...`) carrying the exact amount, payee and order number as the note.
   - Desktop shows a **QR code generated on the server** (via `qrcode`) that encodes the
     same UPI intent URI with the exact amount.
   - The customer submits the UPI reference / UTR from their payment app. This sets the
     payment to `awaiting_verification` — nothing is marked paid automatically, including
     when returning from a UPI app.
4. **Admin verification**: the farm team opens **Admin → Payments** (or the order page),
   checks the bank / UPI app for the amount and reference, and chooses **Verify as Paid** or
   **Not received** (or refund / reopen). Dashboard revenue only counts verified payments.
5. **Order status** is managed separately: Pending, Confirmed, Preparing, Out for Delivery,
   Delivered, Cancelled. The customer's order page refreshes periodically and shows the
   current order and payment status.

### API routes

| Route | Purpose |
| --- | --- |
| `POST /api/delivery/check` | Server-side delivery eligibility check: validates selected active `hubId` and coordinates, rate-limits per IP (12/min, 50/hour), computes/caches road distance to the selected hub via Google Routes API; returns `deliverable: true/false`, `400` for an invalid hub, or `503` fail-closed temporary error |
| `POST /api/orders` | Create an order (validated, delivery re-checked, re-priced server-side) |
| `POST /api/orders/[id]/payment-reference` | Customer submits UTR / UPI reference |
| `POST /api/support` | Contact form (honeypot field, rate limited) |
| `GET /api/geo/search?q=` | Server-side place search proxy (Nominatim, only used when Google Maps key is empty) |
| `GET /api/geo/reverse?lat=&lng=` | Server-side reverse geocoding proxy (same condition) |

---

## Location picker, Google Maps & delivery checks

Checkout uses a map to capture `latitude` / `longitude` plus an auto-filled area address:

- **`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` set** → Google Maps JavaScript API (map, draggable pin,
  Places-free Geocoder for search and reverse geocoding) with the browser's geolocation
  button. The key is visible in the browser by design: in Google Cloud Console restrict it
  to your production domains (HTTP referrers) and to the **Maps JavaScript API** and
  **Geocoding API** only, with billing alerts enabled.
- **Key empty (default)** → Leaflet with OpenStreetMap tiles. Search and reverse geocoding
  are proxied through this app's `/api/geo/*` routes to Nominatim (with an identifying
  `User-Agent` and 24-hour caching) so the browser never calls Nominatim directly. No API key
  or billing account is needed. Tiles are subject to the OpenStreetMap tile usage policy —
  for heavy traffic, configure the Google Maps key.

Geolocation requires HTTPS (or localhost) and the user's permission. If a customer denies
location access, they can still search for their village/area or tap the map to drop the pin.

### Road-distance delivery validation (Google Routes API)

- The customer first selects their nearest active delivery hub and clicks **Continue to
  location**. Only then is the map section shown (without delivery-radius circles), centred
  on the selected hub; they can change the hub before confirming.
- Moving, searching or dragging the pin **never** calls Google Routes API. After the pin
  moves, checkout shows a **Confirm this delivery location** button and waits.
- Clicking **Check delivery availability** sends `POST /api/delivery/check` with the pin
  and selected `hubId`. The route handler:
  - rate-limits by client IP (12 checks/minute and 50 checks/hour, HTTP 429 with
    `Retry-After`), caps the request body at 1 KB, and validates strict JSON with the
    selected hub ID and coordinates inside India using Zod,
  - checks the server-side Supabase cache (`delivery_checks`) by SHA-256 of the normalised
    pin (5 decimal places) plus the selected hub's configuration fingerprint; valid hits
    are reused for 24 hours with no Google call and no extra cache write,
  - on a miss, atomically reserves one request from the monthly Google Routes budget
    (`delivery_routes_usage` via `consume_delivery_routes_budget`; default 50,000, max
    69,000), then calls Google Routes API `computeRouteMatrix` with origin = customer pin,
    destination = the selected active hub, `travelMode: "DRIVE"` (driving mode),
    `routingPreference: "TRAFFIC_UNAWARE"`, and an 8-second timeout,
  - marks delivery available only when a valid `ROUTE_EXISTS` road distance is `<=` the
    selected hub's configured radius (default 10 km; editable per hub in Admin → Settings),
  - caches the result for 24 hours (non-fatal if the cache write fails, because the live
    result was still checked),
  - fails closed with HTTP 503 and a temporary availability message on missing/invalid key,
    Google HTTP error, timeout, malformed response, no usable route, exceeded monthly budget
    or budget-store failure. Unchecked pins are never approved.
- The UI shows distinct states: idle (no pin), pending confirmation, checking/loading
  (spinner), **Delivery Available** (green, hub + road distance + radius), **Currently
  Outside Our Delivery Area** (red, selected hub + road distance + radius, plus a **Have a
  bulk order?** message with a WhatsApp chat button for personalized longer-distance
  delivery), and a temporary error (red alert with **Try again**). **Place Order & Pay**
  stays disabled unless the current pin has a successful `deliverable: true` check; moving
  the pin clears the old result immediately.
- `POST /api/orders` re-runs the same server-side checker (reusing a fresh cached result
  when available) before creating the order. A failing checker returns HTTP 503; an
  out-of-area pin returns HTTP 422. The browser's result is never trusted.
- `GOOGLE_ROUTES_API_KEY` is server-only. Never prefix it with `NEXT_PUBLIC_`; restrict it
  to the Routes API in Google Cloud and set it in Vercel environment variables.
- **Quota guard:** Routes API calls are hard-capped in Supabase at the configured monthly
  budget (default 50,000, maximum 69,000 per UTC month) so they cannot reach 70,000. For the
  browser Maps JavaScript / Geocoding API requests, set a separate Google Cloud quota on the
  browser key (for example 20,000/month or lower) and billing alerts; together the Google
  Maps-family usage stays under the 70,000/month target. Failed/reserved requests still count
  towards the Routes budget, which is intentionally conservative.

---

## Admin panel

| Page | What you can do |
| --- | --- |
| `/admin` | Dashboard: total / pending / active orders, verified revenue, awaiting verification, open support queries, last 7 days order chart, needs-attention list, recent orders |
| `/admin/orders` | Search and filter orders by status; open an order for items, customer, delivery pin (opens in Google Maps), call link, order status form and payment actions |
| `/admin/payments` | Payment queue with filters (verification pending, pending, paid, failed, refunded), verified revenue and awaiting / failed totals; verify, reject, refund or reopen payments with a note |
| `/admin/support` | Customer queries with status (Open / In progress / Resolved) and internal notes |
| `/admin/products` | Edit pricing, pack size, description, image, badge, display order and availability; add new products |
| `/admin/settings` | Business name, tagline, phone, email, Instagram page, address, delivery areas, delivery hubs (add/remove hubs with name, latitude, longitude, radius km and an active-for-delivery-check toggle), delivery estimate, delivery fee, accepting orders toggle, UPI ID and payee name, announcement bar |

Product images can be local paths under `/images/...` or `https://` URLs (configured in
`next.config.ts` `images.remotePatterns`).

---

## Project structure

```text
app/
  (store)/                 storefront (home, eggs, cart, checkout, order/[id], order/[id]/pay, support)
  admin/                   admin login, protected routes, server actions, admin.css
  api/                     orders, delivery check, payment reference, support, geo proxies
  layout.tsx, globals.css, icon.png, not-found.tsx
components/
  site/                    header, footer, product card, quantity stepper, trust strip
  cart/, checkout/, payment/, order/, support/, admin/
lib/
  store/                   Store interface + Supabase and local-JSON implementations
  supabase/                server-only Supabase clients (secret key vs cookie auth)
  orders.ts                order creation, pricing, payment reference, status updates, stats
  delivery-zones.ts        shared hub/zones schemas, defaults, distance labels
  delivery-check.ts        server-only Google Routes road-distance checker, cache and budget
  admin-auth.ts            admin sessions (Supabase Auth + admin_users; HMAC cookie in demo)
  validation.ts            Zod schemas for every input
  upi.ts                   UPI / PhonePe intent URIs
  notifications.ts         free WhatsApp / Telegram new-order alerts
  config.ts, format.ts, errors.ts, rate-limit.ts, geo.ts, seed.ts, types.ts
components/checkout/       CheckoutView, LocationPicker, GoogleMapPicker, LeafletMapPicker, MapPickerFrame
proxy.ts                   refreshes Supabase auth cookies for /admin routes
supabase/migrations/0001_initial.sql
supabase/migrations/0002_delivery_checks.sql
supabase/migrations/0003_order_hub_and_estimated_delivery.sql
supabase/migrations/0004_service_role_grants.sql
supabase/migrations/0005_order_drafts_and_storefront.sql
supabase/migrations/0006_payment_consistency.sql
scripts/create-admin.mjs
public/images/             logo, hero, product photos, farm story photo
```

Data is stored in paise (integers) everywhere; `formatINR` renders `₹` amounts in `en-IN`
format, and all dates are displayed in IST (`Asia/Kolkata`).

---

## Security notes & operational limits

- **Never** expose `SUPABASE_SERVICE_ROLE_KEY` to the browser or prefix it with
  `NEXT_PUBLIC_`. It is only imported by `lib/supabase/admin.ts` (`import "server-only"`).
- Admin sessions: Supabase Auth cookies (HttpOnly) in production; an HMAC-SHA256 signed,
  HttpOnly cookie (8-hour expiry) in demo mode.
- Rate limiting (delivery checks, order creation, UTR submission, support form, admin login)
  uses an in-memory fixed-window counter. It protects a single Node process well; on
  serverless platforms each instance counts separately. For the delivery-check endpoint,
  abuse across instances is additionally bounded by the atomic Supabase monthly Routes
  budget (`delivery_routes_usage`), which fails closed at `GOOGLE_ROUTES_MONTHLY_BUDGET`.
  If you need strict global per-IP limits for the other endpoints too, back
  `lib/rate-limit.ts` with a shared store such as Upstash Redis.
- `GOOGLE_ROUTES_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are server-only. Never prefix
  either with `NEXT_PUBLIC_`; restrict the Routes key to the Routes API and the browser Maps
  key to your domains. `delivery_checks` and `delivery_routes_usage` have RLS enabled with
  no `anon` / `authenticated` policies, so browser clients cannot read cached pins or usage.
- Order pages use unguessable UUIDs (`robots: noindex`) instead of customer accounts. Anyone
  with the order link can view that order; do not display the link publicly.
- Changing the UPI ID or payee name in Admin → Settings affects new orders; existing orders
  keep the UPI ID that was recorded on their payment row.

## Limitations

- No payment gateway: payments are verified manually against the UPI / bank app, by design.
- Delivery checks use Google Routes API **driving distance** (traffic-unaware) from the
  confirmed pin to the customer-selected active hub, measured against that hub's
  configurable radius (default 10 km). This is road distance, not drive time. A valid cached
  result is reused for 24 hours; admins can configure 1–20 hubs with independent radii and
  active toggles in **Admin → Settings**. `POST /api/orders` enforces the same check again
  server-side and stores the selected hub on the order.
- Admins can assign an estimated delivery date on an order's detail page once its payment
  is marked paid; customers see it on `/order/[id]` (or a relevant message until then).
  The selected hub and estimate travel with the order (see migration `0003`).
- Google Routes API requires `GOOGLE_ROUTES_API_KEY` with billing enabled. If the key is
  missing, Google fails or times out, the monthly budget is exhausted, or cache/budget
  storage fails, checkout shows a temporary availability error and checkout stays disabled
  (fail closed — an unchecked pin is never approved). Keep the browser Maps key restricted
  and quota-limited as described above so total Google Maps-family requests stay under
  70,000/month.
- Rate limiting is in-memory per serverless instance; the monthly Google Routes budget is
  durable in Supabase and is the hard external-API cost guard.
- The order confirmation page only re-checks status while it is open (20-second refresh).
  Customers don't receive SMS / WhatsApp / email notifications; only the farm owner can
  receive new-order alerts (WhatsApp via CallMeBot or Telegram).
- Image generation was not available when this project was scaffolded: the logo, hero and
  product images were cropped from the approved design reference, and the farm story photo
  is used under CC BY-SA 4.0 (see credits).

## Credits

- Farm landscape photo ("Farm Story" banner): *Bhimavaram Paddy Fields* by Jai Kishan
  Chadalawada, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
  via Wikimedia Commons. Attribution is also shown on the home page.
- Map tiles: © OpenStreetMap contributors (when the keyless fallback is active).
- Logo and brand assets: Mana Godavari Farm.

Apply migrations through `0006_payment_consistency.sql` before deploying. Payment submission uses the new `record_payment_reference` function. Short order numbers show status only. Anyone with the full private order link can see delivery details and correct an unverified reference. Existing orders without a submitted reference are hidden from the admin lists.

### Regression checks

Run `node --test tests/requests.test.mjs` with Node 24 for request limits.
Run [tests/payment.sql](tests/payment.sql) on a disposable PostgreSQL database with
all migrations applied and Supabase roles present. It rolls back its fixtures.

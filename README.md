# FREKVNCY website

Next.js 15 (App Router) site for FREKVNCY: the public site, event pages with checkout, and an admin panel for passes, codes and bookings.

## Temporary event launch

The public entry point redirects to `/events/one-for-the-road`. Other public pages lead to `/under-construction`. Set `FULL_SITE_ENABLED=true` and restart or redeploy to reopen the homepage, event list and galleries. Existing booking links and protected admin routes remain available.

On Vercel without persistent database settings, the event preview uses the bundled seed in memory and directs booking enquiries to the team by email. Configure a persistent database before accepting bookings or using the admin editor on Vercel.

## Run it locally

```bash
npm install
cp .env.example .env.local     # then set ADMIN_PASSWORD and ADMIN_SECRET
npm run dev                    # http://localhost:3000
```

The database is created and filled with your events on first run (`data/frekvncy.db`):
One for the road (early bird ₹6,999 × 15, standard ₹7,999 × 25), Sunset session, THXGIVING '26 and the Diwali house party, plus an example referral code `SANKALP10`.

Admin panel: **/admin**, signed in with `ADMIN_PASSWORD`.

## What's where

| Page | What it does |
| --- | --- |
| `/` | Balcony hero, next trip, past nights, photo collection and team. |
| `/admin/photos` | Replace homepage, team and road photos using uploads or HTTPS links. |
| `/events` | Upcoming and past events, sorted by date in India. |
| `/events/[slug]` | Event details and checkout. Once the event ends, an enabled album takes over this URL. |
| `/booking/[ref]` | The guest's booking: confirmed pass, or UPI instructions while it's held. |
| `/admin` | Sales overview, passes left per pass type, codes that brought people in, latest bookings. |
| `/admin/bookings` | Filter, search, mark paid, extend a hold, cancel, add offline bookings, download CSV. |
| `/admin/events` | Create and edit events and their pass types (price, stock, sale dates, max per booking, "opens when earlier passes are gone"). |
| `/admin/coupons` | Discount and referral codes. |

## How passes and codes work

- **Stock** = passes available − paid − held. A booking holds its passes while the guest pays (20 minutes with Razorpay, `MANUAL_HOLD_HOURS` with UPI). If the hold ends unpaid, the passes go back on sale automatically. Bookings run in a database transaction, so two people can't buy the last pass.
- **Early bird → standard.** Standard has "Opens when earlier passes are gone" ticked, so it switches on by itself when early bird sells out (or its sale-close date passes). Change quantities and prices any time in Events and passes.
- **Codes** can be % or ₹ off and limited by: total uses, uses per person (matched on email or phone), specific people only (list emails or phone numbers), one event, one pass type, valid-from/until dates and a minimum number of passes.
- **Referral codes** carry an owner name. The overview and each code's page show who used it, how many passes and how much revenue it brought in.

## Payments

- **Without Razorpay keys** (default): guests reserve, see your UPI ID with a one-tap UPI link and their reference, and you press *Mark paid* in Bookings.
- **With Razorpay**: set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Checkout opens Razorpay and confirms the pass on payment. Also add a webhook in the Razorpay dashboard pointing to `https://your-domain/api/razorpay/webhook` (events `payment.captured`, `order.paid`) with `RAZORPAY_WEBHOOK_SECRET`, so payments are confirmed even if the guest closes the tab.

## Photos and events

Create an event in **Events and passes**. A past end date, or a past start date for a single-day event, puts it in Past nights. Upload a cover and add any number of photos under Event photos. Check **Show photo gallery after the event** and save. Turning the gallery off preserves the photo list. The venue images and the public album are separate. The album links to the configured Instagram profile.

Uploaded photos are converted to WebP and stored in the configured database. Uploads are accessible by their unique image URL immediately. Clearing a slot or disabling an album removes the reference from the page but retains the underlying file. Upload only photos intended for public viewing. Use transparent cutouts of matching dimensions and framing for animations. The hero expects a sparkler tip at 32.66% across, 33.35% down and the mug at 42.35% across, 76.3% down.

## Supabase and deployment

Run the Next.js server on a Node host. Set a unique `ADMIN_PASSWORD`, random `ADMIN_SECRET`, `NEXT_PUBLIC_SITE_URL` and any required payment settings in the server environment. Keep local values in the ignored `.env.local` file. Set `SUPABASE_DB_URL` to the PostgreSQL connection URI from the project's Connect screen, including a URL-encoded database password. Use a direct or session pooler connection with a trusted TLS certificate. The server connects through the postgres package. No dashboard token belongs in the app or repository.

On first use the server creates its private `frekvncy` schema and default events in the connected database. The admin panel stays at `/admin`. Uploaded media lives alongside the event data. The bundled static images are served by Next.js. The local SQLite database remains separate and is never copied automatically.

Without `SUPABASE_DB_URL`, the default is local SQLite. A hosted libSQL URL and token may also be supplied via `DATABASE_URL` and `DATABASE_AUTH_TOKEN`. Keep the database persistent for production.

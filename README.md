# diaspora-shipping-marketplace

**Live site:** https://diaspora-shipping-marketplace.vercel.app (hosted on Vercel, database on Neon Postgres)

A shopping and shipping app (working name **ShipHome**). Customers in Canada, the UK and the US buy from stores in Nigeria, Ghana, South Africa and Kenya, and the logistics company ships the goods to them.

This is the first working prototype, based on the CEO's brief.

## What it does

| CEO requirement | Where it lives |
| --- | --- |
| Customers in CA / UK / US shop stores in NG / GH / ZA / KE | `/stores`, `/stores/[id]` |
| Stores list their own goods and set their own prices | Store portal at `/portal`: stores add products and set prices (in their own currency), weight and stock |
| All shipping fees are built into the online price | `src/lib/pricing.ts` → `priceItem()` shows one delivered price (goods + shipping, handling, duties) |
| Buy and ship in one app | Cart → checkout → order tracking (`/cart`, `/checkout`, `/orders`) |
| Pay per order ("cash") or with a prepaid wallet | `/checkout`, `/wallet` (top-ups, balance, low-balance warning) |
| Automatic discount once monthly volume passes a threshold | `quoteCart()` picks the tier from this month's spend. Tiers can be edited at `/admin` |
| Restricted / non-contraband goods only | `Product.restrictedIn` blocks items per destination country |
| Public rate card and quote calculator | `/rates` |
| Procurement at origin and shipment tracking | Order stages, from "Purchased from store" to "Delivered", advanced by staff at `/admin` |

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pricing and discount rules (vitest)
```

The requirements brief behind this build is in [`docs/requirements-brief.md`](docs/requirements-brief.md).

### Database

The app uses **Postgres** through [Drizzle ORM](https://orm.drizzle.team). The schema is in `src/db/schema.ts` and the migrations are in `drizzle/`.

- **Local development:** no setup needed. An embedded Postgres ([PGlite](https://pglite.dev)) is created in `data/pglite/`. Delete that folder to reset.
- **Production:** set `DATABASE_URL` to any Postgres database. Migrations run automatically on first start, and the demo catalogue is seeded if the database is empty.
- **Schema changes:** edit `src/db/schema.ts`, then run `npx drizzle-kit generate --name <change>`.

### Accounts

- Customers sign up with an email and a password, which is hashed with scrypt. Sessions are random tokens stored hashed in the database, in an httpOnly cookie that lasts 30 days.
- **Staff:** accounts whose email is listed in `STAFF_EMAILS` (see `.env.example`) get the staff role when they sign up, and only they can open `/admin`.

### Stores

- Staff add a store at `/admin/stores` and enter the owner's email. When the owner signs up or logs in with that email, a **My store** link takes them to `/portal`.
- In the portal, stores add and edit their products, set prices in their own currency, mark items in or out of stock, and see paid orders to prepare.
- Staff decide which products can't ship to which country, and can hide a store from customers.

### Payments (Stripe)

Pay-per-order checkout and wallet top-ups go through **Stripe Checkout**, Stripe's hosted card page.

1. Put your keys in `.env.local` (see `.env.example`): `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `APP_URL`.
2. In the Stripe dashboard, add a webhook endpoint at `https://<your-site>/api/stripe/webhook` with the events `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`.
3. For local testing, run `stripe listen --forward-to localhost:3000/api/stripe/webhook` and use the `whsec_...` secret it prints.

How it works:
- A card order is saved as *awaiting payment*, and the customer's cart is kept. Once Stripe confirms the payment, the order becomes paid, the cart is cleared and tracking starts. If the customer abandons the Stripe page, the order is cancelled when the session expires.
- A top-up credits the wallet with the amount Stripe actually charged, and only once, even if the webhook is delivered several times.
- Only paid orders count towards the monthly discount and show up on the operations page.
- Without `STRIPE_SECRET_KEY`, the app runs with simulated payments, so local development needs no Stripe account.
- While payments are simulated, every page shows a "This is a demo" notice and orders are labelled as demo orders. Both switch off when you add the key. Orders placed as demos by card keep their label.

## Mobile app

A customer app for iPhone and Android lives in [`mobile/`](mobile/README.md) (Expo / React Native). It talks to this
backend through the JSON API at `/api/mobile/*` (`src/app/api/mobile/[...path]/route.ts`), which uses bearer tokens
stored in the same sessions table as website logins. See the mobile README to run it on your phone with Expo Go.

## Placeholders to replace before launch

- **Discount tiers.** The defaults are 5% from US$500, 10% from US$1,500 and 15% from US$3,000 a month. The CEO will set the real model; change it at `/admin`.
- **Shipping rates** (`settings.shippingRatePerKgUsd`) and **exchange rates** (`USD_RATES` in `src/lib/config.ts`) are demo numbers.
- **Account extras:** password reset by email, email verification, and rate-limiting on log-in attempts.

## Open questions for the CEO

- How do stores join the platform, and who vets them?
- How are shipping rates calculated (by weight, volume, route or speed)? Air or sea? Who handles customs?
- Is monthly volume measured by spend, weight or number of shipments?
- Which currencies and payment providers? Can wallet money be refunded?
- Delivery to the door, or pickup at a hub?

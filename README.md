# diaspora-shipping-marketplace

A shopping and shipping app (working name **ShipHome**). Customers in Canada, the UK and the US buy from stores in Nigeria, Ghana, South Africa and Kenya, and the logistics company ships the goods to them.

This is the first working prototype, based on the CEO's brief.

## What it does

| CEO requirement | Where it lives |
| --- | --- |
| Customers in CA / UK / US shop stores in NG / GH / ZA / KE | `/stores`, `/stores/[id]` |
| Stores list their own goods and set their own prices | `Product.price` is in the store's currency and is never changed by us |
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

## Placeholders to replace before launch

- **Discount tiers.** The defaults are 5% from US$500, 10% from US$1,500 and 15% from US$3,000 a month. The CEO will set the real model; change it at `/admin`.
- **Shipping rates** (`settings.shippingRatePerKgUsd`) and **exchange rates** (`USD_RATES` in `src/lib/config.ts`) are demo numbers.
- **Payments are simulated.** Add a payment provider (for example Stripe, or Paystack/Flutterwave) in `topUpWallet` and `checkout` in `src/app/actions.ts`.
- **Account extras:** password reset by email, email verification, and rate-limiting on log-in attempts.
- **Store onboarding.** Stores are seeded for now. A store portal where stores manage their own listings is the next step.

## Open questions for the CEO

- How do stores join the platform, and who vets them?
- How are shipping rates calculated (by weight, volume, route or speed)? Air or sea? Who handles customs?
- Is monthly volume measured by spend, weight or number of shipments?
- Which currencies and payment providers? Can wallet money be refunded?
- Delivery to the door, or pickup at a hub?

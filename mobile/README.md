# ShipHome mobile app

The customer app for ShipHome, built with [Expo](https://expo.dev) (SDK 58, React Native, Expo Router).
Customers browse stores in Nigeria, Ghana, South Africa and Kenya, fill a cart, pay from their wallet
or by card, top up the wallet and track each parcel to Canada, the UK or the US.

It uses the same backend as the website: the JSON endpoints in
`src/app/api/mobile/[...path]/route.ts`, signed in with a bearer token.

| Shop | Store | Cart | Checkout | Tracking | Wallet |
| --- | --- | --- | --- | --- | --- |
| ![](../docs/mobile-screenshots/02-shop.jpg) | ![](../docs/mobile-screenshots/03-store.jpg) | ![](../docs/mobile-screenshots/04-cart.jpg) | ![](../docs/mobile-screenshots/05-checkout.jpg) | ![](../docs/mobile-screenshots/07-tracking.jpg) | ![](../docs/mobile-screenshots/08-wallet.jpg) |

## Try it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. On your computer, start the backend from the repository root:
   ```bash
   npm install
   npm run dev          # the website and API on port 3000
   ```
3. In a second terminal, start the app:
   ```bash
   cd mobile
   npm install
   npx expo start
   ```
4. Scan the QR code it prints (Camera app on iPhone, Expo Go on Android). Keep the phone on the same
   Wi-Fi as the computer: the app finds the backend on your computer's address automatically.

To point the app at a deployed site instead, set `EXPO_PUBLIC_API_URL`, e.g.
`EXPO_PUBLIC_API_URL=https://your-site.vercel.app npx expo start`. That also works when the phone
isn't on the same network (add `--tunnel`).

Press `w` in the Expo terminal to open the app in a browser.

## Design

Colours match the website redesign (`src/app/globals.css`): Nigeria green, Ghana gold and red,
South Africa blue, Kenya red and Canada red, on dark frosted glass (`src/theme.ts`,
`src/components/Glass.tsx`). Flag-colour lights drift behind every screen, buttons spring under the
finger with a haptic tick, the cart badge pops, and tracking flies a plane along the route.

## Payments

Without `STRIPE_SECRET_KEY` on the backend, wallet top-ups and card orders are simulated, as on the
website. With Stripe on, the app opens Stripe Checkout in an in-app browser and comes back through
`/api/mobile/payments/return` to `shiphome://payments`.

## Code

- `src/app/` screens (Expo Router): `(tabs)/` Shop, Cart, Track, Wallet; `store/[id]`, `order/[id]`, `checkout`, `signin`
- `src/lib/api.ts` backend address and requests; `session.tsx` sign-in state; token kept in the secure keychain
- `src/components/` glass surfaces, tab bar, buttons and small UI pieces

Checks: `npx tsc --noEmit` and `npx expo lint`.

## Publishing to the stores

Build with EAS (`npx eas-cli@latest build`), which needs an Expo account and Apple/Google developer
accounts. The bundle id is `com.shiphome.app` in `app.json`; change it before the first build if
you want another.

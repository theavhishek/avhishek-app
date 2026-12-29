# Firebase Cloud Messaging (Optional Push Notifications)

The Avhishek app works **100% without Firebase** for reading, calculators,
search, bookmarks, My Cards, and live pull-to-refresh sync.

Push notifications (for breaking banking updates, devaluations, launches, daily
deals, selected bank/card alerts, and deadlines) are optional and pre-wired on
the client with `expo-notifications` and contextual opt-in permission controls
in [notifications.tsx](../src/app/notifications.tsx).

## Steps to Enable Remote Push (Android FCM)

1. Create a free Firebase project (`Spark` plan = \$0/mo) in the Firebase Console.
2. Register an Android app with exact package name **`in.avhishek.app`**.
3. Download **`google-services.json`**, and **DO NOT commit it to this public
   GitHub repository** (already listed in `.gitignore`). Supply it locally or
   via an EAS File Secret (`eas secret:create --type file --name GOOGLE_SERVICES_JSON`).
4. Reference it in `app.config.ts` via `android.googleServicesFile:
   process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'`.
5. Configure Expo Push Service credentials (`npx eas-cli credentials`) or send
   directly via FCM HTTP v1 API from a scheduled GitHub Action / Cloudflare
   Worker whenever `content/updates/*.md` changes on `avhishek.in`.
6. Map notification `data.url` to canonical routes (e.g.
   `https://avhishek.in/updates/<slug>`) so tapping opens the exact screen.

## Topic Keys Stored Locally in `usePreferencesStore`

`breaking`, `devaluations`, `myBankAlerts`, `myCardAlerts`, `launches`,
`dailyDeals`, `expiringOffers`, `deadlines`.

## Recurring Cost

- Firebase Cloud Messaging: **\$0** (free at any scale).
- Expo Push Notifications API: **\$0**.

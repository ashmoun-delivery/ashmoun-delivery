# توصيل أشمون — Ashmoun Delivery

Order-delivery app for Ashmoun (Menoufia) and its villages. Customers order from local shops and pay cash on delivery. Admins run orders, drivers, zones and menus from the same app.

Expo SDK 58 (Expo Router, TypeScript), Convex (database, functions, auth), and EAS (builds and updates). The app is Arabic-only and right-to-left.

## MVP rules
- **Payment:** cash on delivery only.
- **Delivery fee:** set per zone. Ashmoun city is 10 EGP and the villages are 15–20 EGP. Admins can edit fees.
- **One shop per order:** the cart holds items from a single shop, and the server rejects orders that mix shops.
- **Order statuses:** تم الإنشاء → مؤكد → مع المندوب → تم التسليم / مرتجع. An order can also be cancelled (ملغي) before it reaches the driver. Customers can cancel only while the order is still تم الإنشاء.
- **Shop hours:** shops open and close automatically from their weekly hours in Cairo time. Admins can also pause a shop.

## Run locally
```sh
pnpm install
pnpm exec convex dev        # first run: creates .env.local with EXPO_PUBLIC_CONVEX_URL
pnpm exec convex run seed:run   # dummy zones, categories, shops, menus, drivers (idempotent)
pnpm exec convex run seed:upsertCategories   # add/update the 4 sections without deleting shops/data
pnpm start                  # press w for web, or open a dev build
```

Convex Auth needs these deployment env vars: `JWT_PRIVATE_KEY`, `JWKS` and `SITE_URL`. See https://labs.convex.dev/auth/setup.

`SITE_URL` is also the only web origin the auth redirect callback trusts. Set it to the web app origin (for local development, `http://localhost:8081`); Expo web on any `localhost`/`127.0.0.1` port is allowed too.

### Make an admin
Sign up in the app, then run:
```sh
pnpm exec convex run admin:promote '{"phone":"01xxxxxxxxx"}'
```
Admins get "🛠️ لوحة التحكم" under حسابي.

### Password reset codes
No SMS provider is connected yet. `convex/lib/sms.ts` writes each reset code to the Convex logs (Dashboard → Logs, search `sms:not-configured`). Swap in a real provider there.

## Google Sign-In
Email/password (phone) auth stays as-is. Google is an additional provider for web and Android, and signed-in users can link Google to their existing account from حسابي.

### 1. Google Cloud Console
Create an **OAuth client ID → Web application** (the same client serves web and the Android in-app browser). Add these **Authorized redirect URIs** for the dev deployment, and the matching production ones:

- `https://knowing-walrus-292.convex.site/api/auth/callback/google`
- `https://knowing-walrus-292.convex.site/google/link/callback`

Add the web origins under **Authorized JavaScript origins**:

- `http://localhost:8081` (Expo web)
- the production web origin

On the OAuth consent screen request the `openid`, `email` and `profile` scopes. While the app is in testing, add test Google accounts.

### 2. Deployment env vars
```sh
pnpm exec convex env set AUTH_GOOGLE_ID '<client-id>.apps.googleusercontent.com'
pnpm exec convex env set AUTH_GOOGLE_SECRET '<client-secret>'
pnpm exec convex env set --prod AUTH_GOOGLE_ID '<production-client-id>'
pnpm exec convex env set --prod AUTH_GOOGLE_SECRET '<production-client-secret>'
```
`SITE_URL` must be the web app origin (see above). The app also reads `EXPO_PUBLIC_CONVEX_SITE_URL` (already written by `convex dev`) to start the account-linking flow; set it in EAS for preview/production like `EXPO_PUBLIC_CONVEX_URL`.

### How it works
- **Sign-in** uses Convex Auth's Google provider. Web redirects the page; Android opens the system browser with `expo-web-browser` and completes the code exchange on return.
- **No email auto-merge.** A Google sign-in with no linked Google account creates a new customer. `allowDangerousEmailAccountLinking` is off and `createOrUpdateUser` never looks users up by email.
- **Linking** is explicit: a signed-in user gets a single-use, 10-minute ticket; `/google/link/start` sends them to Google; `/google/link/callback` exchanges the code with PKCE, verifies the ID token server-side (audience, issuer, expiry, verified email) and only then inserts the `authAccounts` row. A Google account already linked to another user is rejected, and existing profile fields are never overwritten.
- The provider shown in حسابي is derived server-side from `authAccounts` (`users.me`), not from client input.

## Checks
```sh
pnpm typecheck
pnpm lint
pnpm test        # vitest + convex-test
```

## EAS
- **Project:** `@mohamed_safty/ashmoun-delivery`.
- **Build profiles (`eas.json`):**
  - `development`: dev client;
  - `preview`: internal Android APK and iOS ad-hoc;
  - `production`: store builds.
- **`EXPO_PUBLIC_CONVEX_URL`:** an EAS environment variable. `development` and `preview` point at the Convex dev deployment; `production` points at the production deployment.

```sh
pnpm dlx eas-cli build -p android --profile preview   # installable APK
pnpm dlx eas-cli update --channel preview --environment preview   # over-the-air JS update
```

iOS builds and store submission need an Apple Developer account. Play Store submission needs a Google Play Console account.

## Production backend
The production Convex deployment lives in the same Convex project. It has its own auth keys and seed data.

```sh
pnpm exec convex deploy                                        # push functions + schema after backend changes
pnpm exec convex run --prod admin:promote '{"phone":"01xxxxxxxxx"}'
pnpm exec convex env list --prod                               # JWT_PRIVATE_KEY, JWKS, SITE_URL
```

Run `convex deploy` before publishing an EAS build or update that depends on new backend functions.

## Push notifications
Every admin status change sends an Expo push to the customer's devices. Push needs a dev or preview build on a real device. Android also needs FCM credentials uploaded to EAS (`eas credentials`).

# Steady

A calm 30-day habit and accountability app.

**Live demo:** https://taghzaouianas1-rgb.github.io/Steady/

The demo runs only in the browser with sample data. It has no server and no accounts.
To update it after changing the app: `cd mobile`, `npm run demo`, then commit and push.

- `mobile/`: React Native + Expo (SDK 58), JavaScript, Expo Router, StyleSheet, React Context
- `server/`: Node.js + Express REST API, MySQL 8

## Run it on Windows (Cmder)

You need: Node.js 22.13 or newer, MySQL Server 8, and the **Expo Go** app on your phone.

### 1. Database
Open the MySQL command line as root and run (choose your own password):

```sql
CREATE DATABASE steady;
CREATE DATABASE steady_test;
CREATE USER 'steady'@'127.0.0.1' IDENTIFIED BY 'your-password';
GRANT ALL ON steady.* TO 'steady'@'127.0.0.1';
GRANT ALL ON steady_test.* TO 'steady'@'127.0.0.1';
```

### 2. Server
```
cd server
npm install
copy .env.example .env                  (then put your password in .env)
copy .env.test.example .env.test        (same password)
npm run migrate
npm run seed                            (optional demo data)
npm run dev
```
Check http://localhost:4000/api/health. Demo login: `demo@steady.local` / `demo-password`.

### 3. App
Find your computer's Wi-Fi address with `ipconfig` (IPv4 Address). Then, in a second window:
```
cd mobile
npm install
copy .env.example .env                  (put that address in EXPO_PUBLIC_API_URL)
npx expo start
```
Scan the QR code. The phone and computer must be on the same Wi-Fi, and Windows
Firewall must allow Node.js on private networks.

## Tests
`cd server` then `npm test`. This **empties** the `steady_test` database first.
There are no automated app (UI) tests yet.

## What works
Sign up / sign in, onboarding, approving a 30-day challenge, add/edit/archive habits
(yes-no, amount, timed, avoidance; daily or weekly), focus timer, notes, fixing the last
14 days, offline logging with sync, streaks and progress, light/dark theme, data export,
account deletion.

## Not built yet
- Reminders (Expo Notifications)
- Apple Health and Health Connect (steps, sleep). All logging is manual for now.
- Partner invitations and sharing
- Sign in with Apple/Google, password reset
- Languages other than English (the preference is stored only)

The database already has tables for reminders, health records and invitations.

## Deploying (later)
Put the API behind HTTPS (required: passwords and tokens travel over it), use a managed
MySQL with TLS, set `EXPO_PUBLIC_API_URL` to the HTTPS address, and build the app with
EAS Build. Do not set `CORS_ORIGIN` in production. The login rate limit is kept in
memory, so it covers one server process only.

## Platform limitations
- The design uses the native tab bar and the iOS system font. Android shows its own style of tab bar.
- HealthKit and Health Connect do **not** work in Expo Go: they need a development build.
- HealthKit needs a real iPhone and a paid Apple Developer account (about US$99 a year).
  Without a Mac, build in the cloud with EAS Build.
- Health Connect needs an Android phone and can be built on Windows.
- The browser version is only a development preview (it needs `CORS_ORIGIN` on the server
  and stores the login token less securely).

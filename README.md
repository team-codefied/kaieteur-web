# Kaieteur El Dorado: Beta

This monorepo holds the Kaieteur website, the mobile app, the staff dashboard, the shared data layer and a small demo API that all three use.

| Phase | Deliverable | Status |
| --- | --- | --- |
| 0 | Shared contracts, seed data, demo API | Done |
| 1 | Website (`apps/web`) | Done (beta) |
| 2 | Mobile app (`apps/mobile`: Astro + Solid + Capacitor) | Done (beta). Android debug build; iOS not built or tested |
| 3 | Admin dashboard (`apps/admin`) | Done (beta). Tested in Chromium |

Planning documents are in [`docs/`](docs/).

## Requirements

- Node.js **24+** (the API uses the built-in `node:sqlite` and runs TypeScript natively)
- pnpm 12+ (`corepack enable` or `npm i -g pnpm`)

## Run it locally

```powershell
pnpm install
```

Start the API on http://localhost:8787. It creates and seeds `apps/api/data/kaieteur.db` on first run.

```powershell
pnpm dev:api
```

In a second terminal, start the website on http://localhost:4321:

```powershell
pnpm dev:web
```

Or start the mobile app in a browser on http://localhost:4322 (use a phone-sized window):

```powershell
pnpm dev:mobile
```

Or start the admin dashboard on http://localhost:4323 (staff accounts only):

```powershell
pnpm dev:admin
```

To build the Android app, see [`apps/mobile/README.md`](apps/mobile/README.md). For the dashboard's screens and roles, see [`apps/admin/README.md`](apps/admin/README.md).

Other commands:

| Command | What it does |
| --- | --- |
| `pnpm check` | Type-checks `packages/shared`, `apps/api`, the website, the mobile app and the dashboard |
| `pnpm test` | Unit tests for validation, filtering, and the website, app and admin APIs (Node's built-in test runner) |
| `pnpm build` | Production builds of the website (`apps/web/dist`), the app (`apps/mobile/dist`) and the dashboard (`apps/admin/dist`) |
| `pnpm --filter @kaieteur/mobile android:apk` | Builds the Android debug APK |
| `pnpm --filter @kaieteur/web start` | Serves the production build (Node standalone) |
| `pnpm --filter @kaieteur/api reset` | Wipes and reseeds the demo database |

If the API is not running, the website still renders by falling back to the bundled seed data. Forms then show a "couldn't reach Kaieteur" error with a retry.

### Demo accounts

The password for all of them is `Kaieteur2026!`. It is stored only as a scrypt hash.

| Email | Role |
| --- | --- |
| derrick@kaieteur.demo | Owner. Full access to the dashboard |
| moderator@kaieteur.demo | Moderator. Content, communities, events and moderation in the dashboard |
| sophie@kaieteur.demo | Creator |
| daniel@kaieteur.demo | Member. The mobile app's demo persona, with posts, follows, messages and trips |

## Repository layout

```
apps/api         Hono + node:sqlite demo API (JSON document store, auth, sessions)
apps/web         Astro 7 + Solid 2 + Tailwind 4 website (SSR, Node adapter)
apps/mobile      Astro (static) + Solid 2 + Capacitor 9 app; android/ is the native project
apps/admin       Astro (static) + Solid 2 staff dashboard
packages/shared  Types, validation, filtering/query helpers, formatters, API client, seed data
packages/assets  Shared images and design tokens (styles/tokens.css), bundled into the app
docs             Discovery and planning documents
```

## Environment variables

Website (`apps/web/.env`; see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_API_URL` | `http://localhost:8787` | API base URL used by the browser |
| `API_URL` | `http://localhost:8787` | API base URL used during server rendering |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | Canonical URLs and Open Graph tags |
| `PUBLIC_APP_STORE_URL` / `PUBLIC_PLAY_STORE_URL` | empty | Store links. While empty, store buttons go to `/download` (beta waitlist) |
| `PUBLIC_CONTACT_EMAIL`, `PUBLIC_CONTACT_PHONE`, `PUBLIC_PARTNERSHIPS_EMAIL` | placeholders | Contact details shown on the site |

API (`apps/api/.env`, optional):

| Variable | Default | Purpose |
| --- | --- | --- |
| `API_PORT` | `8787` | Port |
| `API_HOST` | `0.0.0.0` | Bind address |
| `API_DB_PATH` | `data/kaieteur.db` | SQLite file (relative to `apps/api`) |
| `API_CORS_ORIGINS` | `*` (any origin) | Comma-separated allowed origins. Set this in production |
| `API_SIMULATE_LATENCY_MS` | `0` | Adds delay to every response, to test loading states |
| `API_UPLOADS_DIR` | `data/uploads` | Where photos uploaded from the app are stored (served at `/uploads/*`) |

Mobile app (`apps/mobile/.env`; see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_API_URL` | auto-detected | API base URL. Can also be changed in the app under Settings → Server address |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | Website, for legal pages and share links |

Admin dashboard (`apps/admin/.env`; see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_API_URL` | `http://<current host>:8787` | API base URL |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | Website, for "Open website" links |

## What is real and what is simulated

| Feature | Status |
| --- | --- |
| Pages, navigation, responsive layout | Real |
| Search, category/type/destination/date/price filters, sorting, pagination | Real: server-side, via the API, with URL parameters (shareable, work without JavaScript) |
| Contact form | Real validation (client and server) and storage. Messages appear in the dashboard under Help & Support. **No email is sent.** |
| Newsletter | Real validation and storage with de-duplication. **No email provider is connected.** |
| Join community, favourites | **Beta-sim** on the website: recorded in the visitor's browser (localStorage). Joining for real happens in the app. |
| Event booking / RSVP | Handled in the app. The website links to `/download` |
| App Store / Google Play | **Placeholders** until the store URLs are configured |
| Video cards | Open a modal saying the film is in production. No video files have been supplied. |
| Photography | Cropped from the supplied mockups as placeholders. Replace with licensed originals before launch |
| Privacy, Terms, Guidelines text | **Draft** wording, marked on the page; needs Kaieteur's approval |
| Mobile app | See the table in [`apps/mobile/README.md`](apps/mobile/README.md). In short: social sign-in, push notifications, payments, premium and password-reset email are **not connected**; the trip planner uses **templates, not AI**; chat **polls every 5 s** |
| Admin dashboard | See the table in [`apps/admin/README.md`](apps/admin/README.md). In short: approvals, moderation, bans and edits are **real** and show up on the website and in the app at once; emails, payments/refunds, live video and third-party integrations are **not connected**; no two-factor authentication |
| Demo API | A beta backend: one SQLite file, no backups and no rate limiting. The data layer (`packages/shared/src/api-client.ts`) can be pointed at a production backend without changing the UI |

## Known limitations

- Prices are shown in GBP on the website, matching the website mockups. The app mockups use other currencies; this needs confirming with the client.
- Contact details, the office address and social links are placeholders (see `apps/web/src/lib/config.ts`).
- Article bodies are short generic placeholders. A headless CMS can replace `/api/articles` later.
- The website and the dashboard have been tested in Chromium (desktop and 375 px wide). Safari and Firefox have not been tested yet.
- The dashboard has one staff inbox. Notifications are not assigned to a particular staff member.

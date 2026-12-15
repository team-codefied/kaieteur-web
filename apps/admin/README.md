# Kaieteur admin dashboard (beta)

The staff dashboard for Kaieteur El Dorado. It is a static Astro site with one SolidJS app inside, and it talks to the same demo API as the website and the mobile app (`/api/admin/*`).

## Run it

Start the API first (from the repository root):

```powershell
pnpm dev:api
```

Then, in a second terminal:

```powershell
pnpm dev:admin
```

Open http://localhost:4323 and sign in with a staff account. Both use the password `Kaieteur2026!`:

| Email | Role | What they can open |
| --- | --- | --- |
| derrick@kaieteur.demo | Owner | Everything, including maintenance mode, the team list and "Reset demo data" |
| moderator@kaieteur.demo | Moderator | Dashboard, Posts & Content, Communities, Events, Moderation, Notifications, Settings (read-only platform settings) and Help |

Member and creator accounts are refused at sign-in, and their session is ended straight away.

Other commands (from the repository root):

| Command | What it does |
| --- | --- |
| `pnpm --filter @kaieteur/admin check` | Type-checks the dashboard (`astro check`) |
| `pnpm --filter @kaieteur/admin build` | Builds a static site into `apps/admin/dist`; serve it from any static host |
| `pnpm --filter @kaieteur/api test` | Includes `test/admin.test.ts`: roles, moderation, bans, approvals, settings and the demo reset |

## Environment variables

`apps/admin/.env` (see `.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PUBLIC_API_URL` | `http://<current host>:8787` | API base URL |
| `PUBLIC_SITE_URL` | `http://localhost:4321` | Website, for "Open website" links |

For production, serve the dashboard on its own host and set `API_CORS_ORIGINS` on the API to the real website, app and dashboard origins.

## Screens

| Screen | Minimum role | What it does |
| --- | --- | --- |
| Dashboard | Moderator | KPIs with 30-day trends, a "Waiting for you" bar, charts, live streams, platform activity, quick actions, system status |
| Users | Admin | Search, filter, sort, add, edit, verify, ban and unban; bulk export and bulk ban; CSV export; per-user reports and activity |
| Posts & Content | Moderator | Review pending posts; publish, hide and remove, singly or in bulk; edit captions; read comments; CSV export. Deleting is admin-only |
| Live Streams | Admin | Schedule, edit, end and cancel stream records |
| Communities | Moderator | Approve, feature, edit, archive, restore and delete; join requests; members; in-app announcements |
| Events | Moderator | Approve or reject (the organiser is notified in the app), feature, cancel, republish, create and edit; RSVP chart and attendee list |
| Marketplace | Admin | Approve, edit, mark sold, relist, remove and delete listings; CSV export |
| Orders | Admin | Move orders through the allowed statuses; CSV export |
| Reports & Analytics | Admin | Any date range; growth, content, country, role, marketplace and stream charts; top performers; CSV export |
| Monetization | Admin | Gross sales, estimated fees, top sellers, recent sales |
| Moderation | Moderator | Report queue with tabs and filters; approve, remove, escalate, dismiss; notes; the reported user's history; moderation log |
| Notifications | Moderator | Staff inbox (new reports, approvals, orders, sign-ups); read, unread and archive |
| Settings | Moderator | Platform settings (admins edit, moderators read), your profile and password, sessions, marketplace fee, team, system info |
| Help & Support | Moderator | Messages sent through the website's contact form; mark replied, archive; staff guide |

Lists keep their filters, page and the open item in the URL, so reloading, sharing a link or pressing Back keeps your place. The API enforces every permission. Hiding a menu item is only a convenience.

## What is real and what is simulated

| Feature | Status |
| --- | --- |
| Sign-in, roles, sessions | Real: hashed passwords, bearer-token sessions (30 days), role checks on every API route. No two-factor authentication |
| Approvals, moderation, bans, edits | Real: they change the shared database, so the website and the app see the result at once. Banning or deactivating a user signs them out everywhere |
| In-app notifications | Real: staff get notifications for new reports, pending approvals, orders and sign-ups; members get them for approvals and rejections |
| Emails | **Not connected.** No welcome, password-reset, reply or announcement emails are sent. "Reply by email" opens your own mail app |
| Payments, refunds, payouts | **Not connected.** Order statuses and the Monetization figures are records only; no money moves. Fees are estimates from the fee set in Settings |
| Live streaming | **Not connected.** Streams are schedule records only; there is no video |
| Integrations (analytics, maps, storage, email, payment providers) | **Not connected**, and labelled as such in Settings |
| Uploads | Real, to the demo API's `data/uploads` folder (JPEG, PNG or WebP, up to 6 MB) |
| "Reset demo data" | Real: wipes the database, reseeds it and signs everyone out (owner only, type RESET to confirm) |

## Testing status

Tested in Chromium (the desktop app's browser) at 1536 × 1000 and at 375 px wide:

- Every screen loads with data, and with no console or API errors, for the owner.
- The moderator sees only their screens; typing a blocked address shows "You don't have access".
- Member accounts are refused at sign-in.
- A report and an event filed by a member reach the staff inbox. Approving the event publishes it on the API, and the organiser is notified.
- Approving reported content publishes the post and resolves the report.
- Adding a user (client and server validation, including a taken username) and banning them; the ban ends their session.
- The phone-width menu drawer.

Not yet tested: Safari and Firefox, screen readers, and datasets much larger than the seed data. Lists page through the API; the summary figures are computed over the whole demo database on each request.

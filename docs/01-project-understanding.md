# 01 — Project Understanding (Discovery, Step 1)

_Discovery date: 2026-12-11_

## 1. What I inspected

| Source | Contents | Notes |
|---|---|---|
| `Website Designs/` | 7 full-page PNG mockups (4.7k–10k px wide, 50–84 MB each) | Landing, About, Features, Communities, Trips & Events, Blog, Contact |
| `Mobile Application Screens/` | 18 PNG screens (~852×1846) | Onboarding → feed → explore → posting → profile → messages → communities → events → trip planner → ads → settings → more |
| `Dashboard Screens/` | 12 PNG screens (1536×1024) | Overview (2 variants), Users, Posts & Content, Communities, Events, Marketplace, Reports & Analytics, Monetization, Moderation, Notifications, Settings |
| Figma file `Kaieteur - MOCKUPS` | 1 page ("Page 1") | Opened without signing in. **Every frame is a flat raster image**: the same PNGs as the local folder, plus text labels ("Landing Page Website", "Dashboard Screens", etc.) and an unnamed `Group 1`, which looks like it holds the mobile screens. There are **no components, styles, variables, auto-layout or Dev Mode specs**. |
| Existing project | Only the three screenshot folders | No code, no `package.json`, no git repo, no CMS, no backend, no API, no auth provider. |
| Local toolchain | Node 24.16, pnpm 12.23, OpenJDK 21, Android SDK (platforms 34/35/37, build-tools 34–36) | An Android APK build is possible on this machine. iOS cannot be built here (needs macOS + Xcode). |

**Consequence:** the screenshots are the whole design spec. Colors, type and spacing have to be read off the images and turned into our own design tokens. Figma offers nothing beyond the images.

## 2. What Kaieteur El Dorado is

A **nature-travel social platform**. It mixes a social network (feed, stories, follows, DMs), community groups, trip and event discovery, an AI trip planner, a creator economy (AI analytics, tips, subscriptions, ads) and a local marketplace. Its tagline is **"Nature Inspires a Brighter Tomorrow"** ("People · Places · Purpose"). The branding centres on Kaieteur Falls in Guyana, and the dashboard seed data is Guyana-centric (Georgetown, Potaro-Siparuni, Rupununi, Essequibo, Iwokrama).

## 3. Target users and roles

| Role | Where | What they do |
|---|---|---|
| **Visitor** (anonymous) | Website | Learns about the platform, browses communities, events and blog; contacts the team; subscribes to the newsletter; downloads the app. |
| **Member** | Mobile app (plus a light "join" on the website) | Onboards, follows people, posts, likes, comments, messages, joins communities, attends events, plans trips. |
| **Creator / Influencer** | Mobile app | Everything a member does, plus AI analytics (free for the first 2 months), tips and gifts, subscriptions, and creating ads. |
| **Local business / Seller** | Marketplace (sold through the app; managed in the dashboard) | Lists products, services, experiences, rentals and jobs. |
| **Moderator** | Dashboard | Reviews reports and moderates posts, users and communities. |
| **Admin / Owner** (e.g. "Derrick Morris, Owner") | Dashboard | Full platform management, analytics, monetization and settings. |

## 4. Problems it solves

1. Hidden-gem destinations (especially in Guyana) are hard to discover and lack trusted, first-hand content.
2. Like-minded nature travellers and locals have trouble finding each other.
3. Planning trips and finding real, community-run events and meetups.
4. Giving local communities and businesses income from tourism (marketplace, sustainability).
5. Creators lack niche analytics and monetization for nature and travel content.

## 5. Major modules and how the three deliverables connect

```
                ┌─────────── Shared data contracts (TypeScript) ───────────┐
 Website (marketing + discovery)   Mobile app (core product)    Admin dashboard (operations)
 ─ reads: communities, events,     ─ reads/writes: users, posts, ─ reads/writes everything:
   blog, destinations, stats         comments, likes, follows,     moderation, approvals,
 ─ writes: contact messages,         memberships, RSVPs, trips,    user status, listings,
   newsletter signups, (join          messages, notifications,      settings, notifications
   intent → "get the app")           ads, reports
```

- The **website** is the marketing funnel. Every CTA ends in "Download App", a discovery page or a contact form.
- The **mobile app** is where members create content and do the social, community, event and trip actions.
- The **dashboard** moderates and manages what the app produces. Example: a community created in the app shows as **Pending** in the dashboard; once an admin approves it, it appears on the website's Communities page.

## 6. Design findings (shared visual language)

- **Palette:** deep forest green (≈ `#06241A` footer/sidebar, `#0D4335` primary buttons), cream workspace (≈ `#F5F4EF`/`#F7F3EA`), white cards, gold/sand accent (≈ `#E3C48D` secondary CTAs, icon-circle fills), status colors (green active, amber pending, red banned/flagged, blue/purple tags).
- **Type:** high-contrast **serif display** for headings (close to DM Serif Display / Playfair). A **geometric sans** for UI and body on the website (Poppins-like) and a neutral sans on mobile and dashboard (Inter-like). A **script accent** ("Explore · Connect · Protect").
- **Website patterns:** sticky header with an underlined active link and a dark "Download App" pill; full-bleed photo heroes with leaf overlays; an icon-circle stat/feature strip; left filter sidebar plus card grid (Communities, Trips & Events); a dark-green CTA band; a 4-column dark-green footer (Quick Links / Help & Support / Download the App).
- **Mobile patterns:** logo header with icon buttons; segmented tab pills; image cards with rounded corners; a 5-slot bottom nav with a raised center "+" FAB; stepper onboarding ("Step x of 3").
- **Dashboard patterns:** dark-green sidebar with gold logo and a nature card at the bottom; a top bar with search, bell and user menu; a page header with a waterfall banner on the right; a KPI card row; a tabbed, filterable, paginated table with a **right-hand detail panel** and **Quick Actions**.

## 7. Inconsistencies in the mockups (need a decision)

| # | Issue | Proposed beta resolution |
|---|---|---|
| 1 | The mobile bottom nav differs between screens (Home/Explore/+/Messages/Profile vs Home/Explore/+/Communities/Profile vs Home/Explore/+/Communities/Events/Trip Planner/Ads/More). | **Home · Explore · (+) · Communities · More**. Messages, Notifications and Profile live in the header (avatar and bell) and in **More**. Events and Trip Planner are reached from Explore and More. This covers every screen in five slots. |
| 2 | Pricing mixes GBP (website, mobile settings "GBP (£)") with USD (dashboard marketplace, revenue) while the brand is Guyana-centric (GYD). | Store `currency` on each price and format per locale. Seed data keeps each screen's currency. **Confirm with client.** |
| 3 | Dates are 2024 (website), 2025 (mobile) and 2026 (dashboard). | Seed data is regenerated relative to today so "upcoming" stays upcoming. |
| 4 | Dashboard user name: "Admin / Super Admin" (screen 1) vs "Derrick Morris / Owner" (others). | Owner = Derrick Morris; role labels come from data. |
| 5 | Sidebar lists **Live Streams**, **Orders** and **Help & Support** but there is no screen for them. The mobile app has no live-stream screen either. | Build them in the same table-plus-detail pattern. Live streams are **admin-side records only** (no real streaming in beta). |
| 6 | No mockups for: mobile **Login**, post detail/comments, story viewer, community detail, event detail, chat thread, edit profile; website article page, community/event detail. | Build them from existing patterns (sheets, cards, headers). These are required to complete the journeys. |
| 7 | Contact details (hello@kaieteur.com, +44 20 7946 0958, a London HQ) and App Store/Google Play links look like placeholders. | Keep them as configurable values in `site.config`. Store links point to a "coming soon" state until real URLs exist. **Confirm with client.** |

## 8. Assumptions (documented instead of invented)

- No real backend exists, so the beta ships with a **replaceable local data layer** (see `05-technical-architecture.md`). Nothing mocked is presented as production-ready. A visible "Beta: demo data" marker appears where relevant.
- Social login (Google/Apple/Facebook), real payments, payouts, push delivery, live streaming, AI itinerary generation and "share to Facebook/Instagram" need third-party accounts. The beta implements the **UI and flow**, and they end in clear "not connected yet" feedback (AI trip generation uses a deterministic rule-based generator from seed data and is labelled as such).
- Photography is needed for the build. I will **crop images out of the supplied mockups** (the website PNGs are ~9,000 px wide, so the crops are high quality) and the logo from the splash screen. That avoids downloading third-party stock. These are placeholders until the client supplies final assets.
- English (UK) is the default copy.

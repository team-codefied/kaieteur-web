# 04 — User Journeys (happy paths + key edge cases)

## Website visitor
1. **Discover → Download:** Landing → scroll features → "Download App" → `/download` (store links or "coming soon").
2. **Find a community:** Communities → search "photography" or click the "Photography" category → card → Join → "Continue in the app" sheet.
   _Edge:_ no results → empty state with "clear filters".
3. **Find an event:** Trips & Events → filter Type=Guided Trips, Destination=Guyana, price ≤ £300, dates → results update after Apply → View Details → event page.
   _Edge:_ an invalid date range (to < from) shows an inline error; no matches shows an empty state.
4. **Read the blog:** Blog → category "Sustainability" → page 2 → article → newsletter subscribe.
   _Edge:_ invalid email; already subscribed.
5. **Contact:** Contact → fill the form → Send → success state; the message appears in Dashboard → Help & Support.
   _Edge:_ required fields, email format, message > 500, double-click guarded, simulated network failure shows a retry message.

## Mobile member (core journey to demo)
Splash → Welcome → **Create Account** → **Interests** → **Find People** (follow 2) → **Home Feed** (posts from followed users and interests) → **Explore** → open "Kaieteur Falls" → save → **Communities** → Join "Explore Guyana" → **Events** → Join "Explore Kaieteur Falls" → **(+) Create Post** with a photo and location → **Post is live** → View on Feed → like / comment on another post → **Notifications** → **Messages** → send a message → **Profile** → Edit Profile → **More → Settings → Log out** → **Sign in** again; all data persists.

Additional journeys:
- **Trip Planner:** destination + dates + travellers + interests → Generate → day-by-day itinerary → Save → appears in Saved Trips / My Trips.
- **Create Event:** Events → Create Event → form → submitted as **Pending** → visible in Dashboard → Events → Pending Approval → admin approves → visible in app Discover and on website Trips & Events.
- **Create Ad:** More/Ads → 4 steps → Submit → "In review" → visible to admin.
- **Report a post:** post menu → Report → reason → appears in Dashboard → Moderation → admin removes it → hidden from feed.

Edge cases covered: empty feed (no follows) with suggestions, offline banner, failed image pick/permission denied, session expiry redirects to Sign In, back navigation (hardware back on Android), duplicate submit guard, unauthorised access to member screens.

## Admin
Login → Overview → Moderation: open a pending report → Remove → user history updated → Users: search the reported user → Ban → Communities: approve a pending community → Events: approve a pending event → Notifications: mark all read → Settings: change the platform tagline → Save.

## Cross-app integration checks (Step 6)
| Action in | Visible in |
|---|---|
| Website contact form | Dashboard Help & Support |
| Website newsletter | Dashboard Settings → Integrations (subscriber count) |
| App: create community/event/ad | Dashboard pending queues |
| Dashboard: approve event/community | App discovery + website listings |
| App: report content | Dashboard Moderation |
| Dashboard: ban user / remove post | App (user can't sign in / post hidden) |

> These cross-app checks only work if the apps share one data store. See the **backend decision** in `05-technical-architecture.md §5`.

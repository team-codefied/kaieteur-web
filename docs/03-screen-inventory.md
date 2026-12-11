# 03 — Screen Inventory

Legend: **M** = in mockups · **D** = derived (no mockup; built from existing patterns to complete a journey)

## Website (Phase 1)

| Route | Source file | Sections (top → bottom) |
|---|---|---|
| `/` | `Kaietuer - Landing Page 1.png` (M) | Header · Hero "Connect Beyond Borders" + store buttons + stats (50K+ / 180+ / 1M+ / 4.8★) + 2 phones · "A Community for a Brighter Tomorrow" 6 icon pillars · "Real People, Extraordinary Places" video card + checklist + Explore Destinations · "Everything You Need in One Place" 6 feature cards · Trip planner promo "Your Next Adventure Starts Here" · Dark band "Trips, Events & Meetups" carousel · "A More Connected, Sustainable World" CTA + 4 stat tiles · Footer |
| `/about` | `Kaieteur_ Explore, Connect, Protect 1.png` (M) | Hero "More Than A Travel App" · Our Story + video card · stats strip · Mission + 3 pillars + quote image · Values (6) · Community CTA band · Footer |
| `/features` | `Kaieteur Travel App Features Page 1.png` (M) | Hero "Powerful Features…" · 5-pillar strip · Dark "AI Automation Tool for Influencers" (FREE first 2 months, analytics mock) · "Explore All Features" 8 cards · Download band · Footer |
| `/communities` | `Kaieteur Travel Communities Showcase 1.png` (M) | Hero + search · 4 stats · Left "Find Your Community" category list · Popular Communities carousel (join) · Trending Communities · "Build Connections That Matter" band · Upcoming Community Events · Footer |
| `/communities/[slug]` | D | Community detail: cover, about, members, upcoming events, join |
| `/trips-events` | `Kaieteur Trips & Events Explorer 1.png` (M) | Hero + search · 4 type tiles · Left "Filter Events" (type checkboxes, destination search + list, date range, price range, Apply) · Featured Trips & Events · Upcoming Events · Create Your Own / Join Community band · Footer |
| `/trips-events/[slug]` | D | Event/trip detail: gallery, date, location, price, attendees, RSVP/"Get the app" |
| `/blog` | `Kaieteur Travel Blog Landing Page 1.png` (M) | Hero + search · 6 category tiles · Latest Articles (chips, featured, grid) · sidebar Popular / Categories (counts) / Newsletter · Pagination · "Be Part of Our Blog" Submit Your Story · Footer |
| `/blog/[slug]` | D | Article page: hero, meta, body (Markdown), related, newsletter |
| `/contact` | `Kaieteur Travel Contact Page 1.png` (M) | Hero + 4 trust chips · "Get In Touch" form (first, last, email, subject select, message 0/500) · "We're Here for You" 5 contact rows · Location video card + map + HQ card · FAQ accordions · "Still Have Questions?" band · Footer |
| `/faq`, `/privacy`, `/terms`, `/guidelines`, `/support` | D | Footer "Help & Support" targets: simple content pages from the CMS layer |
| `/download` | D | Store buttons target (QR + "coming soon" while no store URLs) |
| `404` | D | Branded not-found |

## Mobile app (Phase 2)

| # | Screen | Source | Key elements |
|---|---|---|---|
| 1 | Splash | Screen-1 (M) | Logo, progress bar, "People Places Possibilities" |
| 2 | Welcome | Screen-2 (M) | "Connect Beyond Borders", 4 benefits, Create an Account, Sign In, Skip |
| 3 | Create Account (Step 1/3) | Screen-3 (M) | Full name, email, password (toggle), DOB optional, terms checkbox, social buttons |
| 4 | Interests (Step 2/3) | Screen-4 (M) | 12 image tiles multi-select, Continue, Skip |
| 5 | Find People (Step 3/3) | Screen-5 (M) | Search, suggested list, Follow/Following |
| 6 | Notifications | Screen-6 (M) | Tabs All/Following/Mentions/Updates, unread dots, thumbnails |
| 7 | Home Feed | Screen-7 (M) | Filter chips, stories row (Add Story), post cards (carousel, like, comment, share, save) |
| 8 | Explore | Screen-8 (M) | Search, chips (All/Places/Experiences/People/Events), featured destination, trending, experiences, people |
| 9 | Create Post | Screen-9 (M) | Audience, text 0/2000, media grid, Photo/Tag/Location/Feeling/Activity, details, share toggles |
| 10 | Post Live | Screen-10 (M) | Success, preview, share targets, View on Feed, Create Another |
| 11 | Profile | Screen-11 (M) | Cover, avatar, bio, interests, stats, tabs Posts/Saved/Liked, grid |
| 12 | Messages | Screen-12 (M) | Search, tabs All/Unread/Groups/Requests, threads, unread badges |
| 13 | Communities | Screen-13 (M) | Discover/My Communities/Invites, search, featured, chips, Join/Joined |
| 14 | Events | Screen-14 (M) | Create Event, Discover/My Events/Going/Past, search+filter, featured, category chips, Join/Going |
| 15 | Trip Planner | Screen-15 (M) | Plan Trip/Itineraries/Saved/My Trips, destination, dates, travellers, interests, Generate, itinerary days, recommendations |
| 16 | Create Ad (4 steps) | Screen-16 (M) | Goal, creative (image/video/carousel), text counters, live preview, Next |
| 17 | Settings | Screen-17 (M) | Account, Preferences (language, currency, appearance), Privacy, Support, Log out, version |
| 18 | More | Screen-18 (M) | Profile summary, Premium upsell, Planning/Community/Explore/Settings groups |
| D1 | Sign In / Forgot password | D | Email + password, social buttons |
| D2 | Post detail + comments sheet | D | Comments list, add comment |
| D3 | Story viewer / Add story | D | Full-screen story, progress bars |
| D4 | Chat thread | D | Bubbles, composer, image attach |
| D5 | Community detail | D | Cover, about, members, posts, events, join/leave |
| D6 | Event detail + Create Event form | D | RSVP, attendees; form with validation |
| D7 | Destination detail | D | Gallery, rating, save, add to trip |
| D8 | Edit Profile, Notification prefs, Privacy, Password | D | Forms |
| D9 | Other user profile | D | Follow/Message |

## Admin dashboard (Phase 3)

| Route | Source | Main parts |
|---|---|---|
| `/admin` | Dashboard 1–2 (M) | 6 KPIs + sparkline, User Growth bars, Active Users donut, Content Overview, Recent Live Streams, Live Stream Management, Platform Activity, Quick Actions, System Status |
| `/admin/users` | Dashboard 3 (M) | 6 KPIs, tabs, filters, table, detail panel (Overview/Activity/Content/Reports), Send Message/View/Edit/Ban |
| `/admin/content` | Dashboard 4 (M) | 5 KPIs, type tabs, filters + date range, table, Post Preview, Moderation Tools |
| `/admin/live-streams` | D | Stream table, status (Live/Scheduled/Ended), detail, analytics |
| `/admin/communities` | Dashboard 5 (M) | 4 KPIs, tabs, filters, table, detail, recent members, quick actions, analytics |
| `/admin/events` | Dashboard 6 (M) | 4 KPIs, tabs, filters, table, featured event, analytics chart, quick actions, create/edit modal |
| `/admin/marketplace` | Dashboard 7 (M) | 4 KPIs, type tabs, table, overview chart, top categories, activity, quick actions |
| `/admin/orders` | D | Orders table, status pipeline, order detail |
| `/admin/reports` | Dashboard 8 (M) | 5 KPIs, user growth, content performance, demographics, marketplace, live stream analytics, top content, recent activity, insights, export |
| `/admin/monetization` | Dashboard 9 (M) | 4 KPIs, tabs, revenue lines, breakdown donut, top creators, payouts, settings list, platform fee |
| `/admin/moderation` | Dashboard 10 (M) | 4 KPIs, tabs, table, report detail (Approve/Remove/View/Note), user history, guidelines |
| `/admin/notifications` | Dashboard 11 (M) | Typed tabs with counts, table, preferences, unread summary, mark all read |
| `/admin/settings` | Dashboard 12 (M) | 12 sub-sections, general form, platform toggles, profile, quick settings, danger zone |
| `/admin/help` | D | Help articles, contact support, system info |
| `/admin/login` | D | Admin sign-in |

# 06 — Development Phases and Testing Strategy

## Phase 0: Foundation (short, done before Phase 1)
- Initialise git and the npm workspaces monorepo; add a `tsconfig.base`, `packages/shared` (types, validation, services, seed) and `packages/ui` (tokens plus primitives).
- **Asset extraction:** crop hero and card photography plus the logo out of the supplied mockups into optimised WebP (`packages/ui/assets`).
- Backend per the decision in `05 §5` (Option B: `apps/api` skeleton with auth, contact and newsletter first).

## Phase 1: Website
1. Layout: header (sticky, active link, mobile drawer), footer, CTA bands, section primitives.
2. Pages in order: Landing → About → Features → Communities → Trips & Events → Blog (+ article) → Contact → secondary pages (FAQ, legal, download, 404).
3. Interactive islands: community browser, event filter grid, blog list/pagination, contact form, newsletter, carousel, accordion, video modal.
4. QA gate (below), then a demo build.

## Phase 2: Mobile app
1. App shell: router, bottom nav with FAB, header, sheets, toasts, back handling, auth guard.
2. Onboarding and auth → Feed, stories, post detail → Create Post and Post Live → Profile and Edit → Explore and destination → Communities → Events → Messages → Notifications → Trip Planner → Create Ad → Settings / More.
3. Capacitor: `cap add android` / `cap add ios`, plugins, icons/splash, permissions (`AndroidManifest`, `Info.plist` usage strings).
4. Build a **debug APK** (`./gradlew assembleDebug`) and test on an emulator. iOS: the project gets generated and documented only. It can't be compiled or tested without macOS and Xcode, and it won't be claimed as tested.

## Phase 3: Admin dashboard
1. Shell: sidebar, top bar, banner header, KPI cards, DataTable (sort, filter, paginate, select, export CSV), DetailPanel, Modal, SVG charts.
2. Modules: Overview → Users → Content → Moderation → Communities → Events → Marketplace → Orders → Live Streams → Reports → Monetization → Notifications → Settings → Help.

## Phase 4: Integration and final QA
Cross-app checks from `04-user-journeys.md`, then the final docs: README, architecture, env vars, commands, feature checklist, mocked vs real, known limitations, roadmap.

## Testing strategy

| Layer | Tooling | Scope |
|---|---|---|
| Static | `astro check` + `tsc --noEmit` per workspace | Zero TS errors gate |
| Unit | **Vitest** | Validation schemas, services (LocalAdapter), filters/pagination, password hashing, permission helper, itinerary generator |
| API (if Option B) | Vitest + `app.request()` | Auth, CRUD, authorization, validation errors |
| E2E | **Playwright** (Chromium + mobile viewport 390×844) | Website: every route, nav, forms, filters, pagination, 0 console errors. Mobile web build: core member journey. Admin: moderation/approval journeys. |
| Responsive | Playwright screenshots at 375 / 768 / 1280 / 1536 | Overflow checks (`scrollWidth > clientWidth` assertion) |
| Manual | Built-in browser walkthrough + Android emulator | Visual fidelity against mockups, native permissions, back button |
| Build | `npm run build --workspaces`, `gradlew assembleDebug` | Must pass before a phase is declared complete |

A phase is "done" only when the build passes, type checks are clean, unit and E2E tests pass, and a manual walkthrough of its journeys shows no dead buttons or console errors.

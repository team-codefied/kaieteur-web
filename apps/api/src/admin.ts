// Admin dashboard API (Phase 3). Every route requires a staff role:
//   moderator → content, moderation, communities, events, notifications, help inbox
//   admin     → also users, marketplace, orders, streams, analytics, monetization, settings
//   owner     → also assigning admin/owner roles and resetting the demo data
// Platform settings that the API enforces are applied by `registerPolicy` (see bottom).

import type { Context, Hono } from 'hono';
import {
  EVENT_TYPES, LISTING_CATEGORIES, ORDER_TRANSITIONS, COMMUNITY_CATEGORIES, isValid, newId, paginate, slugify,
  validateAdminUser, validateCommunity, validateEvent, validateListing, validatePlatformSettings, validateStream,
  type Ad, type ActivityItem, type AdminCommunity, type AdminEvent, type AdminListing, type AdminOrder, type AdminOverview, type AdminPost,
  type AdminReport, type AdminStream, type AdminUser, type Comment, type Community, type ContactMessage, type KEvent, type Like,
  type Listing, type LiveStream, type Me, type Membership, type Notification, type Order, type PlatformSettings, type Post,
  type PublicUser, type Report, type Role, type Rsvp, type Trend, type User,
} from '@kaieteur/shared';
import { DEFAULT_SETTINGS } from '@kaieteur/shared/seed';
import type { Store } from './db.ts';
import { can, hashPassword, type Credential } from './auth.ts';
import { bad, fail, nowIso, num, readBody, type Env } from './util.ts';
import { ensureSeeded, isLive } from './seed.ts';
import { demoFigures } from './demo.ts';

const D = 864e5;
const RANK: Record<Role, number> = { member: 0, creator: 1, moderator: 2, admin: 3, owner: 4 };
const MEDIA_RE = /^(\/media\/[\w.-]+|\/uploads\/[\w.-]+)$/;

type Level = 'moderate' | 'admin' | 'owner';
type Q = Record<string, string | undefined>;
type Mini = Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'>;

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);
const lc = (v: unknown) => String(v ?? '').toLowerCase();
const has = (q: string, ...fields: (string | undefined)[]) => !q || fields.some((f) => lc(f).includes(q));
const inRange = (iso: string, from?: string, to?: string) => (!from || iso >= from) && (!to || iso <= `${to}T23:59:59.999Z`);
const byNewest = <T extends { createdAt: string }>(a: T, b: T) => b.createdAt.localeCompare(a.createdAt);

export function getPlatform(store: Store): PlatformSettings {
  return (
    store.get<PlatformSettings>('platform_settings', 'platform') ?? {
      id: 'platform', name: 'Kaieteur El Dorado', tagline: '', url: '', timezone: '(GMT-04:00) Georgetown, Guyana', language: 'English (US)',
      dateFormat: 'MMM D, YYYY', allowRegistration: true, publicProfiles: true, directMessaging: true, maintenanceMode: false,
      platformFeePercent: 15, updatedAt: nowIso(),
    }
  );
}

/** Sends an in-app notification to every active staff member (moderator and up). */
export function notifyStaff(store: Store, n: Omit<Notification, 'id' | 'userId' | 'read' | 'archived' | 'createdAt'>, minRole: Role = 'moderator') {
  for (const u of store.filter<User>('users', (x) => x.status === 'active' && RANK[x.role] >= RANK[minRole])) {
    store.put<Notification>('notifications', { id: newId('n'), userId: u.id, read: false, archived: false, createdAt: nowIso(), ...n });
  }
}

/** Platform settings the API enforces, for every request. Register before the other routes. */
export function registerPolicy(app: Hono<Env>, store: Store) {
  app.use('/api/*', async (c, next) => {
    const p = getPlatform(store);
    const u = c.get('user');
    const staff = can(u, 'moderate');
    const path = c.req.path;
    const method = c.req.method;
    if (p.maintenanceMode && !staff) {
      const write = method !== 'GET' && method !== 'OPTIONS' && path !== '/api/auth/logout';
      if (write && path !== '/api/auth/login') return c.json({ error: 'Kaieteur is down for maintenance. Please try again soon.' }, 503);
    }
    if (!p.allowRegistration && path === '/api/auth/register') return c.json({ error: 'New sign-ups are paused right now. Please try again later.' }, 403);
    if (!p.directMessaging && !staff && method === 'POST' && /^\/api\/threads(\/[^/]+\/messages)?$/.test(path)) {
      return c.json({ error: 'Direct messages are turned off on Kaieteur right now.' }, 403);
    }
    if (!p.publicProfiles && !u && method === 'GET' && /^\/api\/users\/[^/]+$/.test(path)) {
      return c.json({ error: 'Sign in to view profiles.' }, 401);
    }
    await next();
    // Staff are let in during maintenance; everyone else is told why sign-in failed.
    if (p.maintenanceMode && path === '/api/auth/login' && c.res.status === 200) {
      const body = (await c.res.clone().json().catch(() => null)) as { user?: User } | null;
      if (body?.user && RANK[body.user.role] < RANK.moderator) {
        c.res = c.json({ error: 'Kaieteur is down for maintenance. Please try again soon.' }, 503);
      }
    }
  });
}

export function registerAdmin(app: Hono<Env>, store: Store) {
  const need = (c: Context<Env>, level: Level): User => {
    const u = c.get('user');
    if (!u) fail(401, 'Please sign in to continue.');
    if (!can(u, level)) fail(403, 'You do not have permission to do that.');
    return u;
  };
  const users = () => store.all<User>('users');
  const userById = (id?: string) => (id ? store.get<User>('users', id) : null);
  const mini = (id?: string): Mini | undefined => {
    const u = userById(id);
    return u ? { id: u.id, name: u.name, username: u.username, avatar: u.avatar } : undefined;
  };
  const pageOf = <T>(items: T[], q: Q) => paginate(items, num(q.page), Math.min(num(q.pageSize) ?? 10, 100));
  const counts = <T>(items: T[], key: (t: T) => string) => {
    const out: Record<string, number> = { all: items.length };
    for (const i of items) out[key(i)] = (out[key(i)] ?? 0) + 1;
    return out;
  };

  // ── Trend helpers ─────────────────────────────────────────────────
  const now = () => Date.now();
  const trend = (dates: string[]): Trend => {
    const t = now();
    const last = dates.filter((d) => Date.parse(d) > t - 30 * D).length;
    const prev = dates.filter((d) => Date.parse(d) <= t - 30 * D && Date.parse(d) > t - 60 * D).length;
    const spark = Array.from({ length: 14 }, (_, i) => {
      const end = t - (13 - i) * D;
      return dates.filter((d) => Date.parse(d) <= end).length;
    });
    return { value: dates.length, change: prev ? Math.round(((last - prev) / prev) * 100) : last ? 100 : null, spark };
  };
  /** Days between from/to (inclusive), as YYYY-MM-DD strings. Capped at 366. */
  const days = (from: string, to: string) => {
    const out: string[] = [];
    for (let d = Date.parse(`${from}T00:00:00Z`); d <= Date.parse(`${to}T00:00:00Z`) && out.length < 366; d += D) out.push(new Date(d).toISOString().slice(0, 10));
    return out;
  };
  const range = (q: Q) => {
    const ymd = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);
    const to: string = ymd(q.to) ?? new Date().toISOString().slice(0, 10);
    const from: string = ymd(q.from) ?? new Date(Date.parse(to) - 29 * D).toISOString().slice(0, 10);
    if (from > to) fail(400, 'The start date must be before the end date.');
    return { from, to };
  };

  const activity = (limit = 8): ActivityItem[] => {
    const items: ActivityItem[] = [
      ...users().map((u) => ({ kind: 'user' as const, title: 'New user registered', detail: `${u.name} joined from ${u.country || 'somewhere new'}`, actor: mini(u.id), link: `/users?id=${u.id}`, at: u.joinedAt })),
      ...store.all<Post>('posts').map((p) => ({ kind: 'post' as const, title: p.type === 'live' ? 'Live stream posted' : 'New post', detail: p.text.slice(0, 60), actor: mini(p.authorId), link: `/content?id=${p.id}`, at: p.createdAt })),
      ...store.all<Report>('reports').map((r) => ({ kind: 'report' as const, title: `New ${r.targetType} reported`, detail: r.reason, actor: mini(r.reporterId), link: `/moderation?id=${r.id}`, at: r.createdAt })),
      ...store.all<LiveStream>('streams').filter((s) => s.status !== 'scheduled').map((s) => ({ kind: 'stream' as const, title: 'Live stream started', detail: s.title, actor: mini(s.hostId), link: `/streams?id=${s.id}`, at: s.startedAt })),
      ...store.all<Community>('communities').map((x) => ({ kind: 'community' as const, title: 'New community created', detail: x.name, actor: mini(x.ownerId), link: `/communities?id=${x.id}`, at: x.createdAt })),
      ...store.all<KEvent>('events').map((e) => ({ kind: 'event' as const, title: e.status === 'pending' ? 'Event submitted' : 'Event published', detail: e.title, actor: mini(e.organizerId), link: `/events?id=${e.id}`, at: e.createdAt })),
      ...store.all<Listing>('listings').map((l) => ({ kind: 'listing' as const, title: 'Marketplace item listed', detail: l.title, actor: mini(l.sellerId), link: `/marketplace?id=${l.id}`, at: l.createdAt })),
      ...store.all<Order>('orders').map((o) => ({ kind: 'order' as const, title: 'Order placed', detail: `${o.number} · $${o.total.amount}`, actor: mini(o.buyerId), link: `/orders?id=${o.id}`, at: o.createdAt })),
      ...store.all<ContactMessage>('contact_messages').map((m) => ({ kind: 'contact' as const, title: 'Website message', detail: `${m.subject}: ${m.firstName} ${m.lastName}`, link: `/help?id=${m.id}`, at: m.createdAt })),
    ];
    return items.filter((i) => i.at <= nowIso()).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
  };

  // ── Overview & search ─────────────────────────────────────────────
  app.get('/api/admin/overview', (c) => {
    need(c, 'moderate');
    const all = users();
    const posts = store.all<Post>('posts');
    const t = now();
    const months = Array.from({ length: 9 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - (8 - i));
      const end = new Date(d);
      end.setUTCMonth(end.getUTCMonth() + 1);
      return { label: d.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), value: all.filter((u) => u.joinedAt < end.toISOString()).length };
    });
    const demo = demoFigures(store);
    const out: AdminOverview = {
      kpis: {
        users: trend(all.map((u) => u.joinedAt)),
        posts: trend(posts.map((p) => p.createdAt)),
        streams: trend(store.all<LiveStream>('streams').map((s) => s.startedAt).filter((d) => d <= nowIso())),
        communities: trend(store.all<Community>('communities').map((x) => x.createdAt)),
        events: trend(store.all<KEvent>('events').map((e) => e.createdAt)),
        listings: trend(store.all<Listing>('listings').map((l) => l.createdAt)),
      },
      userGrowth: months,
      activeUsers: {
        online: all.filter((u) => u.status === 'active' && t - Date.parse(u.lastActiveAt) < 15 * 60e3).length,
        recent: all.filter((u) => u.status === 'active' && t - Date.parse(u.lastActiveAt) >= 15 * 60e3 && t - Date.parse(u.lastActiveAt) < 7 * D).length,
        inactive: all.filter((u) => u.status !== 'active' || t - Date.parse(u.lastActiveAt) >= 7 * D).length,
        total: all.length,
      },
      content: {
        text: posts.filter((p) => p.type === 'text' || p.type === 'link').length,
        images: posts.filter((p) => p.type === 'image').length,
        videos: posts.filter((p) => p.type === 'video').length,
        streams: posts.filter((p) => p.type === 'live').length + store.all('streams').length,
      },
      activity: activity(6),
      // New posts in the last week and day, for the Content Overview period menu.
      recentContent: Object.fromEntries([7, 1].map((n) => {
        const fresh = posts.filter((p) => t - Date.parse(p.createdAt) < n * D);
        return [n, { text: fresh.filter((p) => p.type === 'text' || p.type === 'link').length, images: fresh.filter((p) => p.type === 'image').length, videos: fresh.filter((p) => p.type === 'video').length, streams: fresh.filter((p) => p.type === 'live').length }];
      })),
      uptime: demo.doc ? '99.9%' : null,
      pending: {
        reports: store.filter<Report>('reports', (r) => r.status === 'pending' || r.status === 'under-review' || r.status === 'escalated').length,
        events: store.filter<KEvent>('events', (e) => e.status === 'pending').length,
        communities: store.filter<Community>('communities', (x) => x.status === 'pending').length,
        listings: store.filter<Listing>('listings', (l) => l.status === 'pending').length,
        messages: store.filter<ContactMessage>('contact_messages', (m) => m.status === 'new').length,
      },
    };
    if (demo.doc) {
      for (const [key, k] of Object.entries(out.kpis)) Object.assign(k, { value: demo.value(`overview.${key}`, k.value), change: demo.change(`overview.${key}`, k.change), spark: demo.doc.spark });
      const grown = out.kpis.users.value - demo.doc.figures['overview.users']![0];
      const series = demo.doc.userGrowth as AdminOverview['userGrowth'];
      out.userGrowth = series.map((p, i) => (i === series.length - 1 ? { ...p, value: p.value + grown } : p));
      const a = out.activeUsers;
      a.online = demo.value('active.online', a.online);
      a.recent = demo.value('active.recent', a.recent);
      a.inactive = demo.value('active.inactive', a.inactive);
      a.total = a.online + a.recent + a.inactive;
      for (const key of ['text', 'images', 'videos', 'streams'] as const) out.content[key] = demo.value(`content.${key}`, out.content[key]);
      // Anything that happens after the demo data was loaded is listed above the sample activity.
      out.activity = [...activity(20).filter((x) => x.at > demo.doc!.since), ...(demo.doc.activity as ActivityItem[])].slice(0, 6);
      demo.save();
    }
    return c.json(out);
  });

  // ── Ads created in the app, for review ───────────────────────────
  app.get('/api/admin/ads', (c) => {
    need(c, 'admin');
    return c.json(store.all<Ad>('ads').sort(byNewest).map((a) => ({ ...a, owner: mini(a.ownerId) })));
  });

  app.patch('/api/admin/ads/:id', async (c) => {
    need(c, 'admin');
    const ad = store.get<Ad>('ads', c.req.param('id'));
    if (!ad) fail(404, 'Ad not found.');
    const status = (await readBody(c)).status;
    if (!['active', 'rejected', 'ended'].includes(status)) return bad(c, { status: 'Choose a valid status.' });
    return c.json(store.patch<Ad>('ads', ad.id, { status }));
  });

  app.get('/api/admin/activity', (c) => {
    need(c, 'moderate');
    return c.json(activity(Math.min(num(c.req.query('limit')) ?? 30, 100)));
  });

  app.get('/api/admin/search', (c) => {
    const me = need(c, 'moderate');
    const q = lc(c.req.query('q')).trim();
    if (q.length < 2) return c.json({ users: [], posts: [], communities: [], events: [], listings: [] });
    const admin = can(me, 'admin');
    return c.json({
      users: admin ? users().filter((u) => has(q, u.name, u.username, u.email)).slice(0, 5).map((u) => ({ id: u.id, title: u.name, subtitle: `@${u.username}`, image: u.avatar })) : [],
      posts: store.all<Post>('posts').filter((p) => has(q, p.text, p.location)).sort(byNewest).slice(0, 5).map((p) => ({ id: p.id, title: p.text.slice(0, 60), subtitle: mini(p.authorId)?.name ?? '', image: p.media[0] })),
      communities: store.all<Community>('communities').filter((x) => has(q, x.name, x.tagline)).slice(0, 5).map((x) => ({ id: x.id, title: x.name, subtitle: x.category, image: x.image })),
      events: store.all<KEvent>('events').filter((e) => has(q, e.title, e.location.name)).slice(0, 5).map((e) => ({ id: e.id, title: e.title, subtitle: e.location.name, image: e.image })),
      listings: admin ? store.all<Listing>('listings').filter((l) => has(q, l.title, l.category)).slice(0, 5).map((l) => ({ id: l.id, title: l.title, subtitle: `$${l.price.amount}`, image: l.image })) : [],
    });
  });

  // ── Users ─────────────────────────────────────────────────────────
  const reportsAgainst = (id: string) => store.filter<Report>('reports', (r) => r.reportedUserId === id).length;
  const adminUser = (u: User): AdminUser => {
    const { settings: _s, onboarded: _o, ...rest } = u as Me;
    return { ...rest, reportsAgainst: reportsAgainst(u.id) };
  };

  app.get('/api/admin/users', (c) => {
    need(c, 'admin');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = users();
    const tabbed = (u: User) =>
      !q.tab || q.tab === 'all' ? true : q.tab === 'reported' ? reportsAgainst(u.id) > 0 : u.status === q.tab;
    let items = all.filter((u) => tabbed(u) && has(term, u.name, u.username, u.email) && (!q.role || u.role === q.role) && (!q.status || u.status === q.status) && (!q.country || u.country === q.country));
    const sorts: Record<string, (a: User, b: User) => number> = {
      newest: (a, b) => b.joinedAt.localeCompare(a.joinedAt),
      oldest: (a, b) => a.joinedAt.localeCompare(b.joinedAt),
      name: (a, b) => a.name.localeCompare(b.name),
      active: (a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt),
    };
    items = items.sort(sorts[q.sort ?? ''] ?? sorts.newest);
    const page = pageOf(items.map(adminUser), q);
    const tabCounts = { ...counts(all, (u) => u.status), reported: all.filter((u) => reportsAgainst(u.id) > 0).length };
    const demo = demoFigures(store);
    const total = trend(all.map((u) => u.joinedAt));
    const kpis = {
      total: { ...total, value: demo.value('users.total', total.value), change: demo.change('users.total', total.change) },
      active: demo.value('users.active', all.filter((u) => u.status === 'active').length),
      newUsers: demo.value('users.newUsers', all.filter((u) => now() - Date.parse(u.joinedAt) < 30 * D).length),
      inactive: demo.value('users.inactive', all.filter((u) => u.status === 'inactive').length),
      reported: demo.value('users.reported', tabCounts.reported),
      banned: demo.value('users.banned', all.filter((u) => u.status === 'banned').length),
    };
    const changes = Object.fromEntries(['active', 'newUsers', 'inactive', 'reported', 'banned'].map((k) => [k, demo.change(`users.${k}`, null)]));
    demo.save();
    return c.json({
      ...page,
      changes,
      counts: tabCounts,
      countries: [...new Set(all.map((u) => u.country).filter(Boolean))].sort(),
      kpis,
    });
  });

  app.get('/api/admin/users/:id', (c) => {
    need(c, 'admin');
    const u = userById(c.req.param('id'));
    if (!u) fail(404, 'User not found.');
    const posts = store.filter<Post>('posts', (p) => p.authorId === u.id).sort(byNewest);
    const comments = store.filter<Comment>('comments', (x) => x.authorId === u.id).length;
    const reports = store.filter<Report>('reports', (r) => r.reportedUserId === u.id).sort(byNewest);
    const timeline: ActivityItem[] = [
      { kind: 'user' as const, title: 'Joined Kaieteur', detail: u.location, link: `/users?id=${u.id}`, at: u.joinedAt },
      ...posts.slice(0, 10).map((p) => ({ kind: 'post' as const, title: `Posted (${p.type})`, detail: p.text.slice(0, 60), link: `/content?id=${p.id}`, at: p.createdAt })),
      ...store.filter<Comment>('comments', (x) => x.authorId === u.id).map((x) => ({ kind: 'post' as const, title: 'Commented', detail: x.text.slice(0, 60), link: `/content?id=${x.postId}`, at: x.createdAt })),
      ...store.filter<Membership>('memberships', (m) => m.userId === u.id).map((m) => ({ kind: 'community' as const, title: 'Joined a community', detail: store.get<Community>('communities', m.communityId)?.name ?? '', link: `/communities?id=${m.communityId}`, at: m.joinedAt })),
    ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15);
    return c.json({
      user: adminUser(u),
      stats: { posts: posts.length, comments, followers: u.followers, following: u.following },
      posts: posts.slice(0, 6).map((p) => adminPost(p)),
      reports: reports.map((r) => adminReport(r)),
      activity: timeline,
    });
  });

  /** Role rules: only owners can grant or change admin/owner roles, and nobody changes their own role or status. */
  const checkRoleChange = (actor: User, target: User | null, role?: string, status?: string) => {
    if (target && target.id === actor.id && ((role && role !== target.role) || (status && status !== target.status))) fail(403, 'You can\'t change your own role or status.');
    const elevated = (r?: string) => r === 'admin' || r === 'owner';
    if ((elevated(role) || elevated(target?.role)) && actor.role !== 'owner') fail(403, 'Only the owner can manage admin accounts.');
  };

  app.post('/api/admin/users', async (c) => {
    const me = need(c, 'admin');
    const b = await readBody(c);
    const input = { name: str(b.name, 80), username: lc(str(b.username, 40)), email: lc(str(b.email, 120)), role: b.role, status: b.status ?? 'active', country: str(b.country, 60), location: str(b.location, 80), phone: str(b.phone, 30), password: typeof b.password === 'string' ? b.password : undefined };
    const errors = validateAdminUser(input, true);
    if (store.find<User>('users', (u) => u.username === input.username)) errors.username = 'That username is taken.';
    if (store.find<Credential>('credentials', (x) => x.email === input.email)) errors.email = 'An account with this email already exists.';
    if (!isValid(errors)) return bad(c, errors);
    checkRoleChange(me, null, input.role);
    const t = nowIso();
    const user = {
      id: newId('u'), name: input.name!, username: input.username, email: input.email, avatar: '', bio: '', location: input.location ?? '', country: input.country ?? '',
      phone: input.phone, language: 'English', role: input.role as Role, status: input.status as User['status'], verified: false, interests: [], followers: 0, following: 0,
      postsCount: 0, joinedAt: t, lastActiveAt: t, settings: structuredClone(DEFAULT_SETTINGS), onboarded: false,
    } as Me;
    store.put('users', user);
    store.put<Credential>('credentials', { id: user.id, email: user.email, hash: await hashPassword(input.password!) });
    return c.json(adminUser(user), 201);
  });

  app.patch('/api/admin/users/:id', async (c) => {
    const me = need(c, 'admin');
    const u = userById(c.req.param('id'));
    if (!u) fail(404, 'User not found.');
    const b = await readBody(c);
    const input = {
      name: str(b.name, 80) ?? u.name, username: b.username !== undefined ? lc(str(b.username, 40)) : u.username, email: b.email !== undefined ? lc(str(b.email, 120)) : u.email,
      role: b.role ?? u.role, status: b.status ?? u.status, country: str(b.country, 60) ?? u.country, location: str(b.location, 80) ?? u.location,
      phone: b.phone !== undefined ? str(b.phone, 30) : u.phone,
    };
    const errors = validateAdminUser(input, false);
    if (input.username !== u.username && store.find<User>('users', (x) => x.username === input.username)) errors.username = 'That username is taken.';
    if (input.email !== u.email && store.find<Credential>('credentials', (x) => x.email === input.email && x.id !== u.id)) errors.email = 'An account with this email already exists.';
    if (!isValid(errors)) return bad(c, errors);
    checkRoleChange(me, u, input.role, input.status);
    const next = store.patch<User>('users', u.id, { ...input, role: input.role as Role, status: input.status as User['status'], verified: typeof b.verified === 'boolean' ? b.verified : u.verified })!;
    const cred = store.get<Credential>('credentials', u.id);
    if (cred && cred.email !== input.email) store.patch<Credential>('credentials', u.id, { email: input.email });
    if (next.status === 'banned' || next.status === 'inactive') revokeSessions(u.id);
    return c.json(adminUser(next));
  });

  const revokeSessions = (userId: string, except?: string) => {
    for (const s of store.filter<{ id: string; userId: string }>('sessions', (s) => s.userId === userId && s.id !== except)) store.remove('sessions', s.id);
  };

  /** Moderators can ban members and creators; admins and owners are protected by checkRoleChange. */
  const setBan = (c: Context<Env>, banned: boolean) => {
    const me = need(c, 'moderate');
    const u = userById(c.req.param('id'));
    if (!u) fail(404, 'User not found.');
    if (u.id === me.id) fail(403, 'You can\'t ban yourself.');
    if (RANK[u.role] >= RANK.moderator && RANK[me.role] <= RANK[u.role]) fail(403, 'You can\'t ban a team member with the same or a higher role.');
    const next = store.patch<User>('users', u.id, { status: banned ? 'banned' : 'active' })!;
    if (banned) revokeSessions(u.id);
    return c.json(adminUser(next));
  };
  app.post('/api/admin/users/:id/ban', (c) => setBan(c, true));
  app.post('/api/admin/users/:id/unban', (c) => setBan(c, false));

  // ── Posts & content ──────────────────────────────────────────────
  const adminPost = (p: Post): AdminPost => ({
    ...p,
    author: mini(p.authorId) ?? { id: p.authorId, name: 'Deleted user', username: '', avatar: '' },
    communityName: p.communityLabel ?? (p.communityId ? store.get<Community>('communities', p.communityId)?.name : undefined),
    reports: store.filter<Report>('reports', (r) => r.targetType === 'post' && r.targetId === p.id).length,
  });

  app.get('/api/admin/posts', (c) => {
    need(c, 'moderate');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<Post>('posts');
    let items = all.filter((p) => {
      const typeOk = !q.type || q.type === 'all' || (q.type === 'text' ? p.type === 'text' : q.type === 'link' ? p.type === 'link' : p.type === q.type);
      const author = userById(p.authorId);
      return typeOk && (!q.status || p.status === q.status) && (!q.community || adminPost(p).communityName === q.community) && (!q.communityId || p.communityId === q.communityId) && inRange(p.createdAt, q.from, q.to) && has(term, p.title, p.text, author?.name, author?.username, p.tags.join(' '));
    });
    const sorts: Record<string, (a: Post, b: Post) => number> = {
      newest: byNewest,
      oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
      engagement: (a, b) => b.likes + b.comments - (a.likes + a.comments),
    };
    items = items.sort(sorts[q.sort ?? ''] ?? byNewest);
    const demo = demoFigures(store);
    const total = trend(all.map((p) => p.createdAt));
    const kpis = {
      total: { ...total, value: demo.value('posts.total', total.value), change: demo.change('posts.total', total.change) },
      published: demo.value('posts.published', all.filter((p) => p.status === 'published').length),
      pending: demo.value('posts.pending', all.filter((p) => p.status === 'pending').length),
      flagged: demo.value('posts.flagged', all.filter((p) => p.status === 'flagged').length),
      removed: demo.value('posts.removed', all.filter((p) => p.status === 'removed' || p.status === 'hidden').length),
    };
    const changes = Object.fromEntries(['published', 'pending', 'flagged', 'removed'].map((k) => [k, demo.change(`posts.${k}`, null)]));
    demo.save();
    return c.json({
      ...pageOf(items.map(adminPost), q),
      counts: counts(all, (p) => p.status),
      types: counts(all, (p) => p.type),
      communities: [...new Set(all.map((p) => adminPost(p).communityName).filter((n): n is string => !!n))].sort(),
      kpis,
      changes,
    });
  });

  app.get('/api/admin/posts/:id', (c) => {
    need(c, 'moderate');
    const p = store.get<Post>('posts', c.req.param('id'));
    if (!p) fail(404, 'Post not found.');
    const comments = store.filter<Comment>('comments', (x) => x.postId === p.id).sort(byNewest).slice(0, 20).map((x) => ({ ...x, author: mini(x.authorId) }));
    return c.json({ post: adminPost(p), comments });
  });

  app.patch('/api/admin/posts/:id', async (c) => {
    need(c, 'moderate');
    const p = store.get<Post>('posts', c.req.param('id'));
    if (!p) fail(404, 'Post not found.');
    const b = await readBody(c);
    const changes: Partial<Post> = {};
    if (b.status !== undefined) {
      if (!['published', 'pending', 'flagged', 'removed', 'hidden'].includes(b.status)) return bad(c, { status: 'Choose a valid status.' });
      changes.status = b.status;
    }
    if (b.text !== undefined) {
      const text = str(b.text, 2000) ?? '';
      if (!text && !p.media.length) return bad(c, { text: 'A post without photos needs some text.' });
      changes.text = text;
    }
    const next = store.patch<Post>('posts', p.id, changes)!;
    if (changes.status === 'removed' && p.status !== 'removed') {
      store.put<Notification>('notifications', { id: newId('n'), userId: p.authorId, type: 'moderation', title: 'Your post was removed', body: 'It didn\'t meet the Community Guidelines.', read: false, archived: false, createdAt: nowIso() });
    }
    return c.json(adminPost(next));
  });

  app.delete('/api/admin/posts/:id', (c) => {
    need(c, 'admin');
    const p = store.get<Post>('posts', c.req.param('id'));
    if (!p) fail(404, 'Post not found.');
    for (const x of store.filter<Comment>('comments', (x) => x.postId === p.id)) store.remove('comments', x.id);
    for (const x of store.filter<Like>('likes', (x) => x.postId === p.id)) store.remove('likes', x.id);
    store.remove('posts', p.id);
    const author = userById(p.authorId);
    if (author) store.patch<User>('users', author.id, { postsCount: Math.max(0, author.postsCount - 1) });
    return c.json({ ok: true });
  });

  // ── Communities ──────────────────────────────────────────────────
  const pendingRequests = (id: string) => store.filter<{ id: string; communityId: string }>('join_requests', (r) => r.communityId === id).length;
  const adminCommunity = (x: Community): AdminCommunity => ({
    ...x, owner: mini(x.ownerId), pendingRequests: pendingRequests(x.id),
    reports: store.filter<Report>('reports', (r) => r.targetType === 'community' && r.targetId === x.id && r.status !== 'resolved' && r.status !== 'dismissed').length,
  });

  app.get('/api/admin/communities', (c) => {
    need(c, 'moderate');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<Community>('communities');
    const isReported = (x: Community) => x.status === 'reported' || adminCommunity(x).reports > 0;
    let items = all.filter((x) => (!q.tab || q.tab === 'all' || (q.tab === 'reported' ? isReported(x) : x.status === q.tab)) && (!q.category || x.category === q.category) && (!q.privacy || x.privacy === q.privacy) && (!q.status || x.status === q.status) && has(term, x.name, x.tagline, x.description));
    const sorts: Record<string, (a: Community, b: Community) => number> = {
      newest: byNewest, oldest: (a, b) => a.createdAt.localeCompare(b.createdAt), members: (a, b) => b.memberCount - a.memberCount, name: (a, b) => a.name.localeCompare(b.name),
    };
    items = items.sort(sorts[q.sort ?? ''] ?? byNewest);
    const demo = demoFigures(store);
    const total = trend(all.map((x) => x.createdAt));
    const kpis = {
      total: { ...total, value: demo.value('communities.total', total.value), change: demo.change('communities.total', total.change) },
      active: demo.value('communities.active', all.filter((x) => x.status === 'active').length),
      pending: demo.value('communities.pending', all.filter((x) => x.status === 'pending').length),
      reported: demo.value('communities.reported', all.filter(isReported).length),
    };
    const changes = Object.fromEntries(['active', 'pending', 'reported'].map((k) => [k, demo.change(`communities.${k}`, null)]));
    demo.save();
    return c.json({
      ...pageOf(items.map(adminCommunity), q),
      counts: { ...counts(all, (x) => x.status), reported: all.filter(isReported).length },
      kpis,
      changes,
      analytics: demo.doc?.communityAnalytics ?? null,
    });
  });

  app.get('/api/admin/communities/:id', (c) => {
    need(c, 'moderate');
    const x = store.get<Community>('communities', c.req.param('id'));
    if (!x) fail(404, 'Community not found.');
    const members = store.filter<Membership>('memberships', (m) => m.communityId === x.id).sort((a, b) => b.joinedAt.localeCompare(a.joinedAt));
    const requests = store.filter<{ id: string; userId: string; communityId: string; createdAt: string }>('join_requests', (r) => r.communityId === x.id);
    const posts = store.filter<Post>('posts', (p) => p.communityId === x.id);
    return c.json({
      community: adminCommunity(x),
      members: members.slice(0, 12).map((m) => ({ ...mini(m.userId), role: m.role, joinedAt: m.joinedAt })).filter((m) => m.id),
      requests: requests.map((r) => ({ ...mini(r.userId), requestedAt: r.createdAt })).filter((r) => r.id),
      stats: { members: x.memberCount, posts: Math.max(x.postCount, posts.length), postsToday: (x.postsToday ?? 0) + posts.filter((p) => now() - Date.parse(p.createdAt) < D).length },
    });
  });

  const readCommunity = (b: Record<string, any>, base?: Community) => ({
    name: str(b.name, 80) ?? base?.name, tagline: str(b.tagline, 120) ?? base?.tagline, description: str(b.description, 1200) ?? base?.description,
    category: COMMUNITY_CATEGORIES.includes(b.category) ? b.category : b.category === undefined ? base?.category : undefined,
    privacy: b.privacy ?? base?.privacy, image: typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : base?.image,
  });

  app.post('/api/admin/communities', async (c) => {
    const me = need(c, 'admin');
    const input = readCommunity(await readBody(c));
    const errors = validateCommunity(input);
    if (!isValid(errors)) return bad(c, errors);
    let slug = slugify(input.name!);
    while (store.find<Community>('communities', (x) => x.slug === slug)) slug = `${slugify(input.name!).slice(0, 40)}-${Math.floor(Math.random() * 1000)}`;
    const x: Community = {
      id: `c_${slug}`, slug, name: input.name!, tagline: input.tagline!, description: input.description!, category: input.category!, image: input.image ?? '/media/hero-communities.webp',
      privacy: input.privacy as Community['privacy'], status: 'active', memberCount: 1, postCount: 0, ownerId: me.id, featured: false, trending: false, createdAt: nowIso(),
    };
    store.put('communities', x);
    store.put<Membership>('memberships', { id: `${me.id}_${x.id}`, userId: me.id, communityId: x.id, role: 'owner', joinedAt: nowIso() });
    return c.json(adminCommunity(x), 201);
  });

  app.patch('/api/admin/communities/:id', async (c) => {
    need(c, 'moderate');
    const x = store.get<Community>('communities', c.req.param('id'));
    if (!x) fail(404, 'Community not found.');
    const b = await readBody(c);
    const input = readCommunity(b, x);
    const errors = validateCommunity(input);
    if (!isValid(errors)) return bad(c, errors);
    const changes: Partial<Community> = { ...input, privacy: input.privacy as Community['privacy'], category: input.category! };
    if (b.status !== undefined) {
      if (!['active', 'pending', 'archived', 'reported'].includes(b.status)) return bad(c, { status: 'Choose a valid status.' });
      changes.status = b.status;
    }
    if (typeof b.featured === 'boolean') changes.featured = b.featured;
    const next = store.patch<Community>('communities', x.id, changes)!;
    if (x.status === 'pending' && next.status === 'active') {
      store.put<Notification>('notifications', { id: newId('n'), userId: x.ownerId, type: 'community', title: 'Your community was approved', body: `${x.name} is now live on Kaieteur.`, link: `/communities/${x.slug}`, read: false, archived: false, createdAt: nowIso() });
    }
    return c.json(adminCommunity(next));
  });

  app.delete('/api/admin/communities/:id', (c) => {
    need(c, 'admin');
    const x = store.get<Community>('communities', c.req.param('id'));
    if (!x) fail(404, 'Community not found.');
    for (const m of store.filter<Membership>('memberships', (m) => m.communityId === x.id)) store.remove('memberships', m.id);
    for (const r of store.filter<{ id: string; communityId: string }>('join_requests', (r) => r.communityId === x.id)) store.remove('join_requests', r.id);
    for (const p of store.filter<Post>('posts', (p) => p.communityId === x.id)) store.patch<Post>('posts', p.id, { communityId: undefined });
    store.remove('communities', x.id);
    return c.json({ ok: true });
  });

  app.post('/api/admin/communities/:id/requests/:userId', async (c) => {
    need(c, 'moderate');
    const x = store.get<Community>('communities', c.req.param('id'));
    const reqId = `${c.req.param('userId')}_${c.req.param('id')}`;
    if (!x || !store.get('join_requests', reqId)) fail(404, 'Request not found.');
    const b = await readBody(c);
    store.remove('join_requests', reqId);
    if (b.approve === true) {
      store.put<Membership>('memberships', { id: reqId, userId: c.req.param('userId'), communityId: x.id, role: 'member', joinedAt: nowIso() });
      store.patch<Community>('communities', x.id, { memberCount: x.memberCount + 1 });
      store.put<Notification>('notifications', { id: newId('n'), userId: c.req.param('userId'), type: 'community', title: x.name, body: 'Your request to join was approved.', link: `/communities/${x.slug}`, read: false, archived: false, createdAt: nowIso() });
    }
    return c.json({ ok: true, approved: b.approve === true });
  });

  app.post('/api/admin/communities/:id/announce', async (c) => {
    const me = need(c, 'moderate');
    const x = store.get<Community>('communities', c.req.param('id'));
    if (!x) fail(404, 'Community not found.');
    const text = str((await readBody(c)).text, 280);
    if (!text || text.length < 5) return bad(c, { text: 'Write an announcement (at least 5 characters).' });
    const members = store.filter<Membership>('memberships', (m) => m.communityId === x.id && m.userId !== me.id);
    for (const m of members) {
      store.put<Notification>('notifications', { id: newId('n'), userId: m.userId, type: 'community', actorId: me.id, title: `${x.name} announcement`, body: text, image: x.image, link: `/communities/${x.slug}`, read: false, archived: false, createdAt: nowIso() });
    }
    return c.json({ ok: true, sent: members.length });
  });

  // ── Events ───────────────────────────────────────────────────────
  const adminEvent = (e: KEvent): AdminEvent => ({ ...e, organizer: mini(e.organizerId), rsvpCount: store.filter<Rsvp>('rsvps', (r) => r.eventId === e.id).length });

  app.get('/api/admin/events', (c) => {
    need(c, 'moderate');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const t = nowIso();
    const all = store.all<KEvent>('events');
    const tabs: Record<string, (e: KEvent) => boolean> = {
      all: () => true,
      upcoming: (e) => e.startDate > t && ['published', 'scheduled'].includes(e.status),
      ongoing: (e) => e.startDate <= t && e.endDate >= t && e.status === 'published',
      past: (e) => e.endDate < t || e.status === 'completed',
      pending: (e) => e.status === 'pending',
      featured: (e) => e.featured,
      cancelled: (e) => e.status === 'cancelled' || e.status === 'rejected',
      // Events can't be reported in the app yet; the tab fills once they can.
      reported: (e) => store.find<Report>('reports', (r) => r.targetId === e.id) != null,
    };
    const category = (e: KEvent) => e.tag ?? EVENT_TYPES.find((x) => x.id === e.type)?.label ?? e.type;
    const tab = tabs[q.tab ?? ''] ?? tabs.all;
    let items = all.filter((e) => tab(e) && (!q.type || e.type === q.type) && (!q.country || e.location.country === q.country) && (!q.status || (q.status === 'featured' ? e.featured : e.status === q.status)) && (!q.category || category(e) === q.category) && (!q.location || e.location.name === q.location) && (!q.from || e.startDate >= q.from) && (!q.to || e.startDate <= `${q.to}T23:59:59Z`) && has(term, e.title, e.location.name, userById(e.organizerId)?.name));
    items = items.sort(q.sort === 'newest' ? byNewest : (a, b) => a.startDate.localeCompare(b.startDate));
    const demo = demoFigures(store);
    const total = trend(all.map((e) => e.createdAt));
    const kpis = {
      total: { ...total, value: demo.value('events.total', total.value), change: demo.change('events.total', total.change) },
      upcoming: demo.value('events.upcoming', all.filter(tabs.upcoming).length),
      completed: demo.value('events.completed', all.filter(tabs.past).length),
      pending: demo.value('events.pending', all.filter(tabs.pending).length),
    };
    const changes = Object.fromEntries(['upcoming', 'completed', 'pending'].map((k) => [k, demo.change(`events.${k}`, null)]));
    demo.save();
    return c.json({
      ...pageOf(items.map(adminEvent), q),
      counts: Object.fromEntries(Object.entries(tabs).map(([k, f]) => [k, all.filter(f).length])),
      countries: [...new Set(all.map((e) => e.location.country))].sort(),
      categories: [...new Set(all.map(category))].sort(),
      locations: [...new Set(all.map((e) => e.location.name))].sort(),
      kpis,
      changes,
      analytics: demo.doc?.eventAnalytics ?? null,
    });
  });

  app.get('/api/admin/events/:id', (c) => {
    need(c, 'moderate');
    const e = store.get<KEvent>('events', c.req.param('id'));
    if (!e) fail(404, 'Event not found.');
    const rsvps = store.filter<Rsvp>('rsvps', (r) => r.eventId === e.id);
    const to = new Date().toISOString().slice(0, 10);
    const series = days(new Date(Date.now() - 29 * D).toISOString().slice(0, 10), to).map((d) => ({ label: d, value: rsvps.filter((r) => r.createdAt.slice(0, 10) <= d).length }));
    return c.json({ event: adminEvent(e), series, attendees: rsvps.slice(0, 12).map((r) => ({ ...mini(r.userId), status: r.status })).filter((a) => a.id) });
  });

  const readEvent = (b: Record<string, any>) => ({
    title: str(b.title, 200), description: str(b.description, 3000), type: EVENT_TYPES.some((t) => t.id === b.type) ? b.type : undefined,
    startDate: str(b.startDate, 40), endDate: str(b.endDate, 40), locationName: str(b.locationName, 100), country: str(b.country, 60),
    online: b.online === true, price: b.price === '' || b.price == null ? 0 : Number(b.price), capacity: Number(b.capacity),
    image: typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : undefined,
  });
  const eventFields = (input: ReturnType<typeof readEvent>) => {
    const start = new Date(input.startDate!);
    const end = input.endDate ? new Date(input.endDate) : new Date(start.getTime() + 3 * 3.6e6);
    return {
      title: input.title!, description: input.description!, summary: input.description!.split(/[.\n]/)[0].slice(0, 140), type: input.type,
      kind: (end.getTime() - start.getTime() > D ? 'trip' : 'event') as KEvent['kind'], startDate: start.toISOString(), endDate: end.toISOString(),
      location: input.online ? { name: 'Online', country: 'Online' } : { name: input.locationName!, country: input.country! }, online: input.online,
      price: { amount: input.price, currency: 'USD' as const }, capacity: input.capacity, ...(input.image ? { image: input.image } : {}),
    };
  };

  app.post('/api/admin/events', async (c) => {
    const me = need(c, 'moderate');
    const input = readEvent(await readBody(c));
    const errors = validateEvent(input);
    if (!isValid(errors)) return bad(c, errors);
    let slug = slugify(input.title!);
    while (store.find<KEvent>('events', (x) => x.slug === slug)) slug = `${slugify(input.title!).slice(0, 50)}-${Math.floor(Math.random() * 1000)}`;
    const e: KEvent = {
      id: `e_${slug}`, slug, image: '/media/e-hiking-group.webp', ...eventFields(input), goingCount: 0, interestedCount: 0, organizerId: me.id,
      status: 'published', featured: false, tags: [], createdAt: nowIso(),
    } as KEvent;
    store.put('events', e);
    return c.json(adminEvent(e), 201);
  });

  app.patch('/api/admin/events/:id', async (c) => {
    need(c, 'moderate');
    const e = store.get<KEvent>('events', c.req.param('id'));
    if (!e) fail(404, 'Event not found.');
    const b = await readBody(c);
    let changes: Partial<KEvent> = {};
    if (b.title !== undefined || b.description !== undefined || b.startDate !== undefined) {
      const input = readEvent({
        title: e.title, description: e.description, type: e.type, startDate: e.startDate, endDate: e.endDate, locationName: e.location.name, country: e.location.country,
        online: e.online, price: e.price.amount, capacity: e.capacity, ...b,
      });
      // Past events may be edited without moving their date into the future.
      const errors = validateEvent(input, new Date(Math.min(Date.now(), Date.parse(e.startDate))));
      if (!isValid(errors)) return bad(c, errors);
      changes = eventFields(input) as Partial<KEvent>;
    }
    if (b.status !== undefined) {
      if (!['published', 'pending', 'scheduled', 'cancelled', 'completed', 'rejected'].includes(b.status)) return bad(c, { status: 'Choose a valid status.' });
      changes.status = b.status;
    }
    if (typeof b.featured === 'boolean') changes.featured = b.featured;
    if (b.status !== undefined) changes.adminLabel = undefined;
    if (typeof b.featured === 'boolean') changes.adminLabel = undefined;
    const next = store.patch<KEvent>('events', e.id, changes)!;
    if (e.status === 'pending' && (next.status === 'published' || next.status === 'rejected')) {
      const ok = next.status === 'published';
      store.put<Notification>('notifications', { id: newId('n'), userId: e.organizerId, type: 'event', title: ok ? 'Your event was approved' : 'Your event wasn\'t approved', body: ok ? `${e.title} is now live.` : `${e.title} didn't meet the event guidelines.`, image: e.image, link: ok ? `/events/${e.slug}` : undefined, read: false, archived: false, createdAt: nowIso() });
    }
    return c.json(adminEvent(next));
  });

  app.delete('/api/admin/events/:id', (c) => {
    need(c, 'admin');
    const e = store.get<KEvent>('events', c.req.param('id'));
    if (!e) fail(404, 'Event not found.');
    for (const r of store.filter<Rsvp>('rsvps', (r) => r.eventId === e.id)) store.remove('rsvps', r.id);
    store.remove('events', e.id);
    return c.json({ ok: true });
  });

  // ── Marketplace & orders ─────────────────────────────────────────
  const adminListing = (l: Listing): AdminListing => ({ ...l, seller: mini(l.sellerId) });

  app.get('/api/admin/listings', (c) => {
    need(c, 'admin');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<Listing>('listings');
    let items = all.filter((l) => (!q.kind || q.kind === 'all' || l.kind === q.kind) && (!q.category || l.category === q.category) && (!q.status || l.status === q.status) && (!q.location || l.location === q.location) && has(term, l.title, l.subtitle, l.location, userById(l.sellerId)?.name));
    const sorts: Record<string, (a: Listing, b: Listing) => number> = {
      newest: byNewest, price: (a, b) => b.price.amount - a.price.amount, views: (a, b) => b.views - a.views,
    };
    items = items.sort(sorts[q.sort ?? ''] ?? byNewest);
    const orders = store.all<Order>('orders');
    const sold = orders.filter((o) => ['paid', 'shipped', 'completed'].includes(o.status));
    const cats = counts(all, (l) => l.category);
    delete cats.all;
    const to = new Date().toISOString().slice(0, 10);
    const demo = demoFigures(store);
    const total = trend(all.map((l) => l.createdAt));
    const kpis = {
      total: { ...total, value: demo.value('listings.total', total.value), change: demo.change('listings.total', total.change) },
      active: demo.value('listings.active', all.filter((l) => l.status === 'active').length),
      sold: demo.value('listings.sold', sold.reduce((n, o) => n + o.quantity, 0)),
      sellers: demo.value('listings.sellers', new Set(all.filter((l) => l.status === 'active').map((l) => l.sellerId)).size),
    };
    const changes = Object.fromEntries(['active', 'sold', 'sellers'].map((k) => [k, demo.change(`listings.${k}`, null)]));
    demo.save();
    return c.json({
      ...pageOf(items.map(adminListing), q),
      changes,
      demo: demo.doc?.marketplace ?? null,
      counts: counts(all, (l) => l.kind),
      locations: [...new Set(all.map((l) => l.location))].sort(),
      kpis,
      overview: {
        series: days(new Date(Date.now() - 29 * D).toISOString().slice(0, 10), to).map((d) => ({ label: d, value: all.filter((l) => l.createdAt.slice(0, 10) <= d).length })),
        views: all.reduce((n, l) => n + l.views, 0),
        orders: orders.length,
        revenue: sold.reduce((n, o) => n + o.total.amount, 0),
      },
      topCategories: Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([category, count]) => ({ category, count })),
    });
  });

  const readListing = (b: Record<string, any>, base?: Listing) => ({
    title: str(b.title, 100) ?? base?.title, subtitle: str(b.subtitle, 140) ?? base?.subtitle ?? '',
    kind: ['product', 'service', 'experience', 'local-business', 'job', 'rental'].includes(b.kind) ? b.kind : b.kind === undefined ? base?.kind : undefined,
    category: (LISTING_CATEGORIES as readonly string[]).includes(b.category) ? b.category : b.category === undefined ? base?.category : undefined,
    price: b.price === undefined ? base?.price.amount : Number(b.price), location: str(b.location, 80) ?? base?.location,
    image: typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : base?.image,
  });

  app.post('/api/admin/listings', async (c) => {
    const me = need(c, 'admin');
    const b = await readBody(c);
    const input = readListing(b);
    const errors = validateListing(input);
    const seller = b.sellerId ? userById(String(b.sellerId)) : me;
    if (!seller) errors.sellerId = 'Choose a seller.';
    if (!isValid(errors)) return bad(c, errors);
    const l: Listing = {
      id: newId('l'), title: input.title!, subtitle: input.subtitle, kind: input.kind, category: input.category!, price: { amount: input.price!, currency: 'USD' },
      sellerId: seller!.id, location: input.location!, image: input.image ?? '/media/f-local-market.webp', status: 'active', views: 0, createdAt: nowIso(),
    };
    store.put('listings', l);
    return c.json(adminListing(l), 201);
  });

  app.patch('/api/admin/listings/:id', async (c) => {
    need(c, 'admin');
    const l = store.get<Listing>('listings', c.req.param('id'));
    if (!l) fail(404, 'Listing not found.');
    const b = await readBody(c);
    const input = readListing(b, l);
    const errors = validateListing(input);
    if (b.status !== undefined && !['active', 'pending', 'sold', 'removed'].includes(b.status)) errors.status = 'Choose a valid status.';
    if (!isValid(errors)) return bad(c, errors);
    const next = store.patch<Listing>('listings', l.id, {
      title: input.title, subtitle: input.subtitle, kind: input.kind, category: input.category, price: { amount: input.price!, currency: l.price.currency }, location: input.location, image: input.image,
      ...(b.status ? { status: b.status } : {}),
    })!;
    return c.json(adminListing(next));
  });

  app.delete('/api/admin/listings/:id', (c) => {
    need(c, 'admin');
    const l = store.get<Listing>('listings', c.req.param('id'));
    if (!l) fail(404, 'Listing not found.');
    if (store.find<Order>('orders', (o) => o.listingId === l.id)) fail(409, 'This listing has orders. Mark it as removed instead of deleting it.');
    store.remove('listings', l.id);
    return c.json({ ok: true });
  });

  const adminOrder = (o: Order): AdminOrder => {
    const l = store.get<Listing>('listings', o.listingId);
    return { ...o, listing: l ? { id: l.id, title: l.title, image: l.image } : undefined, buyer: mini(o.buyerId), seller: mini(o.sellerId) };
  };

  app.get('/api/admin/orders', (c) => {
    need(c, 'admin');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<Order>('orders');
    const items = all
      .filter((o) => (!q.status || q.status === 'all' || o.status === q.status) && inRange(o.createdAt, q.from, q.to) && has(term, o.number, store.get<Listing>('listings', o.listingId)?.title, userById(o.buyerId)?.name, userById(o.sellerId)?.name))
      .sort(byNewest);
    const value = (s: Order['status'][]) => all.filter((o) => s.includes(o.status)).reduce((n, o) => n + o.total.amount, 0);
    return c.json({ ...pageOf(items.map(adminOrder), q), counts: counts(all, (o) => o.status), totals: { open: value(['placed', 'paid', 'shipped']), completed: value(['completed']), refunded: value(['refunded']) } });
  });

  app.patch('/api/admin/orders/:id', async (c) => {
    need(c, 'admin');
    const o = store.get<Order>('orders', c.req.param('id'));
    if (!o) fail(404, 'Order not found.');
    const status = (await readBody(c)).status as Order['status'];
    if (!ORDER_TRANSITIONS[o.status]?.includes(status)) return bad(c, { status: `An order that is ${o.status} can't be marked ${status ?? 'that'}.` });
    const next = store.patch<Order>('orders', o.id, { status })!;
    store.put<Notification>('notifications', { id: newId('n'), userId: o.buyerId, type: 'marketplace', title: `Order ${o.number}`, body: `Your order is now ${status}.`, read: false, archived: false, createdAt: nowIso() });
    return c.json(adminOrder(next));
  });

  // ── Live streams (records only; no video in the beta) ────────────
  const adminStream = (s: LiveStream): AdminStream => ({ ...s, host: mini(s.hostId) });

  app.get('/api/admin/streams', (c) => {
    need(c, 'admin');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<LiveStream>('streams');
    const order: Record<string, number> = { live: 0, scheduled: 1, ended: 2 };
    const items = all
      .filter((s) => (!q.status || q.status === 'all' || s.status === q.status) && has(term, s.title, userById(s.hostId)?.name))
      .sort((a, b) => (q.sort === 'slot' ? (a.slot ?? 99) - (b.slot ?? 99) : 0) || order[a.status] - order[b.status] || b.startedAt.localeCompare(a.startedAt));
    return c.json({
      ...pageOf(items.map(adminStream), q),
      counts: counts(all, (s) => s.status),
      kpis: { live: all.filter((s) => s.status === 'live').length, viewers: all.reduce((n, s) => n + s.viewers, 0), scheduled: all.filter((s) => s.status === 'scheduled').length, totalViews: all.reduce((n, s) => n + s.totalViews, 0) },
    });
  });

  app.post('/api/admin/streams', async (c) => {
    need(c, 'admin');
    const b = await readBody(c);
    const input = { title: str(b.title, 100), hostId: str(b.hostId, 60), startedAt: str(b.startedAt, 40), image: typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : undefined };
    const errors = validateStream(input);
    if (input.hostId && !userById(input.hostId)) errors.hostId = 'Choose a host.';
    if (!isValid(errors)) return bad(c, errors);
    const s: LiveStream = { id: newId('s'), title: input.title!, hostId: input.hostId!, image: input.image ?? '/media/splash-falls.webp', status: 'scheduled', viewers: 0, totalViews: 0, startedAt: new Date(input.startedAt!).toISOString() };
    store.put('streams', s);
    return c.json(adminStream(s), 201);
  });

  app.patch('/api/admin/streams/:id', async (c) => {
    need(c, 'admin');
    const s = store.get<LiveStream>('streams', c.req.param('id'));
    if (!s) fail(404, 'Stream not found.');
    const b = await readBody(c);
    const changes: Partial<LiveStream> = {};
    if (b.action === 'end') {
      if (s.status !== 'live') fail(409, 'Only a live stream can be ended.');
      Object.assign(changes, { status: 'ended', viewers: 0 });
    } else if (b.action === 'cancel') {
      if (s.status !== 'scheduled') fail(409, 'Only a scheduled stream can be cancelled.');
      store.remove('streams', s.id);
      return c.json({ ok: true, removed: true });
    } else {
      const input = { title: str(b.title, 100) ?? s.title, hostId: str(b.hostId, 60) ?? s.hostId, startedAt: str(b.startedAt, 40) ?? s.startedAt };
      const errors = s.status === 'scheduled' ? validateStream(input) : validateStream(input, new Date(0));
      if (!isValid(errors)) return bad(c, errors);
      Object.assign(changes, { title: input.title, hostId: input.hostId, ...(s.status === 'scheduled' ? { startedAt: new Date(input.startedAt).toISOString() } : {}) });
    }
    return c.json(adminStream(store.patch<LiveStream>('streams', s.id, changes)!));
  });

  // ── Moderation ───────────────────────────────────────────────────
  const target = (r: Report): AdminReport['target'] => {
    switch (r.targetType) {
      case 'post': {
        const p = store.get<Post>('posts', r.targetId);
        return p ? { title: p.text.split('\n')[0].slice(0, 60) || 'Photo post', text: p.text, image: p.media[0], status: p.status, exists: true } : { title: 'Deleted post', exists: false };
      }
      case 'comment': {
        const x = store.get<Comment>('comments', r.targetId);
        return x ? { title: x.text.slice(0, 60), text: x.text, exists: true } : { title: 'Deleted comment', exists: false };
      }
      case 'user': {
        const u = userById(r.targetId);
        return u ? { title: `@${u.username}`, text: u.bio, image: u.avatar, status: u.status, exists: true } : { title: 'Deleted user', exists: false };
      }
      case 'community': {
        const x = store.get<Community>('communities', r.targetId);
        return x ? { title: x.name, text: x.tagline, image: x.image, status: x.status, exists: true } : { title: 'Deleted community', exists: false };
      }
      case 'listing': {
        const l = store.get<Listing>('listings', r.targetId);
        return l ? { title: l.title, text: l.subtitle, image: l.image, status: l.status, exists: true } : { title: 'Deleted listing', exists: false };
      }
      case 'stream': {
        const s = store.get<LiveStream>('streams', r.targetId);
        return s ? { title: s.title, image: s.image, status: s.status, exists: true } : { title: 'Deleted stream', exists: false };
      }
    }
  };
  /** Sample reports carry the title and picture shown in the designs; status still comes from the item. */
  const adminReport = (r: Report): AdminReport => {
    const t = target(r);
    return { ...r, reporter: r.reporterId === 'system' ? undefined : mini(r.reporterId), reportedUser: mini(r.reportedUserId), target: r.display ? { ...t, ...r.display, exists: t.exists } : t };
  };

  app.get('/api/admin/reports', (c) => {
    need(c, 'moderate');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<Report>('reports');
    const tabs: Record<string, (r: Report) => boolean> = {
      all: () => true,
      pending: (r) => r.status === 'pending' || r.status === 'under-review',
      resolved: (r) => r.status === 'resolved' || r.status === 'dismissed',
      escalated: (r) => r.status === 'escalated',
      user: (r) => r.reporterId !== 'system',
      auto: (r) => r.reporterId === 'system',
    };
    const tab = tabs[q.tab ?? ''] ?? tabs.all;
    let items = all.filter((r) => tab(r) && (!q.type || r.targetType === q.type) && has(term, r.reason, r.number, userById(r.reportedUserId)?.name, userById(r.reporterId)?.name));
    items = items.sort(q.sort === 'oldest' ? (a, b) => a.createdAt.localeCompare(b.createdAt) : byNewest);
    const week = (r: Report, w: number) => now() - Date.parse(r.createdAt) < w * 7 * D && now() - Date.parse(r.createdAt) >= (w - 1) * 7 * D;
    const wow = (f: (r: Report) => boolean) => {
      const a = all.filter((r) => f(r) && week(r, 1)).length;
      const b = all.filter((r) => f(r) && week(r, 2)).length;
      return b ? Math.round(((a - b) / b) * 100) : a ? 100 : null;
    };
    const demo = demoFigures(store);
    const figure = (k: 'pending' | 'resolved' | 'escalated' | 'banned', live: number, change: number | null) => ({ value: demo.value(`reports.${k}`, live), change: demo.change(`reports.${k}`, change) });
    const kpis = {
      pending: figure('pending', all.filter(tabs.pending).length, wow(tabs.pending)),
      resolved: figure('resolved', all.filter(tabs.resolved).length, wow(tabs.resolved)),
      escalated: figure('escalated', all.filter(tabs.escalated).length, wow(tabs.escalated)),
      banned: figure('banned', users().filter((u) => u.status === 'banned').length, null),
    };
    demo.save();
    return c.json({
      ...pageOf(items.map(adminReport), q),
      counts: Object.fromEntries(Object.entries(tabs).map(([k, f]) => [k, all.filter(f).length])),
      kpis,
    });
  });

  app.get('/api/admin/reports/:id', (c) => {
    need(c, 'moderate');
    const r = store.get<Report>('reports', c.req.param('id'));
    if (!r) fail(404, 'Report not found.');
    const u = userById(r.reportedUserId);
    return c.json({
      report: adminReport(r),
      history: u
        ? {
            user: { id: u.id, name: u.name, username: u.username, avatar: u.avatar, status: u.status, role: u.role, joinedAt: u.joinedAt },
            posts: store.filter<Post>('posts', (p) => p.authorId === u.id).length, followers: u.followers, following: u.following,
            previousReports: store.filter<Report>('reports', (x) => x.reportedUserId === u.id && x.id !== r.id).length,
          }
        : null,
    });
  });

  /** Applies a moderation decision. "remove" acts on the reported item itself. */
  app.post('/api/admin/reports/:id/action', async (c) => {
    const me = need(c, 'moderate');
    const r = store.get<Report>('reports', c.req.param('id'));
    if (!r) fail(404, 'Report not found.');
    const b = await readBody(c);
    const action = String(b.action);
    const note = str(b.note, 500);
    const stamp = (s: string) => `${me.name}: ${s}`;
    const notes = [...r.notes];
    let status: Report['status'];
    if (action === 'approve' || action === 'dismiss') {
      status = action === 'approve' ? 'resolved' : 'dismissed';
      notes.push(stamp(action === 'approve' ? 'Content approved; no action needed.' : 'Report dismissed.'));
      if (r.targetType === 'post') {
        const p = store.get<Post>('posts', r.targetId);
        if (p && p.status === 'flagged') store.patch<Post>('posts', p.id, { status: 'published' });
      }
    } else if (action === 'remove') {
      status = 'resolved';
      notes.push(stamp(`Removed the ${r.targetType}.`));
      switch (r.targetType) {
        case 'post': if (store.get('posts', r.targetId)) store.patch<Post>('posts', r.targetId, { status: 'removed' }); break;
        case 'comment': store.remove('comments', r.targetId); break;
        case 'user': {
          const u = userById(r.targetId);
          if (u && RANK[u.role] >= RANK[me.role]) fail(403, 'You can\'t ban a team member with the same or a higher role.');
          if (u) { store.patch<User>('users', u.id, { status: 'banned' }); revokeSessions(u.id); }
          break;
        }
        case 'community': if (store.get('communities', r.targetId)) store.patch<Community>('communities', r.targetId, { status: 'archived' }); break;
        case 'listing': if (store.get('listings', r.targetId)) store.patch<Listing>('listings', r.targetId, { status: 'removed' }); break;
        case 'stream': if (store.get('streams', r.targetId)) store.patch<LiveStream>('streams', r.targetId, { status: 'ended', viewers: 0 }); break;
      }
    } else if (action === 'escalate') {
      status = 'escalated';
      notes.push(stamp('Escalated to admins.'));
      notifyStaff(store, { type: 'moderation', actorId: me.id, title: 'Report escalated', body: `${r.number}: ${r.reason}`, link: `/moderation?id=${r.id}` }, 'admin');
    } else if (action === 'review') {
      status = 'under-review';
      notes.push(stamp('Marked as under review.'));
    } else {
      return bad(c, { action: 'Choose an action.' });
    }
    if (note) notes.push(stamp(note));
    const next = store.patch<Report>('reports', r.id, { status, notes, adminLabel: undefined })!;
    return c.json(adminReport(next));
  });

  app.post('/api/admin/reports/:id/notes', async (c) => {
    const me = need(c, 'moderate');
    const r = store.get<Report>('reports', c.req.param('id'));
    if (!r) fail(404, 'Report not found.');
    const note = str((await readBody(c)).note, 500);
    if (!note) return bad(c, { note: 'Write a note first.' });
    return c.json(adminReport(store.patch<Report>('reports', r.id, { notes: [...r.notes, `${me.name}: ${note}`] })!));
  });

  // ── Reports & analytics ──────────────────────────────────────────
  app.get('/api/admin/analytics', (c) => {
    need(c, 'admin');
    const { from, to } = range(c.req.query());
    const span = days(from, to);
    const prevTo = new Date(Date.parse(from) - D).toISOString().slice(0, 10);
    const prevFrom = new Date(Date.parse(from) - span.length * D).toISOString().slice(0, 10);
    const all = users();
    const posts = store.all<Post>('posts');
    const orders = store.all<Order>('orders').filter((o) => ['paid', 'shipped', 'completed'].includes(o.status));
    const streams = store.all<LiveStream>('streams');
    const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : null);
    const within = (d: string, f: string, t: string) => d.slice(0, 10) >= f && d.slice(0, 10) <= t;
    const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);
    const inSpan = (d: string) => within(d, from, to);
    const inPrev = (d: string) => within(d, prevFrom, prevTo);
    const engagement = (ps: Post[]) => sum(ps, (p) => p.likes + p.comments + p.shares);
    const countries = Object.entries(counts(all, (u) => u.country || 'Unknown')).filter(([k]) => k !== 'all').sort((a, b) => b[1] - a[1]);
    const topCountries = countries.slice(0, 4).map(([country, count]) => ({ label: country, value: count }));
    const rest = sum(countries.slice(4), ([, n]) => n);
    const roleCounts = counts(all, (u) => u.role);
    delete roleCounts.all;
    const revenue = sum(orders.filter((o) => inSpan(o.createdAt)), (o) => o.total.amount);
    const prevRevenue = sum(orders.filter((o) => inPrev(o.createdAt)), (o) => o.total.amount);
    const usersNew = all.filter((u) => inSpan(u.joinedAt)).length;
    const usersPrev = all.filter((u) => inPrev(u.joinedAt)).length;
    const eng = engagement(posts.filter((p) => inSpan(p.createdAt)));
    const engPrev = engagement(posts.filter((p) => inPrev(p.createdAt)));
    const sViews = sum(streams.filter((s) => inSpan(s.startedAt)), (s) => s.totalViews);
    const sViewsPrev = sum(streams.filter((s) => inPrev(s.startedAt)), (s) => s.totalViews);
    const topCountry = countries[0];
    const insights: string[] = [];
    if (usersNew) insights.push(`${usersNew} new member${usersNew === 1 ? '' : 's'} joined in this period${pct(usersNew, usersPrev) != null ? ` (${pct(usersNew, usersPrev)! >= 0 ? '+' : ''}${pct(usersNew, usersPrev)}% vs the previous period)` : ''}.`);
    if (topCountry) insights.push(`${topCountry[0]} is your largest audience (${Math.round((topCountry[1] / all.length) * 100)}% of members).`);
    if (revenue) insights.push(`Marketplace orders worth $${revenue.toLocaleString('en-US')} were placed in this period (records only; no payments are processed in the beta).`);
    const pending = store.filter<Report>('reports', (r) => r.status === 'pending' || r.status === 'under-review').length;
    if (pending) insights.push(`${pending} moderation report${pending === 1 ? ' is' : 's are'} waiting for review.`);
    return c.json({
      demo: demoFigures(store).doc?.analytics ?? null,
      range: { from, to },
      kpis: {
        users: { value: all.length, change: pct(usersNew, usersPrev) },
        views: { value: sum(posts, (p) => p.views), change: pct(sum(posts.filter((p) => inSpan(p.createdAt)), (p) => p.views), sum(posts.filter((p) => inPrev(p.createdAt)), (p) => p.views)) },
        engagement: { value: eng, change: pct(eng, engPrev) },
        revenue: { value: revenue, change: pct(revenue, prevRevenue) },
        streamViews: { value: sViews, change: pct(sViews, sViewsPrev) },
      },
      userGrowth: span.map((d) => ({ label: d, value: all.filter((u) => u.joinedAt.slice(0, 10) <= d).length })),
      content: span.map((d) => {
        const day = posts.filter((p) => p.createdAt.slice(0, 10) === d);
        return { label: d, text: day.filter((p) => p.type === 'text' || p.type === 'link').length, images: day.filter((p) => p.type === 'image').length, videos: day.filter((p) => p.type === 'video').length, streams: day.filter((p) => p.type === 'live').length };
      }),
      demographics: { countries: rest ? [...topCountries, { label: 'Other', value: rest }] : topCountries, roles: Object.entries(roleCounts).map(([label, value]) => ({ label, value })) },
      marketplace: {
        series: span.map((d) => ({ label: d, value: sum(orders.filter((o) => o.createdAt.slice(0, 10) === d), (o) => o.total.amount) })),
        itemsSold: sum(orders.filter((o) => inSpan(o.createdAt)), (o) => o.quantity),
        sellers: new Set(store.filter<Listing>('listings', (l) => l.status === 'active').map((l) => l.sellerId)).size,
        revenue,
      },
      streams: {
        series: span.map((d) => ({ label: d, value: sum(streams.filter((s) => s.startedAt.slice(0, 10) === d), (s) => s.totalViews) })),
        totalViews: sViews, count: streams.filter((s) => inSpan(s.startedAt)).length, live: streams.filter((s) => s.status === 'live').length,
      },
      top: {
        posts: [...posts].filter((p) => p.status === 'published').sort((a, b) => b.likes - a.likes).slice(0, 5).map((p) => ({ id: p.id, title: p.text.split('\n')[0].slice(0, 50), subtitle: `${p.type} · ${mini(p.authorId)?.name ?? ''}`, image: p.media[0], a: p.likes, b: p.comments })),
        streams: [...streams].sort((a, b) => b.totalViews - a.totalViews).slice(0, 5).map((s) => ({ id: s.id, title: s.title, subtitle: mini(s.hostId)?.name ?? '', image: s.image, a: s.totalViews, b: s.viewers })),
        listings: store.all<Listing>('listings').sort((a, b) => b.views - a.views).slice(0, 5).map((l) => ({ id: l.id, title: l.title, subtitle: `$${l.price.amount}`, image: l.image, a: l.views, b: store.filter<Order>('orders', (o) => o.listingId === l.id).length })),
        communities: store.all<Community>('communities').sort((a, b) => b.memberCount - a.memberCount).slice(0, 5).map((x) => ({ id: x.id, title: x.name, subtitle: x.category, image: x.image, a: x.memberCount, b: x.postCount })),
      },
      activity: activity(8),
      insights,
    });
  });

  // ── Monetization (no payment provider: figures are order records) ─
  app.get('/api/admin/monetization', (c) => {
    need(c, 'admin');
    const { from, to } = range(c.req.query());
    const span = days(from, to);
    const fee = getPlatform(store).platformFeePercent / 100;
    const orders = store.all<Order>('orders').filter((o) => ['paid', 'shipped', 'completed'].includes(o.status));
    const inSpan = orders.filter((o) => o.createdAt.slice(0, 10) >= from && o.createdAt.slice(0, 10) <= to);
    const bySeller = new Map<string, { total: number; orders: number }>();
    for (const o of orders) {
      const cur = bySeller.get(o.sellerId) ?? { total: 0, orders: 0 };
      bySeller.set(o.sellerId, { total: cur.total + o.total.amount, orders: cur.orders + 1 });
    }
    const byCategory = new Map<string, number>();
    for (const o of inSpan) {
      const cat = store.get<Listing>('listings', o.listingId)?.category ?? 'Other';
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + o.total.amount);
    }
    const gross = inSpan.reduce((n, o) => n + o.total.amount, 0);
    return c.json({
      demo: demoFigures(store).doc?.monetization ?? null,
      range: { from, to },
      feePercent: Math.round(fee * 100),
      kpis: { gross, fees: Math.round(gross * fee * 100) / 100, sellers: bySeller.size, orders: inSpan.length },
      series: span.map((d) => ({ label: d, value: inSpan.filter((o) => o.createdAt.slice(0, 10) <= d).reduce((n, o) => n + o.total.amount, 0) })),
      breakdown: [...byCategory].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value })),
      topSellers: [...bySeller].sort((a, b) => b[1].total - a[1].total).slice(0, 5).map(([id, v]) => ({ ...mini(id), total: v.total, orders: v.orders, fee: Math.round(v.total * fee * 100) / 100 })),
      recent: inSpan.sort(byNewest).slice(0, 6).map((o) => adminOrder(o)),
    });
  });

  // ── Staff notifications ──────────────────────────────────────────
  app.get('/api/admin/notifications', (c) => {
    const me = need(c, 'moderate');
    const q = c.req.query();
    const mine = store.filter<Notification>('notifications', (n) => n.userId === me.id);
    const live = mine.filter((n) => (q.archived === 'true' ? n.archived : !n.archived));
    const items = live.filter((n) => (!q.type || q.type === 'all' || (q.type === 'unread' ? !n.read : n.type === q.type))).sort(byNewest);
    const unread = mine.filter((n) => !n.read && !n.archived);
    const typeCounts = counts(unread, (n) => n.type);
    return c.json({
      ...pageOf(items.map((n) => ({ ...n, actor: mini(n.actorId) })), q),
      counts: { ...typeCounts, all: live.length, unread: unread.length },
      archived: mine.filter((n) => n.archived).length,
    });
  });

  app.patch('/api/admin/notifications/:id', async (c) => {
    const me = need(c, 'moderate');
    const n = store.get<Notification>('notifications', c.req.param('id'));
    if (!n || n.userId !== me.id) fail(404, 'Notification not found.');
    const b = await readBody(c);
    const changes: Partial<Notification> = {};
    if (typeof b.read === 'boolean') changes.read = b.read;
    if (typeof b.archived === 'boolean') changes.archived = b.archived;
    return c.json(store.patch<Notification>('notifications', n.id, changes));
  });

  app.post('/api/admin/notifications/read-all', (c) => {
    const me = need(c, 'moderate');
    let n = 0;
    for (const x of store.filter<Notification>('notifications', (x) => x.userId === me.id && !x.read)) {
      store.patch<Notification>('notifications', x.id, { read: true });
      n++;
    }
    return c.json({ ok: true, updated: n });
  });

  // ── Help inbox (website contact form) ────────────────────────────
  app.get('/api/admin/contact-messages', (c) => {
    need(c, 'moderate');
    const q = c.req.query();
    const term = lc(q.q).trim();
    const all = store.all<ContactMessage>('contact_messages');
    const items = all.filter((m) => (!q.status || q.status === 'all' || m.status === q.status) && has(term, m.firstName, m.lastName, m.email, m.message, m.subject)).sort(byNewest);
    return c.json({ ...pageOf(items, q), counts: counts(all, (m) => m.status) });
  });

  app.patch('/api/admin/contact-messages/:id', async (c) => {
    need(c, 'moderate');
    const m = store.get<ContactMessage>('contact_messages', c.req.param('id'));
    if (!m) fail(404, 'Message not found.');
    const status = (await readBody(c)).status;
    if (!['new', 'read', 'replied', 'archived'].includes(status)) return bad(c, { status: 'Choose a valid status.' });
    return c.json(store.patch<ContactMessage>('contact_messages', m.id, { status }));
  });

  // ── Settings & team ──────────────────────────────────────────────
  app.get('/api/admin/settings', (c) => {
    need(c, 'moderate');
    return c.json(getPlatform(store));
  });

  app.patch('/api/admin/settings', async (c) => {
    const me = need(c, 'admin');
    const b = await readBody(c);
    const cur = getPlatform(store);
    const next: PlatformSettings = {
      ...cur,
      name: str(b.name, 80) ?? cur.name, tagline: str(b.tagline, 120) ?? cur.tagline, url: str(b.url, 120) ?? cur.url,
      timezone: str(b.timezone, 60) ?? cur.timezone, language: str(b.language, 40) ?? cur.language,
      dateFormat: ['MMM D, YYYY', 'D MMM YYYY', 'YYYY-MM-DD'].includes(b.dateFormat) ? b.dateFormat : cur.dateFormat,
      platformFeePercent: b.platformFeePercent === undefined ? cur.platformFeePercent : Number(b.platformFeePercent),
      updatedAt: nowIso(),
    };
    for (const k of ['allowRegistration', 'publicProfiles', 'directMessaging', 'maintenanceMode', 'requireEmailVerification', 'enableNotifications'] as const) if (typeof b[k] === 'boolean') next[k] = b[k];
    if (next.maintenanceMode !== cur.maintenanceMode && me.role !== 'owner') fail(403, 'Only the owner can turn maintenance mode on or off.');
    const errors = validatePlatformSettings(next);
    if (next.url && !/^https?:\/\/[^\s]+$/.test(next.url)) errors.url = 'Enter a full URL, starting with https://';
    if (!isValid(errors)) return bad(c, errors);
    store.put('platform_settings', next);
    return c.json(next);
  });

  app.get('/api/admin/team', (c) => {
    need(c, 'moderate');
    return c.json(users().filter((u) => RANK[u.role] >= RANK.moderator).sort((a, b) => RANK[b.role] - RANK[a.role]).map(adminUser));
  });

  app.post('/api/admin/sessions/revoke-others', (c) => {
    const me = need(c, 'moderate');
    const h = c.req.header('Authorization');
    const before = store.filter<{ id: string; userId: string }>('sessions', (s) => s.userId === me.id).length;
    revokeSessions(me.id, h?.slice(7));
    return c.json({ ok: true, revoked: Math.max(0, before - 1) });
  });

  /** Owner only: wipes the database and reseeds the demo data. Everyone is signed out. */
  app.post('/api/admin/reset', async (c) => {
    need(c, 'owner');
    if (isLive(store)) return c.json({ error: 'This is a live database. Demo data cannot be loaded into it.' }, 403);
    if ((await readBody(c)).confirm !== 'RESET') return bad(c, { confirm: 'Type RESET to confirm.' });
    store.wipe();
    await ensureSeeded(store);
    return c.json({ ok: true });
  });
}

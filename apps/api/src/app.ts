import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { cors } from 'hono/cors';
import { corsOrigin } from './cors.ts';
import {
  COMMUNITY_CATEGORIES, ARTICLE_CATEGORIES, countBy, filterArticles, filterCommunities, filterEvents, newId, paginate,
  popularArticles, slugify, validateContact, validateLogin, validateNewsletter, validateRegister, isValid,
  type Article, type Community, type ContactMessage, type Destination, type Experience, type KEvent, type NewsletterSubscriber,
  type PublicUser, type User, type ContactSubject,
} from '@kaieteur/shared';
import { PLATFORM_STATS } from '@kaieteur/shared/seed';
import type { Store } from './db.ts';
import { can, createSession, hashPassword, userForToken, verifyPassword, type Credential } from './auth.ts';
import { bad, bool, list, num, readBody, toPublic, type Env } from './util.ts';
import { decorateCommunity, decorateEvent, registerSocial } from './social.ts';
import { notifyStaff, registerAdmin, registerPolicy } from './admin.ts';
import { DEFAULT_SETTINGS } from '@kaieteur/shared/seed';

export interface AppOptions { corsOrigins?: string[]; simulateLatencyMs?: number; uploadsDir?: string }

export function createApp(store: Store, opts: AppOptions = {}) {
  const app = new Hono<Env>();

  app.use('/api/*', cors({ origin: corsOrigin(opts.corsOrigins), allowHeaders: ['Content-Type', 'Authorization'] }));

  if (opts.simulateLatencyMs) {
    app.use('/api/*', async (_c, next) => {
      await new Promise((r) => setTimeout(r, opts.simulateLatencyMs));
      await next();
    });
  }

  // Resolve the session user (if any) for every request.
  app.use('/api/*', async (c, next) => {
    const h = c.req.header('Authorization');
    c.set('user', userForToken(store, h?.startsWith('Bearer ') ? h.slice(7) : undefined));
    await next();
  });

  registerPolicy(app, store);

  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    console.error('[api]', err);
    return c.json({ error: 'Something went wrong on our side. Please try again.' }, 500);
  });
  app.notFound((c) => c.json({ error: 'Not found.' }, 404));

  // ── Meta ────────────────────────────────────────────────────────────
  app.get('/api/health', (c) => c.json({ ok: true, time: new Date().toISOString() }));
  app.get('/api/stats', (c) => {
    const communities = store.filter<Community>('communities', (x) => x.status === 'active').length;
    return c.json({ ...PLATFORM_STATS, communities: Math.max(PLATFORM_STATS.communities, communities) });
  });

  // ── Auth ────────────────────────────────────────────────────────────
  app.post('/api/auth/register', async (c) => {
    const body = await readBody(c);
    const errors = validateRegister(body);
    if (!isValid(errors)) return bad(c, errors);
    const email = String(body.email).trim().toLowerCase();
    if (store.find<Credential>('credentials', (x) => x.email === email)) {
      return bad(c, { email: 'An account with this email already exists.' });
    }
    const name = String(body.name).trim();
    let username = slugify(name).replace(/-/g, '.').slice(0, 20) || 'explorer';
    while (store.find<User>('users', (u) => u.username === username)) username = `${username.slice(0, 16)}${Math.floor(Math.random() * 1000)}`;
    const now = new Date().toISOString();
    const user: User = {
      id: newId('u'), name, username, email, avatar: '', bio: '', location: '', country: '', language: 'English',
      role: 'member', status: 'active', verified: false, interests: [], followers: 0, following: 0, postsCount: 0,
      joinedAt: now, lastActiveAt: now,
      settings: structuredClone(DEFAULT_SETTINGS), onboarded: false,
    } as User;
    store.put('users', user);
    store.put<Credential>('credentials', { id: user.id, email, hash: await hashPassword(String(body.password)) });
    const s = createSession(store, user.id);
    return c.json({ token: s.token, user }, 201);
  });

  app.post('/api/auth/login', async (c) => {
    const body = await readBody(c);
    const errors = validateLogin(body);
    if (!isValid(errors)) return bad(c, errors);
    const cred = store.find<Credential>('credentials', (x) => x.email === String(body.email).trim().toLowerCase());
    if (!cred || !(await verifyPassword(String(body.password), cred.hash))) {
      return c.json({ error: 'Email or password is incorrect.' }, 401);
    }
    const user = store.get<User>('users', cred.id)!;
    if (user.status === 'banned') return c.json({ error: 'This account has been suspended. Contact support for help.' }, 403);
    store.patch<User>('users', user.id, { lastActiveAt: new Date().toISOString() });
    const s = createSession(store, user.id);
    return c.json({ token: s.token, user });
  });

  app.post('/api/auth/logout', (c) => {
    const h = c.req.header('Authorization');
    if (h?.startsWith('Bearer ')) store.remove('sessions', h.slice(7));
    return c.json({ ok: true });
  });

  app.get('/api/auth/me', (c) => {
    const u = c.get('user');
    return u ? c.json({ user: u }) : c.json({ error: 'Your session has expired. Please sign in again.' }, 401);
  });

  // ── Communities ─────────────────────────────────────────────────────
  app.get('/api/communities/categories', (c) => {
    const counts = countBy(store.filter<Community>('communities', (x) => x.status === 'active'), (x) => x.category);
    return c.json(COMMUNITY_CATEGORIES.map((category) => ({ category, count: counts[category] ?? 0 })));
  });

  app.get('/api/communities', (c) => {
    const q = c.req.query();
    let items = filterCommunities(store.all<Community>('communities'), {
      q: q.q, category: q.category, sort: q.sort as never,
    });
    if (bool(q.featured)) items = items.filter((x) => x.featured);
    if (bool(q.trending)) items = items.filter((x) => x.trending);
    const page = paginate(items, num(q.page), num(q.pageSize) ?? 12);
    return c.json({ ...page, items: page.items.map((x) => decorateCommunity(store, c.get('user'), x)) });
  });

  app.get('/api/communities/:slug', (c) => {
    const community = store.find<Community>('communities', (x) => x.slug === c.req.param('slug') && x.status !== 'archived');
    if (!community || community.status === 'pending') return c.json({ error: 'Community not found.' }, 404);
    const events = filterEvents(store.all<KEvent>('events'), {}).filter((e) => e.communityId === community.id).slice(0, 4);
    const members = store.filter<User>('users', (u) => u.status === 'active').slice(0, 8).map(toPublic);
    return c.json({ community: decorateCommunity(store, c.get('user'), community), events: events.map((e) => decorateEvent(store, c.get('user'), e)), members });
  });

  // ── Events ──────────────────────────────────────────────────────────
  app.get('/api/events/countries', (c) => {
    const counts = countBy(filterEvents(store.all<KEvent>('events'), {}), (e) => e.location.country);
    return c.json(Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([country, count]) => ({ country, count })));
  });

  app.get('/api/events', (c) => {
    const q = c.req.query();
    if (q.from && q.to && q.to < q.from) return bad(c, { to: 'End date must be after the start date.' });
    const items = filterEvents(store.all<KEvent>('events'), {
      q: q.q, types: list(q.types), countries: list(q.countries), from: q.from, to: q.to,
      minPrice: num(q.minPrice), maxPrice: num(q.maxPrice), kind: q.kind as never, featured: bool(q.featured), sort: q.sort as never,
    });
    const page = paginate(items, num(q.page), num(q.pageSize) ?? 12);
    return c.json({ ...page, items: page.items.map((e) => decorateEvent(store, c.get('user'), e)) });
  });

  app.get('/api/events/:slug', (c) => {
    const event = store.find<KEvent>('events', (x) => x.slug === c.req.param('slug'));
    const viewer = c.get('user');
    if (!event || !(['published', 'completed'].includes(event.status) || (viewer && event.organizerId === viewer.id && event.status === 'pending'))) return c.json({ error: 'Event not found.' }, 404);
    const org = store.get<User>('users', event.organizerId);
    const community = event.communityId ? store.get<Community>('communities', event.communityId) : null;
    const attendees = store.filter<User>('users', (u) => u.status === 'active').slice(0, 6).map(toPublic);
    return c.json({ event: decorateEvent(store, viewer, event), organizer: org ? toPublic(org) : null, community, attendees });
  });

  // ── Articles (CMS) ──────────────────────────────────────────────────
  const articles = () => store.all<Article>('articles');
  app.get('/api/articles/featured', (c) => {
    const all = filterArticles(articles(), {});
    return c.json(all.find((a) => a.featured) ?? all[0] ?? null);
  });
  app.get('/api/articles/popular', (c) => c.json(popularArticles(articles(), 4)));
  app.get('/api/articles/categories', (c) => {
    const counts = countBy(articles(), (a) => a.category);
    return c.json(ARTICLE_CATEGORIES.map((category) => ({ category, count: counts[category] ?? 0 })));
  });
  app.get('/api/articles', (c) => {
    const q = c.req.query();
    const items = filterArticles(articles(), { q: q.q, category: q.category, excludeFeatured: bool(q.excludeFeatured) });
    return c.json(paginate(items, num(q.page), num(q.pageSize) ?? 6));
  });
  app.get('/api/articles/:slug', (c) => {
    const article = articles().find((a) => a.slug === c.req.param('slug'));
    if (!article) return c.json({ error: 'Article not found.' }, 404);
    store.patch<Article>('articles', article.id, { views: article.views + 1 });
    const related = filterArticles(articles(), { category: article.category }).filter((a) => a.id !== article.id).slice(0, 3);
    return c.json({ article, related });
  });

  app.get('/api/destinations', (c) => c.json(store.all<Destination>('destinations')));
  app.get('/api/experiences', (c) => c.json(store.all<Experience>('experiences')));

  // ── Contact & newsletter ────────────────────────────────────────────
  app.post('/api/contact', async (c) => {
    const body = await readBody(c);
    const errors = validateContact(body);
    if (!isValid(errors)) return bad(c, errors);
    const msg: ContactMessage = {
      id: newId('msg'),
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email: body.email.trim().toLowerCase(),
      subject: body.subject as ContactSubject,
      message: body.message.trim(),
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    store.put('contact_messages', msg);
    notifyStaff(store, { type: 'system', title: 'New website message', body: `${msg.subject} from ${msg.firstName} ${msg.lastName}`, link: `/help?id=${msg.id}` });
    return c.json({ ok: true, id: msg.id }, 201);
  });

  app.post('/api/newsletter', async (c) => {
    const body = await readBody(c);
    const errors = validateNewsletter(body);
    if (!isValid(errors)) return bad(c, errors);
    const email = String(body.email).trim().toLowerCase();
    if (store.find<NewsletterSubscriber>('subscribers', (s) => s.email === email)) {
      return c.json({ ok: true, alreadySubscribed: true });
    }
    store.put<NewsletterSubscriber>('subscribers', {
      id: newId('sub'), email, source: String(body.source ?? 'website').slice(0, 40), createdAt: new Date().toISOString(),
    });
    return c.json({ ok: true, alreadySubscribed: false }, 201);
  });

  registerAdmin(app, store);
  registerSocial(app, store, opts);

  return app;
}

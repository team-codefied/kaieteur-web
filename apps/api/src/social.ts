import type { Hono } from 'hono';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import {
  APP_LIMITS, EVENT_TYPES, filterEvents, generateItinerary, isValid, newId, paginate, slugify, validateAd, validateComment,
  validateEvent, validateMessage, validatePasswordChange, validatePost, validateProfile, validateTripRequest,
  type Ad, type Comment, type CommentView, type Community, type CommunityView, type Destination, type EventView, type Experience,
  type FeedPost, type Follow, type KEvent, type Like, type Me, type Membership, type Message, type Notification,
  type NotificationView, type PersonView, type Post, type Report, type Rsvp, type SavedItem, type Story, type StoryGroup,
  type Thread, type ThreadSummary, type Trip, type User, type UserSettings,
} from '@kaieteur/shared';
import type { Store } from './db.ts';
import { hashPassword, verifyPassword, type Credential } from './auth.ts';
import { bad, fail, nowIso, num, readBody, requireUser, toPublic, type Env } from './util.ts';
import type { AppOptions } from './app.ts';
import { notifyStaff } from './admin.ts';

// ── Decorators shared with app.ts ─────────────────────────────────────────
export function decorateCommunity(store: Store, me: User | null, c: Community): CommunityView {
  if (!me) return { ...c, joined: false, requested: false };
  return {
    ...c,
    joined: !!store.get<Membership>('memberships', `${me.id}_${c.id}`) || !!store.find<Membership>('memberships', (m) => m.userId === me.id && m.communityId === c.id),
    requested: !!store.get('join_requests', `${me.id}_${c.id}`),
  };
}

export function decorateEvent(store: Store, me: User | null, e: KEvent): EventView {
  if (!me) return { ...e, rsvp: null, mine: false };
  const r = store.find<Rsvp>('rsvps', (x) => x.userId === me.id && x.eventId === e.id);
  return { ...e, rsvp: r?.status ?? null, mine: e.organizerId === me.id };
}

const MEDIA_RE = /^\/(media|uploads)\/[\w.\-]+$/;
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export function registerSocial(app: Hono<Env>, store: Store, opts: AppOptions) {
  // ── helpers ────────────────────────────────────────────────────────
  const userById = (id: string) => store.get<User>('users', id);
  const following = (meId: string) => new Set(store.filter<Follow>('follows', (f) => f.followerId === meId).map((f) => f.followingId));
  const isFollowing = (a: string, b: string) => !!store.find<Follow>('follows', (f) => f.followerId === a && f.followingId === b);
  const settingsOf = (u: User) => (u as Me).settings;

  const person = (u: User, me: User | null): PersonView => ({ ...toPublic(u), isFollowing: me ? isFollowing(me.id, u.id) : false, isMe: me?.id === u.id });

  const canSee = (p: Post, me: User | null) => {
    if (p.status !== 'published') return !!me && p.authorId === me.id && p.status !== 'removed';
    if (p.audience === 'public') return true;
    if (!me) return false;
    if (p.authorId === me.id) return true;
    return p.audience === 'followers' && isFollowing(me.id, p.authorId);
  };

  const feedPost = (p: Post, me: User | null): FeedPost => {
    const author = userById(p.authorId)!;
    const comments = store.filter<Comment>('comments', (c) => c.postId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2);
    return {
      ...p,
      author: toPublic(author),
      liked: !!me && !!store.find<Like>('likes', (l) => l.postId === p.id && l.userId === me.id),
      saved: !!me && !!store.find<SavedItem>('saved', (s) => s.userId === me.id && s.kind === 'post' && s.targetId === p.id),
      mine: me?.id === p.authorId,
      previewComments: comments.reverse().map((c) => {
        const a = userById(c.authorId);
        return { author: { id: c.authorId, name: a?.name ?? 'Explorer', avatar: a?.avatar ?? '' }, text: c.text };
      }),
    };
  };

  const getPost = (id: string, me: User | null) => {
    const p = store.get<Post>('posts', id);
    if (!p || !canSee(p, me)) fail(404, 'This post is no longer available.');
    return p;
  };

  const notify = (userId: string, n: Omit<Notification, 'id' | 'userId' | 'read' | 'archived' | 'createdAt'>, pref?: keyof UserSettings['notifications']) => {
    const target = userById(userId);
    if (!target || (pref && settingsOf(target)?.notifications?.[pref] === false)) return;
    store.put<Notification>('notifications', { id: newId('n'), userId, read: false, archived: false, createdAt: nowIso(), ...n });
  };

  const bump = <T extends { id: string }>(col: string, id: string, field: keyof T, by: number) => {
    const doc = store.get<T>(col, id);
    if (doc) store.patch<T>(col, id, { [field]: Math.max(0, (Number(doc[field]) || 0) + by) } as Partial<T>);
  };

  const cleanMedia = (v: unknown): string[] => (Array.isArray(v) ? v.filter((m): m is string => typeof m === 'string' && MEDIA_RE.test(m)) : []);
  const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined);

  // ── Uploads ────────────────────────────────────────────────────────
  app.post('/api/uploads', async (c) => {
    const me = requireUser(c);
    if (!opts.uploadsDir) fail(400, 'Uploads are not enabled on this server.');
    const body = await readBody(c);
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.dataUrl ?? ''));
    if (!m) fail(415, 'Choose a JPG, PNG or WebP image.');
    const bytes = Buffer.from(m[2], 'base64');
    if (bytes.length > APP_LIMITS.uploadBytes) fail(413, 'That image is too large (max 6 MB).');
    mkdirSync(opts.uploadsDir, { recursive: true });
    const name = `${me.id.slice(2, 8)}-${randomBytes(8).toString('hex')}.${IMAGE_TYPES[m[1]]}`;
    writeFileSync(join(opts.uploadsDir, name), bytes);
    return c.json({ url: `/uploads/${name}` }, 201);
  });

  // ── Me & settings ──────────────────────────────────────────────────
  app.get('/api/me', (c) => c.json(requireUser(c)));

  app.patch('/api/me', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const input = {
      name: str(b.name, 80), username: typeof b.username === 'string' ? b.username.trim().toLowerCase() : undefined,
      bio: str(b.bio, 400), location: str(b.location, 100),
      interests: Array.isArray(b.interests) ? b.interests.filter((x: unknown) => typeof x === 'string').map((x: string) => x.slice(0, 30)) : undefined,
    };
    const errors = validateProfile(input);
    if (input.username && input.username !== me.username && store.find<User>('users', (u) => u.username === input.username)) errors.username = 'That username is taken.';
    if (!isValid(errors)) return bad(c, errors);
    const changes: Partial<Me> = {};
    for (const [k, v] of Object.entries(input)) if (v !== undefined) (changes as Record<string, unknown>)[k] = v;
    if (typeof b.avatar === 'string' && MEDIA_RE.test(b.avatar)) changes.avatar = b.avatar;
    if (typeof b.cover === 'string' && MEDIA_RE.test(b.cover)) changes.cover = b.cover;
    if (typeof b.onboarded === 'boolean') changes.onboarded = b.onboarded;
    return c.json(store.patch<Me>('users', me.id, changes));
  });

  app.patch('/api/me/settings', async (c) => {
    const me = requireUser(c) as Me;
    const b = await readBody(c);
    const cur = me.settings;
    const pick = <T extends string>(v: unknown, allowed: readonly T[], d: T) => (allowed.includes(v as T) ? (v as T) : d);
    const n = b.notifications && typeof b.notifications === 'object' ? b.notifications : {};
    const settings: UserSettings = {
      language: pick(b.language, ['English (UK)', 'English (US)', 'Español', 'Português', 'Français'] as const, cur.language),
      currency: pick(b.currency, ['GBP', 'USD', 'GYD', 'EUR'] as const, cur.currency),
      appearance: pick(b.appearance, ['light', 'dark', 'system'] as const, cur.appearance),
      notifications: Object.fromEntries(Object.entries(cur.notifications).map(([k, v]) => [k, typeof n[k] === 'boolean' ? n[k] : v])) as UserSettings['notifications'],
      privateAccount: typeof b.privateAccount === 'boolean' ? b.privateAccount : cur.privateAccount,
      showLocation: typeof b.showLocation === 'boolean' ? b.showLocation : cur.showLocation,
    };
    return c.json(store.patch<Me>('users', me.id, { settings }));
  });

  app.post('/api/me/password', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const errors = validatePasswordChange(b);
    if (!isValid(errors)) return bad(c, errors);
    const cred = store.get<Credential>('credentials', me.id);
    if (!cred || !(await verifyPassword(String(b.current), cred.hash))) return bad(c, { current: 'Current password is incorrect.' });
    store.patch<Credential>('credentials', me.id, { hash: await hashPassword(String(b.next)) });
    return c.json({ ok: true });
  });

  app.delete('/api/me', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const cred = store.get<Credential>('credentials', me.id);
    if (!cred || !(await verifyPassword(String(b.password ?? ''), cred.hash))) return bad(c, { password: 'Password is incorrect.' });
    // Beta: deactivates the account, removes sign-in and hides content. Hard deletion is an admin job (Phase 3).
    store.patch<User>('users', me.id, { status: 'inactive' });
    store.remove('credentials', me.id);
    for (const s of store.filter<{ id: string; userId: string }>('sessions', (s) => s.userId === me.id)) store.remove('sessions', s.id);
    for (const p of store.filter<Post>('posts', (p) => p.authorId === me.id)) store.patch<Post>('posts', p.id, { status: 'hidden' });
    return c.json({ ok: true });
  });

  app.get('/api/me/counts', (c) => {
    const me = requireUser(c);
    const notifications = store.filter<Notification>('notifications', (n) => n.userId === me.id && !n.read && !n.archived).length;
    const threads = store.filter<Thread>('threads', (t) => t.memberIds.includes(me.id));
    const messages = threads.filter((t) => store.find<Message>('messages', (m) => m.threadId === t.id && !m.readBy.includes(me.id))).length;
    return c.json({ notifications, messages });
  });

  // ── People ─────────────────────────────────────────────────────────
  app.get('/api/users', (c) => {
    const me = c.get('user');
    const q = (c.req.query('q') ?? '').trim().toLowerCase();
    const suggested = c.req.query('suggested') === '1';
    const mine = me ? following(me.id) : new Set<string>();
    let users = store.filter<User>('users', (u) => u.status === 'active' && u.id !== me?.id);
    if (q) users = users.filter((u) => [u.name, u.username, u.location, ...u.interests].join(' ').toLowerCase().includes(q));
    if (suggested && me) {
      const interests = new Set(me.interests);
      users.sort((a, b) => (b.interests.filter((i) => interests.has(i)).length - a.interests.filter((i) => interests.has(i)).length) || b.followers - a.followers);
    } else users.sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)) || b.followers - a.followers);
    return c.json(users.slice(0, num(c.req.query('limit')) ?? 30).map((u) => person(u, me)));
  });

  app.get('/api/users/:username', (c) => {
    const me = c.get('user');
    const u = store.find<User>('users', (x) => x.username === c.req.param('username') && x.status === 'active');
    if (!u) fail(404, 'This profile is not available.');
    const posts = store.filter<Post>('posts', (p) => p.authorId === u.id && canSee(p, me)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return c.json({ user: person(u, me), posts: posts.map((p) => feedPost(p, me)) });
  });

  app.post('/api/users/:id/follow', (c) => {
    const me = requireUser(c);
    const id = c.req.param('id');
    const target = userById(id);
    if (!target || target.status !== 'active') fail(404, 'This profile is not available.');
    if (id === me.id) fail(400, 'You can\'t follow yourself.');
    if (!isFollowing(me.id, id)) {
      store.put<Follow>('follows', { id: newId('f'), followerId: me.id, followingId: id, createdAt: nowIso() });
      bump<User>('users', id, 'followers', 1);
      bump<User>('users', me.id, 'following', 1);
      notify(id, { type: 'follow', actorId: me.id, title: me.name, body: 'started following you.', link: `/u/${me.username}` }, 'follows');
    }
    return c.json({ isFollowing: true, followers: userById(id)!.followers });
  });

  app.delete('/api/users/:id/follow', (c) => {
    const me = requireUser(c);
    const id = c.req.param('id');
    const f = store.find<Follow>('follows', (x) => x.followerId === me.id && x.followingId === id);
    if (f) {
      store.remove('follows', f.id);
      bump<User>('users', id, 'followers', -1);
      bump<User>('users', me.id, 'following', -1);
    }
    return c.json({ isFollowing: false, followers: userById(id)?.followers ?? 0 });
  });

  // ── Feed & posts ───────────────────────────────────────────────────
  app.get('/api/feed', (c) => {
    const me = c.get('user');
    const filter = c.req.query('filter') ?? 'for-you';
    const mine = me ? following(me.id) : new Set<string>();
    let posts = store.filter<Post>('posts', (p) => p.status === 'published' && canSee(p, me));
    if (filter === 'following') posts = posts.filter((p) => mine.has(p.authorId) || p.authorId === me?.id);
    else if (filter !== 'for-you') posts = posts.filter((p) => p.tags.some((t) => t.toLowerCase() === filter.toLowerCase()));
    if (filter === 'for-you' && me) posts = posts.filter((p) => p.authorId !== me.id || Date.now() - Date.parse(p.createdAt) < 864e5 * 2);
    posts.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const page = paginate(posts, num(c.req.query('page')), num(c.req.query('pageSize')) ?? 10);
    return c.json({ ...page, items: page.items.map((p) => feedPost(p, me)) });
  });

  app.get('/api/posts/:id', (c) => c.json(feedPost(getPost(c.req.param('id'), c.get('user')), c.get('user'))));

  app.post('/api/posts', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const media = cleanMedia(b.media);
    const tags = Array.isArray(b.tags) ? b.tags.filter((t: unknown) => typeof t === 'string').map((t: string) => t.replace(/^#/, '').trim().slice(0, 30)).filter(Boolean) : [];
    const input = { text: str(b.text, 5000) ?? '', media, tags, location: str(b.location, 200), feeling: str(b.feeling, 40), activity: str(b.activity, 40), link: str(b.link, 300) || undefined, audience: b.audience ?? 'public' };
    const errors = validatePost(input);
    if (Array.isArray(b.media) && media.length !== b.media.length) errors.media = 'One of the photos could not be used. Please re-add it.';
    if (!isValid(errors)) return bad(c, errors);
    const tagged = Array.isArray(b.taggedUserIds) ? b.taggedUserIds.filter((id: unknown) => typeof id === 'string' && userById(id)) : [];
    const post: Post = {
      id: newId('p'), authorId: me.id, text: input.text, media, type: media.length ? 'image' : input.link ? 'link' : 'text',
      location: input.location || undefined, tags, feeling: input.feeling || undefined, activity: input.activity || undefined, link: input.link,
      taggedUserIds: tagged, audience: input.audience, status: 'published', likes: 0, comments: 0, shares: 0, views: 0, createdAt: nowIso(),
    };
    store.put('posts', post);
    bump<User>('users', me.id, 'postsCount', 1);
    for (const id of tagged) notify(id, { type: 'mention', actorId: me.id, title: me.name, body: 'tagged you in a post.', image: media[0], link: `/post/${post.id}` }, 'comments');
    return c.json(feedPost(post, me), 201);
  });

  app.delete('/api/posts/:id', (c) => {
    const me = requireUser(c);
    const p = store.get<Post>('posts', c.req.param('id'));
    if (!p || p.status === 'removed') fail(404, 'This post is no longer available.');
    if (p.authorId !== me.id) fail(403, 'You can only delete your own posts.');
    store.patch<Post>('posts', p.id, { status: 'removed' });
    bump<User>('users', me.id, 'postsCount', -1);
    return c.json({ ok: true });
  });

  app.post('/api/posts/:id/like', (c) => {
    const me = requireUser(c);
    const p = getPost(c.req.param('id'), me);
    if (!store.find<Like>('likes', (l) => l.postId === p.id && l.userId === me.id)) {
      store.put<Like>('likes', { id: newId('lk'), postId: p.id, userId: me.id, createdAt: nowIso() });
      bump<Post>('posts', p.id, 'likes', 1);
      if (p.authorId !== me.id) notify(p.authorId, { type: 'like', actorId: me.id, title: me.name, body: 'liked your post.', image: p.media[0], link: `/post/${p.id}` }, 'likes');
    }
    return c.json({ liked: true, likes: store.get<Post>('posts', p.id)!.likes });
  });

  app.delete('/api/posts/:id/like', (c) => {
    const me = requireUser(c);
    const p = getPost(c.req.param('id'), me);
    const l = store.find<Like>('likes', (x) => x.postId === p.id && x.userId === me.id);
    if (l) { store.remove('likes', l.id); bump<Post>('posts', p.id, 'likes', -1); }
    return c.json({ liked: false, likes: store.get<Post>('posts', p.id)!.likes });
  });

  app.post('/api/posts/:id/share', (c) => {
    const p = getPost(c.req.param('id'), c.get('user'));
    bump<Post>('posts', p.id, 'shares', 1);
    return c.json({ shares: store.get<Post>('posts', p.id)!.shares });
  });

  app.get('/api/posts/:id/comments', (c) => {
    const p = getPost(c.req.param('id'), c.get('user'));
    const list = store.filter<Comment>('comments', (x) => x.postId === p.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return c.json(list.map((x): CommentView => {
      const a = userById(x.authorId);
      return { ...x, author: { id: x.authorId, name: a?.name ?? 'Explorer', username: a?.username ?? '', avatar: a?.avatar ?? '', verified: !!a?.verified } };
    }));
  });

  app.post('/api/posts/:id/comments', async (c) => {
    const me = requireUser(c);
    const p = getPost(c.req.param('id'), me);
    const b = await readBody(c);
    const errors = validateComment(b);
    if (!isValid(errors)) return bad(c, errors);
    const cm: Comment = { id: newId('cm'), postId: p.id, authorId: me.id, text: String(b.text).trim(), createdAt: nowIso() };
    store.put('comments', cm);
    bump<Post>('posts', p.id, 'comments', 1);
    if (p.authorId !== me.id) notify(p.authorId, { type: 'comment', actorId: me.id, title: me.name, body: `commented: "${cm.text.slice(0, 60)}"`, image: p.media[0], link: `/post/${p.id}` }, 'comments');
    const view: CommentView = { ...cm, author: { id: me.id, name: me.name, username: me.username, avatar: me.avatar, verified: me.verified } };
    return c.json(view, 201);
  });

  app.post('/api/reports', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const types = ['post', 'comment', 'user', 'community', 'listing', 'stream'];
    if (!types.includes(b.targetType) || typeof b.targetId !== 'string') return bad(c, { targetId: 'Choose what to report.' });
    const reason = str(b.reason, 300);
    if (!reason) return bad(c, { reason: 'Tell us what\'s wrong.' });
    const target = b.targetType === 'post' ? store.get<Post>('posts', b.targetId) : b.targetType === 'user' ? userById(b.targetId) : null;
    const reportedUserId = target ? ('authorId' in target ? target.authorId : target.id) : '';
    const count = store.all('reports').length;
    store.put<Report>('reports', {
      id: newId('rp'), number: `#R${String(1000 + count + 1)}`, targetType: b.targetType, targetId: b.targetId, reporterId: me.id,
      reportedUserId, reason, status: 'pending', notes: [], createdAt: nowIso(),
    });
    notifyStaff(store, { type: 'moderation', actorId: me.id, title: `A ${b.targetType} has been reported`, body: reason, link: '/moderation' });
    return c.json({ ok: true }, 201);
  });

  // ── Stories ────────────────────────────────────────────────────────
  app.get('/api/stories', (c) => {
    const me = c.get('user');
    const now = nowIso();
    const live = store.filter<Story>('stories', (s) => s.expiresAt > now).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const mine = me ? following(me.id) : new Set<string>();
    const groups = new Map<string, Story[]>();
    for (const s of live) groups.set(s.authorId, [...(groups.get(s.authorId) ?? []), s]);
    const out: StoryGroup[] = [];
    for (const [authorId, stories] of groups) {
      const a = userById(authorId);
      if (!a || a.status !== 'active') continue;
      const seen = !!me && stories.every((s) => store.get('story_views', `${me.id}_${s.id}`));
      out.push({ author: { id: a.id, name: a.name, username: a.username, avatar: a.avatar }, stories, seen });
    }
    out.sort((x, y) => Number(y.author.id === me?.id) - Number(x.author.id === me?.id) || Number(x.seen) - Number(y.seen) || Number(mine.has(y.author.id)) - Number(mine.has(x.author.id)));
    return c.json(out);
  });

  app.post('/api/stories', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    if (typeof b.media !== 'string' || !MEDIA_RE.test(b.media)) return bad(c, { media: 'Choose a photo for your story.' });
    const s: Story = { id: newId('s'), authorId: me.id, media: b.media, createdAt: nowIso(), expiresAt: new Date(Date.now() + 864e5).toISOString() };
    return c.json(store.put('stories', s), 201);
  });

  app.post('/api/stories/:id/view', (c) => {
    const me = requireUser(c);
    store.put('story_views', { id: `${me.id}_${c.req.param('id')}` });
    return c.json({ ok: true });
  });

  // ── Notifications ──────────────────────────────────────────────────
  app.get('/api/notifications', (c) => {
    const me = requireUser(c);
    const tab = c.req.query('tab') ?? 'all';
    const mine = following(me.id);
    let list = store.filter<Notification>('notifications', (n) => n.userId === me.id && !n.archived);
    if (tab === 'following') list = list.filter((n) => n.actorId && mine.has(n.actorId));
    if (tab === 'mentions') list = list.filter((n) => n.type === 'mention' || n.type === 'comment');
    if (tab === 'updates') list = list.filter((n) => ['system', 'tip', 'event', 'community', 'marketplace', 'moderation'].includes(n.type));
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return c.json(list.map((n): NotificationView => {
      const a = n.actorId ? userById(n.actorId) : null;
      return { ...n, actor: a ? { id: a.id, name: a.name, avatar: a.avatar } : undefined };
    }));
  });

  app.post('/api/notifications/read-all', (c) => {
    const me = requireUser(c);
    for (const n of store.filter<Notification>('notifications', (x) => x.userId === me.id && !x.read)) store.patch<Notification>('notifications', n.id, { read: true });
    return c.json({ ok: true });
  });

  app.post('/api/notifications/:id/read', (c) => {
    const me = requireUser(c);
    const n = store.get<Notification>('notifications', c.req.param('id'));
    if (!n || n.userId !== me.id) fail(404, 'Notification not found.');
    store.patch<Notification>('notifications', n.id, { read: true });
    return c.json({ ok: true });
  });

  // ── Messaging ──────────────────────────────────────────────────────
  const threadSummary = (t: Thread, me: User): ThreadSummary => {
    const msgs = store.filter<Message>('messages', (m) => m.threadId === t.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const last = msgs[msgs.length - 1];
    const others = t.memberIds.filter((id) => id !== me.id).map(userById).filter(Boolean) as User[];
    const other = others[0];
    const sender = last ? userById(last.senderId) : null;
    const iSent = msgs.some((m) => m.senderId === me.id);
    return {
      id: t.id,
      title: t.title ?? other?.name ?? 'Conversation',
      image: t.isGroup ? (other?.avatar ?? '') : (other?.avatar ?? ''),
      isGroup: t.isGroup,
      memberCount: t.memberIds.length,
      online: !t.isGroup && !!other && Date.now() - Date.parse(other.lastActiveAt) < 2 * 3.6e6,
      last: last ? {
        text: last.text || '📷 Photo', senderName: sender?.name.split(' ')[0] ?? '', mine: last.senderId === me.id, createdAt: last.createdAt,
        readByOthers: last.readBy.filter((id) => id !== me.id).length > 0,
      } : undefined,
      unread: msgs.filter((m) => !m.readBy.includes(me.id)).length,
      isRequest: !t.isGroup && !iSent && !!other && !isFollowing(me.id, other.id) && !t.title,
    };
  };

  app.get('/api/threads', (c) => {
    const me = requireUser(c);
    const tab = c.req.query('tab') ?? 'all';
    const q = (c.req.query('q') ?? '').trim().toLowerCase();
    let list = store.filter<Thread>('threads', (t) => t.memberIds.includes(me.id)).map((t) => threadSummary(t, me));
    if (tab === 'unread') list = list.filter((t) => t.unread > 0);
    else if (tab === 'groups') list = list.filter((t) => t.isGroup);
    else if (tab === 'requests') list = list.filter((t) => t.isRequest);
    else list = list.filter((t) => !t.isRequest);
    if (q) list = list.filter((t) => `${t.title} ${t.last?.text ?? ''}`.toLowerCase().includes(q));
    list.sort((a, b) => (b.last?.createdAt ?? '').localeCompare(a.last?.createdAt ?? ''));
    return c.json(list);
  });

  app.post('/api/threads', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const other = typeof b.userId === 'string' ? userById(b.userId) : null;
    if (!other || other.status !== 'active' || other.id === me.id) return bad(c, { userId: 'Choose someone to message.' });
    const existing = store.find<Thread>('threads', (t) => !t.isGroup && t.memberIds.length === 2 && t.memberIds.includes(me.id) && t.memberIds.includes(other.id));
    if (existing) return c.json({ id: existing.id });
    const t: Thread = { id: newId('t'), isGroup: false, memberIds: [me.id, other.id], lastMessageAt: nowIso() };
    store.put('threads', t);
    return c.json({ id: t.id }, 201);
  });

  const getThread = (id: string, me: User) => {
    const t = store.get<Thread>('threads', id);
    if (!t || !t.memberIds.includes(me.id)) fail(404, 'Conversation not found.');
    return t;
  };

  app.get('/api/threads/:id', (c) => {
    const me = requireUser(c);
    const t = getThread(c.req.param('id'), me);
    const msgs = store.filter<Message>('messages', (m) => m.threadId === t.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    for (const m of msgs) if (!m.readBy.includes(me.id)) store.patch<Message>('messages', m.id, { readBy: [...m.readBy, me.id] });
    const members = t.memberIds.map(userById).filter(Boolean).map((u) => toPublic(u!));
    return c.json({ thread: threadSummary(t, me), members, messages: msgs.map((m) => ({ ...m, readBy: m.readBy.includes(me.id) ? m.readBy : [...m.readBy, me.id] })) });
  });

  app.post('/api/threads/:id/messages', async (c) => {
    const me = requireUser(c);
    const t = getThread(c.req.param('id'), me);
    const b = await readBody(c);
    const image = typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : undefined;
    const errors = validateMessage({ text: b.text, image });
    if (!isValid(errors)) return bad(c, errors);
    const m: Message = { id: newId('m'), threadId: t.id, senderId: me.id, text: String(b.text ?? '').trim(), image, createdAt: nowIso(), readBy: [me.id] };
    store.put('messages', m);
    store.patch<Thread>('threads', t.id, { lastMessageAt: m.createdAt });
    return c.json(m, 201);
  });

  // ── Communities (member actions) ───────────────────────────────────
  const activeCommunity = (id: string) => {
    const com = store.get<Community>('communities', id);
    if (!com || com.status !== 'active') fail(404, 'Community not found.');
    return com;
  };

  app.get('/api/me/communities', (c) => {
    const me = requireUser(c);
    const ids = new Set(store.filter<Membership>('memberships', (m) => m.userId === me.id).map((m) => m.communityId));
    return c.json(store.filter<Community>('communities', (x) => ids.has(x.id) && x.status === 'active').map((x) => decorateCommunity(store, me, x)));
  });

  app.get('/api/me/invites', (c) => {
    const me = requireUser(c);
    const slugs = store.filter<Notification>('notifications', (n) => n.userId === me.id && n.type === 'community' && !!n.link?.startsWith('/communities/'))
      .map((n) => n.link!.split('/')[2]);
    const list = store.filter<Community>('communities', (x) => slugs.includes(x.slug) && x.status === 'active').map((x) => decorateCommunity(store, me, x));
    return c.json(list.filter((x) => !x.joined));
  });

  app.post('/api/communities/:id/join', (c) => {
    const me = requireUser(c);
    const com = activeCommunity(c.req.param('id'));
    const view = decorateCommunity(store, me, com);
    if (view.joined) return c.json({ joined: true, requested: false, memberCount: com.memberCount });
    if (com.privacy === 'private') {
      store.put('join_requests', { id: `${me.id}_${com.id}`, userId: me.id, communityId: com.id, createdAt: nowIso() });
      return c.json({ joined: false, requested: true, memberCount: com.memberCount });
    }
    store.put<Membership>('memberships', { id: `${me.id}_${com.id}`, userId: me.id, communityId: com.id, role: 'member', joinedAt: nowIso() });
    bump<Community>('communities', com.id, 'memberCount', 1);
    return c.json({ joined: true, requested: false, memberCount: store.get<Community>('communities', com.id)!.memberCount });
  });

  app.delete('/api/communities/:id/join', (c) => {
    const me = requireUser(c);
    const com = activeCommunity(c.req.param('id'));
    const m = store.find<Membership>('memberships', (x) => x.userId === me.id && x.communityId === com.id);
    if (m) {
      if (m.role === 'owner') fail(409, 'Owners can\'t leave their own community.');
      store.remove('memberships', m.id);
      bump<Community>('communities', com.id, 'memberCount', -1);
    }
    store.remove('join_requests', `${me.id}_${com.id}`);
    return c.json({ joined: false, requested: false, memberCount: store.get<Community>('communities', com.id)!.memberCount });
  });

  app.get('/api/communities/:id/posts', (c) => {
    const me = c.get('user');
    const com = activeCommunity(c.req.param('id'));
    const memberIds = new Set(store.filter<Membership>('memberships', (m) => m.communityId === com.id).map((m) => m.userId));
    const posts = store.filter<Post>('posts', (p) => canSee(p, me) && p.status === 'published' && (p.communityId === com.id || (memberIds.has(p.authorId) && p.tags.some((t) => com.category.includes(t)))))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
    return c.json(posts.map((p) => feedPost(p, me)));
  });

  // ── Events (member actions) ────────────────────────────────────────
  app.get('/api/me/events', (c) => {
    const me = requireUser(c);
    const tab = c.req.query('tab') ?? 'going';
    const now = nowIso();
    const all = store.all<KEvent>('events');
    const rsvps = new Map(store.filter<Rsvp>('rsvps', (r) => r.userId === me.id).map((r) => [r.eventId, r.status]));
    let list: KEvent[];
    if (tab === 'mine') list = all.filter((e) => e.organizerId === me.id && e.status !== 'rejected');
    else if (tab === 'past') list = all.filter((e) => rsvps.has(e.id) && e.endDate < now);
    else list = all.filter((e) => rsvps.has(e.id) && e.endDate >= now && e.status === 'published');
    list.sort((a, b) => (tab === 'past' ? b.startDate.localeCompare(a.startDate) : a.startDate.localeCompare(b.startDate)));
    return c.json(list.map((e) => decorateEvent(store, me, e)));
  });

  app.post('/api/events/:id/rsvp', async (c) => {
    const me = requireUser(c);
    const e = store.get<KEvent>('events', c.req.param('id'));
    if (!e || e.status !== 'published') fail(404, 'Event not found.');
    if (e.endDate < nowIso()) fail(409, 'This event has already ended.');
    const b = await readBody(c);
    const status: Rsvp['status'] = b.status === 'interested' ? 'interested' : 'going';
    const cur = store.find<Rsvp>('rsvps', (r) => r.userId === me.id && r.eventId === e.id);
    if (status === 'going' && cur?.status !== 'going' && e.goingCount >= e.capacity) fail(409, 'This event is full. Try again later or follow the organiser for new dates.');
    if (cur?.status === 'going') bump<KEvent>('events', e.id, 'goingCount', -1);
    if (cur?.status === 'interested') bump<KEvent>('events', e.id, 'interestedCount', -1);
    store.put<Rsvp>('rsvps', { id: cur?.id ?? newId('r'), eventId: e.id, userId: me.id, status, createdAt: nowIso() });
    bump<KEvent>('events', e.id, status === 'going' ? 'goingCount' : 'interestedCount', 1);
    return c.json(decorateEvent(store, me, store.get<KEvent>('events', e.id)!));
  });

  app.delete('/api/events/:id/rsvp', (c) => {
    const me = requireUser(c);
    const e = store.get<KEvent>('events', c.req.param('id'));
    if (!e) fail(404, 'Event not found.');
    const cur = store.find<Rsvp>('rsvps', (r) => r.userId === me.id && r.eventId === e.id);
    if (cur) {
      store.remove('rsvps', cur.id);
      bump<KEvent>('events', e.id, cur.status === 'going' ? 'goingCount' : 'interestedCount', -1);
    }
    return c.json(decorateEvent(store, me, store.get<KEvent>('events', e.id)!));
  });

  app.post('/api/events', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const input = {
      title: str(b.title, 200), description: str(b.description, 3000), type: EVENT_TYPES.some((t) => t.id === b.type) ? b.type : undefined,
      startDate: str(b.startDate, 40), endDate: str(b.endDate, 40), locationName: str(b.locationName, 100), country: str(b.country, 60),
      online: b.online === true, price: b.price === '' || b.price == null ? 0 : Number(b.price), capacity: Number(b.capacity),
      image: typeof b.image === 'string' && MEDIA_RE.test(b.image) ? b.image : undefined,
    };
    const errors = validateEvent(input);
    if (!isValid(errors)) return bad(c, errors);
    const start = new Date(input.startDate!);
    const end = input.endDate ? new Date(input.endDate) : new Date(start.getTime() + 3 * 3.6e6);
    let slug = slugify(input.title!);
    while (store.find<KEvent>('events', (x) => x.slug === slug)) slug = `${slugify(input.title!).slice(0, 50)}-${randomBytes(2).toString('hex')}`;
    const ev: KEvent = {
      id: `e_${slug}`, slug, title: input.title!, summary: input.description!.split(/[.\n]/)[0].slice(0, 140), description: input.description!,
      type: input.type, kind: end.getTime() - start.getTime() > 864e5 ? 'trip' : 'event', image: input.image ?? '/media/e-hiking-group.webp',
      startDate: start.toISOString(), endDate: end.toISOString(),
      location: input.online ? { name: 'Online', country: 'Online' } : { name: input.locationName!, country: input.country! },
      online: input.online, price: { amount: input.price, currency: (me as Me).settings?.currency === 'USD' ? 'USD' : 'GBP' }, capacity: input.capacity,
      goingCount: 1, interestedCount: 0, organizerId: me.id, status: 'pending', featured: false, tags: [], createdAt: nowIso(),
    };
    store.put('events', ev);
    store.put<Rsvp>('rsvps', { id: newId('r'), eventId: ev.id, userId: me.id, status: 'going', createdAt: nowIso() });
    notifyStaff(store, { type: 'event', actorId: me.id, title: 'Event awaiting approval', body: `${ev.title} was submitted for review`, image: ev.image, link: `/events?id=${ev.id}` });
    return c.json(decorateEvent(store, me, ev), 201);
  });

  // ── Explore, search & saved ────────────────────────────────────────
  const isSaved = (me: User | null, kind: SavedItem['kind'], id: string) => !!me && !!store.find<SavedItem>('saved', (s) => s.userId === me.id && s.kind === kind && s.targetId === id);

  app.get('/api/explore', (c) => {
    const me = c.get('user');
    const dest = store.all<Destination>('destinations').map((d) => ({ ...d, saved: isSaved(me, 'destination', d.id) }));
    const exps = store.all<Experience>('experiences').map((x) => ({ ...x, saved: isSaved(me, 'experience', x.id) }));
    const people = store.filter<User>('users', (u) => u.status === 'active' && u.id !== me?.id && u.role !== 'admin' && u.role !== 'owner')
      .sort((a, b) => b.followers - a.followers).slice(0, 8).map((u) => person(u, me));
    return c.json({
      featured: dest.filter((d) => d.trending).slice(0, 3),
      trending: [...dest].sort((a, b) => b.reviews - a.reviews),
      experiences: exps.sort((a, b) => b.interested - a.interested),
      people,
    });
  });

  app.get('/api/destinations/:slug', (c) => {
    const me = c.get('user');
    const d = store.find<Destination>('destinations', (x) => x.slug === c.req.param('slug'));
    if (!d) fail(404, 'Destination not found.');
    const exps = store.filter<Experience>('experiences', (x) => x.destinationId === d.id).map((x) => ({ ...x, saved: isSaved(me, 'experience', x.id) }));
    const events = filterEvents(store.all<KEvent>('events'), { countries: [d.country] }).slice(0, 4).map((e) => decorateEvent(store, me, e));
    const posts = store.filter<Post>('posts', (p) => p.status === 'published' && canSee(p, me) && !!p.location?.toLowerCase().includes(d.name.split(' ')[0].toLowerCase()))
      .slice(0, 6).map((p) => feedPost(p, me));
    return c.json({ destination: { ...d, saved: isSaved(me, 'destination', d.id) }, experiences: exps, events, posts });
  });

  app.get('/api/search', (c) => {
    const me = c.get('user');
    const q = (c.req.query('q') ?? '').trim().toLowerCase();
    if (q.length < 2) return c.json({ destinations: [], experiences: [], people: [], events: [] });
    const has = (...v: (string | undefined | string[])[]) => v.flat().join(' ').toLowerCase().includes(q);
    return c.json({
      destinations: store.filter<Destination>('destinations', (d) => has(d.name, d.country, d.region, d.tags)).slice(0, 10),
      experiences: store.filter<Experience>('experiences', (x) => has(x.title, x.tags, x.description)).slice(0, 10),
      people: store.filter<User>('users', (u) => u.status === 'active' && u.id !== me?.id && has(u.name, u.username, u.location)).slice(0, 10).map((u) => person(u, me)),
      events: filterEvents(store.all<KEvent>('events'), { q }).slice(0, 10).map((e) => decorateEvent(store, me, e)),
    });
  });

  app.post('/api/saved', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const kinds: SavedItem['kind'][] = ['post', 'destination', 'event', 'experience'];
    const col = { post: 'posts', destination: 'destinations', event: 'events', experience: 'experiences' } as const;
    if (!kinds.includes(b.kind) || typeof b.targetId !== 'string' || !store.get(col[b.kind as SavedItem['kind']], b.targetId)) return bad(c, { targetId: 'Nothing to save.' });
    const existing = store.find<SavedItem>('saved', (s) => s.userId === me.id && s.kind === b.kind && s.targetId === b.targetId);
    if (b.saved === false) {
      if (existing) store.remove('saved', existing.id);
      return c.json({ saved: false });
    }
    if (!existing) store.put<SavedItem>('saved', { id: newId('sv'), userId: me.id, kind: b.kind, targetId: b.targetId, createdAt: nowIso() });
    return c.json({ saved: true });
  });

  app.get('/api/me/saved', (c) => {
    const me = requireUser(c);
    const items = store.filter<SavedItem>('saved', (s) => s.userId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const ids = (k: SavedItem['kind']) => items.filter((s) => s.kind === k).map((s) => s.targetId);
    return c.json({
      posts: ids('post').map((id) => store.get<Post>('posts', id)).filter((p): p is Post => !!p && canSee(p, me)).map((p) => feedPost(p, me)),
      destinations: ids('destination').map((id) => store.get<Destination>('destinations', id)).filter(Boolean),
      experiences: ids('experience').map((id) => store.get<Experience>('experiences', id)).filter(Boolean),
      events: ids('event').map((id) => store.get<KEvent>('events', id)).filter(Boolean).map((e) => decorateEvent(store, me, e!)),
    });
  });

  app.get('/api/me/liked', (c) => {
    const me = requireUser(c);
    const ids = store.filter<Like>('likes', (l) => l.userId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((l) => l.postId);
    return c.json(ids.map((id) => store.get<Post>('posts', id)).filter((p): p is Post => !!p && canSee(p, me)).map((p) => feedPost(p, me)));
  });

  // ── Trip planner ───────────────────────────────────────────────────
  const tripInput = (b: Record<string, any>) => ({
    destination: str(b.destination, 120) ?? '', startDate: str(b.startDate, 10) ?? '', endDate: str(b.endDate, 10) ?? '',
    travellers: Number(b.travellers) || 0,
    interests: Array.isArray(b.interests) ? b.interests.filter((x: unknown) => typeof x === 'string').slice(0, 8) : [],
  });

  app.post('/api/trips/generate', async (c) => {
    const me = c.get('user');
    const input = tripInput(await readBody(c));
    const errors = validateTripRequest(input);
    if (!isValid(errors)) return bad(c, errors);
    const plan = generateItinerary(input, store.all<Destination>('destinations'), store.all<Experience>('experiences'));
    const recommendations = store.all<Experience>('experiences')
      .filter((x) => !plan.destination || x.destinationId === plan.destination.id || x.tags.some((t) => input.interests.map((i: string) => i.toLowerCase()).includes(t)))
      .slice(0, 6).map((x) => ({ ...x, saved: isSaved(me, 'experience', x.id) }));
    return c.json({ ...input, title: plan.title, days: plan.days, destinationSlug: plan.destination?.slug ?? null, recommendations });
  });

  app.post('/api/trips', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const input = tripInput(b);
    const errors = validateTripRequest(input);
    if (!isValid(errors)) return bad(c, errors);
    const days = Array.isArray(b.days) ? b.days.slice(0, APP_LIMITS.tripDays).map((d: any, i: number) => ({
      day: i + 1, title: str(d?.title, 80) ?? `Day ${i + 1}`, description: str(d?.description, 400) ?? '', image: typeof d?.image === 'string' && MEDIA_RE.test(d.image) ? d.image : '/media/f-hiker-valley.webp',
    })) : generateItinerary(input, store.all('destinations'), store.all('experiences')).days;
    const trip: Trip = { id: newId('tr'), userId: me.id, title: str(b.title, 80) || `Trip to ${input.destination}`, ...input, days, saved: true, createdAt: nowIso() };
    return c.json(store.put('trips', trip), 201);
  });

  app.get('/api/trips', (c) => {
    const me = requireUser(c);
    return c.json(store.filter<Trip>('trips', (t) => t.userId === me.id).sort((a, b) => a.startDate.localeCompare(b.startDate)));
  });

  app.get('/api/trips/:id', (c) => {
    const me = requireUser(c);
    const t = store.get<Trip>('trips', c.req.param('id'));
    if (!t || t.userId !== me.id) fail(404, 'Trip not found.');
    return c.json(t);
  });

  app.delete('/api/trips/:id', (c) => {
    const me = requireUser(c);
    const t = store.get<Trip>('trips', c.req.param('id'));
    if (!t || t.userId !== me.id) fail(404, 'Trip not found.');
    store.remove('trips', t.id);
    return c.json({ ok: true });
  });

  // ── Ads ────────────────────────────────────────────────────────────
  app.post('/api/ads', async (c) => {
    const me = requireUser(c);
    const b = await readBody(c);
    const input = {
      goal: b.goal, format: ['image', 'video', 'carousel'].includes(b.format) ? b.format : 'image', media: cleanMedia(b.media),
      primaryText: str(b.primaryText, 500), headline: str(b.headline, 200), description: str(b.description, 300),
      audience: {
        locations: Array.isArray(b.audience?.locations) ? b.audience.locations.filter((x: unknown) => typeof x === 'string').slice(0, 10) : [],
        interests: Array.isArray(b.audience?.interests) ? b.audience.interests.filter((x: unknown) => typeof x === 'string').slice(0, 12) : [],
        ageMin: Number(b.audience?.ageMin) || 18, ageMax: Number(b.audience?.ageMax) || 65,
      },
      budget: { daily: Number(b.budget?.daily), days: Number(b.budget?.days) },
    };
    const errors = validateAd(input, 3);
    if (!isValid(errors)) return bad(c, errors);
    const ad: Ad = {
      id: newId('ad'), ownerId: me.id, goal: input.goal, format: input.format, media: input.media, primaryText: input.primaryText!, headline: input.headline!,
      description: input.description || undefined, audience: input.audience,
      budget: { daily: { amount: input.budget.daily, currency: 'GBP' }, days: input.budget.days }, status: 'in-review', createdAt: nowIso(),
    };
    return c.json(store.put('ads', ad), 201);
  });

  app.get('/api/me/ads', (c) => {
    const me = requireUser(c);
    return c.json(store.filter<Ad>('ads', (a) => a.ownerId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  });
}

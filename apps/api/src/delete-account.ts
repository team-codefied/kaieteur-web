// Permanent account deletion, as Google Play requires: the person and what they made are removed, not hidden.
// Order records are kept (with the person's id blanked) because the other side of a sale still needs them.
import { existsSync, unlinkSync } from 'node:fs';
import { basename, join } from 'node:path';
import type {
  Ad, Comment, Community, ContactMessage, Follow, KEvent, Like, Listing, LiveStream, Membership, Message, Notification,
  Order, Post, Report, Rsvp, SavedItem, Story, Thread, Trip, User,
} from '@kaieteur/shared';
import type { Store } from './db.ts';

export const DELETED_ID = 'deleted';

export function deleteAccount(store: Store, user: User, uploadsDir?: string) {
  const id = user.id;
  const email = (store.get<{ id: string; email: string }>('credentials', id)?.email ?? '').toLowerCase();
  const files = new Set<string>();
  const keepFiles = (value: unknown) => { for (const m of JSON.stringify(value ?? '').matchAll(/\/uploads\/([\w.\-]+)/g)) files.add(m[1]!); };
  const drop = <T extends { id: string }>(col: string, match: (x: T) => boolean): T[] => {
    const gone = store.filter<T>(col, match);
    for (const x of gone) { keepFiles(x); store.remove(col, x.id); }
    return gone;
  };
  const less = <T extends { id: string }>(col: string, docId: string, field: keyof T) => {
    const doc = store.get<T>(col, docId);
    if (doc) store.patch<T>(col, docId, { [field]: Math.max(0, Number(doc[field]) - 1) } as Partial<T>);
  };

  store.transaction(() => {
    keepFiles(user);

    const posts = new Set(drop<Post>('posts', (p) => p.authorId === id).map((p) => p.id));
    drop<Comment>('comments', (c) => posts.has(c.postId));
    drop<Like>('likes', (l) => posts.has(l.postId));
    for (const c of drop<Comment>('comments', (c) => c.authorId === id)) less<Post>('posts', c.postId, 'comments');
    for (const l of drop<Like>('likes', (l) => l.userId === id)) less<Post>('posts', l.postId, 'likes');
    for (const p of store.filter<Post>('posts', (p) => !!p.taggedUserIds?.includes(id))) store.patch<Post>('posts', p.id, { taggedUserIds: p.taggedUserIds.filter((x) => x !== id) });

    for (const f of drop<Follow>('follows', (f) => f.followerId === id || f.followingId === id)) {
      if (f.followerId === id) less<User>('users', f.followingId, 'followers');
      else less<User>('users', f.followerId, 'following');
    }

    const stories = new Set(drop<Story>('stories', (s) => s.authorId === id).map((s) => s.id));
    drop<{ id: string }>('story_views', (v) => v.id.startsWith(`${id}_`) || [...stories].some((s) => v.id.endsWith(`_${s}`)));

    for (const m of drop<Membership>('memberships', (m) => m.userId === id)) less<Community>('communities', m.communityId, 'memberCount');
    drop<{ id: string; userId: string }>('join_requests', (j) => j.userId === id);
    // Communities other people joined carry on under the platform owner.
    const owner = store.find<User>('users', (u) => u.role === 'owner' && u.id !== id);
    for (const c of store.filter<Community>('communities', (c) => c.ownerId === id)) store.patch<Community>('communities', c.id, { ownerId: owner?.id ?? DELETED_ID });

    for (const r of drop<Rsvp>('rsvps', (r) => r.userId === id)) less<KEvent>('events', r.eventId, r.status === 'going' ? 'goingCount' : 'interestedCount');
    const events = new Set(drop<KEvent>('events', (e) => e.organizerId === id).map((e) => e.id));
    drop<Rsvp>('rsvps', (r) => events.has(r.eventId));

    for (const t of store.filter<Thread>('threads', (t) => t.memberIds.includes(id))) {
      const rest = t.memberIds.filter((x) => x !== id);
      if (t.isGroup && rest.length > 1) {
        store.patch<Thread>('threads', t.id, { memberIds: rest });
        drop<Message>('messages', (m) => m.threadId === t.id && m.senderId === id);
      } else {
        drop<Message>('messages', (m) => m.threadId === t.id);
        store.remove('threads', t.id);
      }
    }

    const listings = new Set(drop<Listing>('listings', (l) => l.sellerId === id).map((l) => l.id));
    for (const o of store.filter<Order>('orders', (o) => o.buyerId === id || o.sellerId === id)) {
      store.patch<Order>('orders', o.id, { buyerId: o.buyerId === id ? DELETED_ID : o.buyerId, sellerId: o.sellerId === id ? DELETED_ID : o.sellerId });
    }

    drop<SavedItem>('saved', (s) => s.userId === id || posts.has(s.targetId) || events.has(s.targetId) || listings.has(s.targetId));
    drop<Trip>('trips', (t) => t.userId === id);
    drop<Ad>('ads', (a) => a.ownerId === id);
    drop<LiveStream>('streams', (s) => s.hostId === id);
    drop<Notification>('notifications', (n) => n.userId === id || n.actorId === id);
    drop<Report>('reports', (r) => r.reportedUserId === id);
    for (const r of store.filter<Report>('reports', (r) => r.reporterId === id)) store.patch<Report>('reports', r.id, { reporterId: DELETED_ID });
    if (email) {
      drop<ContactMessage>('contact_messages', (m) => m.email.toLowerCase() === email);
      drop<{ id: string; email: string }>('subscribers', (s) => s.email?.toLowerCase() === email);
    }
    drop<{ id: string; userId: string }>('sessions', (s) => s.userId === id);
    store.remove('credentials', id);
    store.remove('users', id);
  });

  if (!uploadsDir || !files.size) return;
  // A file is deleted only when nothing that is left still shows it.
  const cols = ['users', 'posts', 'stories', 'messages', 'events', 'communities', 'listings', 'ads', 'streams'];
  const used = JSON.stringify(cols.map((c) => store.all(c)));
  for (const f of files) {
    const path = join(uploadsDir, basename(f));
    if (!used.includes(`/uploads/${f}`) && existsSync(path)) unlinkSync(path);
  }
}

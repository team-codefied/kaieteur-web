// Typed REST client shared by all apps. One place for base URL, auth token,
// timeouts and error normalisation, so UI code only deals with ApiRequestError.

import type {
  ApiError, Ad, CommentView, CommunityView, EventView, FeedPost, Me, Message, NotificationView, PersonView, StoryGroup, ThreadSummary, Trip, TripDay, TripRequest, UserSettings, Story,
  Article, Community, ContactMessage, Destination, Experience, KEvent, Paged, PlatformStats, PublicUser, User,
  ActivityItem, AdminCommunity, AdminEvent, AdminListing, AdminOrder, AdminOverview, AdminPost, AdminReport, AdminStream, AdminUser,
  Comment, Listing, Notification, OrderStatus, PlatformSettings, Post, Trend,
} from './types.ts';
import type { AdInput, AdminUserInput, CommunityInput, ContactInput, EventInput, FieldErrors, ListingInput, PostInput, ProfileInput, RegisterInput, StreamInput } from './validation.ts';

type Counts = Record<string, number>;
type Changes = Record<string, number | null>;
/** Sections of the demo dataset's report figures; null on a real database. */
type DemoData = any;
type Point = { label: string; value: number };
type Mini = Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'>;
export interface SearchHit { id: string; title: string; subtitle: string; image?: string }
export interface TopItem { id: string; title: string; subtitle: string; image?: string; a: number; b: number }
export interface AdminAnalytics {
  range: { from: string; to: string };
  kpis: Record<'users' | 'views' | 'engagement' | 'revenue' | 'streamViews', { value: number; change: number | null }>;
  userGrowth: Point[];
  content: { label: string; text: number; images: number; videos: number; streams: number }[];
  demographics: { countries: Point[]; roles: Point[] };
  marketplace: { series: Point[]; itemsSold: number; sellers: number; revenue: number };
  streams: { series: Point[]; totalViews: number; count: number; live: number };
  top: Record<'posts' | 'streams' | 'listings' | 'communities', TopItem[]>;
  activity: ActivityItem[];
  insights: string[];
}
export interface AdminMonetization {
  range: { from: string; to: string };
  feePercent: number;
  kpis: { gross: number; fees: number; sellers: number; orders: number };
  series: Point[];
  breakdown: Point[];
  topSellers: (Partial<Mini> & { total: number; orders: number; fee: number })[];
  recent: AdminOrder[];
}

export class ApiRequestError extends Error {
  status: number;
  fields?: FieldErrors;
  constructor(message: string, status: number, fields?: FieldErrors) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
  get isNetwork() {
    return this.status === 0;
  }
}

export interface ClientOptions {
  baseUrl: string;
  getToken?: () => string | null | undefined;
  onUnauthorized?: () => void;
  timeoutMs?: number;
}

type Query = Record<string, string | number | boolean | string[] | undefined | null>;

function qs(q?: Query): string {
  if (!q) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) {
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
    p.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function createApiClient(opts: ClientOptions) {
  const base = opts.baseUrl.replace(/\/$/, '');

  async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 12000);
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = opts.getToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    let res: Response;
    try {
      res = await fetch(`${base}${path}${qs(query)}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: ctrl.signal,
      });
    } catch {
      throw new ApiRequestError('We couldn\'t reach Kaieteur. Check your connection and try again.', 0);
    } finally {
      clearTimeout(timer);
    }
    const data = (res.status === 204 ? null : await res.json().catch(() => null)) as (Partial<ApiError> & Record<string, unknown>) | null;
    if (!res.ok) {
      if (res.status === 401) opts.onUnauthorized?.();
      throw new ApiRequestError(data?.error ?? `Request failed (${res.status}).`, res.status, data?.fields);
    }
    return data as T;
  }

  const get = <T>(p: string, q?: Query) => request<T>('GET', p, undefined, q);
  const post = <T>(p: string, b?: unknown) => request<T>('POST', p, b ?? {});
  const patch = <T>(p: string, b: unknown) => request<T>('PATCH', p, b);
  const del = <T>(p: string, b?: unknown) => request<T>('DELETE', p, b);
  const enc = encodeURIComponent;
  type WithSaved<T> = T & { saved: boolean };

  return {
    request,
    health: () => get<{ ok: true; time: string }>('/api/health'),
    stats: () => get<PlatformStats>('/api/stats'),

    auth: {
      register: (i: RegisterInput) => post<{ token: string; user: Me }>('/api/auth/register', i),
      login: (email: string, password: string) => post<{ token: string; user: Me }>('/api/auth/login', { email, password }),
      logout: () => post<{ ok: true }>('/api/auth/logout'),
      me: () => get<{ user: Me }>('/api/auth/me'),
    },

    communities: {
      list: (q?: { q?: string; category?: string; sort?: string; featured?: boolean; trending?: boolean; page?: number; pageSize?: number }) =>
        get<Paged<CommunityView>>('/api/communities', q),
      get: (slug: string) => get<{ community: CommunityView; events: EventView[]; members: PublicUser[] }>(`/api/communities/${encodeURIComponent(slug)}`),
      categories: () => get<{ category: string; count: number }[]>('/api/communities/categories'),
    },

    events: {
      list: (q?: {
        q?: string; types?: string[]; countries?: string[]; from?: string; to?: string;
        minPrice?: number; maxPrice?: number; kind?: string; featured?: boolean; sort?: string; page?: number; pageSize?: number;
      }) => get<Paged<EventView>>('/api/events', q),
      get: (slug: string) => get<{ event: EventView; organizer: PublicUser | null; community: Community | null; attendees: PublicUser[] }>(`/api/events/${encodeURIComponent(slug)}`),
      countries: () => get<{ country: string; count: number }[]>('/api/events/countries'),
    },

    articles: {
      list: (q?: { q?: string; category?: string; page?: number; pageSize?: number; excludeFeatured?: boolean }) => get<Paged<Article>>('/api/articles', q),
      featured: () => get<Article>('/api/articles/featured'),
      popular: () => get<Article[]>('/api/articles/popular'),
      categories: () => get<{ category: string; count: number }[]>('/api/articles/categories'),
      get: (slug: string) => get<{ article: Article; related: Article[] }>(`/api/articles/${encodeURIComponent(slug)}`),
    },

    destinations: {
      list: () => get<Destination[]>('/api/destinations'),
      experiences: () => get<Experience[]>('/api/experiences'),
    },

    contact: (i: ContactInput) => post<{ ok: true; id: string }>('/api/contact', i),
    newsletter: (email: string, source: string) => post<{ ok: true; alreadySubscribed: boolean }>('/api/newsletter', { email, source }),
    // ── Mobile app (Phase 2) ──────────────────────────────────────────
    me: {
      get: () => get<Me>('/api/me'),
      update: (i: ProfileInput & { avatar?: string; cover?: string; onboarded?: boolean }) => patch<Me>('/api/me', i),
      settings: (i: Partial<UserSettings>) => patch<Me>('/api/me/settings', i),
      password: (i: { current: string; next: string; confirm: string }) => post<{ ok: true }>('/api/me/password', i),
      remove: (password: string) => del<{ ok: true }>('/api/me', { password }),
      counts: () => get<{ notifications: number; messages: number }>('/api/me/counts'),
      communities: () => get<CommunityView[]>('/api/me/communities'),
      invites: () => get<CommunityView[]>('/api/me/invites'),
      events: (tab: 'going' | 'mine' | 'past') => get<EventView[]>('/api/me/events', { tab }),
      saved: () => get<{ posts: FeedPost[]; destinations: Destination[]; experiences: Experience[]; events: EventView[] }>('/api/me/saved'),
      liked: () => get<FeedPost[]>('/api/me/liked'),
      ads: () => get<Ad[]>('/api/me/ads'),
    },
    upload: (dataUrl: string) => post<{ url: string }>('/api/uploads', { dataUrl }),
    feed: (filter: string, page = 1) => get<Paged<FeedPost>>('/api/feed', { filter, page }),
    posts: {
      get: (id: string) => get<FeedPost>(`/api/posts/${enc(id)}`),
      create: (i: PostInput & { taggedUserIds?: string[] }) => post<FeedPost>('/api/posts', i),
      remove: (id: string) => del<{ ok: true }>(`/api/posts/${enc(id)}`),
      like: (id: string, on: boolean) => request<{ liked: boolean; likes: number }>(on ? 'POST' : 'DELETE', `/api/posts/${enc(id)}/like`, on ? {} : undefined),
      share: (id: string) => post<{ shares: number }>(`/api/posts/${enc(id)}/share`),
      comments: (id: string) => get<CommentView[]>(`/api/posts/${enc(id)}/comments`),
      comment: (id: string, text: string) => post<CommentView>(`/api/posts/${enc(id)}/comments`, { text }),
    },
    save: (kind: 'post' | 'destination' | 'event' | 'experience', targetId: string, saved: boolean) => post<{ saved: boolean }>('/api/saved', { kind, targetId, saved }),
    report: (targetType: 'post' | 'user' | 'comment' | 'community', targetId: string, reason: string) => post<{ ok: true }>('/api/reports', { targetType, targetId, reason }),
    stories: {
      list: () => get<StoryGroup[]>('/api/stories'),
      create: (media: string) => post<Story>('/api/stories', { media }),
      view: (id: string) => post<{ ok: true }>(`/api/stories/${enc(id)}/view`),
    },
    users: {
      list: (q?: { q?: string; suggested?: boolean; limit?: number }) => get<PersonView[]>('/api/users', { q: q?.q, suggested: q?.suggested ? '1' : undefined, limit: q?.limit }),
      get: (username: string) => get<{ user: PersonView; posts: FeedPost[] }>(`/api/users/${enc(username)}`),
      follow: (id: string, on: boolean) => request<{ isFollowing: boolean; followers: number }>(on ? 'POST' : 'DELETE', `/api/users/${enc(id)}/follow`, on ? {} : undefined),
    },
    notifications: {
      list: (tab: string) => get<NotificationView[]>('/api/notifications', { tab }),
      readAll: () => post<{ ok: true }>('/api/notifications/read-all'),
      read: (id: string) => post<{ ok: true }>(`/api/notifications/${enc(id)}/read`),
    },
    threads: {
      list: (tab: string, q?: string) => get<ThreadSummary[]>('/api/threads', { tab, q }),
      start: (userId: string) => post<{ id: string }>('/api/threads', { userId }),
      get: (id: string) => get<{ thread: ThreadSummary; members: PublicUser[]; messages: Message[] }>(`/api/threads/${enc(id)}`),
      send: (id: string, text: string, image?: string) => post<Message>(`/api/threads/${enc(id)}/messages`, { text, image }),
    },
    membership: {
      join: (communityId: string, on: boolean) => request<{ joined: boolean; requested: boolean; memberCount: number }>(on ? 'POST' : 'DELETE', `/api/communities/${enc(communityId)}/join`, on ? {} : undefined),
      posts: (communityId: string) => get<FeedPost[]>(`/api/communities/${enc(communityId)}/posts`),
    },
    rsvp: (eventId: string, status: 'going' | 'interested' | null) =>
      request<EventView>(status ? 'POST' : 'DELETE', `/api/events/${enc(eventId)}/rsvp`, status ? { status } : undefined),
    createEvent: (i: EventInput) => post<EventView>('/api/events', i),
    explore: () => get<{ featured: WithSaved<Destination>[]; trending: WithSaved<Destination>[]; experiences: WithSaved<Experience>[]; people: PersonView[] }>('/api/explore'),
    destination: (slug: string) => get<{ destination: WithSaved<Destination>; experiences: WithSaved<Experience>[]; events: EventView[]; posts: FeedPost[] }>(`/api/destinations/${enc(slug)}`),
    search: (q: string) => get<{ destinations: Destination[]; experiences: Experience[]; people: PersonView[]; events: EventView[] }>('/api/search', { q }),
    trips: {
      generate: (i: TripRequest) => post<TripRequest & { title: string; days: TripDay[]; destinationSlug: string | null; recommendations: WithSaved<Experience>[] }>('/api/trips/generate', i),
      save: (i: TripRequest & { title?: string; days?: TripDay[] }) => post<Trip>('/api/trips', i),
      list: () => get<Trip[]>('/api/trips'),
      get: (id: string) => get<Trip>(`/api/trips/${enc(id)}`),
      remove: (id: string) => del<{ ok: true }>(`/api/trips/${enc(id)}`),
    },
    ads: { create: (i: AdInput) => post<Ad>('/api/ads', i) },

    // ── Admin dashboard (Phase 3) ─────────────────────────────────────
    admin: {
      overview: () => get<AdminOverview>('/api/admin/overview'),
      ads: {
        list: () => get<(Ad & { owner?: Mini })[]>('/api/admin/ads'),
        update: (id: string, status: 'active' | 'rejected' | 'ended') => patch<Ad>(`/api/admin/ads/${enc(id)}`, { status }),
      },
      activity: (limit = 30) => get<ActivityItem[]>('/api/admin/activity', { limit }),
      search: (q: string) => get<Record<'users' | 'posts' | 'communities' | 'events' | 'listings', SearchHit[]>>('/api/admin/search', { q }),
      users: {
        list: (q?: Query) => get<Paged<AdminUser> & { counts: Counts; countries: string[]; changes: Changes; kpis: { total: Trend; active: number; newUsers: number; inactive: number; reported: number; banned: number } }>('/api/admin/users', q),
        get: (id: string) => get<{ user: AdminUser; stats: { posts: number; comments: number; followers: number; following: number }; posts: AdminPost[]; reports: AdminReport[]; activity: ActivityItem[] }>(`/api/admin/users/${enc(id)}`),
        create: (i: AdminUserInput) => post<AdminUser>('/api/admin/users', i),
        update: (id: string, i: Partial<AdminUserInput> & { verified?: boolean }) => patch<AdminUser>(`/api/admin/users/${enc(id)}`, i),
        ban: (id: string, on: boolean) => post<AdminUser>(`/api/admin/users/${enc(id)}/${on ? 'ban' : 'unban'}`),
      },
      posts: {
        list: (q?: Query) => get<Paged<AdminPost> & { counts: Counts; types: Counts; changes: Changes; communities: string[]; kpis: { total: Trend; published: number; pending: number; flagged: number; removed: number } }>('/api/admin/posts', q),
        get: (id: string) => get<{ post: AdminPost; comments: (Comment & { author?: Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'> })[] }>(`/api/admin/posts/${enc(id)}`),
        update: (id: string, i: { status?: Post['status']; text?: string }) => patch<AdminPost>(`/api/admin/posts/${enc(id)}`, i),
        remove: (id: string) => del<{ ok: true }>(`/api/admin/posts/${enc(id)}`),
      },
      communities: {
        list: (q?: Query) => get<Paged<AdminCommunity> & { counts: Counts; changes: Changes; analytics: DemoData; kpis: { total: Trend; active: number; pending: number; reported: number } }>('/api/admin/communities', q),
        get: (id: string) => get<{ community: AdminCommunity; members: (Mini & { role: string; joinedAt: string })[]; requests: (Mini & { requestedAt: string })[]; stats: { members: number; posts: number; postsToday: number } }>(`/api/admin/communities/${enc(id)}`),
        create: (i: CommunityInput) => post<AdminCommunity>('/api/admin/communities', i),
        update: (id: string, i: Partial<CommunityInput> & { status?: Community['status']; featured?: boolean }) => patch<AdminCommunity>(`/api/admin/communities/${enc(id)}`, i),
        remove: (id: string) => del<{ ok: true }>(`/api/admin/communities/${enc(id)}`),
        answer: (id: string, userId: string, approve: boolean) => post<{ ok: true; approved: boolean }>(`/api/admin/communities/${enc(id)}/requests/${enc(userId)}`, { approve }),
        announce: (id: string, text: string) => post<{ ok: true; sent: number }>(`/api/admin/communities/${enc(id)}/announce`, { text }),
      },
      events: {
        list: (q?: Query) => get<Paged<AdminEvent> & { counts: Counts; countries: string[]; changes: Changes; analytics: DemoData; categories: string[]; locations: string[]; kpis: { total: Trend; upcoming: number; completed: number; pending: number } }>('/api/admin/events', q),
        get: (id: string) => get<{ event: AdminEvent; series: Point[]; attendees: (Mini & { status: string })[] }>(`/api/admin/events/${enc(id)}`),
        create: (i: EventInput) => post<AdminEvent>('/api/admin/events', i),
        update: (id: string, i: Partial<EventInput> & { status?: KEvent['status']; featured?: boolean }) => patch<AdminEvent>(`/api/admin/events/${enc(id)}`, i),
        remove: (id: string) => del<{ ok: true }>(`/api/admin/events/${enc(id)}`),
      },
      listings: {
        list: (q?: Query) => get<Paged<AdminListing> & { changes: Changes; demo: DemoData; counts: Counts; locations: string[]; kpis: { total: Trend; active: number; sold: number; sellers: number }; overview: { series: Point[]; views: number; orders: number; revenue: number }; topCategories: { category: string; count: number }[] }>('/api/admin/listings', q),
        create: (i: ListingInput & { sellerId?: string }) => post<AdminListing>('/api/admin/listings', i),
        update: (id: string, i: Partial<ListingInput> & { status?: Listing['status'] }) => patch<AdminListing>(`/api/admin/listings/${enc(id)}`, i),
        remove: (id: string) => del<{ ok: true }>(`/api/admin/listings/${enc(id)}`),
      },
      orders: {
        list: (q?: Query) => get<Paged<AdminOrder> & { counts: Counts; totals: { open: number; completed: number; refunded: number } }>('/api/admin/orders', q),
        update: (id: string, status: OrderStatus) => patch<AdminOrder>(`/api/admin/orders/${enc(id)}`, { status }),
      },
      streams: {
        list: (q?: Query) => get<Paged<AdminStream> & { counts: Counts; kpis: { live: number; viewers: number; scheduled: number; totalViews: number } }>('/api/admin/streams', q),
        create: (i: StreamInput) => post<AdminStream>('/api/admin/streams', i),
        update: (id: string, i: Partial<StreamInput>) => patch<AdminStream>(`/api/admin/streams/${enc(id)}`, i),
        end: (id: string) => patch<AdminStream>(`/api/admin/streams/${enc(id)}`, { action: 'end' }),
        cancel: (id: string) => patch<{ ok: true; removed: true }>(`/api/admin/streams/${enc(id)}`, { action: 'cancel' }),
      },
      reports: {
        list: (q?: Query) => get<Paged<AdminReport> & { counts: Counts; kpis: Record<'pending' | 'resolved' | 'escalated' | 'banned', { value: number; change: number | null }> }>('/api/admin/reports', q),
        get: (id: string) => get<{ report: AdminReport; history: null | { user: Mini & { status: string; role: string; joinedAt: string }; posts: number; followers: number; following: number; previousReports: number } }>(`/api/admin/reports/${enc(id)}`),
        act: (id: string, action: 'approve' | 'remove' | 'escalate' | 'dismiss' | 'review', note?: string) => post<AdminReport>(`/api/admin/reports/${enc(id)}/action`, { action, note }),
        note: (id: string, note: string) => post<AdminReport>(`/api/admin/reports/${enc(id)}/notes`, { note }),
      },
      analytics: (q: { from?: string; to?: string }) => get<AdminAnalytics & { demo: DemoData }>('/api/admin/analytics', q),
      monetization: (q: { from?: string; to?: string }) => get<AdminMonetization & { demo: DemoData }>('/api/admin/monetization', q),
      notifications: {
        list: (q?: Query) => get<Paged<NotificationView> & { counts: Counts; archived: number }>('/api/admin/notifications', q),
        update: (id: string, i: { read?: boolean; archived?: boolean }) => patch<Notification>(`/api/admin/notifications/${enc(id)}`, i),
        readAll: () => post<{ ok: true; updated: number }>('/api/admin/notifications/read-all'),
      },
      contactMessages: {
        list: (q?: Query) => get<Paged<ContactMessage> & { counts: Counts }>('/api/admin/contact-messages', q),
        update: (id: string, status: ContactMessage['status']) => patch<ContactMessage>(`/api/admin/contact-messages/${enc(id)}`, { status }),
      },
      settings: {
        get: () => get<PlatformSettings>('/api/admin/settings'),
        update: (i: Partial<PlatformSettings>) => patch<PlatformSettings>('/api/admin/settings', i),
      },
      team: () => get<AdminUser[]>('/api/admin/team'),
      revokeOtherSessions: () => post<{ ok: true; revoked: number }>('/api/admin/sessions/revoke-others'),
      reset: (confirm: string) => post<{ ok: true }>('/api/admin/reset', { confirm }),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

// Shared data contracts for the website, mobile app, admin dashboard and demo API.
// Every entity is a plain JSON-serialisable object so it can travel over REST unchanged.

export type ID = string;
/** ISO-8601 timestamp string */
export type ISODate = string;

export interface Money {
  amount: number;
  currency: 'GBP' | 'USD' | 'GYD';
}

export interface Place {
  name: string;
  country: string;
  region?: string;
}

// ── Users ────────────────────────────────────────────────────────────────
export type Role = 'member' | 'creator' | 'moderator' | 'admin' | 'owner';
export type UserStatus = 'active' | 'inactive' | 'pending' | 'banned';

export interface User {
  id: ID;
  name: string;
  username: string;
  email: string;
  avatar: string;
  cover?: string;
  bio: string;
  location: string;
  country: string;
  phone?: string;
  language: string;
  role: Role;
  status: UserStatus;
  verified: boolean;
  interests: string[];
  followers: number;
  following: number;
  postsCount: number;
  joinedAt: ISODate;
  lastActiveAt: ISODate;
}

/** What the API returns about a user to anyone but admins. */
export type PublicUser = Pick<
  User,
  'id' | 'name' | 'username' | 'avatar' | 'cover' | 'bio' | 'location' | 'verified' | 'interests' | 'followers' | 'following' | 'postsCount' | 'role'
>;

export interface Session {
  token: string;
  userId: ID;
  expiresAt: ISODate;
}

export interface Follow {
  id: ID;
  followerId: ID;
  followingId: ID;
  createdAt: ISODate;
}

// ── Social ───────────────────────────────────────────────────────────────
export type PostType = 'text' | 'image' | 'video' | 'live' | 'link';
export type PostStatus = 'published' | 'pending' | 'flagged' | 'removed' | 'hidden';
export type Audience = 'public' | 'followers' | 'private';

export interface Post {
  id: ID;
  /** Heading and community label used by the dashboard table (sample data). */
  title?: string;
  communityLabel?: string;
  authorId: ID;
  text: string;
  media: string[];
  type: PostType;
  location?: string;
  tags: string[];
  feeling?: string;
  activity?: string;
  link?: string;
  taggedUserIds: ID[];
  communityId?: ID;
  audience: Audience;
  status: PostStatus;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  createdAt: ISODate;
}

export interface Comment {
  id: ID;
  postId: ID;
  authorId: ID;
  text: string;
  createdAt: ISODate;
}

export interface Like {
  id: ID;
  postId: ID;
  userId: ID;
  createdAt: ISODate;
}

export interface SavedItem {
  id: ID;
  userId: ID;
  kind: 'post' | 'destination' | 'event' | 'experience';
  targetId: ID;
  createdAt: ISODate;
}

export interface Story {
  id: ID;
  authorId: ID;
  media: string;
  createdAt: ISODate;
  expiresAt: ISODate;
}

// ── Communities ──────────────────────────────────────────────────────────
export const COMMUNITY_CATEGORIES = [
  'Travel Destinations',
  'Nature & Outdoors',
  'Photography',
  'Hiking & Adventure',
  'Local Communities',
  'Sustainable Travel',
  'Digital Nomads',
  'Food & Culture',
  'Events & Meetups',
] as const;
export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];
export type CommunityStatus = 'active' | 'pending' | 'archived' | 'reported';

export interface Community {
  id: ID;
  /** Short category chip shown in the dashboard. */
  tag?: string;
  postsToday?: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: CommunityCategory;
  image: string;
  privacy: 'public' | 'private';
  status: CommunityStatus;
  memberCount: number;
  postCount: number;
  ownerId: ID;
  featured: boolean;
  trending: boolean;
  createdAt: ISODate;
}

export interface Membership {
  id: ID;
  userId: ID;
  communityId: ID;
  role: 'member' | 'moderator' | 'owner';
  joinedAt: ISODate;
}

// ── Events & trips ───────────────────────────────────────────────────────
export const EVENT_TYPES = [
  { id: 'guided-trip', label: 'Guided Trips' },
  { id: 'meetup', label: 'Meetups' },
  { id: 'cultural', label: 'Cultural Events' },
  { id: 'workshop', label: 'Workshops' },
  { id: 'nature', label: 'Nature & Wildlife' },
  { id: 'photography', label: 'Photography' },
  { id: 'food', label: 'Food & Local Experiences' },
  { id: 'volunteer', label: 'Volunteer Trips' },
] as const;
export type EventType = (typeof EVENT_TYPES)[number]['id'];
export type EventStatus = 'published' | 'pending' | 'scheduled' | 'cancelled' | 'completed' | 'rejected';

export interface KEvent {
  id: ID;
  tag?: string;
  /** Dashboard status wording ("upcoming", "featured"); cleared when the status changes. */
  adminLabel?: string;
  shares?: number;
  slug: string;
  title: string;
  summary: string;
  description: string;
  type: EventType;
  /** "trip" spans several days and is usually guided; "event" is a single gathering. */
  kind: 'trip' | 'event';
  image: string;
  startDate: ISODate;
  endDate: ISODate;
  location: Place;
  online: boolean;
  price: Money;
  capacity: number;
  goingCount: number;
  interestedCount: number;
  organizerId: ID;
  communityId?: ID;
  status: EventStatus;
  featured: boolean;
  badge?: string;
  tags: string[];
  createdAt: ISODate;
}

export interface Rsvp {
  id: ID;
  eventId: ID;
  userId: ID;
  status: 'going' | 'interested';
  createdAt: ISODate;
}

export interface Destination {
  id: ID;
  slug: string;
  name: string;
  country: string;
  region: string;
  image: string;
  rating: number;
  reviews: number;
  description: string;
  tags: string[];
  trending: boolean;
}

export interface Experience {
  id: ID;
  slug: string;
  title: string;
  destinationId: ID;
  image: string;
  interested: number;
  rating: number;
  tags: string[];
  description: string;
}

export interface TripDay {
  day: number;
  title: string;
  description: string;
  image: string;
}

export interface Trip {
  id: ID;
  userId: ID;
  title: string;
  destination: string;
  startDate: ISODate;
  endDate: ISODate;
  travellers: number;
  interests: string[];
  days: TripDay[];
  saved: boolean;
  createdAt: ISODate;
}

// ── Messaging & notifications ────────────────────────────────────────────
export interface Thread {
  id: ID;
  title?: string;
  isGroup: boolean;
  memberIds: ID[];
  lastMessageAt: ISODate;
}

export interface Message {
  id: ID;
  threadId: ID;
  senderId: ID;
  text: string;
  image?: string;
  createdAt: ISODate;
  readBy: ID[];
}

export type NotificationType =
  | 'follow' | 'like' | 'comment' | 'mention' | 'community' | 'event' | 'marketplace' | 'moderation' | 'tip' | 'system';

export interface Notification {
  id: ID;
  /** The item the notification is about, as shown in the dashboard table. */
  related?: { title: string; kind: string; image: string };
  userId: ID;
  type: NotificationType;
  actorId?: ID;
  title: string;
  body: string;
  image?: string;
  link?: string;
  read: boolean;
  archived: boolean;
  createdAt: ISODate;
}

// ── Marketplace & monetisation ───────────────────────────────────────────
export type ListingKind = 'product' | 'service' | 'experience' | 'local-business' | 'job' | 'rental';
export interface Listing {
  id: ID;
  title: string;
  subtitle: string;
  kind: ListingKind;
  category: string;
  price: Money;
  sellerId: ID;
  location: string;
  image: string;
  status: 'active' | 'pending' | 'sold' | 'removed';
  views: number;
  createdAt: ISODate;
}

export type OrderStatus = 'placed' | 'paid' | 'shipped' | 'completed' | 'cancelled' | 'refunded';
export interface Order {
  id: ID;
  number: string;
  listingId: ID;
  buyerId: ID;
  sellerId: ID;
  quantity: number;
  total: Money;
  status: OrderStatus;
  createdAt: ISODate;
}

export type AdGoal = 'app-installs' | 'website-traffic' | 'event-signups' | 'community-growth';
export interface Ad {
  id: ID;
  ownerId: ID;
  goal: AdGoal;
  format: 'image' | 'video' | 'carousel';
  media: string[];
  primaryText: string;
  headline: string;
  description?: string;
  audience: { locations: string[]; interests: string[]; ageMin: number; ageMax: number };
  budget: { daily: Money; days: number };
  status: 'draft' | 'in-review' | 'active' | 'rejected' | 'ended';
  createdAt: ISODate;
}

export interface LiveStream {
  id: ID;
  /** Dashboard card order, channel name and "started" time for sample streams. */
  slot?: number;
  hostLabel?: string;
  recentAt?: ISODate;
  title: string;
  hostId: ID;
  image: string;
  status: 'live' | 'scheduled' | 'ended';
  viewers: number;
  totalViews: number;
  startedAt: ISODate;
}

// ── Moderation ───────────────────────────────────────────────────────────
export type ReportTarget = 'post' | 'comment' | 'user' | 'community' | 'listing' | 'stream';
export interface Report {
  id: ID;
  adminLabel?: string;
  display?: { title: string; text?: string; image?: string };
  number: string;
  targetType: ReportTarget;
  targetId: ID;
  reporterId: ID | 'system';
  reportedUserId: ID;
  reason: string;
  status: 'pending' | 'under-review' | 'resolved' | 'escalated' | 'dismissed';
  notes: string[];
  createdAt: ISODate;
}

// ── Website / CMS ────────────────────────────────────────────────────────
export const ARTICLE_CATEGORIES = ['Destinations', 'Community', 'Sustainability', 'Photography', 'Events', 'Travel Tips'] as const;
export type ArticleCategory = (typeof ARTICLE_CATEGORIES)[number];

export interface Article {
  id: ID;
  slug: string;
  title: string;
  excerpt: string;
  category: ArticleCategory;
  image: string;
  author: { name: string; avatar: string };
  publishedAt: ISODate;
  readMinutes: number;
  featured: boolean;
  views: number;
  /** Simple markdown: paragraphs, "## " headings and "- " lists. */
  body: string;
}

export const CONTACT_SUBJECTS = [
  'General enquiry',
  'Support',
  'Partnership',
  'Media & press',
  'Suggest a destination or event',
  'Story submission',
] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export interface ContactMessage {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  subject: ContactSubject;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived';
  createdAt: ISODate;
}

export interface NewsletterSubscriber {
  id: ID;
  email: string;
  source: string;
  createdAt: ISODate;
}

export interface PlatformStats {
  members: number;
  countries: number;
  moments: number;
  destinations: number;
  communities: number;
  appRating: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pages: number;
}

export interface ApiError {
  error: string;
  fields?: Record<string, string>;
}

// ── App (Phase 2) view models ────────────────────────────────────────────
export const INTERESTS = [
  { id: 'Travel', image: '/media/f-hiker-valley.webp' },
  { id: 'Nature', image: '/media/b-jungle-waterfall.webp' },
  { id: 'Culture', image: '/media/e-culture-dinner.webp' },
  { id: 'Food', image: '/media/e-food-market.webp' },
  { id: 'Lifestyle', image: '/media/b-van-sunset.webp' },
  { id: 'Photography', image: '/media/e-photo-workshop.webp' },
  { id: 'People', image: '/media/band-group-four.webp' },
  { id: 'Wellness', image: '/media/mission-sunrise.webp' },
  { id: 'Sustainability', image: '/media/f-seedling-hands.webp' },
  { id: 'Wildlife', image: '/media/c-sea-turtle.webp' },
  { id: 'Adventure', image: '/media/c-adventure-mountains.webp' },
  { id: 'Social Impact', image: '/media/e-volunteer-planting.webp' },
] as const;

export interface UserSettings {
  language: 'English (UK)' | 'English (US)' | 'Español' | 'Português' | 'Français';
  currency: 'GBP' | 'USD' | 'GYD' | 'EUR';
  appearance: 'light' | 'dark' | 'system';
  notifications: { likes: boolean; comments: boolean; follows: boolean; messages: boolean; events: boolean; email: boolean };
  privateAccount: boolean;
  showLocation: boolean;
}

/** The signed-in user: full profile plus settings. Returned by /api/auth/me and /api/me. */
export type Me = User & { settings: UserSettings; onboarded: boolean };

export interface FeedPost extends Post {
  author: PublicUser;
  liked: boolean;
  saved: boolean;
  mine: boolean;
  previewComments: { author: Pick<PublicUser, 'id' | 'name' | 'avatar'>; text: string }[];
}

export interface CommentView extends Comment {
  author: Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar' | 'verified'>;
}

export interface StoryGroup {
  author: Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'>;
  stories: Story[];
  seen: boolean;
}

export interface PersonView extends PublicUser {
  isFollowing: boolean;
  isMe: boolean;
}

export interface ThreadSummary {
  id: ID;
  title: string;
  image: string;
  isGroup: boolean;
  memberCount: number;
  online: boolean;
  last?: { text: string; senderName: string; mine: boolean; createdAt: ISODate; readByOthers: boolean };
  unread: number;
  isRequest: boolean;
}

export interface NotificationView extends Notification {
  actor?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
}

export interface EventView extends KEvent {
  rsvp: 'going' | 'interested' | null;
  mine: boolean;
}

export interface CommunityView extends Community {
  joined: boolean;
  requested: boolean;
}

export interface TripRequest {
  destination: string;
  startDate: string;
  endDate: string;
  travellers: number;
  interests: string[];
}

// ── Admin dashboard (Phase 3) ────────────────────────────────────────────
/** Platform-wide settings, stored as one document (`platform_settings/platform`). */
export interface PlatformSettings {
  id: 'platform';
  name: string;
  tagline: string;
  url: string;
  timezone: string;
  language: string;
  dateFormat: 'MMM D, YYYY' | 'D MMM YYYY' | 'YYYY-MM-DD';
  /** Enforced by the API: registration returns 403 when off. */
  allowRegistration: boolean;
  /** Enforced: anonymous visitors cannot open profiles when off. */
  publicProfiles: boolean;
  /** Enforced: members cannot start or send direct messages when off. */
  directMessaging: boolean;
  /** Enforced: only staff can sign in or make changes while on. */
  maintenanceMode: boolean;
  /** Saved preferences; no email is sent in the beta, so they are not enforced yet. */
  requireEmailVerification?: boolean;
  enableNotifications?: boolean;
  /** Marketplace commission shown to sellers (percent). Recorded only; no payments are taken in the beta. */
  platformFeePercent: number;
  updatedAt: ISODate;
}

export interface Trend {
  value: number;
  /** Percentage change: last 30 days vs the 30 days before (null when there is nothing to compare). */
  change: number | null;
  /** Daily counts for the last 14 days, oldest first. */
  spark: number[];
}

export interface AdminOverview {
  kpis: { users: Trend; posts: Trend; streams: Trend; communities: Trend; events: Trend; listings: Trend };
  userGrowth: { label: string; value: number }[];
  activeUsers: { online: number; recent: number; inactive: number; total: number };
  content: { text: number; images: number; videos: number; streams: number };
  recentContent: Record<string, { text: number; images: number; videos: number; streams: number }>;
  uptime: string | null;
  activity: ActivityItem[];
  pending: { reports: number; events: number; communities: number; listings: number; messages: number };
}

export interface ActivityItem {
  kind: 'user' | 'post' | 'report' | 'stream' | 'community' | 'event' | 'listing' | 'order' | 'contact';
  title: string;
  detail: string;
  actor?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
  link: string;
  at: ISODate;
}

/** A user as admins see it, with moderation context. */
export interface AdminUser extends User {
  reportsAgainst: number;
}

export interface AdminPost extends Post {
  author: Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'>;
  communityName?: string;
  reports: number;
}

export interface AdminCommunity extends Community {
  owner?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
  pendingRequests: number;
  reports: number;
}

export interface AdminEvent extends KEvent {
  organizer?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
  rsvpCount: number;
}

export interface AdminListing extends Listing {
  seller?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
}

export interface AdminOrder extends Order {
  listing?: Pick<Listing, 'id' | 'title' | 'image'>;
  buyer?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
  seller?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
}

export interface AdminStream extends LiveStream {
  host?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
}

export interface AdminReport extends Report {
  reporter?: Pick<PublicUser, 'id' | 'name' | 'avatar'>;
  reportedUser?: Pick<PublicUser, 'id' | 'name' | 'username' | 'avatar'>;
  target: { title: string; text?: string; image?: string; status?: string; exists: boolean };
}

/** Allowed order status changes. Status is a record only: no money moves in the beta. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['paid', 'cancelled'],
  paid: ['shipped', 'refunded', 'cancelled'],
  shipped: ['completed', 'refunded'],
  completed: ['refunded'],
  cancelled: [],
  refunded: [],
};

export const LISTING_CATEGORIES = ['Arts & Crafts', 'Experiences', 'Food & Drink', 'Electronics', 'Travel & Stay', 'Sports & Outdoors', 'Home & Garden', 'Services', 'Jobs', 'Rentals'] as const;

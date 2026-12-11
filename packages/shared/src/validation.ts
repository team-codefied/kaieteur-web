// Centralised form validation used by every client and by the API.
// Each validator returns a map of field → message; an empty map means valid.

import { CONTACT_SUBJECTS, type ContactSubject } from './types.ts';

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (v: string) => EMAIL_RE.test(v.trim());
export const isValid = (e: FieldErrors) => Object.keys(e).length === 0;

export const LIMITS = {
  contactMessage: 500,
  postText: 2000,
  name: 60,
  bio: 160,
  adPrimaryText: 125,
  adHeadline: 40,
  adDescription: 72,
} as const;

function required(errors: FieldErrors, field: string, value: unknown, label: string) {
  if (typeof value !== 'string' || value.trim() === '') errors[field] = `${label} is required.`;
}

export interface ContactInput {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
}

export function validateContact(i: Partial<ContactInput>): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'firstName', i.firstName, 'First name');
  required(e, 'lastName', i.lastName, 'Last name');
  required(e, 'email', i.email, 'Email address');
  if (!e.email && !isEmail(i.email!)) e.email = 'Enter a valid email address.';
  if (!i.subject || !CONTACT_SUBJECTS.includes(i.subject as ContactSubject)) e.subject = 'Choose a subject.';
  required(e, 'message', i.message, 'Message');
  if (!e.message && i.message!.trim().length < 10) e.message = 'Please write at least 10 characters.';
  if (i.message && i.message.length > LIMITS.contactMessage) e.message = `Keep it under ${LIMITS.contactMessage} characters.`;
  for (const f of ['firstName', 'lastName'] as const) {
    if (!e[f] && i[f]!.trim().length > LIMITS.name) e[f] = 'That name is too long.';
  }
  return e;
}

export function validateNewsletter(i: { email?: string }): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'email', i.email, 'Email address');
  if (!e.email && !isEmail(i.email!)) e.email = 'Enter a valid email address.';
  return e;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  dob?: string;
  acceptTerms: boolean;
}

export function passwordProblems(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use letters and at least one number.';
  return null;
}

export function validateRegister(i: Partial<RegisterInput>): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'name', i.name, 'Full name');
  if (!e.name && i.name!.trim().length < 2) e.name = 'Enter your full name.';
  required(e, 'email', i.email, 'Email address');
  if (!e.email && !isEmail(i.email!)) e.email = 'Enter a valid email address.';
  const pw = passwordProblems(i.password ?? '');
  if (pw) e.password = pw;
  if (i.dob) {
    const d = new Date(i.dob);
    const age = (Date.now() - d.getTime()) / (365.25 * 864e5);
    if (Number.isNaN(d.getTime())) e.dob = 'Enter a valid date.';
    else if (age < 13) e.dob = 'You must be at least 13 to join.';
    else if (age > 120) e.dob = 'Enter a valid date.';
  }
  if (!i.acceptTerms) e.acceptTerms = 'Please accept the Terms and Privacy Policy.';
  return e;
}

export function validateLogin(i: { email?: string; password?: string }): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'email', i.email, 'Email address');
  if (!e.email && !isEmail(i.email!)) e.email = 'Enter a valid email address.';
  required(e, 'password', i.password, 'Password');
  return e;
}

export interface DateRangeInput {
  from?: string;
  to?: string;
}

export function validateDateRange(i: DateRangeInput): FieldErrors {
  const e: FieldErrors = {};
  if (i.from && i.to && new Date(i.to) < new Date(i.from)) e.to = 'End date must be after the start date.';
  return e;
}

// ── App (Phase 2) ────────────────────────────────────────────────────────
export const APP_LIMITS = {
  postMedia: 10,
  comment: 500,
  message: 1000,
  eventTitle: 80,
  eventDescription: 1000,
  tripDays: 21,
  travellers: 20,
  uploadBytes: 6 * 1024 * 1024,
} as const;

const tooLong = (v: unknown, max: number) => typeof v === 'string' && v.trim().length > max;

export interface PostInput {
  text?: string;
  media?: string[];
  location?: string;
  tags?: string[];
  feeling?: string;
  activity?: string;
  link?: string;
  audience?: string;
}

export function validatePost(i: PostInput): FieldErrors {
  const e: FieldErrors = {};
  const text = (i.text ?? '').trim();
  const media = i.media ?? [];
  if (!text && media.length === 0) e.text = 'Write something or add a photo.';
  if (text.length > LIMITS.postText) e.text = `Keep it under ${LIMITS.postText} characters.`;
  if (media.length > APP_LIMITS.postMedia) e.media = `Add up to ${APP_LIMITS.postMedia} photos.`;
  if (i.link && !/^https?:\/\/\S+\.\S+/.test(i.link.trim())) e.link = 'Enter a full link starting with https://';
  if (i.audience && !['public', 'followers', 'private'].includes(i.audience)) e.audience = 'Choose who can see this post.';
  if ((i.tags ?? []).length > 10) e.tags = 'Use up to 10 tags.';
  if (tooLong(i.location, 80)) e.location = 'Location is too long.';
  return e;
}

export function validateComment(i: { text?: string }): FieldErrors {
  const t = (i.text ?? '').trim();
  if (!t) return { text: 'Write a comment first.' };
  if (t.length > APP_LIMITS.comment) return { text: `Keep comments under ${APP_LIMITS.comment} characters.` };
  return {};
}

export function validateMessage(i: { text?: string; image?: string }): FieldErrors {
  const t = (i.text ?? '').trim();
  if (!t && !i.image) return { text: 'Type a message.' };
  if (t.length > APP_LIMITS.message) return { text: `Keep messages under ${APP_LIMITS.message} characters.` };
  return {};
}

export interface ProfileInput {
  name?: string;
  username?: string;
  bio?: string;
  location?: string;
  interests?: string[];
}

export function validateProfile(i: ProfileInput): FieldErrors {
  const e: FieldErrors = {};
  if (i.name !== undefined) {
    if (!i.name.trim()) e.name = 'Full name is required.';
    else if (i.name.trim().length > LIMITS.name) e.name = `Keep it under ${LIMITS.name} characters.`;
  }
  if (i.username !== undefined && !/^[a-z0-9._]{3,24}$/.test(i.username)) e.username = 'Use 3–24 lowercase letters, numbers, dots or underscores.';
  if (tooLong(i.bio, LIMITS.bio)) e.bio = `Keep your bio under ${LIMITS.bio} characters.`;
  if (tooLong(i.location, 60)) e.location = 'Location is too long.';
  if ((i.interests ?? []).length > 12) e.interests = 'Choose up to 12 interests.';
  return e;
}

export function validatePasswordChange(i: { current?: string; next?: string; confirm?: string }): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'current', i.current, 'Current password');
  const p = passwordProblems(i.next ?? '');
  if (p) e.next = p;
  else if (i.next === i.current) e.next = 'Choose a password you haven\'t used here.';
  if (i.confirm !== i.next) e.confirm = 'Passwords don\'t match.';
  return e;
}

export interface EventInput {
  title?: string;
  description?: string;
  type?: string;
  startDate?: string;
  endDate?: string;
  locationName?: string;
  country?: string;
  online?: boolean;
  price?: number;
  capacity?: number;
  image?: string;
}

export function validateEvent(i: EventInput, now = new Date()): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'title', i.title, 'Title');
  if (tooLong(i.title, APP_LIMITS.eventTitle)) e.title = `Keep the title under ${APP_LIMITS.eventTitle} characters.`;
  required(e, 'description', i.description, 'Description');
  if (!e.description && (i.description ?? '').trim().length < 20) e.description = 'Tell people a little more (at least 20 characters).';
  if (tooLong(i.description, APP_LIMITS.eventDescription)) e.description = `Keep it under ${APP_LIMITS.eventDescription} characters.`;
  if (!i.type) e.type = 'Choose a type.';
  if (!i.startDate || Number.isNaN(Date.parse(i.startDate))) e.startDate = 'Choose a start date and time.';
  else if (new Date(i.startDate) < now) e.startDate = 'The start must be in the future.';
  if (i.endDate && i.startDate && new Date(i.endDate) < new Date(i.startDate)) e.endDate = 'The end must be after the start.';
  if (!i.online) {
    required(e, 'locationName', i.locationName, 'Location');
    required(e, 'country', i.country, 'Country');
  }
  if (i.price != null && (Number.isNaN(i.price) || i.price < 0 || i.price > 10000)) e.price = 'Enter a price between 0 and 10,000.';
  if (i.capacity == null || Number.isNaN(i.capacity) || i.capacity < 2 || i.capacity > 5000) e.capacity = 'Capacity must be between 2 and 5,000.';
  return e;
}

export function validateTripRequest(i: Partial<{ destination: string; startDate: string; endDate: string; travellers: number }>): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'destination', i.destination, 'Destination');
  if (!i.startDate) e.startDate = 'Choose your start date.';
  if (!i.endDate) e.endDate = 'Choose your end date.';
  if (i.startDate && i.endDate) {
    const days = Math.round((Date.parse(i.endDate) - Date.parse(i.startDate)) / 864e5) + 1;
    if (days < 1) e.endDate = 'End date must be after the start date.';
    else if (days > APP_LIMITS.tripDays) e.endDate = `Plan up to ${APP_LIMITS.tripDays} days at a time.`;
  }
  if (!i.travellers || i.travellers < 1 || i.travellers > APP_LIMITS.travellers) e.travellers = `Between 1 and ${APP_LIMITS.travellers} travellers.`;
  return e;
}

export interface AdInput {
  goal?: string;
  format?: string;
  media?: string[];
  primaryText?: string;
  headline?: string;
  description?: string;
  audience?: { locations?: string[]; interests?: string[]; ageMin?: number; ageMax?: number };
  budget?: { daily?: number; days?: number };
}

/** step: 1 setup, 2 audience, 3 budget. Validates everything up to and including `step`. */
export function validateAd(i: AdInput, step = 3): FieldErrors {
  const e: FieldErrors = {};
  if (!['app-installs', 'website-traffic', 'event-signups', 'community-growth'].includes(i.goal ?? '')) e.goal = 'Choose a goal.';
  if (!(i.media ?? []).length) e.media = 'Add at least one image.';
  required(e, 'primaryText', i.primaryText, 'Primary text');
  if (tooLong(i.primaryText, LIMITS.adPrimaryText)) e.primaryText = `Keep it under ${LIMITS.adPrimaryText} characters.`;
  required(e, 'headline', i.headline, 'Headline');
  if (tooLong(i.headline, LIMITS.adHeadline)) e.headline = `Keep it under ${LIMITS.adHeadline} characters.`;
  if (tooLong(i.description, LIMITS.adDescription)) e.description = `Keep it under ${LIMITS.adDescription} characters.`;
  if (step >= 2) {
    const a = i.audience ?? {};
    if (!(a.locations ?? []).length) e.locations = 'Choose at least one location.';
    const min = a.ageMin ?? 18, max = a.ageMax ?? 65;
    if (min < 13 || max > 99 || min > max) e.age = 'Choose a valid age range (13–99).';
  }
  if (step >= 3) {
    const b = i.budget ?? {};
    if (!b.daily || b.daily < 1 || b.daily > 1000) e.daily = 'Daily budget must be between 1 and 1,000.';
    if (!b.days || b.days < 1 || b.days > 90) e.days = 'Run for 1 to 90 days.';
  }
  return e;
}

// ── Admin dashboard (Phase 3) ────────────────────────────────────────────
export interface AdminUserInput {
  name?: string;
  username?: string;
  email?: string;
  role?: string;
  status?: string;
  country?: string;
  location?: string;
  phone?: string;
  /** Only when creating a user. */
  password?: string;
}

const ROLES = ['member', 'creator', 'moderator', 'admin', 'owner'];
const USER_STATUSES = ['active', 'inactive', 'pending', 'banned'];
const USERNAME_RE = /^[a-z0-9._]{3,24}$/;

export function validateAdminUser(i: AdminUserInput, creating: boolean): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'name', i.name, 'Name');
  if (tooLong(i.name, LIMITS.name)) e.name = `Keep the name under ${LIMITS.name} characters.`;
  if (!i.username || !USERNAME_RE.test(i.username)) e.username = 'Use 3–24 lowercase letters, numbers, dots or underscores.';
  if (!i.email || !isEmail(i.email)) e.email = 'Enter a valid email address.';
  if (!i.role || !ROLES.includes(i.role)) e.role = 'Choose a role.';
  if (!i.status || !USER_STATUSES.includes(i.status)) e.status = 'Choose a status.';
  if (i.phone && !/^\+?[0-9 ()-]{6,20}$/.test(i.phone)) e.phone = 'Enter a valid phone number.';
  if (creating && (!i.password || i.password.length < 8)) e.password = 'Use at least 8 characters.';
  return e;
}

export interface ListingInput {
  title?: string;
  subtitle?: string;
  kind?: string;
  category?: string;
  price?: number;
  location?: string;
  image?: string;
}

export function validateListing(i: ListingInput): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'title', i.title, 'Title');
  if (tooLong(i.title, 80)) e.title = 'Keep the title under 80 characters.';
  if (tooLong(i.subtitle, 120)) e.subtitle = 'Keep it under 120 characters.';
  if (!i.kind) e.kind = 'Choose a type.';
  if (!i.category) e.category = 'Choose a category.';
  if (i.price == null || Number.isNaN(i.price) || i.price < 0 || i.price > 100000) e.price = 'Enter a price between 0 and 100,000.';
  required(e, 'location', i.location, 'Location');
  return e;
}

export interface CommunityInput {
  name?: string;
  tagline?: string;
  description?: string;
  category?: string;
  privacy?: string;
  image?: string;
}

export function validateCommunity(i: CommunityInput): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'name', i.name, 'Name');
  if (tooLong(i.name, 60)) e.name = 'Keep the name under 60 characters.';
  required(e, 'tagline', i.tagline, 'Tagline');
  if (tooLong(i.tagline, 100)) e.tagline = 'Keep the tagline under 100 characters.';
  if (!e.description && (i.description ?? '').trim().length < 20) e.description = 'Describe the community in at least 20 characters.';
  if (tooLong(i.description, 1000)) e.description = 'Keep it under 1,000 characters.';
  if (!i.category) e.category = 'Choose a category.';
  if (i.privacy !== 'public' && i.privacy !== 'private') e.privacy = 'Choose public or private.';
  return e;
}

export interface StreamInput {
  title?: string;
  hostId?: string;
  startedAt?: string;
  image?: string;
}

export function validateStream(i: StreamInput, now = new Date()): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'title', i.title, 'Title');
  if (tooLong(i.title, 80)) e.title = 'Keep the title under 80 characters.';
  if (!i.hostId) e.hostId = 'Choose a host.';
  if (!i.startedAt || Number.isNaN(Date.parse(i.startedAt))) e.startedAt = 'Choose a date and time.';
  else if (new Date(i.startedAt) < now) e.startedAt = 'Scheduled streams must start in the future.';
  return e;
}

export function validatePlatformSettings(i: { name?: string; tagline?: string; platformFeePercent?: number }): FieldErrors {
  const e: FieldErrors = {};
  required(e, 'name', i.name, 'Platform name');
  if (tooLong(i.name, 60)) e.name = 'Keep it under 60 characters.';
  if (tooLong(i.tagline, 100)) e.tagline = 'Keep it under 100 characters.';
  if (i.platformFeePercent != null && (Number.isNaN(i.platformFeePercent) || i.platformFeePercent < 0 || i.platformFeePercent > 50)) {
    e.platformFeePercent = 'Enter a fee between 0 and 50%.';
  }
  return e;
}

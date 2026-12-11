// Seed data for the admin dashboard (Phase 3): recent sign-ups, mixed content types, marketplace,
// orders, live-stream records, moderation reports, staff notifications and platform settings.
// Dates are relative to `now` so trends and "last 30 days" charts always have data.

import type {
  ContactMessage, Listing, LiveStream, Notification, Order, PlatformSettings, Post, Report, User,
} from '../types.ts';

const M = (n: string) => `/media/${n}.webp`;
const AV = ['av-sophie', 'av-liam', 'av-amara', 'av-noah', 'av-isabella', 'av-lucas'].map(M);
const D = 864e5;
const H = 3.6e6;

type NewUser = [id: string, name: string, username: string, country: string, city: string, daysAgo: number, status?: User['status']];

const NEW_USERS: NewUser[] = [
  ['u_sarahm', 'Sarah Mitchell', 'sarahm', 'United Kingdom', 'London', 1],
  ['u_jasonr', 'Jason Rivers', 'jasonrivers', 'Guyana', 'Georgetown', 3],
  ['u_kevinw', 'Kevin Wong', 'kevinwong', 'Canada', 'Vancouver', 4],
  ['u_mikeds', 'Mike D\'Souza', 'miked', 'India', 'Goa', 6],
  ['u_wandal', 'Wanda Lewis', 'travelwanda', 'United States', 'Austin', 8, 'pending'],
  ['u_chrisa', 'Chris Abel', 'chrisabel', 'Guyana', 'Linden', 11],
  ['u_tashag', 'Tasha Green', 'tashag', 'Guyana', 'Georgetown', 15],
  ['u_marcusl', 'Marcus Leung', 'marcusl', 'Hong Kong', 'Kowloon', 19],
  ['u_joana', 'Joan Abraham', 'joanabraham', 'Guyana', 'Lethem', 24],
  ['u_lisam', 'Lisa Murray', 'lisamurray', 'Barbados', 'Bridgetown', 29],
  ['u_ryans', 'Ryan Scott', 'ryanscott', 'Australia', 'Perth', 34],
  ['u_amelia', 'Amelia Grant', 'ameliag', 'New Zealand', 'Auckland', 41, 'inactive'],
  ['u_carlos', 'Carlos Mendes', 'carlosm', 'Brazil', 'Manaus', 48],
  ['u_nathan', 'Nathan Cole', 'nathancole', 'United States', 'Miami', 55],
];

export function buildAdminSeed(now: Date) {
  const t = (ms: number) => new Date(now.getTime() - ms).toISOString();
  const ahead = (ms: number) => new Date(now.getTime() + ms).toISOString();

  const users: User[] = NEW_USERS.map(([id, name, username, country, city, daysAgo, status], i) => ({
    id, name, username, email: `${username.replace(/\./g, '')}@example.com`, avatar: AV[i % AV.length], cover: '/media/hero-communities.webp',
    bio: '', location: `${city}, ${country}`, country, language: 'English', role: 'member', status: status ?? 'active', verified: false,
    interests: ['Travel', 'Nature'], followers: 10 + i * 3, following: 20 + i * 2, postsCount: i % 4,
    joinedAt: t(daysAgo * D), lastActiveAt: t(((i * 5) % 30) * H + 20 * 60e3),
  }));

  const post = (id: string, authorId: string, hoursAgo: number, type: Post['type'], text: string, media: string[], status: Post['status'], likes: number, comments: number, communityId?: string): Post => ({
    id, authorId, text, media, type, tags: [], taggedUserIds: [], audience: 'public', status, likes, comments, shares: Math.round(likes / 20),
    views: likes * 9, createdAt: t(hoursAgo * H), communityId,
  });
  const posts: Post[] = [
    post('p_a1', 'u_james', 3, 'live', 'Live from the falls! Join me as we explore Kaieteur.', [M('splash-falls')], 'published', 560, 120, 'c_explore-guyana'),
    post('p_a2', 'u_emily', 28, 'video', 'Sunset over the Essequibo. Nature never disappoints.', [M('mission-sunrise')], 'published', 180, 24),
    post('p_a3', 'u_daniel', 36, 'text', 'Community clean-up this Saturday at the seawall. Together for a cleaner future. Who\'s in?', [], 'pending', 41, 9, 'c_environmental-action'),
    post('p_a4', 'u_jasonr', 5, 'image', 'Beautiful day at Kaieteur! Amazing views from today\'s hike. Truly a once in a lifetime experience! #Kaieteur #Guyana', [M('welcome-falls')], 'flagged', 62, 13),
    post('p_a5', 'u_mikeds', 14, 'text', 'This place is overrated... Not worth the hype at all.', [], 'flagged', 3, 22),
    post('p_a6', 'u_sarahm', 20, 'text', 'Hidden gems of Guyana: places you must visit before everyone else finds them.', [], 'published', 98, 13),
    post('p_a7', 'u_ava', 60, 'video', 'Q&A session recording: watch the full session here.', [M('c-campfire-meetup')], 'removed', 32, 4),
    post('p_a8', 'u_kai_admin', 80, 'text', 'Conservation matters. Protect what we love: three simple ways to travel lighter this season.', [], 'published', 120, 18),
    post('p_a9', 'u_noah', 100, 'live', 'Wildlife of Guyana: a dawn walk in Iwokrama (recording).', [M('c-sea-turtle')], 'published', 310, 41),
    post('p_a10', 'u_tashag', 130, 'image', 'Bird\'s eye view: Guyana from above.', [M('band-river-valley')], 'published', 280, 36),
  ];

  const listing = (id: string, title: string, subtitle: string, kind: Listing['kind'], category: string, amount: number, sellerId: string, location: string, image: string, status: Listing['status'], views: number, hoursAgo: number): Listing => ({
    id, title, subtitle, kind, category, price: { amount, currency: 'USD' }, sellerId, location, image, status, views, createdAt: t(hoursAgo * H),
  });
  const listings: Listing[] = [
    listing('l_basket', 'Handcrafted Woven Basket', 'Authentic Guyanese craft', 'product', 'Arts & Crafts', 45, 'u_amara', 'Georgetown', M('f-local-market'), 'active', 1200, 2),
    listing('l_tour', 'Guided Kaieteur Falls Tour', 'Unforgettable experience', 'experience', 'Experiences', 120, 'u_keno', 'Potaro-Siparuni', M('welcome-falls'), 'active', 2800, 20),
    listing('l_honey', 'Organic Wildflower Honey', 'Pure and natural', 'product', 'Food & Drink', 18, 'u_lisam', 'Georgetown', M('e-food-market'), 'active', 980, 30),
    listing('l_camera', 'Canon DSLR Camera', 'Great condition', 'product', 'Electronics', 450, 'u_alex', 'Georgetown', M('e-photo-workshop'), 'pending', 640, 44),
    listing('l_lodge', 'Eco-Lodge Stay (2 Nights)', 'Nature and relaxation', 'rental', 'Travel & Stay', 280, 'u_keno', 'Iwokrama', M('e-camping-tents'), 'active', 1100, 50),
    listing('l_art', 'Local Artwork: "Our Forest"', 'Original painting', 'product', 'Arts & Crafts', 150, 'u_nadia', 'Georgetown', M('b-jungle-waterfall'), 'active', 720, 74),
    listing('l_bike', 'Mountain Bike', 'Adventure ready', 'product', 'Sports & Outdoors', 320, 'u_chrisa', 'Linden', M('c-adventure-mountains'), 'sold', 1500, 76),
    listing('l_plants', 'Home Garden Plants', 'Various native species', 'product', 'Home & Garden', 12, 'u_tashag', 'Georgetown', M('f-seedling-hands'), 'active', 560, 100),
    listing('l_design', 'Freelance Graphic Design', 'Logos, branding and more', 'service', 'Services', 50, 'u_marcusl', 'Online', M('ai-analytics-visual'), 'active', 890, 120),
    listing('l_bread', 'Traditional Cassava Bread', 'Freshly made', 'product', 'Food & Drink', 8, 'u_joana', 'Lethem', M('e-culture-dinner'), 'active', 430, 124),
    listing('l_guide', 'Trail Guide (Seasonal)', 'Part-time role, Rupununi', 'job', 'Jobs', 900, 'u_kai_admin', 'Rupununi', M('f-hikers-group'), 'active', 310, 200),
    listing('l_kayak', 'Kayak Day Rental', 'Essequibo river', 'rental', 'Rentals', 35, 'u_chrisa', 'Bartica', M('story-rainforest-river'), 'active', 260, 260),
    listing('l_cafe', 'Rainforest Café', 'Local business: coffee and pastries', 'local-business', 'Food & Drink', 0, 'u_joana', 'Lethem', M('f-campfire-event'), 'active', 200, 420),
  ];

  const order = (n: number, listingId: string, buyerId: string, qty: number, status: Order['status'], hoursAgo: number): Order => {
    const l = listings.find((x) => x.id === listingId)!;
    return { id: `o_${n}`, number: `#KD-${now.getFullYear()}-${String(400 + n).padStart(5, '0')}`, listingId, buyerId, sellerId: l.sellerId, quantity: qty, total: { amount: l.price.amount * qty, currency: l.price.currency }, status, createdAt: t(hoursAgo * H) };
  };
  const orders: Order[] = [
    order(1, 'l_basket', 'u_sarahm', 1, 'placed', 3),
    order(2, 'l_tour', 'u_isabella', 2, 'paid', 18),
    order(3, 'l_honey', 'u_dcarter', 3, 'shipped', 40),
    order(4, 'l_bike', 'u_ryans', 1, 'completed', 78),
    order(5, 'l_art', 'u_sophie', 1, 'completed', 140),
    order(6, 'l_lodge', 'u_liam', 1, 'paid', 200),
    order(7, 'l_plants', 'u_maria', 4, 'cancelled', 260),
    order(8, 'l_bread', 'u_keno', 6, 'completed', 330),
    order(9, 'l_tour', 'u_noah', 1, 'refunded', 500),
    order(10, 'l_design', 'u_kai_admin', 1, 'completed', 700),
  ];

  const stream = (id: string, title: string, hostId: string, image: string, status: LiveStream['status'], viewers: number, totalViews: number, startedAt: string): LiveStream => ({
    id, title, hostId, image, status, viewers, totalViews, startedAt,
  });
  const streams: LiveStream[] = [
    stream('s_falls', 'Exploring Kaieteur Falls', 'u_james', M('splash-falls'), 'live', 1200, 1200, t(12 * 60e3)),
    stream('s_wildlife', 'Wildlife of Guyana', 'u_noah', M('c-sea-turtle'), 'scheduled', 0, 0, ahead(5 * H)),
    stream('s_culture', 'Cultural Stories Live', 'u_maria', M('band-group-four'), 'ended', 0, 3400, t(3 * H)),
    stream('s_sunset', 'Sunset Over the Essequibo', 'u_kai_admin', M('mission-sunrise'), 'ended', 0, 412, t(5 * H)),
    stream('s_qa', 'Community Q&A', 'u_ava', M('c-campfire-meetup'), 'scheduled', 0, 0, ahead(28 * H)),
    stream('s_birds', 'Dawn Chorus in Iwokrama', 'u_keno', M('b-jungle-waterfall'), 'ended', 0, 860, t(4 * D)),
  ];

  let rn = 420;
  const report = (id: string, targetType: Report['targetType'], targetId: string, reporterId: string, reportedUserId: string, reason: string, status: Report['status'], hoursAgo: number, notes: string[] = []): Report => ({
    id, number: `#RPT-${now.getFullYear()}-${String(++rn).padStart(5, '0')}`, targetType, targetId, reporterId, reportedUserId, reason, status, notes, createdAt: t(hoursAgo * H),
  });
  const reports: Report[] = [
    report('rp_a1', 'post', 'p_a4', 'u_sarahm', 'u_jasonr', 'Inappropriate content', 'pending', 4),
    report('rp_a2', 'post', 'p_a5', 'u_kevinw', 'u_mikeds', 'Harassment', 'pending', 9),
    report('rp_a3', 'user', 'u_wandal', 'system', 'u_wandal', 'Fake account', 'under-review', 22),
    report('rp_a4', 'listing', 'l_camera', 'u_daniel', 'u_alex', 'Prohibited item', 'resolved', 30, ['Seller confirmed ownership; listing kept pending review.']),
    report('rp_a5', 'stream', 's_falls', 'u_emily', 'u_james', 'Explicit content', 'escalated', 50),
    report('rp_a6', 'post', 'p_a7', 'u_nadia', 'u_ava', 'Spam', 'resolved', 60, ['Removed: repeated promotional links.']),
    report('rp_a7', 'community', 'c_rupununi-rangers', 'system', 'u_keno', 'Policy violation', 'pending', 80),
    report('rp_a8', 'post', 'p_a6', 'u_marcusl', 'u_sarahm', 'Misinformation', 'dismissed', 90),
    report('rp_a9', 'user', 'u_benjamin', 'u_lisam', 'u_benjamin', 'Harassment', 'resolved', 120, ['Account banned after repeated reports.']),
  ];

  const staff = ['u_derrick', 'u_kai_admin', 'u_olivia'];
  let nn = 0;
  const note = (type: Notification['type'], title: string, body: string, link: string, hoursAgo: number, read: boolean, actorId?: string, image?: string): Notification[] =>
    staff.map((userId) => ({ id: `n_adm${++nn}`, userId, type, actorId, title, body, link, image, read, archived: false, createdAt: t(hoursAgo * H) }));
  const notifications: Notification[] = [
    ...note('moderation', 'A post has been reported', 'Inappropriate content: "Beautiful day at Kaieteur!"', '/moderation?id=rp_a1', 4, false, 'u_sarahm', M('welcome-falls')),
    ...note('marketplace', 'A new order has been placed', 'Handcrafted Woven Basket · #KD order', '/orders?id=o_1', 3, false, 'u_sarahm', M('f-local-market')),
    ...note('moderation', 'A post has been reported', 'Harassment: "This place is overrated..."', '/moderation?id=rp_a2', 9, false, 'u_kevinw'),
    ...note('event', 'Event awaiting approval', 'Birdwatching Adventure in Iwokrama was submitted for review', '/events?id=e_birdwatching-adventure-iwokrama', 26, false),
    ...note('community', 'Community awaiting approval', 'Rupununi Rangers was created and needs review', '/communities?id=c_rupununi-rangers', 30, false),
    ...note('marketplace', 'Listing awaiting approval', 'Canon DSLR Camera was listed for $450', '/marketplace?id=l_camera', 44, true, 'u_alex', M('e-photo-workshop')),
    ...note('system', 'Escalated report', 'A live stream report was escalated to admins', '/moderation?id=rp_a5', 50, true),
    ...note('follow', 'Sarah Mitchell joined Kaieteur', 'New member from London, United Kingdom', '/users?id=u_sarahm', 24, true, 'u_sarahm'),
  ];

  const contact: ContactMessage[] = [
    { id: 'msg_a1', firstName: 'Grace', lastName: 'Persaud', email: 'grace.p@example.com', subject: 'Partnership', message: 'We run a lodge near Surama and would love to list our guided walks on Kaieteur. Who should we speak to?', status: 'new', createdAt: t(6 * H) },
    { id: 'msg_a2', firstName: 'Tom', lastName: 'Becker', email: 'tom.becker@example.com', subject: 'Support', message: 'I can\'t change my profile photo in the app. It says the upload failed. I\'m on Android.', status: 'new', createdAt: t(20 * H) },
    { id: 'msg_a3', firstName: 'Anita', lastName: 'Ramdin', email: 'anita.r@example.com', subject: 'Media & press', message: 'I\'m writing a feature on community tourism in Guyana for a travel magazine. Could I interview your founder?', status: 'read', createdAt: t(3 * D) },
  ];

  const platform: PlatformSettings = {
    id: 'platform', name: 'Kaieteur El Dorado', tagline: 'Real People Real Places A Brighter Tomorrow', url: 'https://kaieteur.com',
    timezone: '(GMT-04:00) Georgetown, Guyana', language: 'English (US)', dateFormat: 'MMM D, YYYY',
    allowRegistration: true, publicProfiles: true, directMessaging: true, maintenanceMode: false,
    platformFeePercent: 15, updatedAt: t(10 * D),
  };

  return { users, posts, listings, orders, streams, reports, notifications, contact_messages: contact, platform_settings: [platform] };
}

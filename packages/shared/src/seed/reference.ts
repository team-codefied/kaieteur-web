// The content shown in the dashboard designs, loaded as demo data.
// Rows are real records (they can be edited, filtered and deleted). Headline figures such as
// "124,532 users" describe a platform far larger than the sample rows, so they are stored as
// targets in `demo_metrics`; the API adds live changes on top of them.

const M = (n: string) => `/media/${n}.webp`;
const AV = ['av-sophie', 'av-liam', 'av-amara', 'av-noah', 'av-isabella', 'av-lucas'].map(M);
const FEMALE = [AV[0]!, AV[2]!, AV[4]!];
const MALE = [AV[1]!, AV[3]!, AV[5]!];

/** A fixed date in September–December 2026, in the server's local time. */
const at = (month: number, day: number, h = 10, min = 0) => new Date(2026, month - 1, day, h, min).toISOString();

export function applyReference(seed: any, now: Date): any {
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60e3).toISOString();
  const cutoff = at(8, 1);
  /** Sample rows that aren't in the designs are dated earlier, so the design's rows list first. */
  const older = (iso: string, i: number) => (iso > cutoff ? new Date(2026, 6, 28 - (i % 27), 9, i % 60).toISOString() : iso);

  const users: any[] = seed.users;
  const byId = new Map<string, any>(users.map((u) => [u.id, u]));
  users.forEach((u, i) => {
    u.joinedAt = older(u.joinedAt, i);
  });
  let f = 0;
  let m = 0;
  const user = (id: string, patch: Record<string, unknown>, female?: boolean) => {
    let u = byId.get(id);
    if (!u) {
      const base = users[users.length - 1];
      u = { ...structuredClone(base), id, bio: '', verified: false, role: 'member', status: 'active', followers: 40, following: 30, postsCount: 2, joinedAt: at(7, 10), lastActiveAt: ago(600) };
      users.push(u);
      byId.set(id, u);
    }
    if (female !== undefined) u.avatar = female ? FEMALE[f++ % 3] : MALE[m++ % 3];
    Object.assign(u, patch);
    if (!patch.email && u.username) u.email ||= `${u.username}@example.com`;
    return u;
  };
  const person = (id: string, name: string, female: boolean, patch: Record<string, unknown> = {}) => {
    const username = name.toLowerCase().replace(/[^a-z]/g, '');
    const fresh = byId.has(id) ? {} : { username, email: `${username}@example.com`, location: 'Georgetown, Guyana', country: 'Guyana' };
    return user(id, { name, ...fresh, ...patch }, female);
  };

  // ── Users screen: the ten rows in the design ──
  const row = (id: string, name: string, username: string, email: string, country: string, location: string, role: string, status: string, day: number, activeMin: number, female: boolean, hour: number) =>
    user(id, { name, username, email, country, location, role, status, joinedAt: at(9, day, hour), lastActiveAt: ago(activeMin) }, female);
  row('u_sarahm', 'Sarah Mitchell', 'sarahm', 'sarahm@email.com', 'United Kingdom', 'London, United Kingdom', 'member', 'active', 20, 120, true, 12).phone = '+44 7700 900123';
  row('u_james', 'James Carter', 'jcarter', 'jamesc@email.com', 'Canada', 'Toronto, Canada', 'member', 'active', 19, 60, false, 14);
  row('u_emily', 'Emily Rogers', 'emilyr', 'emilyr@email.com', 'United States', 'Denver, United States', 'creator', 'active', 19, 180, true, 9);
  row('u_daniel', 'Daniel Brooks', 'dbrooks', 'danielb@email.com', 'Australia', 'Sydney, Australia', 'member', 'active', 18, 300, false, 14);
  row('u_olivia', 'Olivia Bennett', 'oliviab', 'oliviab@email.com', 'United Kingdom', 'London, United Kingdom', 'moderator', 'active', 18, 60, true, 9);
  row('u_ethan', 'Liam Wilson', 'liamw', 'liamw@email.com', 'New Zealand', 'Wellington, New Zealand', 'member', 'inactive', 17, 5 * 1440, false, 14);
  row('u_ava', 'Ava Thompson', 'avathompson', 'ava@email.com', 'United States', 'Seattle, United States', 'member', 'active', 17, 240, true, 9);
  row('u_noahc', 'Noah Clark', 'noahc', 'noahc@email.com', 'Canada', 'Calgary, Canada', 'member', 'active', 16, 360, false, 14);
  row('u_sophia', 'Sophia Martinez', 'sophiam', 'sophia@email.com', 'Spain', 'Madrid, Spain', 'member', 'pending', 16, 1440, true, 9);
  row('u_benjamin', 'Benjamin Lee', 'benl', 'benl@email.com', 'Singapore', 'Singapore', 'member', 'banned', 15, 3 * 1440, false, 9);
  Object.assign(byId.get('u_derrick'), { name: 'Derrick Morris', email: 'derrick@kaieteur.demo', phone: '+592 600 1234', location: 'Georgetown, Guyana', joinedAt: new Date(2025, 0, 12, 10).toISOString() });

  // Sellers, reporters and members named elsewhere in the designs.
  person('u_amaras', 'Amara Singh', true);
  person('u_keno', 'Keno Williams', false);
  person('u_lisam', 'Lisa Murray', true, { country: 'Barbados', location: 'Bridgetown, Barbados' });
  person('u_danielp', 'Daniel Peters', false);
  person('u_retreats', 'Rainforest Retreats', true, { location: 'Iwokrama, Guyana' });
  person('u_nadia', 'Nadia Clarke', true);
  person('u_chrisa', 'Chris Abel', false, { location: 'Linden, Guyana' });
  person('u_tashag', 'Tasha Green', true);
  person('u_marcusl', 'Marcus Leung', false);
  person('u_joana', 'Joan Abraham', true, { location: 'Lethem, Guyana' });
  person('u_jasonr', 'Jason Rivers', false, { postsCount: 124, followers: 1200, following: 560, joinedAt: new Date(2025, 0, 12).toISOString() });
  person('u_kevinw', 'Kevin Wong', false, { country: 'Canada', location: 'Vancouver, Canada' });
  person('u_mikeds', 'Mike D\'Souza', false);
  person('u_wandal', 'Wanda Lewis', true, { username: 'travelwanda' });
  person('u_alexc', 'Alex Carter', false);
  person('u_johnp', 'John Perez', false);
  person('u_sam', 'TravelWithSam', false);
  person('u_oliverg', 'Oliver Grant', false);
  person('u_jungle', 'jungletraveler', false);
  person('u_ryans', 'Ryan Scott', false);
  person('u_amelia', 'Amelia Grant', true);
  person('u_jasonl', 'Jason Lee', false);
  person('u_priyas', 'Priya Sharma', true);
  person('u_carlos', 'Carlos Mendes', false);
  person('u_nathan', 'Nathan Cole', false);

  // ── Posts & Content ──
  const posts: any[] = seed.posts;
  posts.forEach((p, i) => {
    p.createdAt = older(p.createdAt, i);
  });
  const postIds = new Set(['p_a1', 'p_a2', 'p_a3', 'p_a4', 'p_a5', 'p_a6', 'p_a7', 'p_a8', 'p_a9', 'p_a10']);
  const keptPosts = posts.filter((p) => !postIds.has(p.id));
  const post = (id: string, title: string, text: string, image: string, authorId: string, type: string, community: string, status: string, likes: number, comments: number, createdAt: string, views = likes * 5) => ({
    id, title, text, media: [M(image)], authorId, type, communityLabel: community, status, likes, comments, shares: Math.round(likes / 20), views, createdAt, tags: ['KaieteurFalls', 'Guyana', 'Nature', 'Adventure'], taggedUserIds: [], audience: 'public',
  });
  const refPosts = [
    post('p_a1', 'Exploring Kaieteur Falls', 'An unforgettable journey into the heart of nature. Truly a place like no other', 'splash-falls', 'u_james', 'image', 'Travel & Nature', 'published', 2400, 320, at(9, 21, 10, 24), 12800),
    post('p_a2', 'Sunset Over the Essequibo', 'Nature never disappoints', 'mission-sunrise', 'u_emily', 'video', 'Photography', 'published', 1800, 245, at(9, 20, 19, 15)),
    post('p_a3', 'Community Clean Up', 'Together for a cleaner future', 'band-group-four', 'u_daniel', 'text', 'Community', 'pending', 412, 98, at(9, 20, 16, 32)),
    post('p_a9', 'Wildlife of Guyana', 'The beauty of our forests', 'c-sea-turtle', 'u_olivia', 'image', 'Wildlife', 'published', 3100, 410, at(9, 19, 18, 11)),
    post('p_a4', 'Live from Kaieteur', 'Join me as we explore live!', 'welcome-falls', 'u_ethan', 'live', 'Travel & Nature', 'published', 5600, 1200, at(9, 19, 14, 8)),
    post('p_a5', 'Hidden Gems', 'Places you must visit', 'story-rainforest-river', 'u_sophia', 'image', 'Adventure', 'flagged', 620, 134, at(9, 18, 9, 45)),
    post('p_a6', 'My Trip to Kaieteur', 'Best experience ever', 'f-hiker-valley', 'u_noahc', 'text', 'Travel & Nature', 'published', 980, 210, at(9, 17, 20, 20)),
    post('p_a7', 'Q&A Session Recording', 'Watch the full session here', 'c-campfire-meetup', 'u_ava', 'video', 'Events', 'removed', 321, 45, at(9, 16, 13, 15)),
    post('p_a8', 'Conservation Matters', 'Protect what we love', 'f-forest-group', 'u_benjamin', 'text', 'Environment', 'published', 1200, 180, at(9, 16, 11, 2)),
    post('p_a10', 'Bird\'s Eye View', 'Guyana from above', 'band-river-valley', 'u_sarahm', 'image', 'Photography', 'published', 2800, 365, at(9, 15, 18, 40)),
  ];

  // ── Communities ──
  const communities: any[] = seed.communities;
  communities.forEach((c, i) => {
    c.createdAt = older(c.createdAt, i);
  });
  const community = (slug: string, name: string, tagline: string, image: string, tag: string, privacy: string, members: number, postCount: number, status: string, day: number) => {
    let c = communities.find((x) => x.slug === slug);
    if (!c) {
      c = { ...structuredClone(communities[0]), id: `c_${slug}`, slug, description: tagline, category: 'Local Communities', ownerId: 'u_kai_admin', featured: false, trending: false };
      communities.push(c);
    }
    Object.assign(c, { name, tagline, image: M(image), tag, privacy, memberCount: members, postCount, status, createdAt: at(tag === 'Travel & Nature' && slug === 'kaieteur-travellers' ? 8 : day > 25 ? 8 : 9, day) });
    return c;
  };
  community('explore-guyana', 'Explore Guyana', 'Discover the heart of Guyana together', 'splash-falls', 'Travel & Nature', 'public', 12400, 3200, 'active', 10).description =
    'Discover the heart of Guyana. Share your experiences, photos, travel tips and connect with fellow explorers from around the world.';
  community('wildlife-enthusiasts', 'Wildlife Enthusiasts', 'Share your love for nature and wildlife', 'c-sea-turtle', 'Wildlife', 'public', 8700, 2100, 'active', 8);
  community('guyana-culture-heritage', 'Guyana Culture & Heritage', 'Celebrating our people, history and traditions', 'e-culture-dinner', 'Culture', 'public', 6300, 1800, 'active', 5);
  community('adventure-seekers', 'Adventure Seekers', 'Hiking, camping and outdoor adventures', 'c-adventure-mountains', 'Adventure', 'public', 5900, 1400, 'active', 2);
  community('local-business-network', 'Local Business Network', 'Support local. Grow together.', 'f-local-market', 'Business', 'private', 4800, 980, 'active', 29);
  community('photography-hub', 'Photography Hub', 'Capture. Share. Inspire.', 'e-photo-workshop', 'Photography', 'public', 4100, 1100, 'pending', 27);
  community('food-and-flavours', 'Food & Flavours', 'Local cuisine, recipes and food culture', 'e-food-market', 'Food', 'public', 3600, 890, 'active', 24);
  community('music-and-arts', 'Music & Arts', 'Sounds, stories and creativity', 'f-campfire-event', 'Music', 'private', 3200, 760, 'active', 20);
  community('environmental-action', 'Environmental Action', 'A greener Guyana for tomorrow', 'f-seedling-hands', 'Environment', 'public', 2900, 640, 'active', 18);
  community('kaieteur-travellers', 'Kaieteur Travellers', 'Share your travel experiences', 'welcome-falls', 'Travel & Nature', 'public', 2700, 580, 'reported', 15);
  // The design's Aug dates sit between the September rows when sorted newest first.
  for (const [slug, m, d] of [['local-business-network', 8, 29], ['photography-hub', 8, 27], ['food-and-flavours', 8, 24], ['music-and-arts', 8, 20], ['environmental-action', 8, 18], ['kaieteur-travellers', 8, 15]] as const) {
    communities.find((c) => c.slug === slug)!.createdAt = at(m, d);
  }
  communities.find((c) => c.slug === 'explore-guyana')!.postsToday = 286;

  const memberships: any[] = (seed.memberships ?? []).filter((x: any) => !(x.communityId === 'c_explore-guyana' && x.joinedAt > cutoff));
  [['u_ryans', 2], ['u_amelia', 5], ['u_jasonl', 12], ['u_priyas', 18], ['u_carlos', 25]].forEach(([id, min]) => {
    memberships.push({ id: `${id}_c_explore-guyana`, userId: id, communityId: 'c_explore-guyana', role: 'member', joinedAt: ago(min as number) });
  });

  // ── Events ──
  // The design's dates are kept while they are still ahead. Once one has passed it moves on a year,
  // so the website and app always have upcoming events to show.
  const ahead = (month: number, day: number, hour: number) => {
    const d = new Date(at(month, day, hour));
    while (d.getTime() < now.getTime()) d.setFullYear(d.getFullYear() + 1);
    return d.toISOString();
  };
  const events: any[] = seed.events;
  events.forEach((e, i) => {
    e.createdAt = older(e.createdAt, i);
  });
  let en = 0;
  const event = (slug: string, title: string, tag: string, image: string, organizerId: string, month: number, day: number, hour: number, place: string, region: string, going: number, status: string, label?: string) => {
    let e = events.find((x) => x.slug === slug);
    if (!e) {
      e = { ...structuredClone(events[0]), id: `e_${slug}`, slug, type: 'nature', kind: 'event', featured: false, badge: undefined, communityId: undefined, tags: [], price: { amount: 0, currency: 'GBP' } };
      events.push(e);
    }
    Object.assign(e, {
      title, tag, image: M(image), organizerId, status, adminLabel: label, online: place === 'Online Event', startDate: ahead(month, day, hour), endDate: ahead(month, day, hour + 8 > 23 ? 23 : hour + 8),
      location: { name: place, country: 'Guyana', region }, goingCount: going, capacity: Math.max(e.capacity ?? 0, going), createdAt: at(8, 30, 12, 59 - en++),
      summary: `${tag} in ${region || place}.`, description: e.description,
    });
    return e;
  };
  const falls = event('kaieteur-falls-expedition', 'Kaieteur Falls Expedition', 'Travel & Nature', 'splash-falls', 'u_james', 10, 12, 9, 'Kaieteur Falls', 'Potaro-Siparuni', 1200, 'published');
  Object.assign(falls, { featured: true, interestedCount: 240, shares: 52, description: 'Join us for an unforgettable journey to one of the world\'s most breathtaking waterfalls. Experience nature, adventure and community.' });
  event('guyana-music-festival', 'Guyana Music Festival', 'Music & Arts', 'mission-sunrise', 'u_emily', 10, 18, 18, 'Georgetown', 'Guyana', 856, 'published');
  event('birdwatching-adventure-iwokrama', 'Birdwatching Adventure', 'Wildlife', 'f-forest-group', 'u_daniel', 11, 5, 7, 'Iwokrama Forest', 'Guyana', 420, 'scheduled', 'upcoming');
  event('community-clean-up', 'Community Clean Up', 'Community', 'e-volunteer-planting', 'u_olivia', 11, 10, 8, 'Georgetown', 'Guyana', 310, 'published');
  event('guyana-food-culture-expo', 'Guyana Food & Culture Expo', 'Food & Drink', 'e-food-market', 'u_ethan', 11, 18, 10, 'National Stadium', 'Georgetown', 1500, 'published', 'featured');
  event('sustainable-travel-talk', 'Sustainable Tourism Webinar', 'Education', 'band-group-four', 'u_sophia', 11, 25, 14, 'Online Event', '', 640, 'published');
  event('rupununi-hiking-retreat', 'Rupununi Hiking Retreat', 'Adventure', 'e-mountain-hikers', 'u_noahc', 12, 2, 7, 'Rupununi', 'Guyana', 290, 'pending');
  event('indigenous-art-exhibition', 'Indigenous Art Exhibition', 'Arts & Culture', 'e-culture-dinner', 'u_ava', 12, 10, 11, 'Walter Roth Museum', 'Georgetown', 780, 'published');
  event('rainforest-conservation-talk', 'Rainforest Conservation Talk', 'Environment', 'b-jungle-waterfall', 'u_benjamin', 12, 15, 15, 'University of Guyana', 'Georgetown', 520, 'published');
  event('new-year-by-the-falls', 'New Year by the Falls', 'Travel & Nature', 'welcome-falls', 'u_sarahm', 12, 31, 19, 'Kaieteur Falls', 'Potaro-Siparuni', 2100, 'scheduled');

  // ── Marketplace ──
  const listing = (id: string, title: string, subtitle: string, kind: string, category: string, amount: number, sellerId: string, location: string, image: string, status: string, views: number, createdAt: string) => ({
    id, title, subtitle, kind, category, price: { amount, currency: 'USD' }, sellerId, location, image: M(image), status, views, createdAt,
  });
  const listings = [
    listing('l_basket', 'Handcrafted Woven Basket', 'Authentic Guyanese craft', 'product', 'Arts & Crafts', 45, 'u_amaras', 'Georgetown', 'f-local-market', 'active', 1200, at(9, 21, 10, 24)),
    listing('l_tour', 'Guided Kaieteur Falls Tour', 'Unforgettable experience', 'experience', 'Experiences', 120, 'u_keno', 'Potaro-Siparuni', 'welcome-falls', 'active', 2800, at(9, 20, 14, 18)),
    listing('l_honey', 'Organic Wildflower Honey', 'Pure and natural', 'product', 'Food & Drink', 18, 'u_lisam', 'Georgetown', 'e-food-market', 'active', 980, at(9, 20, 11, 5)),
    listing('l_camera', 'Canon DSLR Camera', 'Great condition', 'product', 'Electronics', 450, 'u_danielp', 'Georgetown', 'e-photo-workshop', 'pending', 640, at(9, 19, 18, 47)),
    listing('l_lodge', 'Eco-Lodge Stay (2 Nights)', 'Nature and relaxation', 'rental', 'Travel & Stay', 280, 'u_retreats', 'Iwokrama', 'e-camping-tents', 'active', 1100, at(9, 19, 13, 12)),
    listing('l_art', 'Local Artwork - "Our Forest"', 'Original painting', 'product', 'Arts & Crafts', 150, 'u_nadia', 'Georgetown', 'b-jungle-waterfall', 'active', 720, at(9, 18, 9, 30)),
    listing('l_bike', 'Mountain Bike', 'Adventure ready', 'product', 'Sports & Outdoors', 320, 'u_chrisa', 'Linden', 'c-adventure-mountains', 'sold', 1500, at(9, 18, 8, 15)),
    listing('l_plants', 'Home Garden Plants', 'Various native species', 'product', 'Home & Garden', 12, 'u_tashag', 'Georgetown', 'f-seedling-hands', 'active', 560, at(9, 17, 17, 38)),
    listing('l_design', 'Freelance Graphic Design', 'Logos, branding, more', 'service', 'Services', 50, 'u_marcusl', 'Online', 'ai-analytics-visual', 'active', 890, at(9, 16, 15, 20)),
    listing('l_bread', 'Traditional Cassava Bread', 'Freshly made', 'product', 'Food & Drink', 8, 'u_joana', 'Lethem', 'e-culture-dinner', 'active', 430, at(9, 16, 11, 5)),
    listing('l_guide', 'Trail Guide (Seasonal)', 'Part-time role, Rupununi', 'job', 'Jobs', 900, 'u_kai_admin', 'Rupununi', 'f-hikers-group', 'active', 310, at(9, 10)),
    listing('l_kayak', 'Kayak Day Rental', 'Essequibo river', 'rental', 'Rentals', 35, 'u_chrisa', 'Bartica', 'story-rainforest-river', 'active', 260, at(9, 8)),
    listing('l_cafe', 'Rainforest Café', 'Local business: coffee and pastries', 'local-business', 'Food & Drink', 0, 'u_joana', 'Lethem', 'f-campfire-event', 'active', 200, at(9, 1)),
  ];

  // ── Live streams ──
  const stream = (id: string, slot: number, title: string, hostId: string, hostLabel: string, image: string, status: string, viewers: number, totalViews: number, startedAt: string, recentAt: string) => ({
    id, slot, title, hostId, hostLabel, image: M(image), status, viewers, totalViews, startedAt, recentAt,
  });
  const today = (h: number, days = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, h).toISOString();
  const streams = [
    stream('s_falls', 1, 'Exploring Kaieteur Falls', 'u_james', 'Travel with James', 'splash-falls', 'live', 1200, 1200, ago(12), ago(12)),
    stream('s_wildlife', 2, 'Wildlife of Guyana', 'u_nadia', 'NatureLens', 'c-sea-turtle', 'scheduled', 856, 856, today(18), ago(60)),
    stream('s_culture', 3, 'Cultural Stories Live', 'u_amaras', 'Local Voices', 'band-group-four', 'ended', 620, 3400, ago(180), ago(180)),
    stream('s_sunset', 4, 'Sunset Over the Essequibo', 'u_kai_admin', 'Kaieteur Official', 'mission-sunrise', 'ended', 412, 412, ago(300), ago(300)),
    stream('s_qa', 5, 'Community Q&A', 'u_ava', 'Kaieteur Official', 'c-campfire-meetup', 'scheduled', 0, 0, today(16, 1), ago(400)),
  ];

  // ── Moderation ──
  const report = (n: number, targetType: string, targetId: string, reporterId: string, reportedUserId: string, reason: string, status: string, createdAt: string, title: string, text: string, image: string, label?: string) => ({
    id: `rp_a${n}`, number: `#RPT-2026-${String(429 - n).padStart(5, '0')}`, targetType, targetId, reporterId, reportedUserId, reason, status, adminLabel: label, notes: [] as string[], createdAt,
    display: { title, text, image: M(image) },
  });
  const reports = [
    report(1, 'post', 'p_r1', 'u_sarahm', 'u_jasonr', 'Inappropriate content', 'pending', at(9, 21, 10, 24), 'Beautiful day at Kaieteur!', 'Amazing views from today\'s hike. Truly a once in a lifetime experience! #Kaieteur #Guyana', 'welcome-falls'),
    report(2, 'comment', 'cm_r2', 'u_kevinw', 'u_mikeds', 'Harassment', 'pending', at(9, 21, 9, 18), 'This place is overrated...', 'Not worth the hype at all.', 'splash-falls'),
    report(3, 'user', 'u_wandal', 'system', 'u_wandal', 'Fake account', 'under-review', at(9, 20, 20, 45), '@travelwanda', 'Suspicious activity detected', 'e-photo-workshop'),
    report(4, 'listing', 'l_camera', 'u_daniel', 'u_alexc', 'Prohibited item', 'resolved', at(9, 20, 18, 12), 'Canon Camera - Like New', 'Selling at great price!', 'e-photo-workshop'),
    report(5, 'stream', 's_falls', 'u_emily', 'u_chrisa', 'Explicit content', 'escalated', at(9, 19, 16, 30), 'Live from the Falls', 'Join me for an amazing view!', 'splash-falls'),
    report(6, 'comment', 'cm_r6', 'u_nadia', 'u_johnp', 'Spam', 'resolved', at(9, 19, 14, 18), 'Great community!', 'Love this platform', 'b-jungle-waterfall'),
    report(7, 'community', 'c_kaieteur-travellers', 'system', 'u_sam', 'Policy violation', 'pending', at(9, 18, 11, 5), 'Guyana Nature Lovers', 'Request to join', 'band-group-four'),
    report(8, 'post', 'p_a5', 'u_marcusl', 'u_oliverg', 'Misinformation', 'resolved', at(9, 18, 9, 40), 'Hidden Gems of Guyana', 'Check out this spot!', 'story-rainforest-river'),
    report(9, 'user', 'u_jungle', 'u_lisam', 'u_jungle', 'Harassment', 'resolved', at(9, 17, 20, 12), '@jungletraveler', 'Multiple reports received', 'e-photo-workshop', 'banned'),
    report(10, 'comment', 'cm_r10', 'u_ryans', 'u_nathan', 'Spam', 'resolved', at(9, 17, 17, 26), 'Visit soon!', 'Can\'t wait to be there!', 'welcome-falls'),
  ];
  const reportPosts = [{ ...post('p_r1', 'Beautiful day at Kaieteur!', 'Amazing views from today\'s hike. Truly a once in a lifetime experience! #Kaieteur #Guyana', 'welcome-falls', 'u_jasonr', 'image', 'Travel & Nature', 'published', 62, 13, at(7, 31)) }];
  const comments: any[] = [...(seed.comments ?? [])];
  for (const [id, authorId, text] of [['cm_r2', 'u_mikeds', 'This place is overrated... Not worth the hype at all.'], ['cm_r6', 'u_johnp', 'Great community! Love this platform'], ['cm_r10', 'u_nathan', 'Visit soon! Can\'t wait to be there!']]) {
    comments.push({ id, postId: 'p_a1', authorId, text, createdAt: at(9, 17) });
  }

  // ── Notifications for staff ──
  type N = [type: string, actor: string | undefined, title: string, body: string, rel: [string, string, string], link: string, createdAt: string, read: boolean];
  const list: N[] = [
    ['mention', 'u_sarahm', 'Sarah Mitchell mentioned you in a comment', '"@Derrick This looks amazing!"', ['Beautiful day at Kaieteur!', 'Post', 'welcome-falls'], '/content?id=p_r1', at(9, 21, 10, 24), false],
    ['follow', 'u_james', 'James Carter started following you', 'James is now following your profile', ['James Carter', 'User', 'av-liam'], '/users?id=u_james', at(9, 21, 9, 18), false],
    ['community', undefined, 'Guyana Nature Lovers invited you to join their community', 'Be part of an amazing community', ['Guyana Nature Lovers', 'Community', 'band-river-valley'], '/communities', at(9, 20, 20, 45), true],
    ['marketplace', undefined, 'A new order has been placed', 'Order #KD-2026-00428', ['Handcrafted Woven Basket', 'Product', 'f-local-market'], '/orders?id=o_1', at(9, 20, 18, 12), false],
    ['like', 'u_emily', 'Emily Rogers liked your post', 'Emily liked your photo', ['Sunset Over the Essequibo', 'Post', 'mission-sunrise'], '/content?id=p_a2', at(9, 19, 16, 30), true],
    ['comment', 'u_daniel', 'Daniel Brooks commented on your post', '"Incredible view! Where was this taken?"', ['Exploring Kaieteur Falls', 'Post', 'splash-falls'], '/content?id=p_a1', at(9, 19, 14, 18), false],
    ['event', undefined, 'New event registration', 'Olivia Bennett registered for your event', ['Kaieteur Falls Expedition', 'Event', 'splash-falls'], '/events?id=e_kaieteur-falls-expedition', at(9, 18, 11, 5), false],
    ['moderation', undefined, 'A post has been reported', 'Requires your review', ['This place is overrated...', 'Post', 'story-rainforest-river'], '/moderation?id=rp_a2', at(9, 18, 9, 40), true],
    ['tip', undefined, 'You received a new tip!', '$25.00 from NatureWithJames', ['Live from the Falls', 'Live Stream', 'b-jungle-waterfall'], '/streams?id=s_falls', at(9, 17, 20, 12), true],
    ['system', undefined, 'Your account settings were updated', 'Login from a new device', ['Security', 'Account', ''], '/settings?section=account', at(9, 17, 17, 26), true],
  ];
  // The rest of the unread set (3 mentions, 5 comments, 2 follows, 1 event, 1 order in all), then older read items.
  const extra: [string, string, string, number, boolean][] = [
    ['mention', 'u_ava', 'Ava Thompson mentioned you in a post', 2, false], ['mention', 'u_noahc', 'Noah Clark mentioned you in a comment', 2, false],
    ['comment', 'u_emily', 'Emily Rogers commented on your post', 3, false], ['comment', 'u_olivia', 'Olivia Bennett commented on your post', 3, false],
    ['comment', 'u_sophia', 'Sophia Martinez replied to your comment', 4, false], ['comment', 'u_ethan', 'Liam Wilson commented on your post', 4, false],
    ['follow', 'u_amelia', 'Amelia Grant started following you', 5, false],
  ];
  extra.forEach(([type, actor, title, daysBack, read], i) => list.push([type, actor, title, 'Open to see the details', ['Exploring Kaieteur Falls', 'Post', 'splash-falls'], '/content?id=p_a1', at(9, 17 - daysBack, 12, 59 - i), read]));
  const kinds = ['like', 'comment', 'follow', 'event', 'marketplace', 'system', 'community', 'mention'];
  for (let i = list.length; i < 50; i++) {
    const type = kinds[i % kinds.length]!;
    list.push([type, undefined, `Earlier ${type === 'marketplace' ? 'order' : type} update`, 'Read earlier this month', ['Explore Guyana', 'Community', 'splash-falls'], '/communities?id=c_explore-guyana', at(9, 12 - (i % 11), 9, 59 - i), true]);
  }
  const staff = ['u_derrick', 'u_kai_admin', 'u_olivia'];
  const notifications = (seed.notifications as any[]).filter((n) => !staff.includes(n.userId));
  let nn = 0;
  for (const [type, actorId, title, body, [rt, rk, ri], link, createdAt, read] of list) {
    for (const userId of staff) {
      notifications.push({ id: `n_adm${++nn}`, userId, type, actorId, title, body, link, read, archived: false, createdAt, related: { title: rt, kind: rk, image: ri ? M(ri) : '' } });
    }
  }

  return {
    ...seed,
    users,
    posts: [...keptPosts, ...refPosts, ...reportPosts],
    comments,
    communities,
    memberships,
    events,
    listings,
    streams,
    reports,
    notifications,
    demo_metrics: [demoMetrics(now)],
  };
}

/** Days of September 2026, the period the report charts in the designs cover. */
const SEPT = Array.from({ length: 30 }, (_, i) => `2026-09-${String(i + 1).padStart(2, '0')}`);

/** Draws a daily series through the design's points, spaced evenly across the month. */
function through(points: number[], days = 30): number[] {
  return Array.from({ length: days }, (_, i) => {
    const x = (i / (days - 1)) * (points.length - 1);
    const a = Math.floor(x);
    const b = Math.min(a + 1, points.length - 1);
    return Math.round(points[a]! + (points[b]! - points[a]!) * (x - a));
  });
}

function demoMetrics(now: Date) {
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60e3).toISOString();
  const media = (n: string) => M(n);
  return {
    id: 'demo',
    since: now.toISOString(),
    /** Headline figures: [value, percentage change]. The API adds live changes to the value. */
    figures: {
      'overview.users': [124532, 12], 'overview.posts': [318764, 18], 'overview.streams': [2841, 24], 'overview.communities': [1248, 11], 'overview.events': [426, 9], 'overview.listings': [892, 16],
      'active.online': [32480, 0], 'active.recent': [58220, 0], 'active.inactive': [33832, 0],
      'content.text': [142320, 0], 'content.images': [98441, 0], 'content.videos': [54221, 0], 'content.streams': [2841, 0],
      'users.total': [124532, 12], 'users.active': [98421, 18], 'users.newUsers': [6213, 24], 'users.inactive': [26111, -8], 'users.reported': [320, -12], 'users.banned': [1084, 3],
      'posts.total': [318764, 18], 'posts.published': [296412, 20], 'posts.pending': [12431, -8], 'posts.flagged': [8563, -12], 'posts.removed': [1358, 5],
      'communities.total': [1248, 16], 'communities.active': [1032, 22], 'communities.pending': [48, -12], 'communities.reported': [26, -28],
      'events.total': [1842, 28], 'events.upcoming': [986, 18], 'events.completed': [723, 12], 'events.pending': [94, -21],
      'listings.total': [8432, 26], 'listings.active': [3214, 18], 'listings.sold': [1820, 32], 'listings.sellers': [6521, 24],
      'reports.pending': [48, 12], 'reports.resolved': [312, 28], 'reports.escalated': [6, 50], 'reports.banned': [2, -33],
    } as Record<string, [number, number]>,
    base: {} as Record<string, number>,
    spark: [22, 30, 33, 31, 38, 36, 45, 41, 50, 47, 56, 54, 63, 68],
    userGrowth: [['Jan', 10500], ['Feb', 12800], ['Mar', 15200], ['Apr', 17200], ['May', 20000], ['Jun', 23200], ['Jul', 26000], ['Aug', 28200], ['Sep', 32800]].map(([label, value]) => ({ label: label as string, value: value as number })),
    activity: [
      { kind: 'user', title: 'New user registered', detail: 'Sarah Mitchell', link: '/users?id=u_sarahm', at: ago(5) },
      { kind: 'report', title: 'New post reported', detail: 'Beautiful day at Kaieteur!', link: '/moderation?id=rp_a1', at: ago(18) },
      { kind: 'stream', title: 'Live stream started', detail: 'Exploring Kaieteur Falls', link: '/streams?id=s_falls', at: ago(27) },
      { kind: 'community', title: 'New community created', detail: 'Photography Hub', link: '/communities?id=c_photography-hub', at: ago(60) },
      { kind: 'event', title: 'Event published', detail: 'Kaieteur Falls Expedition', link: '/events?id=e_kaieteur-falls-expedition', at: ago(120) },
      { kind: 'listing', title: 'Marketplace item listed', detail: 'Handcrafted Woven Basket', link: '/marketplace?q=Handcrafted', at: ago(180) },
    ],
    communityAnalytics: { memberGrowth: 22, engagement: 35, reach: 18 },
    eventAnalytics: {
      views: 12400, attendees: 2100, interested: 780, shares: 56, change: { views: 32, attendees: 18, interested: 24, shares: 15 },
      labels: ['Aug 22', 'Aug 29', 'Sep 5', 'Sep 12', 'Sep 21'], series: through([12, 20, 22, 30, 28, 36, 52, 44, 47, 46, 62]),
    },
    marketplace: {
      views: 24600, messages: 3800, orders: 1200, revenue: 24800, change: { views: 32, messages: 27, orders: 21, revenue: 35 },
      series: through([1900, 3200, 2800, 3000, 4300, 3400, 4600, 6200, 5600, 7000, 6000, 6800, 7100, 7400]),
      categories: [['Travel & Experiences', 1842], ['Arts & Crafts', 1520], ['Food & Drink', 1310], ['Electronics', 842], ['Home & Garden', 620]].map(([category, count]) => ({ category: category as string, count: count as number })),
      activity: [
        { kind: 'listing', title: 'New listing posted', detail: 'Handcrafted Woven Basket', link: '/marketplace?q=Handcrafted', at: ago(2) },
        { kind: 'order', title: 'Item sold', detail: 'Mountain Bike', link: '/marketplace?q=Mountain Bike', at: ago(12) },
        { kind: 'user', title: 'New seller registered', detail: 'Keno Williams', link: '/users?id=u_keno', at: ago(28) },
        { kind: 'report', title: 'Listing reported', detail: 'Canon DSLR Camera', link: '/moderation?id=rp_a4', at: ago(60) },
      ],
    },
    analytics: {
      days: SEPT,
      kpis: { users: [124632, 18], views: [2800000, 26], engagement: [486000, 34], revenue: [24620, 41], streamViews: [1200000, 38] },
      userGrowth: through([19000, 27000, 37000, 36000, 43000, 45000, 42000, 58000, 60000, 68000, 60000, 66000, 78000, 76000, 80000, 88000]),
      content: {
        posts: through([62000, 86000, 90000, 98000, 118000, 108000, 122000, 120000, 138000, 152000, 134000, 146000, 142000, 152000, 178000]),
        images: through([30000, 52000, 56000, 62000, 86000, 70000, 80000, 76000, 92000, 110000, 90000, 104000, 98000, 112000, 124000]),
        videos: through([4000, 16000, 24000, 26000, 40000, 38000, 44000, 38000, 30000, 48000, 46000, 54000, 56000, 58000, 68000]),
        streams: through([3000, 12000, 18000, 20000, 36000, 34000, 42000, 36000, 28000, 46000, 44000, 52000, 54000, 56000, 66000]),
      },
      marketplace: [3100, 2300, 3900, 3600, 2800, 3300, 4100, 5000, 4200, 4100, 4000, 3300, 4200, 3900, 4100, 4200, 5200, 3700, 3700, 4300, 5700, 5100, 5000, 5400, 5300, 4200, 6500, 5900, 6800, 6100],
      itemsSold: 1820, sellers: 6521, itemsChange: 32, sellersChange: 24,
      streamViews: through([4000, 9000, 8000, 10000, 17000, 16000, 24000, 28000, 22000, 25000, 27000, 26000, 30000, 36000]),
      streamUnique: through([2000, 4000, 3500, 5000, 7000, 6500, 9000, 10000, 9500, 11000, 12000, 13000, 15000, 17000]),
      totalStreams: 486, uniqueViewers: 124000, streamsChange: 22, uniqueChange: 31,
      countries: [['Guyana', 42], ['USA', 18], ['UK', 12], ['Canada', 8], ['Other', 20]].map(([label, value]) => ({ label: label as string, value: value as number })),
      top: {
        posts: [
          ['Exploring Kaieteur Falls', 'Image • Sep 21, 2026', 'splash-falls', 12400, 1200, 'p_a1'],
          ['Sunset Over the Essequibo', 'Video • Sep 20, 2026', 'mission-sunrise', 8600, 954, 'p_a2'],
          ['Wildlife of Guyana', 'Live Stream • Sep 19, 2026', 'c-sea-turtle', 6200, 1100, 'p_a9'],
          ['Community Clean Up', 'Image • Sep 18, 2026', 'e-volunteer-planting', 4800, 620, 'p_a3'],
          ['Bird\'s Eye View', 'Image • Sep 16, 2026', 'band-river-valley', 4100, 512, 'p_a10'],
        ].map(([title, subtitle, image, a, b, id]) => ({ title: title as string, subtitle: subtitle as string, image: media(image as string), a: a as number, b: b as number, id: id as string })),
      },
      recent: [
        ['user', 'New User', 'Sarah Mitchell joined the platform', 'u_sarahm', at(9, 21, 10, 24)],
        ['order', 'Product Sold', 'Handcrafted Basket sold for $45', 'u_amaras', at(9, 21, 9, 15)],
        ['post', 'New Post', 'Posted a new photo in Travel & Nature', 'u_james', at(9, 21, 8, 42)],
        ['stream', 'Live Stream', 'Started a live stream', 'u_emily', at(9, 21, 7, 30)],
        ['community', 'New Community', 'Caribbean Nature Lovers created', 'u_daniel', at(9, 21, 6, 12)],
      ].map(([kind, type, detail, userId, when]) => ({ kind: kind!, type: type!, detail: detail!, userId: userId!, at: when! })),
      insights: [
        ['User engagement is up 34% this month', 'Your content is resonating with the community'],
        ['Marketplace revenue increased by 41%', 'More sellers are joining and sales are growing'],
        ['Live stream views are up 38%', 'Live content is driving higher audience activity'],
        ['Guyana remains your top audience (42%)', 'Strong local engagement and global interest'],
      ].map(([title, body]) => ({ title: title!, body: body! })),
    },
    monetization: {
      days: SEPT,
      kpis: { revenue: [24620, 38], creators: [1284, 22], tips: [3842, 46], subscriptions: [428, 31] },
      series: {
        subscriptions: through([1000, 1800, 2700, 2900, 3700, 3400, 4700, 5000, 6200, 6300, 6800, 7200, 7300, 8000, 8800]),
        tips: through([600, 1100, 1500, 1700, 2500, 2400, 2900, 3700, 4400, 4100, 4200, 4700, 4700, 5500, 6200]),
        marketplace: through([300, 600, 900, 1100, 1400, 1400, 1600, 1900, 2300, 2100, 2500, 2700, 2700, 3200, 3500]),
        streams: through([200, 300, 450, 500, 650, 600, 750, 850, 1000, 1000, 1100, 1200, 1200, 1350, 1450]),
      },
      breakdown: [['Subscriptions', 42], ['Tips & Gifts', 24], ['Marketplace', 20], ['Live Streams', 14]].map(([label, percent]) => ({ label: label as string, percent: percent as number })),
      creators: [
        ['NatureWithJames', 'Exploring Kaieteur', 'av-liam', 'Live Streams', 12400, 4280, 52],
        ['Wildlife Diaries', 'Nature & Wildlife', 'av-noah', 'Posts', 8200, 3120, 38],
        ['Guyana Uncovered', 'Travel & Culture', 'av-amara', 'Subscriptions', 6800, 2940, 34],
        ['Forest Stories', 'Environment', 'av-lucas', 'Marketplace', 5100, 2410, 28],
        ['Local Flavours', 'Food & Culture', 'av-isabella', 'Posts', 4900, 1980, 26],
      ].map(([name, topic, avatar, type, subscribers, revenue, growth]) => ({ name: name as string, topic: topic as string, avatar: media(avatar as string), type: type as string, subscribers: subscribers as number, revenue: revenue as number, growth: growth as number })),
      payouts: [
        ['NatureWithJames', 'av-liam', 1250, 20], ['Wildlife Diaries', 'av-noah', 980, 18], ['Guyana Uncovered', 'av-amara', 760, 15], ['Forest Stories', 'av-lucas', 540, 12], ['Local Flavours', 'av-isabella', 420, 10],
      ].map(([name, avatar, amount, day]) => ({ name: name as string, avatar: media(avatar as string), amount: amount as number, at: at(9, day as number), status: 'paid' })),
    },
  };
}

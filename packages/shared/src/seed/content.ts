import type { Article, Community, Destination, Experience, KEvent, PlatformStats } from '../types.ts';

const M = (n: string) => `/media/${n}.webp`;
const day = 864e5;

// ── Communities ──────────────────────────────────────────────────────────
type C = Omit<Community, 'id' | 'createdAt' | 'status' | 'privacy' | 'ownerId' | 'featured' | 'trending'> &
  Partial<Pick<Community, 'status' | 'privacy' | 'ownerId' | 'featured' | 'trending'>>;

const communities: C[] = [
  { slug: 'explore-guyana', name: 'Explore Guyana', tagline: 'Discover the heart of Guyana', description: 'Discover the hidden gems, share your experiences and connect with fellow explorers of Guyana: from Kaieteur Falls to the Rupununi savannahs.', category: 'Travel Destinations', image: M('splash-falls'), memberCount: 12400, postCount: 3200, featured: true, ownerId: 'u_kai_admin' },
  { slug: 'adventure-seekers', name: 'Adventure Seekers', tagline: 'For those who live for mountains', description: 'For those who live for mountains, trails and unforgettable experiences.', category: 'Hiking & Adventure', image: M('c-adventure-mountains'), memberCount: 12400, postCount: 1400, featured: true },
  { slug: 'nature-photographers', name: 'Nature Photographers', tagline: 'Capture. Share. Inspire.', description: 'Share your best shots, get tips and discover new locations.', category: 'Photography', image: M('c-nature-waterfall'), memberCount: 8700, postCount: 2100, featured: true },
  { slug: 'solo-travellers', name: 'Solo Travellers', tagline: 'Stories, tips and support', description: 'A supportive community for independent travellers.', category: 'Travel Destinations', image: M('c-solo-sunset'), memberCount: 15200, postCount: 2600, featured: true },
  { slug: 'sustainable-travel', name: 'Sustainable Travel', tagline: 'Travel responsibly', description: 'Travel responsibly and help protect our natural world.', category: 'Sustainable Travel', image: M('c-tropical-beach'), memberCount: 9100, postCount: 1250, featured: true },
  { slug: 'asia-explorers', name: 'Asia Explorers', tagline: 'Culture and hidden gems', description: 'Discover the beauty of Asia, its culture and hidden gems.', category: 'Travel Destinations', image: M('c-asia-pagoda'), memberCount: 6200, postCount: 880, trending: true },
  { slug: 'hiking-enthusiasts', name: 'Hiking Enthusiasts', tagline: 'Trails from around the world', description: 'Trails, tips and stories from around the world.', category: 'Hiking & Adventure', image: M('c-snowpeaks-lake'), memberCount: 4800, postCount: 720, trending: true },
  { slug: 'marine-life-lovers', name: 'Marine Life Lovers', tagline: 'For ocean lovers', description: 'For ocean lovers and underwater explorers.', category: 'Nature & Outdoors', image: M('c-sea-turtle'), memberCount: 3900, postCount: 540, trending: true },
  { slug: 'van-life-community', name: 'Van Life Community', tagline: 'Life on the road', description: 'Share routes, tips and van living experiences.', category: 'Digital Nomads', image: M('c-vanlife-sunset'), memberCount: 5600, postCount: 910, trending: true },
  { slug: 'travel-meetups', name: 'Travel Meetups', tagline: 'Meet up, wherever you are', description: 'Find and join local meetups, trips and events.', category: 'Events & Meetups', image: M('c-campfire-meetup'), memberCount: 7100, postCount: 1020, trending: true },
  { slug: 'wildlife-photography', name: 'Wildlife Photography', tagline: 'Capture. Share. Inspire.', description: 'Rainforest birds, jaguars on camera traps and patient mornings.', category: 'Photography', image: M('e-photo-workshop'), memberCount: 15600, postCount: 2400 },
  { slug: 'guyana-culture-heritage', name: 'Guyana Culture & Heritage', tagline: 'Our people, history and traditions', description: 'Celebrating our people, history and traditions.', category: 'Food & Culture', image: M('e-culture-dinner'), memberCount: 6300, postCount: 1800 },
  { slug: 'local-business-network', name: 'Local Business Network', tagline: 'Support local. Grow together.', description: 'Guides, lodges and makers supporting each other.', category: 'Local Communities', image: M('f-local-market'), memberCount: 4800, postCount: 980, privacy: 'private' },
  { slug: 'food-and-flavours', name: 'Food & Flavours', tagline: 'Local cuisine and recipes', description: 'Local cuisine, recipes and food culture from every corner of the map.', category: 'Food & Culture', image: M('e-food-market'), memberCount: 3600, postCount: 890 },
  { slug: 'environmental-action', name: 'Environmental Action', tagline: 'A greener tomorrow', description: 'Clean-ups, tree planting and conservation volunteering.', category: 'Sustainable Travel', image: M('f-seedling-hands'), memberCount: 2900, postCount: 640 },
  { slug: 'digital-nomads-caribbean', name: 'Digital Nomads Caribbean', tagline: 'Work from paradise', description: 'Co-working spots, visas and Wi-Fi with a view across the Caribbean.', category: 'Digital Nomads', image: M('e-bali-cliffs'), memberCount: 2100, postCount: 310 },
  { slug: 'rupununi-rangers', name: 'Rupununi Rangers', tagline: 'Savannah adventures', description: 'Request to join: community-led savannah trips in the Rupununi.', category: 'Local Communities', image: M('e-lake-mountains'), memberCount: 140, postCount: 12, status: 'pending' },
];

export function buildCommunities(now: Date): Community[] {
  return communities.map((c, i) => ({
    id: `c_${c.slug}`,
    privacy: 'public',
    status: 'active',
    ownerId: 'u_sophie',
    featured: false,
    trending: false,
    ...c,
    createdAt: new Date(now.getTime() - (i * 9 + 3) * day).toISOString(),
  }));
}

// ── Events & trips ───────────────────────────────────────────────────────
type E = Omit<KEvent, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'status' | 'online' | 'interestedCount' | 'featured' | 'tags'> & {
  inDays: number;
  length: number;
  hour?: number;
  status?: KEvent['status'];
  online?: boolean;
  featured?: boolean;
  tags?: string[];
};

const events: E[] = [
  { slug: 'kaieteur-falls-expedition', title: 'Kaieteur Falls Expedition', summary: 'A guided multi-day journey to the world\'s largest single-drop waterfall.', description: 'Fly over the rainforest canopy, hike the rim trail with local Patamona guides and watch the evening mist rise over the gorge. Includes eco-lodge stays, meals and park fees.', type: 'guided-trip', kind: 'trip', image: M('splash-falls'), inDays: 9, length: 4, location: { name: 'Kaieteur National Park', country: 'Guyana', region: 'Potaro-Siparuni' }, price: { amount: 299, currency: 'GBP' }, capacity: 16, goingCount: 15, organizerId: 'u_keno', communityId: 'c_explore-guyana', featured: true, badge: 'Featured', tags: ['waterfall', 'rainforest'] },
  { slug: 'rockies-adventure-trip', title: 'Rockies Adventure Trip', summary: 'Join a guided group trip to explore the breathtaking Canadian Rockies with fellow travellers.', description: 'Six days of alpine lakes, glacier viewpoints and campfire evenings in Banff National Park. Suitable for intermediate hikers.', type: 'guided-trip', kind: 'trip', image: M('e-rockies-lake'), inDays: 14, length: 6, location: { name: 'Banff', country: 'Canada', region: 'Alberta' }, price: { amount: 299, currency: 'GBP' }, capacity: 24, goingCount: 24, organizerId: 'u_liam', featured: true, badge: 'Featured', tags: ['mountains', 'lakes'] },
  { slug: 'bali-beach-clean-up', title: 'Bali Beach Clean-Up Event', summary: 'Make a positive impact while enjoying the beautiful beaches of Bali.', description: 'Three mornings of beach clean-ups with a local reef-protection NGO, followed by snorkelling and a community dinner.', type: 'volunteer', kind: 'event', image: M('e-bali-cliffs'), inDays: 30, length: 3, location: { name: 'Bali', country: 'Indonesia' }, price: { amount: 0, currency: 'GBP' }, capacity: 80, goingCount: 52, organizerId: 'u_daniel', communityId: 'c_sustainable-travel', featured: true, badge: 'Popular', tags: ['beach', 'volunteer'] },
  { slug: 'local-culture-experience-kyoto', title: 'Local Culture Experience', summary: 'Explore traditional Japanese culture, food and hidden gems with locals.', description: 'Tea ceremony, temple walks at dawn and a home-cooked dinner with a Kyoto family.', type: 'cultural', kind: 'trip', image: M('e-kyoto-temple'), inDays: 45, length: 5, location: { name: 'Kyoto', country: 'Japan' }, price: { amount: 199, currency: 'GBP' }, capacity: 14, goingCount: 12, organizerId: 'u_sophie', featured: true, badge: 'Cultural', tags: ['culture', 'food'] },
  { slug: 'iguazu-falls-expedition', title: 'Iguazu Falls Expedition', summary: 'Experience one of the world\'s most spectacular waterfalls in a guided trip.', description: 'Walk the Devil\'s Throat catwalks, take a boat under the falls and spot coatis and toucans along the jungle trails.', type: 'nature', kind: 'trip', image: M('e-iguazu-falls'), inDays: 52, length: 6, location: { name: 'Foz do Iguaçu', country: 'Brazil' }, price: { amount: 349, currency: 'GBP' }, capacity: 18, goingCount: 14, organizerId: 'u_lucas', featured: true, badge: 'Nature', tags: ['waterfall', 'wildlife'] },
  { slug: 'camping-hiking-meetup-lake-district', title: 'Camping & Hiking Meetup', summary: 'A weekend of hiking, camping and great company in the Lake District.', description: 'Two days on the fells with a wild-camp night by the tarn. Kit list provided; beginners welcome.', type: 'meetup', kind: 'event', image: M('e-camping-tents'), inDays: 60, length: 3, location: { name: 'Lake District', country: 'United Kingdom' }, price: { amount: 120, currency: 'GBP' }, capacity: 30, goingCount: 24, organizerId: 'u_olivia', featured: true, badge: 'Meetup', tags: ['camping', 'hiking'] },
  { slug: 'photography-workshop-queenstown', title: 'Photography Workshop', summary: 'Landscape photography from sunrise to blue hour.', description: 'A hands-on workshop with Noah Kim covering composition, filters and editing.', type: 'photography', kind: 'event', image: M('e-lake-mountains'), inDays: 4, length: 1, hour: 6, location: { name: 'Queenstown', country: 'New Zealand' }, price: { amount: 150, currency: 'GBP' }, capacity: 15, goingCount: 15, organizerId: 'u_noah', communityId: 'c_nature-photographers', tags: ['photography'] },
  { slug: 'hiking-meetup-denver', title: 'Hiking Meetup', summary: 'A friendly day hike in the foothills.', description: 'Moderate 12 km loop with a picnic stop. Carpooling from downtown.', type: 'meetup', kind: 'event', image: M('e-hiking-group'), inDays: 11, length: 1, hour: 8, location: { name: 'Denver', country: 'United States', region: 'Colorado' }, price: { amount: 90, currency: 'GBP' }, capacity: 40, goingCount: 32, organizerId: 'u_emily', communityId: 'c_hiking-enthusiasts', tags: ['hiking'] },
  { slug: 'local-food-tour-bangkok', title: 'Local Food Tour', summary: 'Night markets, street food and family recipes.', description: 'Six tastings across three neighbourhoods with a local food writer.', type: 'food', kind: 'event', image: M('e-food-market'), inDays: 18, length: 1, hour: 18, location: { name: 'Bangkok', country: 'Thailand' }, price: { amount: 75, currency: 'GBP' }, capacity: 20, goingCount: 28, organizerId: 'u_sophia', communityId: 'c_food-and-flavours', tags: ['food'] },
  { slug: 'volunteer-trip-costa-rica', title: 'Volunteer Trip', summary: 'Reforestation and turtle-nesting support.', description: 'One week supporting a cloud-forest reforestation project and nightly turtle patrols.', type: 'volunteer', kind: 'trip', image: M('e-volunteer-planting'), inDays: 27, length: 7, location: { name: 'Osa Peninsula', country: 'Costa Rica' }, price: { amount: 0, currency: 'GBP' }, capacity: 25, goingCount: 20, organizerId: 'u_priya', communityId: 'c_environmental-action', tags: ['volunteer', 'wildlife'] },
  { slug: 'mountain-hike-meetup-banff', title: 'Mountain Hike Meetup', summary: 'Meet fellow hikers on Sulphur Mountain.', description: 'Sunrise ascent and gondola descent, then breakfast in town.', type: 'meetup', kind: 'event', image: M('e-mountain-hikers'), inDays: 6, length: 1, hour: 7, location: { name: 'Banff', country: 'Canada' }, price: { amount: 0, currency: 'GBP' }, capacity: 150, goingCount: 124, organizerId: 'u_liam', communityId: 'c_adventure-seekers', tags: ['hiking'] },
  { slug: 'beach-clean-up-event-bali', title: 'Beach Clean-Up Event', summary: 'Join the monthly clean-up at Kuta Beach.', description: 'Gloves and bags provided. Followed by a sunset swim.', type: 'volunteer', kind: 'event', image: M('e-beach-cleanup'), inDays: 12, length: 1, hour: 7, location: { name: 'Bali', country: 'Indonesia' }, price: { amount: 0, currency: 'GBP' }, capacity: 120, goingCount: 86, organizerId: 'u_daniel', communityId: 'c_sustainable-travel', tags: ['beach'] },
  { slug: 'nature-photography-workshop', title: 'Nature Photography Workshop', summary: 'Wildlife and macro photography in the rainforest.', description: 'A two-day workshop at an eco-lodge with guided night walks.', type: 'photography', kind: 'event', image: M('e-photo-workshop'), inDays: 19, length: 2, location: { name: 'Queenstown', country: 'New Zealand' }, price: { amount: 180, currency: 'GBP' }, capacity: 20, goingCount: 72, organizerId: 'u_noah', communityId: 'c_wildlife-photography', tags: ['photography', 'wildlife'] },
  { slug: 'local-culture-dinner-kyoto', title: 'Local Culture Experience', summary: 'An evening of food and stories with locals.', description: 'Izakaya dinner hosted by our Kyoto community.', type: 'cultural', kind: 'event', image: M('e-culture-dinner'), inDays: 25, length: 1, hour: 19, location: { name: 'Kyoto', country: 'Japan' }, price: { amount: 45, currency: 'GBP' }, capacity: 120, goingCount: 98, organizerId: 'u_sophie', communityId: 'c_asia-explorers', tags: ['culture'] },
  { slug: 'hiking-to-emerald-lake', title: 'Hiking to Emerald Lake', summary: 'Join us for a guided hike to one of the most breathtaking lakes in the Rockies.', description: 'A 10 km round trip with lunch by the lake and a ranger talk.', type: 'guided-trip', kind: 'event', image: M('c-snowpeaks-lake'), inDays: 22, length: 1, hour: 8, location: { name: 'Banff', country: 'Canada' }, price: { amount: 60, currency: 'GBP' }, capacity: 50, goingCount: 42, organizerId: 'u_liam', communityId: 'c_hiking-enthusiasts', tags: ['hiking', 'lakes'] },
  { slug: 'rupununi-wildlife-safari', title: 'Rupununi Wildlife Safari', summary: 'Giant otters, jaguars and the savannah sky.', description: 'Ranch stays, river trips and community-run wildlife tracking in southern Guyana.', type: 'nature', kind: 'trip', image: M('e-lake-mountains'), inDays: 70, length: 5, location: { name: 'Rupununi', country: 'Guyana', region: 'Upper Takutu' }, price: { amount: 420, currency: 'GBP' }, capacity: 12, goingCount: 7, organizerId: 'u_amara', communityId: 'c_explore-guyana', tags: ['wildlife', 'savannah'] },
  { slug: 'sustainable-travel-talk', title: 'Sustainable Travel Talk', summary: 'How to travel lighter: a live online panel.', description: 'Panelists from three continents on carbon, community tourism and choosing better operators.', type: 'workshop', kind: 'event', image: M('f-seedling-hands'), inDays: 8, length: 1, hour: 18, location: { name: 'Online', country: 'Online' }, online: true, price: { amount: 0, currency: 'GBP' }, capacity: 500, goingCount: 112, organizerId: 'u_kai_admin', tags: ['sustainability', 'online'] },
  { slug: 'guyana-food-culture-expo', title: 'Guyana Food & Culture Expo', summary: 'Pepperpot, cassava bread and live music.', description: 'A celebration of Guyanese food, crafts and music with 60+ local vendors.', type: 'food', kind: 'event', image: M('f-local-market'), inDays: 35, length: 1, hour: 10, location: { name: 'Georgetown', country: 'Guyana' }, price: { amount: 10, currency: 'GBP' }, capacity: 3000, goingCount: 1500, organizerId: 'u_nadia', communityId: 'c_guyana-culture-heritage', tags: ['food', 'culture'] },
  { slug: 'rainforest-conservation-talk', title: 'Rainforest Conservation Talk', summary: 'Iwokrama scientists on protecting the canopy.', description: 'An evening talk with Q&A at the University of Guyana.', type: 'workshop', kind: 'event', image: M('b-jungle-waterfall'), inDays: 40, length: 1, hour: 15, location: { name: 'Georgetown', country: 'Guyana' }, price: { amount: 0, currency: 'GBP' }, capacity: 600, goingCount: 520, organizerId: 'u_kai_admin', tags: ['conservation'] },
  { slug: 'birdwatching-adventure-iwokrama', title: 'Birdwatching Adventure', summary: 'Harpy eagles and cock-of-the-rock in Iwokrama.', description: 'Dawn canopy walkway and river birding with resident guides.', type: 'nature', kind: 'trip', image: M('f-forest-group'), inDays: 48, length: 3, location: { name: 'Iwokrama Forest', country: 'Guyana' }, price: { amount: 260, currency: 'GBP' }, capacity: 10, goingCount: 6, organizerId: 'u_keno', status: 'pending', tags: ['birds'] },
  { slug: 'sunrise-kayak-essequibo', title: 'Sunrise Kayak on the Essequibo', summary: 'Paddle the mighty Essequibo at dawn.', description: 'Past event. Thanks to everyone who joined!', type: 'nature', kind: 'event', image: M('b-hikers-sunset'), inDays: -12, length: 1, hour: 6, location: { name: 'Bartica', country: 'Guyana' }, price: { amount: 35, currency: 'GBP' }, capacity: 20, goingCount: 18, organizerId: 'u_amara', status: 'completed', tags: ['kayak'] },
];

export function buildEvents(now: Date): KEvent[] {
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return events.map(({ inDays, length, hour = 9, ...e }, i) => {
    const start = new Date(base.getTime() + inDays * day + hour * 3.6e6);
    const end = new Date(start.getTime() + (length - 1) * day + 8 * 3.6e6);
    return {
      id: `e_${e.slug}`,
      online: false,
      featured: false,
      status: 'published',
      tags: [],
      interestedCount: Math.round(e.goingCount * 1.8),
      ...e,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      createdAt: new Date(now.getTime() - (20 + i) * day).toISOString(),
    } satisfies KEvent;
  });
}

// ── Destinations & experiences ───────────────────────────────────────────
export const destinations: Destination[] = [
  { id: 'd_kaieteur', slug: 'kaieteur-falls', name: 'Kaieteur Falls', country: 'Guyana', region: 'Potaro-Siparuni', image: M('welcome-falls'), rating: 4.9, reviews: 1200, description: 'A natural wonder like no other: 226 m single drop in the heart of the Guiana Shield rainforest.', tags: ['waterfall', 'rainforest'], trending: true },
  { id: 'd_iguazu', slug: 'iguazu-falls', name: 'Iguazu Falls', country: 'Brazil', region: 'Paraná', image: M('e-iguazu-falls'), rating: 4.8, reviews: 980, description: '275 cascades on the Argentina–Brazil border.', tags: ['waterfall'], trending: true },
  { id: 'd_banff', slug: 'banff', name: 'Banff', country: 'Canada', region: 'Alberta', image: M('e-rockies-lake'), rating: 4.8, reviews: 756, description: 'Turquoise lakes and the Canadian Rockies.', tags: ['mountains', 'lakes'], trending: true },
  { id: 'd_kyoto', slug: 'kyoto', name: 'Kyoto', country: 'Japan', region: 'Kansai', image: M('c-asia-pagoda'), rating: 4.7, reviews: 642, description: 'Temples, gardens and seasonal food culture.', tags: ['culture'], trending: true },
  { id: 'd_rupununi', slug: 'rupununi', name: 'Rupununi Savannah', country: 'Guyana', region: 'Upper Takutu', image: M('e-lake-mountains'), rating: 4.8, reviews: 210, description: 'Wetlands, ranches and wildlife of southern Guyana.', tags: ['wildlife'], trending: false },
  { id: 'd_iwokrama', slug: 'iwokrama', name: 'Iwokrama Forest', country: 'Guyana', region: 'Potaro-Siparuni', image: M('b-jungle-waterfall'), rating: 4.7, reviews: 189, description: 'A million acres of protected rainforest with a canopy walkway.', tags: ['rainforest', 'birds'], trending: false },
  { id: 'd_bali', slug: 'bali', name: 'Bali', country: 'Indonesia', region: 'Lesser Sunda', image: M('e-bali-cliffs'), rating: 4.6, reviews: 1500, description: 'Cliffs, reefs and rice terraces.', tags: ['beach'], trending: false },
  { id: 'd_queenstown', slug: 'queenstown', name: 'Queenstown', country: 'New Zealand', region: 'Otago', image: M('c-snowpeaks-lake'), rating: 4.8, reviews: 830, description: 'Adventure capital beneath the Remarkables.', tags: ['mountains'], trending: false },
];

export const experiences: Experience[] = [
  { id: 'x_kayak', slug: 'kayaking-adventures', title: 'Kayaking Adventures', destinationId: 'd_rupununi', image: M('b-hikers-sunset'), interested: 1200, rating: 4.7, tags: ['Adventure'], description: 'Paddle quiet rivers at sunrise.' },
  { id: 'x_trek', slug: 'rainforest-trekking', title: 'Rainforest Trekking', destinationId: 'd_iwokrama', image: M('f-forest-group'), interested: 980, rating: 4.8, tags: ['Nature'], description: 'Guided jungle trails and canopy walks.' },
  { id: 'x_wildlife', slug: 'wildlife-exploration', title: 'Wildlife Exploration', destinationId: 'd_rupununi', image: M('e-photo-workshop'), interested: 1500, rating: 4.9, tags: ['Wildlife'], description: 'Giant otters, caiman and jaguars.' },
  { id: 'x_wellness', slug: 'wellness-retreats', title: 'Wellness Retreats', destinationId: 'd_bali', image: M('c-solo-sunset'), interested: 880, rating: 4.6, tags: ['Wellness'], description: 'Yoga and mindful mornings.' },
  { id: 'x_flight', slug: 'kaieteur-scenic-flight', title: 'Kaieteur Scenic Flight', destinationId: 'd_kaieteur', image: M('splash-falls'), interested: 2100, rating: 4.9, tags: ['Adventure'], description: 'Fly over the falls from Georgetown.' },
  { id: 'x_ecolodge', slug: 'eco-lodge-stay', title: 'Eco Lodge Stay', destinationId: 'd_kaieteur', image: M('b-mountain-village'), interested: 640, rating: 4.8, tags: ['Sustainability'], description: 'Solar-powered lodges run by local communities.' },
];

// ── Blog ─────────────────────────────────────────────────────────────────
type A = Omit<Article, 'id' | 'publishedAt' | 'body' | 'author'> & { daysAgo: number; author: keyof typeof AUTHORS; body?: string };
const AUTHORS = {
  alex: { name: 'Alex Morgan', avatar: '/media/av-liam.webp' },
  sarah: { name: 'Sarah Khan', avatar: '/media/av-isabella.webp' },
  james: { name: 'James Carter', avatar: '/media/av-lucas.webp' },
  priya: { name: 'Priya Desai', avatar: '/media/av-amara.webp' },
  daniel: { name: 'Daniel Scott', avatar: '/media/av-noah.webp' },
  maria: { name: 'Maria Lopez', avatar: '/media/av-sophie.webp' },
};

const lorem = (topic: string) => `
${topic} is one of the reasons the Kaieteur community exists. In this piece we share what members have learned on the ground, and what you can do to travel with more purpose.

## Why it matters

Every trip leaves a footprint. When we choose local guides, community-run lodges and low-impact routes, more of what we spend stays with the people who protect these places.

- Travel slower and stay longer in one region.
- Book with operators who employ local guides.
- Leave every trail a little better than you found it.

## Tips from the community

Members recommend planning around the seasons, packing light and asking locals what *they* love about their home. Some of the best moments happen when the plan changes.

## Before you go

Check entry requirements, carry a reusable bottle and download offline maps. Most importantly, be curious and kind.
`.trim();

const articles: A[] = [
  { slug: '10-breathtaking-destinations-2027', title: '10 Breathtaking Destinations You Must Visit Next Year', excerpt: 'From hidden waterfalls to mountain escapes, explore our top picks for unforgettable adventures this year.', category: 'Destinations', image: M('b-hiker-lake'), author: 'alex', daysAgo: 2, readMinutes: 8, featured: true, views: 18400 },
  { slug: 'how-travel-can-help-protect-nature', title: 'How Travel Can Help Protect Our Natural World', excerpt: 'Learn how responsible travel supports local communities and helps preserve nature.', category: 'Sustainability', image: M('b-jungle-waterfall'), author: 'sarah', daysAgo: 4, readMinutes: 6, featured: false, views: 9100 },
  { slug: 'essential-packing-tips-adventure-travel', title: 'Essential Packing Tips for Adventure Travel', excerpt: 'Stay prepared and travel smarter with these essential packing tips from experienced travellers.', category: 'Travel Tips', image: M('b-van-sunset'), author: 'james', daysAgo: 8, readMinutes: 5, featured: false, views: 7600 },
  { slug: 'meet-the-ocean-guardians', title: 'Meet the Ocean Guardians', excerpt: 'How a global community of travellers is helping to protect marine life and support coastal communities.', category: 'Community', image: M('b-turtle-reef'), author: 'priya', daysAgo: 15, readMinutes: 7, featured: false, views: 6800 },
  { slug: 'top-travel-meetups-events', title: 'Top Travel Meetups & Events to Join', excerpt: 'From hiking meetups to cultural festivals, here are the best travel events happening worldwide.', category: 'Events', image: M('b-hikers-sunset'), author: 'daniel', daysAgo: 21, readMinutes: 4, featured: false, views: 5400 },
  { slug: 'local-communities-future-of-travel', title: 'How Local Communities Are Shaping the Future of Travel', excerpt: 'Real stories from inspiring communities making a difference through tourism.', category: 'Community', image: M('b-mountain-village'), author: 'maria', daysAgo: 25, readMinutes: 6, featured: false, views: 4900 },
  { slug: 'best-hidden-waterfalls', title: 'Best Hidden Waterfalls Around the World', excerpt: 'Kaieteur, Iguazu and eight lesser-known cascades worth the trek.', category: 'Destinations', image: M('welcome-falls'), author: 'alex', daysAgo: 33, readMinutes: 7, featured: false, views: 21000 },
  { slug: 'sustainable-travel-tips', title: 'Sustainable Travel Tips for the Year Ahead', excerpt: 'Small swaps that make a big difference on the road.', category: 'Sustainability', image: M('f-seedling-hands'), author: 'sarah', daysAgo: 40, readMinutes: 5, featured: false, views: 15800 },
  { slug: 'how-to-meet-like-minded-travellers', title: 'How to Meet Like-Minded Travellers', excerpt: 'Communities, meetups and the art of saying yes.', category: 'Community', image: M('c-campfire-meetup'), author: 'maria', daysAgo: 46, readMinutes: 4, featured: false, views: 14200 },
  { slug: 'top-photography-spots-nature-lovers', title: 'Top Photography Spots for Nature Lovers', excerpt: 'Golden-hour locations recommended by our photographers.', category: 'Photography', image: M('c-sea-turtle'), author: 'daniel', daysAgo: 52, readMinutes: 6, featured: false, views: 12900 },
  { slug: 'photographing-wildlife-ethically', title: 'Photographing Wildlife Ethically', excerpt: 'Distance, patience and why the best shot is not worth stress to an animal.', category: 'Photography', image: M('e-photo-workshop'), author: 'priya', daysAgo: 60, readMinutes: 5, featured: false, views: 3300 },
  { slug: 'a-first-timers-guide-to-guyana', title: 'A First-Timer\'s Guide to Guyana', excerpt: 'Getting around, when to go and what to eat in South America\'s only English-speaking country.', category: 'Travel Tips', image: M('hero-about'), author: 'james', daysAgo: 66, readMinutes: 9, featured: false, views: 8800 },
  { slug: 'festival-season-calendar', title: 'Your Festival Season Calendar', excerpt: 'Mashramani, Diwali, Phagwah and more: plan around the celebrations.', category: 'Events', image: M('e-culture-dinner'), author: 'maria', daysAgo: 72, readMinutes: 4, featured: false, views: 2700 },
  { slug: 'leave-no-trace-explained', title: 'Leave No Trace, Explained', excerpt: 'The seven principles every hiker should know.', category: 'Sustainability', image: M('e-camping-tents'), author: 'sarah', daysAgo: 80, readMinutes: 5, featured: false, views: 2500 },
];

export function buildArticles(now: Date): Article[] {
  return articles.map(({ daysAgo, author, body, ...a }, i) => ({
    id: `a_${i + 1}`,
    ...a,
    author: AUTHORS[author],
    publishedAt: new Date(now.getTime() - daysAgo * day).toISOString(),
    body: body ?? lorem(a.title),
  }));
}

export const PLATFORM_STATS: PlatformStats = {
  members: 50000,
  countries: 180,
  moments: 1000000,
  destinations: 1000,
  communities: 1000,
  appRating: 4.8,
};

export const FAQS = [
  { q: 'How quickly will I get a response?', a: 'We usually respond within 24 hours during business days.' },
  { q: 'Can I suggest a new destination or event?', a: 'Yes! We\'d love to hear your ideas and suggestions. Use the contact form and choose "Suggest a destination or event".' },
  { q: 'Do you offer partnerships?', a: 'Absolutely. We\'re always open to collaborations with like-minded brands and organisations.' },
  { q: 'Is Kaieteur free to use?', a: 'Yes. Joining, posting and joining communities is free. Some trips and events are paid by their organisers.' },
  { q: 'How do I create my own trip or event?', a: 'Download the app, open Events and tap "Create Event". New events are reviewed by our team before they go live.' },
  { q: 'How do you keep the community safe?', a: 'Members can report content in one tap and our moderation team reviews every report against the Community Guidelines.' },
];

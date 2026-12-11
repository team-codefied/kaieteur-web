import type {
  Comment, Follow, Like, Membership, Message, Notification, Post, Rsvp, SavedItem, Story, Thread, Trip, UserSettings,
} from '../types.ts';

const M = (n: string) => `/media/${n}.webp`;
const H = 3.6e6;

export const DEFAULT_SETTINGS: UserSettings = {
  language: 'English (UK)',
  currency: 'GBP',
  appearance: 'light',
  notifications: { likes: true, comments: true, follows: true, messages: true, events: true, email: false },
  privateAccount: false,
  showLocation: true,
};

/** The persona the mobile mockups are drawn for. Demo sign-in: daniel@kaieteur.demo */
export const DEMO_MEMBER_ID = 'u_dcarter';
const ME = DEMO_MEMBER_ID;

type P = [id: string, author: string, hoursAgo: number, text: string, media: string[], location: string, likes: number, comments: number, tags?: string[]];

const POSTS: P[] = [
  ['p_1', 'u_liam', 2, 'Chasing waterfalls and finding peace in the wild.\nSome places just remind you how beautiful our planet is. 🌍💚', [M('splash-falls'), M('welcome-falls'), M('b-jungle-waterfall'), M('c-nature-waterfall'), M('story-rainforest-river')], 'Kaieteur Falls, Guyana', 248, 32, ['Nature', 'Travel']],
  ['p_2', 'u_sophie', 5, 'Sunrise views hit different when you\'re surrounded by nature.\nGrateful for mornings like these. ☀️', [M('mission-sunrise'), M('c-snowpeaks-lake'), M('hero-about')], 'Machu Picchu, Peru', 412, 41, ['Travel', 'Photography']],
  ['p_3', 'u_noah', 8, 'Patience pays off. Three mornings in the hide for this shot of a sea turtle surfacing. 🐢📷', [M('c-sea-turtle'), M('b-turtle-reef')], 'Tobago Cays', 639, 58, ['Wildlife', 'Photography']],
  ['p_4', 'u_amara', 12, 'Market day in Lethem. The colours, the people, the food: this is why I travel.', [M('e-food-market'), M('f-local-market')], 'Lethem, Guyana', 187, 19, ['Culture', 'Food']],
  ['p_5', 'u_kai_admin', 20, 'New guide: 10 breathtaking destinations to visit next year. From hidden waterfalls to mountain escapes, here are our picks. Read it on the Kaieteur blog.', [M('hero-blog')], 'Kaieteur HQ', 1290, 87, ['Travel']],
  ['p_6', 'u_lucas', 26, 'Trail magic in the Alps. Every switchback was worth it.', [M('c-adventure-mountains'), M('e-mountain-hikers')], 'Chamonix, France', 284, 22, ['Adventure', 'Hiking']],
  ['p_7', 'u_isabella', 30, 'Nature heals. Took the long way home today. 🌿', [M('b-hiker-lake')], 'Maracas Bay, Trinidad', 175, 11, ['Wellness', 'Nature']],
  ['p_8', 'u_emily', 40, 'Van life sunset number 47. Still not tired of it.', [M('b-van-sunset'), M('c-vanlife-sunset')], 'Moab, United States', 321, 27, ['Lifestyle', 'Travel']],
  ['p_9', 'u_daniel', 52, 'Beach clean-up done ✅ 43 bags collected by 60 volunteers. Thank you all!', [M('e-beach-cleanup'), M('e-volunteer-planting')], 'Bondi, Australia', 512, 46, ['Sustainability', 'Social Impact']],
  ['p_10', 'u_keno', 70, 'Guiding a group to the rim this morning. The mist was unreal. Book with Explore Guyana if you want to see it yourself.', [M('welcome-falls')], 'Kaieteur National Park', 403, 38, ['Nature', 'Adventure']],
  ['p_11', 'u_priya', 90, 'Reef survey day. Healthy corals, happy fish, hopeful scientists.', [M('b-turtle-reef')], 'Andaman Islands, India', 219, 14, ['Wildlife', 'Sustainability']],
  ['p_12', 'u_sophie', 110, 'Kyoto at dawn, before the crowds. Worth the 4:30am alarm.', [M('e-kyoto-temple'), M('c-asia-pagoda')], 'Kyoto, Japan', 356, 30, ['Culture', 'Travel']],
  // Daniel's own posts (profile grid)
  ['p_d1', ME, 30, 'Chasing waterfalls and finding peace in the wild.\nSome places just remind you how beautiful our planet is. 🌍💚', [M('splash-falls')], 'Kaieteur Falls, Guyana', 248, 32, ['Nature']],
  ['p_d2', ME, 75, 'Terraces in the clouds.', [M('c-snowpeaks-lake')], 'Cusco, Peru', 321, 12, ['Travel']],
  ['p_d3', ME, 120, 'Turquoise everything.', [M('e-rockies-lake')], 'Banff, Canada', 492, 21, ['Nature']],
  ['p_d4', ME, 200, 'Into the green.', [M('f-hiker-valley')], 'Rupununi, Guyana', 175, 9, ['Adventure']],
  ['p_d5', ME, 260, 'Toucan says hi. 🐦', [M('e-photo-workshop')], 'Iwokrama, Guyana', 639, 44, ['Wildlife', 'Photography']],
  ['p_d6', ME, 320, 'Above the sea of clouds.', [M('c-adventure-mountains')], 'Madeira, Portugal', 284, 17, ['Adventure']],
  ['p_d7', ME, 400, 'River roads.', [M('story-rainforest-river')], 'Essequibo River, Guyana', 412, 25, ['Nature']],
  ['p_d8', ME, 480, 'Sunset over the islands.', [M('c-tropical-beach')], 'Bocas del Toro, Panama', 297, 13, ['Travel']],
  ['p_d9', ME, 560, 'The walkway home.', [M('b-jungle-waterfall')], 'Mabaruma, Guyana', 521, 29, ['Nature']],
];

const COMMENTS: [post: string, author: string, text: string, hoursAgo: number][] = [
  ['p_1', 'u_sophie', 'Amazing shot! 😍', 1.5],
  ['p_1', 'u_amara', 'This place is on my list! 🙌', 1.2],
  ['p_1', 'u_noah', 'The light here is unreal. What lens?', 1],
  ['p_2', 'u_liam', 'Worth the early start every time.', 4],
  ['p_2', 'u_isabella', 'Adding this to my bucket list!', 3],
  ['p_3', 'u_priya', 'Beautiful and respectful distance too. 👏', 7],
  ['p_4', 'u_keno', 'Best pepperpot in the region is two stalls down!', 10],
  ['p_d1', 'u_sophie', 'Absolutely stunning! Where is this?', 0.2],
  ['p_d1', 'u_liam', 'Kaieteur never disappoints.', 20],
];

const FOLLOWS: [string, string][] = [
  [ME, 'u_liam'], [ME, 'u_kai_admin'], [ME, 'u_sophie'], [ME, 'u_noah'], [ME, 'u_keno'], [ME, 'u_amara'], [ME, 'u_isabella'], [ME, 'u_lucas'],
  ['u_sophie', ME], ['u_liam', ME], ['u_amara', ME], ['u_noah', ME], ['u_isabella', ME],
  ['u_sophie', 'u_liam'], ['u_liam', 'u_sophie'], ['u_noah', 'u_sophie'], ['u_amara', 'u_keno'],
];

const STORIES: [author: string, media: string, hoursAgo: number][] = [
  ['u_sophie', M('mission-sunrise'), 3], ['u_sophie', M('c-solo-sunset'), 2],
  ['u_liam', M('c-snowpeaks-lake'), 5], ['u_amara', M('e-culture-dinner'), 6],
  ['u_noah', M('c-sea-turtle'), 8], ['u_kai_admin', M('welcome-falls'), 1], ['u_keno', M('story-rainforest-river'), 9],
];

type T = { id: string; with: string[]; title?: string; msgs: [from: string, text: string, hoursAgo: number, read?: boolean][] };
const THREADS: T[] = [
  { id: 't_sophie', with: ['u_sophie'], msgs: [[ME, 'Just got back from Kaieteur!', 30, true], ['u_sophie', 'That waterfall looked incredible! 😍', 1.6], ['u_sophie', 'Are you planning to visit again soon?', 1.5]] },
  { id: 't_liam', with: ['u_liam'], msgs: [[ME, 'Sent you the album link.', 26, true], ['u_liam', 'Thanks for sharing those photos!\nLet\'s plan a trip together sometime.', 22]] },
  { id: 't_amara', with: ['u_amara'], msgs: [['u_amara', 'The views are unreal 😍', 25, true], ['u_amara', 'Do you have a guide recommendation?', 24, true]] },
  { id: 't_sa', with: ['u_james', 'u_maria', 'u_keno', 'u_sophie'], title: 'South America Explorers', msgs: [['u_maria', 'Who\'s in for Iguazu in spring?', 80, true], [ME, 'Count me in!', 79, true], ['u_keno', 'I can help with Guyana logistics.', 60], ['u_maria', 'Flights look cheap in April.', 58], ['u_sophie', 'I\'ll make a shared doc.', 57], ['u_maria', 'Perfect 🙌', 56], ['u_james', 'Absolutely! I\'ll share the full itinerary tomorrow.', 55]] },
  { id: 't_noah', with: ['u_noah'], msgs: [['u_noah', 'These are stunning shots! What gear do you use?', 70, true], [ME, 'Mostly a mirrorless and a 24-70. Nothing fancy!', 69, true]] },
  { id: 't_isabella', with: ['u_isabella'], msgs: [[ME, 'Same here! The whole experience was life changing.', 100, true]] },
  { id: 't_lucas', with: ['u_lucas'], msgs: [[ME, 'Let me know when you\'re up for the next hike.', 110, true]] },
  { id: 't_kai', with: ['u_kai_admin'], title: 'Kaieteur Updates', msgs: [['u_kai_admin', 'Welcome to Kaieteur, Daniel! 🌿', 300, true], ['u_kai_admin', 'New travel guide available now! 🌿 Check out the latest destinations.', 130]] },
  { id: 't_priya', with: ['u_priya'], msgs: [['u_priya', 'Hi Daniel! Loved your reef post. Would you join our clean-up in March?', 15]] },
];

type N = [type: Notification['type'], actor: string | undefined, title: string, body: string, hoursAgo: number, image?: string, link?: string, read?: boolean];
const NOTIFS: N[] = [
  ['follow', 'u_sophie', 'Sophie Carter', 'started following you.', 0.04, undefined, '/u/sophie.travels'],
  ['like', 'u_liam', 'Liam Torres', 'liked your photo.', 0.09, M('splash-falls'), '/post/p_d1'],
  ['comment', 'u_amara', 'Amara Johnson', 'commented: "Absolutely stunning! Where is this?"', 0.2, M('mission-sunrise'), '/post/p_d1'],
  ['community', undefined, 'Travel Explorers', 'invited you to join their community.', 0.3, M('band-group-four'), '/communities/travel-meetups'],
  ['tip', undefined, 'Your post is trending!', 'Your photo is getting a lot of attention.', 1, M('welcome-falls'), '/post/p_d1', true],
  ['mention', 'u_noah', 'Noah Kim', 'mentioned you in a comment.', 2, M('story-rainforest-river'), '/post/p_3', true],
  ['event', undefined, 'Upcoming Event', 'Kaieteur Falls Expedition starts soon. Don\'t miss it!', 3, undefined, '/events/kaieteur-falls-expedition', true],
  ['system', 'u_kai_admin', 'New content from Kaieteur', 'Explore new places, stories and guides.', 5, M('c-adventure-mountains'), '/explore', true],
  ['tip', undefined, 'Sustainability Matters', 'Check out our latest article on responsible travel.', 24, M('f-seedling-hands'), '/explore', true],
];

export function buildSocial(now: Date) {
  const t = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * H).toISOString();

  const posts: Post[] = POSTS.map(([id, authorId, h, text, media, location, likes, comments, tags = []]) => ({
    id, authorId, text, media, type: 'image', location, tags, taggedUserIds: [], audience: 'public', status: 'published',
    likes, comments, shares: Math.round(likes / 20), views: likes * 9, createdAt: t(h),
  }));

  const comments: Comment[] = COMMENTS.map(([postId, authorId, text, h], i) => ({ id: `cm_${i + 1}`, postId, authorId, text, createdAt: t(h) }));

  const likes: Like[] = ['p_1', 'p_3', 'p_5', 'p_9'].map((postId, i) => ({ id: `lk_${i + 1}`, postId, userId: ME, createdAt: t(i + 1) }));

  const follows: Follow[] = FOLLOWS.map(([a, b], i) => ({ id: `f_${i + 1}`, followerId: a, followingId: b, createdAt: t(500 - i) }));

  const stories: Story[] = STORIES.map(([authorId, media, h], i) => ({
    id: `s_${i + 1}`, authorId, media, createdAt: t(h), expiresAt: new Date(now.getTime() + (24 - h) * H).toISOString(),
  }));

  const threads: Thread[] = [];
  const messages: Message[] = [];
  for (const th of THREADS) {
    const members = [ME, ...th.with];
    th.msgs.forEach(([from, text, h, read], i) => {
      messages.push({
        id: `${th.id}_m${i + 1}`, threadId: th.id, senderId: from, text, createdAt: t(h),
        readBy: from === ME || read ? members : members.filter((m) => m !== ME),
      });
    });
    threads.push({ id: th.id, title: th.title, isGroup: th.with.length > 1, memberIds: members, lastMessageAt: t(th.msgs[th.msgs.length - 1][2]) });
  }

  const notifications: Notification[] = NOTIFS.map(([type, actorId, title, body, h, image, link, read], i) => ({
    id: `n_${i + 1}`, userId: ME, type, actorId, title, body, image, link, read: !!read, archived: false, createdAt: t(h),
  }));

  const memberships: Membership[] = ['c_explore-guyana', 'c_solo-travellers', 'c_nature-photographers'].map((communityId, i) => ({
    id: `mb_${i + 1}`, userId: ME, communityId, role: 'member', joinedAt: t(900 - i * 100),
  }));

  const rsvps: Rsvp[] = [
    { id: 'r_1', eventId: 'e_kaieteur-falls-expedition', userId: ME, status: 'going', createdAt: t(48) },
    { id: 'r_2', eventId: 'e_hiking-to-emerald-lake', userId: ME, status: 'interested', createdAt: t(40) },
    { id: 'r_3', eventId: 'e_sunrise-kayak-essequibo', userId: ME, status: 'going', createdAt: t(600) },
  ];

  const saved: SavedItem[] = [
    { id: 'sv_1', userId: ME, kind: 'destination', targetId: 'd_kaieteur', createdAt: t(70) },
    { id: 'sv_2', userId: ME, kind: 'post', targetId: 'p_3', createdAt: t(6) },
    { id: 'sv_3', userId: ME, kind: 'experience', targetId: 'x_wildlife', createdAt: t(90) },
  ];

  const start = new Date(now.getTime() + 30 * 24 * H);
  const trips: Trip[] = [{
    id: 'tr_1', userId: ME, title: '4 days in Kaieteur Falls', destination: 'Kaieteur Falls, Guyana',
    startDate: start.toISOString().slice(0, 10), endDate: new Date(start.getTime() + 3 * 24 * H).toISOString().slice(0, 10),
    travellers: 2, interests: ['Nature', 'Hiking', 'Photography'], saved: true, createdAt: t(72),
    days: [
      { day: 1, title: 'Arrival in Georgetown', description: 'Settle in and explore the city.', image: M('band-river-valley') },
      { day: 2, title: 'Flight to Kaieteur Falls', description: 'Scenic flight and waterfall tour.', image: M('splash-falls') },
      { day: 3, title: 'Jungle Trek', description: 'Explore trails and wildlife.', image: M('f-hiker-valley') },
      { day: 4, title: 'Cultural Experience', description: 'Meet local communities.', image: M('e-culture-dinner') },
    ],
  }];

  return { posts, comments, likes, follows, stories, threads, messages, notifications, memberships, rsvps, saved, trips };
}

import type { Role, User, UserStatus } from '../types.ts';

const AV = ['sophie', 'liam', 'amara', 'noah', 'isabella', 'lucas'].map((n) => `/media/av-${n}.webp`);

interface P {
  id: string;
  name: string;
  username: string;
  location: string;
  country: string;
  bio: string;
  interests: string[];
  role?: Role;
  status?: UserStatus;
  verified?: boolean;
  avatar?: number;
  followers?: number;
}

const people: P[] = [
  { id: 'u_dcarter', name: 'Daniel Carter', username: 'daniel.explores', location: 'London, United Kingdom', country: 'United Kingdom', bio: 'Explorer at heart. Capturing places, people and stories that make life extraordinary. 🌍✨', interests: ['Travel', 'Photography', 'Nature', 'Hiking', 'Adventure'], avatar: 1, followers: 1200 },
  { id: 'u_derrick', name: 'Derrick Morris', username: 'derrick', location: 'Georgetown, Guyana', country: 'Guyana', bio: 'Founder of Kaieteur El Dorado.', interests: ['Nature', 'Sustainability'], role: 'owner', verified: true, avatar: 1, followers: 5200 },
  { id: 'u_kai_admin', name: 'Kaieteur Team', username: 'kaieteur', location: 'Georgetown, Guyana', country: 'Guyana', bio: 'Official Kaieteur account. Nature inspires a brighter tomorrow.', interests: ['Travel', 'Nature'], role: 'admin', verified: true, avatar: 3, followers: 48200 },
  { id: 'u_olivia', name: 'Olivia Bennett', username: 'oliviab', location: 'London, United Kingdom', country: 'United Kingdom', bio: 'Community moderator. Coffee, mountains and kind words.', interests: ['Hiking', 'Community'], role: 'moderator', verified: true, avatar: 4 },
  { id: 'u_sophie', name: 'Sophie Carter', username: 'sophie.travels', location: 'Bristol, United Kingdom', country: 'United Kingdom', bio: 'Exploring more, worrying less 🌿', interests: ['Travel', 'Nature', 'Photography'], role: 'creator', verified: true, avatar: 0, followers: 12400 },
  { id: 'u_liam', name: 'Liam Torres', username: 'liam.explores', location: 'Vancouver, Canada', country: 'Canada', bio: 'Mountains • People • Purpose', interests: ['Adventure', 'Hiking'], role: 'creator', verified: true, avatar: 1, followers: 9800 },
  { id: 'u_amara', name: 'Amara Johnson', username: 'amara.journeys', location: 'Lethem, Guyana', country: 'Guyana', bio: 'Different places, brighter perspectives', interests: ['Culture', 'Wellness'], verified: false, avatar: 2, followers: 3100 },
  { id: 'u_noah', name: 'Noah Kim', username: 'noah.captures', location: 'Auckland, New Zealand', country: 'New Zealand', bio: 'Telling stories through a lens 📷', interests: ['Photography', 'Wildlife'], role: 'creator', verified: true, avatar: 3, followers: 15600 },
  { id: 'u_isabella', name: 'Isabella Reed', username: 'isabella.roams', location: 'Port of Spain, Trinidad', country: 'Trinidad and Tobago', bio: 'Nature heals 🌿', interests: ['Wellness', 'Nature'], verified: false, avatar: 4, followers: 2200 },
  { id: 'u_lucas', name: 'Lucas Moreau', username: 'lucas.outdoors', location: 'Lyon, France', country: 'France', bio: 'Trails • Wildlife • A Better Tomorrow', interests: ['Hiking', 'Wildlife'], role: 'creator', verified: true, avatar: 5, followers: 7400 },
  { id: 'u_james', name: 'James Carter', username: 'jcarter', location: 'Toronto, Canada', country: 'Canada', bio: 'Travel with James — live from the rainforest.', interests: ['Travel', 'Adventure'], role: 'creator', avatar: 1, followers: 6800 },
  { id: 'u_emily', name: 'Emily Rogers', username: 'emilyr', location: 'Denver, United States', country: 'United States', bio: 'Sunsets and sustainable stays.', interests: ['Photography', 'Sustainability'], role: 'creator', avatar: 0, followers: 5100 },
  { id: 'u_daniel', name: 'Daniel Brooks', username: 'dbrooks', location: 'Sydney, Australia', country: 'Australia', bio: 'Beach clean-ups and big skies.', interests: ['Sustainability', 'Community'], avatar: 3 },
  { id: 'u_ava', name: 'Ava Thompson', username: 'avathompson', location: 'Seattle, United States', country: 'United States', bio: 'Q&As, campfires and good company.', interests: ['Community', 'Events'], avatar: 4 },
  { id: 'u_sophia', name: 'Sophia Martinez', username: 'sophiam', location: 'Madrid, Spain', country: 'Spain', bio: 'Hidden gems hunter.', interests: ['Travel', 'Food'], status: 'pending', avatar: 2 },
  { id: 'u_benjamin', name: 'Benjamin Lee', username: 'benl', location: 'Singapore', country: 'Singapore', bio: 'Conservation matters.', interests: ['Sustainability'], status: 'banned', avatar: 5 },
  { id: 'u_ethan', name: 'Liam Wilson', username: 'liamw', location: 'Wellington, New Zealand', country: 'New Zealand', bio: 'Hiker, kayaker, map nerd.', interests: ['Adventure'], status: 'inactive', avatar: 1 },
  { id: 'u_priya', name: 'Priya Desai', username: 'priya.d', location: 'Mumbai, India', country: 'India', bio: 'Ocean guardian 🐢', interests: ['Wildlife', 'Sustainability'], avatar: 4 },
  { id: 'u_alex', name: 'Alex Morgan', username: 'alexmorgan', location: 'Edinburgh, United Kingdom', country: 'United Kingdom', bio: 'Destination writer at Kaieteur.', interests: ['Travel'], role: 'creator', avatar: 3 },
  { id: 'u_sarah_k', name: 'Sarah Khan', username: 'sarahk', location: 'Manchester, United Kingdom', country: 'United Kingdom', bio: 'Responsible travel writer.', interests: ['Sustainability'], avatar: 0 },
  { id: 'u_maria', name: 'Maria Lopez', username: 'marialopez', location: 'Bogotá, Colombia', country: 'Colombia', bio: 'Community stories from Latin America.', interests: ['Culture', 'Community'], avatar: 2 },
  { id: 'u_keno', name: 'Keno Williams', username: 'kenow', location: 'Potaro-Siparuni, Guyana', country: 'Guyana', bio: 'Local guide at Kaieteur National Park.', interests: ['Nature', 'Adventure'], avatar: 5 },
  { id: 'u_nadia', name: 'Nadia Clarke', username: 'nadiac', location: 'Georgetown, Guyana', country: 'Guyana', bio: 'Painter. "Our Forest" series.', interests: ['Culture'], avatar: 4 },
];

export function buildUsers(now: Date): User[] {
  return people.map((p, i) => {
    const joined = new Date(now.getTime() - (400 - i * 15) * 864e5).toISOString();
    const active = new Date(now.getTime() - (i % 7) * 3.6e6).toISOString();
    return {
      id: p.id,
      name: p.name,
      username: p.username,
      email: `${p.username.replace(/\./g, '')}@example.com`,
      avatar: AV[p.avatar ?? i % AV.length],
      cover: p.id === 'u_dcarter' ? '/media/story-rainforest-river.webp' : '/media/hero-communities.webp',
      bio: p.bio,
      location: p.location,
      country: p.country,
      language: 'English',
      role: p.role ?? 'member',
      status: p.status ?? 'active',
      verified: p.verified ?? false,
      interests: p.interests,
      followers: p.followers ?? 120 + i * 37,
      following: 80 + i * 11,
      postsCount: 4 + (i % 9),
      joinedAt: joined,
      lastActiveAt: active,
    };
  });
}

/** Demo sign-in accounts (documented in README). Passwords are hashed when seeded. */
export const DEMO_CREDENTIALS = [
  { userId: 'u_dcarter', email: 'daniel@kaieteur.demo', password: 'Kaieteur2026!' },
  { userId: 'u_derrick', email: 'derrick@kaieteur.demo', password: 'Kaieteur2026!' },
  { userId: 'u_olivia', email: 'moderator@kaieteur.demo', password: 'Kaieteur2026!' },
  { userId: 'u_sophie', email: 'sophie@kaieteur.demo', password: 'Kaieteur2026!' },
];

import { buildUsers, DEMO_CREDENTIALS } from './people.ts';
import { buildArticles, buildCommunities, buildEvents, destinations, experiences } from './content.ts';
import { buildSocial, DEFAULT_SETTINGS } from './social.ts';
import { buildAdminSeed } from './admin.ts';
import { applyReference } from './reference.ts';
import type { Me } from '../types.ts';

export { DEMO_CREDENTIALS } from './people.ts';
export { FAQS, PLATFORM_STATS } from './content.ts';
export { DEFAULT_SETTINGS, DEMO_MEMBER_ID } from './social.ts';

/** Builds every seed collection relative to `now`, so upcoming events stay upcoming. */
export function buildSeed(now = new Date()) {
  const users: Me[] = buildUsers(now).map((u) => {
    const demo = DEMO_CREDENTIALS.find((d) => d.userId === u.id);
    return { ...u, email: demo ? demo.email : u.email, settings: structuredClone(DEFAULT_SETTINGS), onboarded: true };
  });
  const social = buildSocial(now);
  const admin = buildAdminSeed(now);
  const extraUsers: Me[] = admin.users.map((u) => ({ ...u, settings: structuredClone(DEFAULT_SETTINGS), onboarded: true }));
  const seed = {
    communities: buildCommunities(now),
    events: buildEvents(now),
    articles: buildArticles(now),
    destinations,
    experiences,
    ...social,
    ...admin,
    users: [...users, ...extraUsers],
    posts: [...social.posts, ...admin.posts],
    notifications: [...social.notifications, ...admin.notifications],
  };
  return applyReference(seed, now) as typeof seed & { demo_metrics: { id: string }[] };
}

export type Seed = ReturnType<typeof buildSeed>;

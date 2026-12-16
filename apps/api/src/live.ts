// What a live (public) database starts with: settings and editorial content only.
// No demo members, posts, comments, likes, events, communities, listings, orders or sample figures.
import { buildSeed } from '@kaieteur/shared/seed';

export function buildLiveSeed(now = new Date()) {
  const demo = buildSeed(now);
  return {
    platform_settings: demo.platform_settings.map((s) => ({ ...s, updatedAt: now.toISOString() })),
    destinations: demo.destinations.map((d) => ({ ...d, rating: 0, reviews: 0 })),
    experiences: demo.experiences.map((x) => ({ ...x, rating: 0, interested: 0 })),
    articles: demo.articles.map((a) => ({ ...a, views: 0 })),
  };
}

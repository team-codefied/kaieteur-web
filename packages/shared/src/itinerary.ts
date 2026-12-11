import type { Destination, Experience, TripDay, TripRequest } from './types.ts';

/**
 * Beta trip planner: builds a day-by-day plan from destination data and curated templates.
 * Deterministic (no AI service is connected yet); the UI labels it as such.
 */
const TEMPLATES: Record<string, { title: string; description: string }[]> = {
  arrive: [{ title: 'Arrival & settle in', description: 'Check in, find a local café and take an easy evening walk to get your bearings.' }],
  depart: [{ title: 'Last morning & departure', description: 'Pick up souvenirs from local makers, then head home with plenty of stories.' }],
  Nature: [
    { title: 'Waterfalls & viewpoints', description: 'Head out early for the best light at the area\'s most famous viewpoints.' },
    { title: 'Forest trails', description: 'A guided walk through the forest with time for birdwatching and photography.' },
  ],
  Hiking: [{ title: 'Full-day hike', description: 'A guided day hike with a packed lunch. Bring layers and plenty of water.' }],
  Adventure: [{ title: 'Adventure day', description: 'Kayaking, zip-lines or a river trip, depending on the season and conditions.' }],
  Photography: [{ title: 'Golden-hour photo walk', description: 'Sunrise and sunset sessions at hand-picked spots, with time to edit in between.' }],
  Culture: [{ title: 'Culture & heritage', description: 'Visit local museums and markets and meet the people who keep traditions alive.' }],
  Food: [{ title: 'Local food trail', description: 'Taste regional dishes at markets and family-run kitchens.' }],
  Wildlife: [{ title: 'Wildlife spotting', description: 'An early start with a local guide to spot birds and animals at their most active.' }],
  Wellness: [{ title: 'Slow day', description: 'Yoga at sunrise, a long lunch and an afternoon by the water.' }],
  Sustainability: [{ title: 'Give back', description: 'Join a conservation project or community clean-up for the morning.' }],
  default: [{ title: 'Explore at your own pace', description: 'A free day to revisit favourite places or discover something new.' }],
};

export function generateItinerary(req: TripRequest, destinations: Destination[], experiences: Experience[]): { title: string; days: TripDay[]; destination?: Destination } {
  const q = req.destination.toLowerCase();
  const dest = destinations.find((d) => q.includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(q.split(',')[0].trim()));
  const total = Math.max(1, Math.round((Date.parse(req.endDate) - Date.parse(req.startDate)) / 864e5) + 1);
  const exps = dest ? experiences.filter((x) => x.destinationId === dest.id) : [];
  const interests = req.interests.length ? req.interests : ['Nature'];
  const images = [dest?.image, ...exps.map((x) => x.image), '/media/f-hiker-valley.webp', '/media/e-hiking-group.webp', '/media/e-food-market.webp'].filter(Boolean) as string[];

  const middle: { title: string; description: string }[] = [];
  exps.forEach((x) => middle.push({ title: x.title, description: x.description }));
  let k = 0;
  while (middle.length < Math.max(0, total - 2)) {
    const pool = TEMPLATES[interests[k % interests.length]] ?? TEMPLATES.default;
    middle.push(pool[Math.floor(k / interests.length) % pool.length]);
    k++;
    if (k > 60) break;
  }
  const plan = total === 1 ? [middle[0] ?? TEMPLATES.default[0]] : [TEMPLATES.arrive[0], ...middle.slice(0, total - 2), TEMPLATES.depart[0]];
  const place = dest?.name ?? req.destination.split(',')[0].trim();
  return {
    title: `${total} ${total === 1 ? 'day' : 'days'} in ${place}`,
    destination: dest,
    days: plan.map((p, i) => ({ day: i + 1, title: p.title, description: p.description, image: images[i % images.length] })),
  };
}

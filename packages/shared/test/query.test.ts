import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterArticles, filterCommunities, filterEvents, matchesQuery, paginate } from '../src/query.ts';
import { buildSeed } from '../src/seed/index.ts';

const now = new Date('2026-12-11T12:00:00Z');
const seed = buildSeed(now);

test('paginate: slices, clamps and reports totals', () => {
  const p = paginate([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(p.items, [3, 4]);
  assert.equal(p.total, 5);
  assert.equal(p.pages, 3);
  assert.deepEqual(paginate([1, 2, 3], 99, 2).items, [3], 'page past the end clamps to the last page');
  assert.equal(paginate([], 1, 5).pages, 1);
});

test('matchesQuery: case-insensitive, all words must match, arrays supported', () => {
  assert.ok(matchesQuery('KAIETEUR falls', 'Kaieteur Falls Expedition'));
  assert.ok(matchesQuery('birds', 'Trip', ['birds', 'nature']));
  assert.ok(!matchesQuery('kaieteur snow', 'Kaieteur Falls'));
  assert.ok(matchesQuery('', 'anything'));
});

test('events: past and unpublished events are hidden by default', () => {
  const list = filterEvents(seed.events, { now });
  assert.ok(list.length > 0);
  assert.ok(list.every((e) => e.status === 'published' && new Date(e.endDate) >= now));
  assert.ok(filterEvents(seed.events, { now, includePast: true }).length >= list.length);
});

test('events: type, country, price and date filters combine', () => {
  const list = filterEvents(seed.events, { now, types: ['guided-trip'], countries: ['Guyana'], maxPrice: 400 });
  assert.ok(list.length >= 1);
  assert.ok(list.every((e) => e.type === 'guided-trip' && e.location.country === 'Guyana' && e.price.amount <= 400));
  assert.equal(filterEvents(seed.events, { now, from: '2099-01-01' }).length, 0);
});

test('events: sorting', () => {
  const byPrice = filterEvents(seed.events, { now, sort: 'price-asc' }).map((e) => e.price.amount);
  assert.deepEqual(byPrice, [...byPrice].sort((a, b) => a - b));
  const byDate = filterEvents(seed.events, { now }).map((e) => e.startDate);
  assert.deepEqual(byDate, [...byDate].sort());
});

test('communities: pending ones are hidden; category filter works', () => {
  const all = filterCommunities(seed.communities, {});
  assert.ok(all.every((c) => c.status === 'active'));
  const photo = filterCommunities(seed.communities, { category: 'Photography' });
  assert.ok(photo.length > 0 && photo.every((c) => c.category === 'Photography'));
  assert.equal(filterCommunities(seed.communities, { q: 'zzzqqq' }).length, 0);
});

test('articles: category and excludeFeatured', () => {
  const all = filterArticles(seed.articles, {});
  const noFeatured = filterArticles(seed.articles, { excludeFeatured: true });
  assert.equal(noFeatured.length, all.length - all.filter((a) => a.featured).length);
  assert.ok(filterArticles(seed.articles, { category: 'Photography' }).every((a) => a.category === 'Photography'));
});

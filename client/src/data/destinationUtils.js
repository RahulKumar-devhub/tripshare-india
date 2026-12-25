// Normalises destinations from the static all-India catalogue
// (destinationsData.js, built in parallel) and from the API into one shape
// the UI can render regardless of either source's exact field names.
import { DESTINATIONS, searchDestinations, DESTINATION_CATEGORIES, REGIONS } from './destinationsData.js';
import { clampRating, formatRating } from '../services/api.js';

export { clampRating, formatRating };

export { DESTINATION_CATEGORIES, REGIONS };

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=900&q=80';

// Most catalogue entries have no photo yet; use a category photo pool so
// cards still look like travel cards instead of one repeated image.
const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;
const CATEGORY_IMAGES = {
  Mountains: [u('photo-1506461883276-594a12b11cf3'), u('photo-1506744038136-46273834b3fb'), u('photo-1464822759023-fed622ff2c3b')],
  'Hill Station': [u('photo-1571536802807-30451e3955d8'), u('photo-1441974231531-c6227db76b6e'), u('photo-1470071459604-3b5ec3a7fe05')],
  Beaches: [u('photo-1512343879784-a960bf40e7f2'), u('photo-1507525428034-b723cf961d3e'), u('photo-1519046904884-53103b34b206')],
  Heritage: [u('photo-1477587458883-47145ed94245'), u('photo-1599661046827-dacff0c0f09a'), u('photo-1524492412937-b28074a5d7da')],
  Spiritual: [u('photo-1561361513-2d000a50f0dc'), u('photo-1548013146-72479768bada'), u('photo-1605649487212-47bdab064df8')],
  Wildlife: [u('photo-1547471080-7cc2caa01a7e'), u('photo-1534567153574-2b12153a87f0'), u('photo-1470071459604-3b5ec3a7fe05')],
  City: [u('photo-1570168007204-dfb528c6958f'), u('photo-1587474260584-136574528ed5'), u('photo-1596422846543-75c6fc197f07')],
  Adventure: [u('photo-1596701062351-8c2c14d1fdd0'), u('photo-1551632811-561732d1e306'), u('photo-1464822759023-fed622ff2c3b')],
  Backwaters: [u('photo-1605649487212-47bdab064df8'), u('photo-1593693397690-362cb9666fc2'), u('photo-1507525428034-b723cf961d3e')],
  Desert: [u('photo-1509316785289-025f5b846b35'), u('photo-1473580044384-7ba9967e16a0'), u('photo-1547234935-80c7145ec969')],
};
const categoryImage = (category, slug) => {
  const pool = CATEGORY_IMAGES[category] || [FALLBACK_IMAGE];
  let h = 0; for (const c of slug) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
};

export const slugify = (s = '') =>
  String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const asArray = (v) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

// The API/seed stores photos as absolute "/destinations/<slug>.jpg", but the
// files actually shipped in client/public/destinations are "<slug>.webp"
// and the site is served from a sub-path (GitHub Pages), so an absolute
// .jpg path both 404s and escapes the base. Normalise any destinations/
// photo path to the relative .webp file that exists.
export function normalizeImagePath(p) {
  if (!p || typeof p !== 'string') return p;
  const m = p.match(/(?:^|\/)destinations\/([a-z0-9-]+)\.(?:jpe?g|png|webp)(?:\?.*)?$/i);
  if (m) return `destinations/${m[1].toLowerCase()}.webp`;
  return p;
}

// Budgets/ratings in the catalogue are editorial estimates, not live prices
// or measured review scores — the UI labels them "Est. budget" / "est." and
// shows budgets as a range. Catalogue audit (123 entries): budgets
// ₹1,400–6,000/day (islands highest: Lakshadweep 6,000, Havelock 4,500),
// ratings 4.0-4.8 — no wild outliers; clamps below guard API-supplied values.
const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);
export function budgetRange(perDay) {
  const base = Number(perDay) > 0 ? Number(perDay) : 2500;
  return { low: round100(base * 0.8), high: round100(base * 1.2) };
}
// e.g. "₹1,800–₹2,600/day"
export function formatBudgetRange(perDay) {
  const { low, high } = budgetRange(perDay);
  const fmt = (n) => `₹${n.toLocaleString('en-IN')}`;
  return low === high ? `${fmt(low)}/day` : `${fmt(low)}–${fmt(high)}/day`;
}

export function normalizeDestination(d = {}) {
  const name = d.name || d.title || d.city || 'Destination';
  const categories = asArray(d.categories || d.category || d.type);
  const highlights = asArray(d.topAttractions || d.highlights || d.attractions || d.mustVisit || d.tags);
  const image = normalizeImagePath(
    d.heroImage || d.image || d.coverImage || d.photo || asArray(d.images)[0]
  ) || categoryImage(categories[0], d.slug || slugify(name));
  return {
    ...d,
    _id: d._id || d.id || d.slug || slugify(name),
    slug: d.slug || d.id || slugify(name),
    name,
    state: d.state || d.region || 'India',
    region: d.region || d.state || 'India',
    category: categories[0] || 'Destination',
    categories: categories.length ? categories : ['Destination'],
    image,
    heroImage: image,
    images: asArray(d.images).map(normalizeImagePath),
    description: d.description || d.about || d.summary || `Explore ${name} with verified travel buddies, group trips and handpicked stays.`,
    tagLine: d.tagLine || d.tagline || d.subtitle || '',
    rating: clampRating(d.rating || d.averageRating || 4.7),
    bestSeason: d.bestSeason || d.bestTimeToVisit || d.bestTime || 'Oct – Mar',
    bestTimeToVisit: d.bestTimeToVisit || d.bestSeason || d.bestTime || 'Oct – Mar',
    idealDuration: d.idealDuration || d.duration || '3–5 Days',
    averageBudgetPerDay: (() => {
      const n = Number(d.averageBudgetPerDay || d.budgetPerDay || d.avgBudgetPerDay || d.averageBudget || 2500);
      return Number.isFinite(n) && n > 0 ? Math.min(20000, Math.max(300, n)) : 2500;
    })(),
    topAttractions: highlights,
    highlights,
    travelTips: asArray(d.travelTips || d.tips),
  };
}

export const ALL_DESTINATIONS = (Array.isArray(DESTINATIONS) ? DESTINATIONS : []).map(normalizeDestination);

// Merge API destinations into the static catalogue. For a slug/name that
// exists in the catalogue, the catalogue entry WINS for photo, category,
// rating and description: the API copy carries "/destinations/<slug>.jpg"
// paths (files on disk are .webp — the old same/wrong-photo bug) and
// default ratings, which used to override the curated entry. The API only
// contributes destinations the catalogue does not have, plus extra fields.
const CATALOGUE_WINS = ['image', 'heroImage', 'category', 'categories', 'rating', 'description', 'name', 'state', 'region'];
export function mergeDestinations(apiList = []) {
  const byKey = new Map();
  for (const d of ALL_DESTINATIONS) byKey.set(d.slug, d);
  for (const raw of apiList || []) {
    const d = normalizeDestination(raw);
    const existing = byKey.get(d.slug) || [...byKey.values()].find((x) => x.name.toLowerCase() === d.name.toLowerCase());
    if (existing) {
      const merged = { ...existing, ...d, slug: existing.slug };
      for (const f of CATALOGUE_WINS) merged[f] = existing[f];
      byKey.set(existing.slug, merged);
    } else {
      byKey.set(d.slug, d);
    }
  }
  return [...byKey.values()];
}

export function topDestinations(n = 6) {
  return [...ALL_DESTINATIONS].sort((a, b) => b.rating - a.rating).slice(0, n);
}

// Curated, geographically diverse "Iconic Destinations" for Home — one
// each from the hills, coast, heritage, spiritual, lake and tea-country
// India, each with its own catalogue photo. (Rating-sorting the merged
// list produced a Himachal cluster with look-alike cards.)
export const ICONIC_SLUGS = ['manali', 'goa', 'jaipur', 'varanasi', 'udaipur', 'darjeeling'];
export function iconicDestinations(list = ALL_DESTINATIONS) {
  const bySlug = new Map((list || []).map((d) => [d.slug, d]));
  const catalogue = new Map(ALL_DESTINATIONS.map((d) => [d.slug, d]));
  return ICONIC_SLUGS
    .map((slug) => bySlug.get(slug) || catalogue.get(slug))
    .filter(Boolean);
}

export function findDestination(slugOrName = '') {
  const key = slugify(slugOrName);
  return ALL_DESTINATIONS.find((d) => d.slug === key || slugify(d.name) === key) || null;
}

// searchDestinations from the catalogue, with a local fallback filter.
export function searchAllDestinations(query, limit = 8) {
  const q = String(query || '').trim();
  if (!q) return [];
  try {
    const res = searchDestinations(q);
    const list = Array.isArray(res) ? res : res?.results || res?.destinations || [];
    if (list.length) return list.map(normalizeDestination).slice(0, limit);
  } catch (e) { /* fall through to local filter */ }
  const ql = q.toLowerCase();
  return ALL_DESTINATIONS.filter((d) =>
    [d.name, d.state, d.region, d.category, ...d.categories, ...d.topAttractions]
      .join(' ').toLowerCase().includes(ql)
  ).slice(0, limit);
}

// Seeds destinations from ./destinationsList (the same 123-entry dataset as
// client/src/data/destinationsData.js), mapped to server/models/Destination.js fields.
// Export shape is unchanged: seed.js still calls getDestinations() and insertMany()s the result.
//
// Field mapping:
//   bestSeason -> bestTimeToVisit, budgetPerDay -> averageBudgetPerDay,
//   image -> heroImage (category fallback below when image is '', heroImage is required),
//   tags -> highlights, category label + state -> tagLine, rating >= 4.8 -> featured.
// Category mapping (model enum is narrower than the client categories):
//   Hill Station -> Mountains, Adventure -> Road Trips, Backwaters -> Beaches,
//   Desert -> Offbeat, City -> Heritage; the rest pass through unchanged.
// coordinates / idealDuration / experiences / travelTips are left to model defaults
// (coordinates default to central India — set real coordinates before using them on a map).

const destinationsList = require('./destinationsList');

const CATEGORY_MAP = {
  Mountains: 'Mountains',
  Beaches: 'Beaches',
  Heritage: 'Heritage',
  Spiritual: 'Spiritual',
  Wildlife: 'Wildlife',
  'Hill Station': 'Mountains',
  City: 'Heritage',
  Adventure: 'Road Trips',
  Backwaters: 'Beaches',
  Desert: 'Offbeat',
};

// Fallback hero images (already used in this repo's seed data) for entries
// whose dataset image is '' because no confident image URL is known.
const FALLBACK_HERO_IMAGE = {
  Mountains:
    'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=1200&q=80',
  Beaches:
    'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80',
  Heritage:
    'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80',
  Spiritual:
    'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=80',
  Wildlife:
    'https://images.unsplash.com/photo-1605649487212-47bdab064df8?auto=format&fit=crop&w=1200&q=80',
  'Road Trips':
    'https://images.unsplash.com/photo-1578592080911-2902377f49c4?auto=format&fit=crop&w=1200&q=80',
  Offbeat:
    'https://images.unsplash.com/photo-1578592080911-2902377f49c4?auto=format&fit=crop&w=1200&q=80',
};

function getDestinations() {
  return destinationsList.map((d) => {
    const category = CATEGORY_MAP[d.category] || 'Offbeat';
    return {
      name: d.name,
      slug: d.slug,
      state: d.state,
      tagLine: `${d.category} in ${d.state}`,
      description: d.description,
      heroImage: d.image || FALLBACK_HERO_IMAGE[category],
      gallery: d.image ? [d.image] : [],
      category,
      bestTimeToVisit: d.bestSeason,
      averageBudgetPerDay: d.budgetPerDay,
      highlights: d.tags,
      experiences: [],
      travelTips: [],
      featured: d.rating >= 4.8,
    };
  });
}

module.exports = { getDestinations };

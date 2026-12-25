// placeData.js — place-specific Explore experiences, Stays and AI-planner
// knowledge for TripShare India.
//
// Exports:
//   exploreForPlace(query)   -> { known, name, slug, state, curated, items, suggestions }
//                               Unknown place: { known:false, suggested:true, items:[6
//                               clearly-labelled suggested ideas named for that place],
//                               suggestions:[...] } — never empty, never fake-famous.
//   staysForPlace(query)     -> { known, name, slug, state, curated, items, suggestions }
//                               Items are NEVER empty: places without hand-curated
//                               stays get clearly-labelled suggested stays
//                               (isSuggested:true) named for that city.
//   planKnowledgeFor(query)  -> { name, slug, state, perDay, bestSeason, stayArea,
//                                 stay, food[3], places[6+], packing, curated, description }
//                               or null for an unknown place.
//   suggestionsFor(query)    -> nearest catalogue places [{ name, slug, state, score }]
//   findPlaceInText(text)    -> planKnowledgeFor() for a place named inside free
//                               text (used by the AI planner chat), or null.
//   popularExploreItems()    -> interleaved experiences from 8 popular destinations.
//   popularStays()           -> interleaved stays from 8 popular cities.
//
// Hand-curated entries below use real, famous sights and (for stays) real
// well-known property names with estimated prices/ratings. Generated entries
// for the rest of the 123-destination catalogue are built from that
// destination's own name/state/category/tags/description. Bhagalpur is
// curated here even though it is not in the 123 catalogue yet; its stays are
// all labelled suggested.
import { DESTINATIONS } from './destinationsData.js';
import { EXTRA_CITIES_A } from './extraCitiesA.js';
import { EXTRA_CITIES_B } from './extraCitiesB.js';

// Local destination photos (client/public/destinations/<slug>.webp) —
// always load, distinct per card, no external Unsplash dependency.
const POOL = {
  Trekking: ['manali', 'kasol', 'spiti-valley', 'valley-of-flowers', 'auli'],
  Camping: ['spiti-valley', 'pangong-tso', 'rann-of-kutch', 'coorg-kodagu'],
  'Cultural Tours': ['jaipur', 'hampi', 'khajuraho', 'udaipur', 'agra'],
  Adventure: ['rishikesh', 'leh', 'chitrakote-falls', 'araku-valley'],
  'Food Experiences': ['kolkata', 'delhi', 'indore', 'lucknow'],
  'Beach Activities': ['goa', 'gokarna', 'kovalam', 'varkala', 'digha'],
  Spiritual: ['varanasi', 'amritsar', 'bodh-gaya', 'haridwar', 'ujjain'],
};
const STATE_POOL = {
  Jharkhand: ['netarhat', 'ranchi', 'patna', 'rajgir-and-nalanda'],
  Bihar: ['patna', 'bodh-gaya', 'rajgir-and-nalanda', 'varanasi'],
  'West Bengal': ['darjeeling', 'kolkata', 'digha', 'shantiniketan'],
  Gujarat: ['ahmedabad', 'rann-of-kutch', 'somnath', 'dwarka', 'diu'],
  Rajasthan: ['jaipur', 'udaipur', 'jodhpur', 'jaisalmer', 'pushkar'],
  Kerala: ['kochi', 'munnar', 'alleppey-alappuzha', 'varkala', 'wayanad'],
  Karnataka: ['coorg-kodagu', 'hampi', 'gokarna', 'mysuru', 'bengaluru'],
  Maharashtra: ['mumbai', 'lonavala', 'mahabaleshwar', 'pune', 'nashik'],
  'Madhya Pradesh': ['khajuraho', 'orchha', 'pachmarhi', 'bhopal', 'ujjain'],
  'Uttar Pradesh': ['varanasi', 'agra', 'lucknow', 'ayodhya', 'prayagraj'],
  'Tamil Nadu': ['madurai', 'chennai', 'kodaikanal', 'ooty', 'rameswaram'],
  Assam: ['guwahati-and-kamakhya', 'kaziranga-national-park', 'majuli'],
  Odisha: ['puri', 'konark', 'bhubaneswar', 'chilika-lake'],
  Punjab: ['amritsar', 'chandigarh'],
  Haryana: ['kurukshetra', 'chandigarh', 'delhi'],
  Chhattisgarh: ['chitrakote-falls', 'araku-valley'],
  Telangana: ['hyderabad', 'warangal'],
  'Andhra Pradesh': ['visakhapatnam', 'vijayawada', 'araku-valley', 'tirupati'],
  Goa: ['goa', 'gokarna'],
  Uttarakhand: ['rishikesh', 'nainital', 'mussoorie', 'kedarnath', 'auli'],
  'Himachal Pradesh': ['manali', 'shimla', 'kasol', 'dalhousie', 'dharamshala-mcleod-ganj'],
  Meghalaya: ['shillong', 'cherrapunji-sohra'],
};
// Local stay photos by property type (client/public/stays/<type>-<n>.webp):
// hotel/resort/hostel/villa/homestay/camp/cottage each look different, and
// distinctStayImages() guarantees no two cards in a list share a photo.
const STAY_POOLS = { hotel: 10, resort: 6, hostel: 4, villa: 7, homestay: 6, camp: 5, cottage: 4 };
export function stayImageFor(propertyType, seed = '') {
  const key = String(propertyType || 'hotel').toLowerCase();
  const type = STAY_POOLS[key] ? key : 'hotel';
  return `stays/${type}-${(hash(seed + type) % STAY_POOLS[type]) + 1}.webp`;
}
function distinctStayImages(items) {
  const used = new Set();
  return items.map((it) => {
    let img = stayImageFor(it.propertyType, `${it.city}|${it.name}`);
    let n = 0;
    while (used.has(img) && n < 20) { n += 1; img = stayImageFor(it.propertyType, `${it.city}|${it.name}|${n}`); }
    used.add(img);
    return { ...it, heroImage: img, images: [img] };
  });
}
const hash = (s) => { let h = 0; for (const c of String(s)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0; return h; };
const poolImage = (pool, seed, i = 0) => `destinations/${pool[(hash(seed) + i * 2) % pool.length]}.webp`;

export const normalizePlace = (s = '') =>
  String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const slugify = (s = '') => normalizePlace(s).replace(/\s+/g, '-');
const shortName = (name = '') => String(name).replace(/\s*\(.*?\)\s*/g, '').trim();
const titleCase = (s = '') => String(s).trim().replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

const ALIASES = {
  simla: 'shimla', banaras: 'varanasi', kashi: 'varanasi', bangalore: 'bengaluru',
  bombay: 'mumbai', calcutta: 'kolkata', madras: 'chennai', mysore: 'mysuru',
  dharamshala: 'dharamshala-mcleod-ganj', 'mcleod ganj': 'dharamshala-mcleod-ganj',
  mcleodganj: 'dharamshala-mcleod-ganj', spiti: 'spiti-valley', kaza: 'spiti-valley',
  alleppey: 'alleppey-alappuzha', alappuzha: 'alleppey-alappuzha', ladakh: 'leh',
  kashmir: 'srinagar', kerala: 'kochi', meghalaya: 'shillong',
  andaman: 'havelock-island-swaraj-dweep', pondicherry: 'pondicherry-puducherry',
  trichy: 'tiruchirappalli-trichy', vizag: 'visakhapatnam', coorg: 'coorg-kodagu',
  cherrapunji: 'cherrapunji-sohra', sohra: 'cherrapunji-sohra',
  'rann of kutch': 'rann-of-kutch', kutch: 'rann-of-kutch', panaji: 'goa',
  'new delhi': 'delhi', bhagalpur: 'bhagalpur',
};

// ---------------------------------------------------------------------------
// Hand-curated data. Tuple formats:
//   explore: [title, category, description, priceINR, duration, difficulty, rating]
//   stays:   [name, propertyType, area, pricePerNightINR, rating, amenitiesCSV, suggested?]
// Prices/ratings are editorial estimates, not live quotes.
// ---------------------------------------------------------------------------
const CURATED = {
  shimla: {
    stayArea: 'Near Mall Road / The Ridge', food: ['Himachali dham thali', 'Mall Road bakery treats', 'Tibetan momos and thukpa'],
    packing: ['Warm jacket and thermals in winter', 'Walking shoes for steep lanes', 'Umbrella for sudden showers'],
    explore: [
      ['Mall Road & The Ridge Heritage Walk', 'Cultural Tours', 'Colonial-era buildings, Christ Church and the famous Ridge viewpoint in the heart of Shimla.', 499, '3 Hours', 'Easy', 4.7],
      ['Jakhoo Temple & Hanuman Statue', 'Spiritual', 'Climb through deodar forest to the hilltop Jakhoo temple and its giant Hanuman statue.', 299, '2 Hours', 'Moderate', 4.6],
      ['Kufri Snow & Adventure Day Trip', 'Adventure', 'Snow activities, yak rides and Himalayan views at Kufri, 16 km from Shimla.', 1499, '6 Hours', 'Easy', 4.4],
      ['Kalka–Shimla Toy Train Ride', 'Cultural Tours', 'The UNESCO-listed narrow-gauge railway through tunnels and pine forests into Shimla.', 650, '5 Hours', 'Easy', 4.8],
      ['Tara Devi Temple Forest Trail', 'Trekking', 'A quiet forest walk to the Tara Devi temple with valley views over Shimla.', 399, '3 Hours', 'Moderate', 4.5],
      ['Lakkar Bazaar & Himachali Food Trail', 'Food Experiences', 'Wooden handicrafts at Lakkar Bazaar, then Himachali snacks and Mall Road bakeries.', 899, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['The Oberoi Cecil', 'Hotel', 'Chaura Maidan', 14500, 4.8, 'Wi-Fi,Free Breakfast,Spa,Air Conditioning,Parking'],
      ['Wildflower Hall, Shimla', 'Resort', 'Mashobra', 23000, 4.9, 'Wi-Fi,Mountain View,Spa,Free Breakfast,Parking'],
      ['Clarkes Hotel', 'Hotel', 'The Mall', 8500, 4.5, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Hotel Willow Banks', 'Hotel', 'Mall Road', 6200, 4.4, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Zostel Shimla', 'Hostel', 'Near Mall Road', 899, 4.5, 'Wi-Fi,Mountain View'],
      ['goSTOPS Shimla', 'Hostel', 'Near Lakkar Bazaar', 749, 4.3, 'Wi-Fi'],
    ],
  },
  goa: {
    stayArea: 'North Goa for nightlife, South Goa for quiet beaches', food: ['Goan fish thali with sol kadhi', 'Prawn balchao and poi', 'Bebinca for dessert'],
    packing: ['Beachwear and flip-flops', 'Sunscreen SPF 50', 'Waterproof phone pouch'],
    explore: [
      ['Baga Beach & Tito’s Lane Evening', 'Beach Activities', 'Goa’s most famous beach strip — water sports by day, Tito’s Lane nightlife after dark.', 999, '4 Hours', 'Easy', 4.5],
      ['Palolem Beach Kayaking at Sunrise', 'Beach Activities', 'Paddle the calm crescent bay of Palolem in South Goa as the sun comes up.', 1499, '3 Hours', 'Easy', 4.7],
      ['Fort Aguada & Lighthouse', 'Cultural Tours', 'The 17th-century Portuguese fort where the Mandovi meets the Arabian Sea.', 499, '3 Hours', 'Easy', 4.6],
      ['Old Goa Churches: Basilica of Bom Jesus & Se Cathedral', 'Spiritual', 'UNESCO-listed Portuguese churches holding the relics of St Francis Xavier.', 599, '4 Hours', 'Easy', 4.8],
      ['Fontainhas Latin Quarter Walk, Panaji', 'Cultural Tours', 'Colourful Portuguese-era lanes, bakeries and Goan cafés in old Panaji.', 699, '3 Hours', 'Easy', 4.7],
      ['Dudhsagar Falls Jeep Trip', 'Adventure', 'Jeep safari through the Bhagwan Mahavir sanctuary to the four-tiered Dudhsagar Falls.', 1999, '1 Day', 'Moderate', 4.7],
    ],
    stays: [
      ['Taj Fort Aguada Resort & Spa', 'Resort', 'Sinquerim, North Goa', 16500, 4.8, 'Wi-Fi,Swimming Pool,Sea View,Spa,Free Breakfast'],
      ['Alila Diwa Goa', 'Resort', 'Majorda, South Goa', 12500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['W Goa', 'Hotel', 'Vagator, North Goa', 18000, 4.6, 'Wi-Fi,Swimming Pool,Sea View,Spa,Air Conditioning'],
      ['Ahilya by the Sea', 'Villa', 'Nerul, North Goa', 14000, 4.8, 'Wi-Fi,Swimming Pool,Free Breakfast,Parking'],
      ['Casa Menezes Heritage Homestay', 'Homestay', 'Batim, near Panaji', 4500, 4.7, 'Wi-Fi,Free Breakfast,Parking'],
      ['Zostel Goa', 'Hostel', 'Morjim, North Goa', 799, 4.4, 'Wi-Fi,Swimming Pool'],
    ],
  },
  varanasi: {
    stayArea: 'Near Assi Ghat or Godowlia', food: ['Kachori sabzi breakfast', 'Blue lassi and Banarasi paan', 'Tamatar chaat in the old city'],
    packing: ['Modest clothes for temples', 'Slip-on footwear for ghats', 'Light shawl for the dawn boat ride'],
    explore: [
      ['Kashi Vishwanath Temple & Corridor', 'Spiritual', 'Darshan at one of the twelve Jyotirlingas, now with the grand Kashi Vishwanath Corridor to the Ganga.', 399, '3 Hours', 'Easy', 4.8],
      ['Dashashwamedh Ghat Ganga Aarti', 'Spiritual', 'The famous evening aarti with fire, conches and chanting on the main ghat.', 299, '2 Hours', 'Easy', 4.9],
      ['Sunrise Boat Ride on the Ganga', 'Cultural Tours', 'Row past the ghats at dawn as Varanasi wakes — the classic Banaras experience.', 799, '2 Hours', 'Easy', 4.8],
      ['Assi Ghat Morning & Old City Galis', 'Cultural Tours', 'Subah-e-Banaras at Assi Ghat, then wander the old-city lanes and bookshops.', 499, '3 Hours', 'Easy', 4.6],
      ['Sarnath Day Trip', 'Cultural Tours', 'Where Buddha gave his first sermon — Dhamek Stupa, museum and monasteries, 10 km away.', 999, '5 Hours', 'Easy', 4.7],
      ['Kachori, Lassi & Banarasi Food Trail', 'Food Experiences', 'Kachori sabzi, tamatar chaat, blue lassi and paan through the old city.', 699, '3 Hours', 'Easy', 4.8],
    ],
    stays: [
      ['Taj Ganges, Varanasi', 'Hotel', 'Nadesar Palace Grounds', 11000, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['BrijRama Palace', 'Hotel', 'Darbhanga Ghat', 16000, 4.8, 'Wi-Fi,Sea View,Free Breakfast,Air Conditioning'],
      ['Palace on Ganges', 'Homestay', 'Assi Ghat', 4200, 4.5, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Hotel Alka', 'Hotel', 'Meer Ghat, old city', 2800, 4.4, 'Wi-Fi,Air Conditioning'],
      ['Zostel Varanasi', 'Hostel', 'Near Assi Ghat', 649, 4.5, 'Wi-Fi'],
      ['goSTOPS Varanasi', 'Hostel', 'Near Dashashwamedh Ghat', 599, 4.3, 'Wi-Fi'],
    ],
  },
  manali: {
    stayArea: 'Near Mall Road / Old Manali', food: ['Siddu with ghee', 'Fresh trout fish', 'Thukpa and momos'],
    packing: ['Warm jacket and thermals', 'Trekking shoes', 'Sunscreen and sunglasses for snow glare'],
    explore: [
      ['Hadimba Temple & Old Manali Cafés', 'Cultural Tours', 'The pagoda-style Hadimba Devi temple in cedar forest, then Old Manali café lanes.', 499, '4 Hours', 'Easy', 4.7],
      ['Solang Valley Adventure Day', 'Adventure', 'Paragliding, ropeway and snow activities in Solang Valley above Manali.', 1999, '6 Hours', 'Moderate', 4.6],
      ['Jogini Waterfall Trek, Vashisht', 'Trekking', 'A scenic village trail from Vashisht temple to the Jogini waterfall.', 699, '4 Hours', 'Moderate', 4.6],
      ['Atal Tunnel Drive to Sissu', 'Adventure', 'Drive through the 9 km Atal Tunnel into Lahaul and the Sissu waterfall.', 2499, '1 Day', 'Easy', 4.8],
      ['Vashisht Hot Springs & Temple', 'Spiritual', 'Natural hot sulphur springs and the old Vashisht temple across the Beas.', 299, '2 Hours', 'Easy', 4.4],
      ['Mall Road & Tibetan Monastery Food Walk', 'Food Experiences', 'Momos, thukpa, siddu and bakery stops along Manali’s Mall Road.', 799, '3 Hours', 'Easy', 4.5],
    ],
    stays: [
      ['The Himalayan', 'Resort', 'Hadimba Road', 9500, 4.7, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Johnson Lodge & Spa', 'Hotel', 'Circuit House Road', 7800, 4.6, 'Wi-Fi,Spa,Free Breakfast,Air Conditioning'],
      ['Apple Country Resort', 'Resort', 'Log Huts Area', 6500, 4.4, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Zostel Manali', 'Hostel', 'Old Manali', 799, 4.5, 'Wi-Fi,Mountain View'],
      ['The Hosteller Manali', 'Hostel', 'Old Manali', 749, 4.4, 'Wi-Fi,Bonfire & BBQ'],
      ['Manali riverside camp (suggested)', 'Camp', 'Beas riverbank, outskirts', 1800, 4.3, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
  kasol: {
    stayArea: 'Kasol main market / Chalal side', food: ['Israeli café platters and shakshuka', 'Trout and Himachali thali', 'Bakery cakes and coffee'],
    packing: ['Trekking shoes for Kheerganga', 'Warm layer for evenings', 'Rain cover in monsoon'],
    explore: [
      ['Parvati Riverside & Kasol Cafés', 'Cultural Tours', 'Slow hours by the Parvati river and Kasol’s famous café culture.', 399, '3 Hours', 'Easy', 4.5],
      ['Kheerganga Trek & Hot Springs', 'Trekking', 'The classic Parvati valley trek to the Kheerganga meadow and hot spring pool.', 1499, '1 Day', 'Challenging', 4.8],
      ['Chalal & Katagla Village Walk', 'Trekking', 'Forest trail across the bridge to the quiet hamlets of Chalal and Katagla.', 499, '4 Hours', 'Moderate', 4.6],
      ['Manikaran Sahib Gurudwara & Hot Springs', 'Spiritual', 'The riverside gurudwara and natural hot springs at Manikaran, 4 km from Kasol.', 399, '3 Hours', 'Easy', 4.7],
      ['Tosh Village Day Trip', 'Cultural Tours', 'A mountain village above Kasol with waterfall views and café terraces.', 999, '6 Hours', 'Moderate', 4.6],
      ['Kasol Café Food Trail', 'Food Experiences', 'Shakshuka, hummus platters, trout and bakery stops across Kasol.', 899, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['The Hosteller Kasol', 'Hostel', 'Kasol main road', 699, 4.4, 'Wi-Fi,Mountain View,Bonfire & BBQ'],
      ['Zostel Kasol', 'Hostel', 'Near Parvati river', 749, 4.4, 'Wi-Fi,Bonfire & BBQ'],
      ['Whoopers Hostel Kasol', 'Hostel', 'Kasol market', 649, 4.3, 'Wi-Fi'],
      ['Hotel Sandhya Kasol', 'Hotel', 'Kasol main market', 3200, 4.2, 'Wi-Fi,Free Breakfast,Parking'],
      ['Parvati valley family homestay (suggested)', 'Homestay', 'Chalal village', 1500, 4.5, 'Free Breakfast,Mountain View', 1],
      ['Kasol riverside camp (suggested)', 'Camp', 'Parvati riverbank', 1600, 4.3, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
  'dharamshala-mcleod-ganj': {
    stayArea: 'McLeod Ganj / Dharamkot', food: ['Tibetan momos and thenthuk', 'Butter tea and tingmo', 'Café breakfasts in Dharamkot'],
    packing: ['Trekking shoes for Triund', 'Warm jacket', 'Rain jacket in monsoon'],
    explore: [
      ['Tsuglagkhang Complex & Dalai Lama Temple', 'Spiritual', 'The Dalai Lama’s temple complex and Tibetan museum in McLeod Ganj.', 299, '3 Hours', 'Easy', 4.8],
      ['Triund Trek', 'Trekking', 'The famous ridge trek above McLeod Ganj with Dhauladhar snow views.', 1299, '1 Day', 'Moderate', 4.8],
      ['Bhagsu Waterfall & Bhagsunag Temple', 'Adventure', 'Walk to the Bhagsu waterfall and the ancient Bhagsunag Shiva temple.', 399, '3 Hours', 'Moderate', 4.4],
      ['Norbulingka Institute, Sidhpur', 'Cultural Tours', 'Tibetan art, thangka painting and gardens at the Norbulingka Institute.', 499, '4 Hours', 'Easy', 4.7],
      ['Dharamkot & Naddi Sunset Point', 'Trekking', 'Village trails to Naddi for sunset over the Kangra valley.', 499, '4 Hours', 'Moderate', 4.6],
      ['Tibetan Food Trail, McLeod Ganj', 'Food Experiences', 'Momos, thenthuk, butter tea and bakery stops in Little Lhasa.', 799, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Hyatt Regency Dharamshala Resort', 'Resort', 'McLeod Ganj', 12500, 4.7, 'Wi-Fi,Mountain View,Spa,Free Breakfast,Parking'],
      ['Fortune Park Moksha', 'Hotel', 'McLeod Ganj', 6800, 4.4, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Chonor House', 'Homestay', 'Norbulingka, Sidhpur', 5200, 4.7, 'Wi-Fi,Free Breakfast,Parking'],
      ['Hotel Dhauladhar (HPTDC)', 'Hotel', 'Kotwali Bazaar, Dharamshala', 3400, 4.1, 'Wi-Fi,Parking,Free Breakfast'],
      ['Zostel McLeodganj', 'Hostel', 'McLeod Ganj', 699, 4.4, 'Wi-Fi,Mountain View'],
      ['The Hosteller McLeodganj', 'Hostel', 'Dharamkot road', 649, 4.3, 'Wi-Fi,Bonfire & BBQ'],
    ],
  },
  dalhousie: {
    stayArea: 'Gandhi Chowk / Subhash Chowk', food: ['Tibetan momos at Gandhi Chowk', 'Himachali thali', 'Café cakes and coffee'],
    packing: ['Warm jacket', 'Walking shoes', 'Umbrella'],
    explore: [
      ['Khajjiar Meadow Day Trip', 'Cultural Tours', 'The famous saucer-shaped meadow and Khajji Nag temple, 24 km from Dalhousie.', 1299, '6 Hours', 'Easy', 4.6],
      ['Panchpula Waterfall Walk', 'Trekking', 'Forest streams and small waterfalls at Panchpula, a short walk from town.', 399, '3 Hours', 'Easy', 4.3],
      ['St John’s Church & Gandhi Chowk', 'Cultural Tours', 'Colonial churches, the Tibetan market and Mall Road of Dalhousie.', 299, '2 Hours', 'Easy', 4.4],
      ['Dainkund Peak Trek', 'Trekking', 'The highest point around Dalhousie with a Pholani Devi temple on top.', 799, '5 Hours', 'Moderate', 4.6],
      ['Kalatop Wildlife Sanctuary Trail', 'Trekking', 'Deodar forest trails and valley viewpoints in Kalatop sanctuary.', 899, '5 Hours', 'Moderate', 4.5],
      ['Tibetan Market & Café Food Trail', 'Food Experiences', 'Momos, thukpa and bakery stops around Gandhi Chowk.', 699, '3 Hours', 'Easy', 4.4],
    ],
  },
  'spiti-valley': {
    stayArea: 'Kaza town', food: ['Thukpa and momos', 'Barley and seabuckthorn juice', 'Homestay dal-rice and local bread'],
    packing: ['Heavy warm layers and gloves', 'Sunscreen and lip balm', 'Personal medicines — high altitude'],
    explore: [
      ['Key Monastery, Spiti', 'Spiritual', 'The 1,000-year-old hilltop monastery above the Spiti river near Kaza.', 699, '4 Hours', 'Moderate', 4.9],
      ['Chandratal Lake Camping', 'Camping', 'Camp by the crescent-shaped high-altitude Chandratal lake under the Milky Way.', 2999, '1 Day', 'Moderate', 4.9],
      ['Kibber Village & Chicham Bridge', 'Adventure', 'One of the world’s highest villages and Asia’s highest bridge at Chicham.', 1499, '6 Hours', 'Easy', 4.8],
      ['Hikkim Post Office & Komic Village', 'Cultural Tours', 'Send a postcard from Hikkim, among the world’s highest post offices, via Komic.', 1299, '6 Hours', 'Easy', 4.7],
      ['Dhankar Monastery & Dhankar Lake Trek', 'Trekking', 'Cliffside monastery and a short trek to the turquoise Dhankar Lake.', 1199, '6 Hours', 'Moderate', 4.7],
      ['Pin Valley National Park Day', 'Adventure', 'Mudh village and the Pin river valley, home of the snow leopard.', 1799, '1 Day', 'Moderate', 4.7],
    ],
  },
  darjeeling: {
    stayArea: 'Near Mall Road / Chowrasta', food: ['Darjeeling tea and bakery at Glenary’s', 'Momos and thukpa', 'Keventer’s breakfast'],
    packing: ['Warm jacket and woollens', 'Walking shoes for steep lanes', 'Umbrella'],
    explore: [
      ['Tiger Hill Kanchenjunga Sunrise', 'Adventure', 'Dawn over Kanchenjunga from Tiger Hill — Darjeeling’s most famous sunrise.', 799, '4 Hours', 'Easy', 4.8],
      ['Darjeeling Himalayan Toy Train Joyride', 'Cultural Tours', 'The UNESCO-listed steam toy train loop to Ghum, India’s highest station.', 1200, '2 Hours', 'Easy', 4.7],
      ['Batasia Loop & War Memorial', 'Cultural Tours', 'The toy train’s spiral loop with Kanchenjunga views and the Gorkha war memorial.', 399, '2 Hours', 'Easy', 4.6],
      ['Japanese Temple & Peace Pagoda', 'Spiritual', 'The white Peace Pagoda and Japanese temple above Darjeeling town.', 299, '2 Hours', 'Moderate', 4.6],
      ['Happy Valley Tea Estate Tour', 'Cultural Tours', 'Walk a working Darjeeling tea garden and taste first-flush tea.', 699, '3 Hours', 'Easy', 4.6],
      ['Mall Road, Glenary’s & Keventer’s Food Trail', 'Food Experiences', 'Bakery classics, momos and tea around Chowrasta and Mall Road.', 899, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Windamere Hotel', 'Hotel', 'Observatory Hill', 13500, 4.7, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Mayfair Darjeeling', 'Hotel', 'The Mall', 11500, 4.6, 'Wi-Fi,Spa,Free Breakfast,Air Conditioning'],
      ['The Elgin, Darjeeling', 'Hotel', 'H D Lama Road', 9800, 4.6, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Dekeling Hotel', 'Hotel', 'Near Chowrasta', 3800, 4.4, 'Wi-Fi,Mountain View'],
      ['Zostel Darjeeling', 'Hostel', 'Near Mall Road', 749, 4.4, 'Wi-Fi,Mountain View'],
      ['goSTOPS Darjeeling', 'Hostel', 'Near Chowrasta', 699, 4.3, 'Wi-Fi'],
    ],
  },
  jaipur: {
    stayArea: 'Old city / Bani Park', food: ['Pyaaz kachori', 'Laal maas', 'Lassi on MI Road'],
    packing: ['Cottons and a hat', 'Walking shoes', 'Light jacket for winter evenings'],
    explore: [
      ['Amber Fort & Sheesh Mahal', 'Cultural Tours', 'The hilltop Amber Fort with its mirror palace above Maota Lake.', 899, '4 Hours', 'Moderate', 4.8],
      ['Hawa Mahal & City Palace', 'Cultural Tours', 'The pink Hawa Mahal façade and the royal City Palace in the old city.', 699, '4 Hours', 'Easy', 4.7],
      ['Jantar Mantar Observatory', 'Cultural Tours', 'The UNESCO-listed 18th-century astronomical instruments of Sawai Jai Singh.', 499, '2 Hours', 'Easy', 4.6],
      ['Nahargarh Fort Sunset', 'Adventure', 'Sunset over Jaipur from the Nahargarh ramparts above the Pink City.', 599, '3 Hours', 'Moderate', 4.7],
      ['Johari & Bapu Bazaar Shopping Walk', 'Cultural Tours', 'Gemstones, block prints and juttis in Jaipur’s famous bazaars.', 499, '3 Hours', 'Easy', 4.5],
      ['Pyaaz Kachori & Lassi Food Trail', 'Food Experiences', 'Kachori, lassi, ghewar and old-city sweets across Jaipur.', 799, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Rambagh Palace, Jaipur', 'Hotel', 'Bhawani Singh Road', 32000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['Taj Jai Mahal Palace', 'Hotel', 'Jacob Road, Civil Lines', 16500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Alsisar Haveli', 'Homestay', 'Sansar Chandra Road', 6500, 4.6, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Pearl Palace', 'Hotel', 'Hathroi Fort area', 3600, 4.6, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Zostel Jaipur', 'Hostel', 'Near Hawa Mahal', 649, 4.5, 'Wi-Fi'],
      ['The Hosteller Jaipur', 'Hostel', 'Bani Park', 599, 4.4, 'Wi-Fi'],
    ],
  },
  udaipur: {
    stayArea: 'Lake-facing haveli near Lal Ghat', food: ['Dal baati churma', 'Rooftop dinner by Lake Pichola', 'Kachori breakfast in old city'],
    packing: ['Cottons and sunglasses', 'Walking shoes', 'Light jacket'],
    explore: [
      ['City Palace, Udaipur', 'Cultural Tours', 'Rajasthan’s largest palace complex above Lake Pichola.', 899, '4 Hours', 'Moderate', 4.8],
      ['Lake Pichola Boat to Jag Mandir', 'Cultural Tours', 'Boat across Lake Pichola past the Lake Palace to Jag Mandir island.', 799, '2 Hours', 'Easy', 4.7],
      ['Jagdish Temple & Old City Lanes', 'Spiritual', 'The 17th-century Jagdish temple and Udaipur’s old-city bazaars.', 399, '3 Hours', 'Easy', 4.6],
      ['Sajjangarh Monsoon Palace Sunset', 'Adventure', 'Hilltop palace with sunset views over Udaipur’s lakes.', 699, '3 Hours', 'Easy', 4.6],
      ['Saheliyon ki Bari & Fateh Sagar Lake', 'Cultural Tours', 'The garden of maidens and an evening by Fateh Sagar Lake.', 499, '3 Hours', 'Easy', 4.5],
      ['Rajasthani Thali & Rooftop Food Trail', 'Food Experiences', 'Dal baati, kachori and rooftop dining facing Lake Pichola.', 999, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Taj Lake Palace, Udaipur', 'Hotel', 'Lake Pichola', 38000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Sea View,Free Breakfast'],
      ['The Oberoi Udaivilas', 'Resort', 'Haridasji Ki Magri', 34000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['Jagat Niwas Palace', 'Homestay', 'Lal Ghat, old city', 5800, 4.6, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Amet Haveli', 'Hotel', 'Outside Chandpole', 6200, 4.5, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Zostel Udaipur', 'Hostel', 'Near Lal Ghat', 649, 4.5, 'Wi-Fi,Sea View'],
      ['Moustache Udaipur', 'Hostel', 'Near Lake Pichola', 599, 4.4, 'Wi-Fi'],
    ],
  },
  jaisalmer: {
    stayArea: 'Inside/near Jaisalmer Fort or Sam dunes camp', food: ['Ker sangri and bajra roti', 'Laal maas', 'Makhania lassi'],
    packing: ['Hat, sunglasses and sunscreen', 'Warm layer for desert nights', 'Sandals for dunes'],
    explore: [
      ['Jaisalmer Fort (Sonar Quila)', 'Cultural Tours', 'The living golden fort — Jain temples, lanes and rooftop views.', 699, '4 Hours', 'Moderate', 4.8],
      ['Sam Sand Dunes Camel Safari & Desert Camp', 'Camping', 'Camel ride at sunset, folk music and a night in a Sam dunes camp.', 2499, '1 Day', 'Easy', 4.7],
      ['Patwon ki Haveli & Old City', 'Cultural Tours', 'The ornate merchant havelis of old Jaisalmer.', 499, '3 Hours', 'Easy', 4.6],
      ['Gadisar Lake Boating', 'Cultural Tours', 'Boating on the historic Gadisar Lake with its temples and gateways.', 399, '2 Hours', 'Easy', 4.5],
      ['Kuldhara Abandoned Village', 'Adventure', 'The mysterious abandoned Paliwal village outside Jaisalmer.', 799, '3 Hours', 'Easy', 4.4],
      ['Desert Folk Evening & Rajasthani Food', 'Food Experiences', 'Folk music, ker sangri and bajra roti under desert stars.', 1199, '4 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Suryagarh, Jaisalmer', 'Resort', 'Kahala Phata, Sam Road', 18500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['The Serai, Jaisalmer', 'Camp', 'Chandan, Thar desert', 32000, 4.9, 'Swimming Pool,Spa,Free Breakfast'],
      ['Hotel Rang Mahal', 'Hotel', 'Near Jaisalmer Fort', 7500, 4.5, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Fifu', 'Hotel', 'Near Jaisalmer Fort', 3200, 4.5, 'Wi-Fi,Free Breakfast'],
      ['Zostel Jaisalmer', 'Hostel', 'Near Jaisalmer Fort', 649, 4.5, 'Wi-Fi'],
      ['Moustache Jaisalmer', 'Hostel', 'Near Gadisar Lake', 599, 4.4, 'Wi-Fi'],
    ],
  },
  agra: {
    stayArea: 'Taj East Gate / Fatehabad Road', food: ['Bedai and jalebi breakfast', 'Agra petha', 'Mughlai kebabs in Sadar Bazaar'],
    packing: ['Comfortable shoes', 'Hat and sunscreen', 'Small bag only for Taj security'],
    explore: [
      ['Taj Mahal at Sunrise', 'Cultural Tours', 'The Taj Mahal in first light from the East Gate — book tickets in advance.', 1250, '4 Hours', 'Easy', 4.9],
      ['Agra Fort', 'Cultural Tours', 'The red-sandstone Mughal fort where Shah Jahan was imprisoned.', 699, '3 Hours', 'Moderate', 4.7],
      ['Mehtab Bagh Sunset View', 'Cultural Tours', 'The Taj across the Yamuna from Mehtab Bagh at sunset.', 399, '2 Hours', 'Easy', 4.6],
      ['Itimad-ud-Daulah (Baby Taj)', 'Cultural Tours', 'The jewel-box tomb that inspired the Taj Mahal’s inlay work.', 499, '2 Hours', 'Easy', 4.6],
      ['Fatehpur Sikri Day Trip', 'Cultural Tours', 'Akbar’s abandoned capital with Buland Darwaza, 40 km from Agra.', 1499, '6 Hours', 'Moderate', 4.7],
      ['Sadar Bazaar Bedai & Petha Food Trail', 'Food Experiences', 'Bedai-jalebi, chaat, kebabs and famous Agra petha.', 699, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['The Oberoi Amarvilas, Agra', 'Hotel', 'Taj East Gate Road', 28000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Taj Hotel & Convention Centre, Agra', 'Hotel', 'Fatehabad Road', 9500, 4.6, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Hotel Taj Resorts', 'Hotel', 'Taj East Gate', 4200, 4.3, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Coral Court Homestay', 'Homestay', 'Dayal Bagh', 3600, 4.7, 'Wi-Fi,Free Breakfast,Parking'],
      ['Zostel Agra', 'Hostel', 'Near Taj East Gate', 599, 4.4, 'Wi-Fi'],
      ['goSTOPS Agra', 'Hostel', 'Near Taj Mahal', 549, 4.3, 'Wi-Fi'],
    ],
  },
  delhi: {
    stayArea: 'Connaught Place / Paharganj / Hauz Khas', food: ['Chandni Chowk parathas and chaat', 'Butter chicken and kebabs', 'Momos and café food in Hauz Khas'],
    packing: ['Walking shoes', 'Light layers — cold winter mornings', 'Metro card or UPI for travel'],
    explore: [
      ['Red Fort & Chandni Chowk Food Walk', 'Food Experiences', 'Red Fort, Jama Masjid lanes and Old Delhi’s legendary street food.', 999, '5 Hours', 'Moderate', 4.7],
      ['India Gate & Kartavya Path', 'Cultural Tours', 'India Gate, Rashtrapati Bhavan view and the ceremonial boulevard.', 399, '3 Hours', 'Easy', 4.6],
      ['Humayun’s Tomb & Nizamuddin', 'Cultural Tours', 'The Mughal garden tomb that inspired the Taj Mahal.', 599, '3 Hours', 'Easy', 4.7],
      ['Qutub Minar & Mehrauli', 'Cultural Tours', 'The 73 m Qutub Minar and the oldest part of Delhi around it.', 599, '3 Hours', 'Moderate', 4.7],
      ['Akshardham Temple', 'Spiritual', 'The grand Akshardham complex on the Yamuna with exhibitions and musical fountain.', 499, '4 Hours', 'Easy', 4.8],
      ['Connaught Place & Khan Market', 'Cultural Tours', 'Colonial arcades, bookshops, cafés and shopping in central Delhi.', 499, '4 Hours', 'Easy', 4.5],
    ],
    stays: [
      ['The Imperial, New Delhi', 'Hotel', 'Janpath, Connaught Place', 18500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Taj Palace, New Delhi', 'Hotel', 'Diplomatic Enclave', 14500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['Hotel Tara Palace', 'Hotel', 'Chandni Chowk, Old Delhi', 3200, 4.2, 'Wi-Fi,Air Conditioning'],
      ['Zostel Delhi', 'Hostel', 'Paharganj', 649, 4.4, 'Wi-Fi'],
      ['goSTOPS Delhi', 'Hostel', 'Near New Delhi station', 599, 4.3, 'Wi-Fi'],
      ['The Hosteller Delhi', 'Hostel', 'Near Saket', 699, 4.4, 'Wi-Fi'],
    ],
  },
  mumbai: {
    stayArea: 'Colaba / Fort / Bandra', food: ['Vada pav and pav bhaji', 'Bhel puri at Chowpatty', 'Seafood and Irani café bun maska'],
    packing: ['Light cottons — humid year-round', 'Umbrella in monsoon', 'Comfortable shoes for local trains'],
    explore: [
      ['Gateway of India & Colaba Walk', 'Cultural Tours', 'The Gateway, Taj Mahal Palace façade and Colaba Causeway shopping.', 499, '3 Hours', 'Easy', 4.7],
      ['Marine Drive & Girgaon Chowpatty', 'Beach Activities', 'The Queen’s Necklace promenade and bhel puri at Chowpatty beach.', 399, '3 Hours', 'Easy', 4.6],
      ['Elephanta Caves Ferry Trip', 'Cultural Tours', 'Ferry from the Gateway to the rock-cut Shiva caves on Elephanta Island.', 999, '5 Hours', 'Moderate', 4.6],
      ['Bandra Bandstand & Linking Road', 'Cultural Tours', 'Sea-facing promenade, Bandra-Worli Sea Link view and street shopping.', 499, '3 Hours', 'Easy', 4.5],
      ['Kanheri Caves, Sanjay Gandhi National Park', 'Trekking', 'Ancient Buddhist caves inside Mumbai’s national park forest.', 799, '5 Hours', 'Moderate', 4.6],
      ['Mumbai Street Food Trail', 'Food Experiences', 'Vada pav, pav bhaji, bhel and Irani café classics.', 899, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['The Taj Mahal Palace, Mumbai', 'Hotel', 'Colaba', 24000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Sea View,Free Breakfast'],
      ['The Oberoi, Mumbai', 'Hotel', 'Nariman Point', 21000, 4.8, 'Wi-Fi,Swimming Pool,Spa,Sea View'],
      ['Trident, Nariman Point', 'Hotel', 'Nariman Point', 14500, 4.7, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Hotel Residency, Fort', 'Hotel', 'Fort, South Mumbai', 5800, 4.3, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Zostel Mumbai', 'Hostel', 'Andheri', 899, 4.4, 'Wi-Fi'],
      ['Backpacker Panda Colaba', 'Hostel', 'Colaba', 999, 4.3, 'Wi-Fi,Air Conditioning'],
    ],
  },
  kolkata: {
    stayArea: 'Park Street / Esplanade', food: ['Kathi rolls on Park Street', 'Mishti doi and rosogolla', 'Kosha mangsho and Bengali thali'],
    packing: ['Light cottons', 'Umbrella in monsoon', 'Walking shoes'],
    explore: [
      ['Victoria Memorial & Maidan', 'Cultural Tours', 'The marble Victoria Memorial and Kolkata’s green Maidan.', 499, '3 Hours', 'Easy', 4.7],
      ['Howrah Bridge & Mullick Ghat Flower Market', 'Cultural Tours', 'Sunrise at Asia’s largest flower market under the Howrah Bridge.', 499, '3 Hours', 'Moderate', 4.6],
      ['Dakshineswar & Belur Math', 'Spiritual', 'The Kali temple at Dakshineswar and Ramakrishna Math across the Hooghly.', 699, '5 Hours', 'Easy', 4.8],
      ['Kumartuli & College Street', 'Cultural Tours', 'Idol-makers’ quarter, boi para book market and Coffee House.', 499, '4 Hours', 'Moderate', 4.6],
      ['Tram Ride & Park Street', 'Cultural Tours', 'A heritage tram ride ending with Park Street cafés and bakeries.', 399, '3 Hours', 'Easy', 4.5],
      ['Bengali Food Trail: Rolls to Mishti', 'Food Experiences', 'Kathi rolls, kosha mangsho, mishti doi and rosogolla.', 999, '3 Hours', 'Easy', 4.8],
    ],
    stays: [
      ['The Oberoi Grand, Kolkata', 'Hotel', 'Chowringhee, Esplanade', 13500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Taj Bengal, Kolkata', 'Hotel', 'Alipore', 12500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['The Park, Kolkata', 'Hotel', 'Park Street', 9500, 4.5, 'Wi-Fi,Swimming Pool,Air Conditioning'],
      ['Calcutta Bungalow', 'Homestay', 'Shyambazar, North Kolkata', 5200, 4.7, 'Wi-Fi,Free Breakfast'],
      ['Hotel Lindsay', 'Hotel', 'New Market, Esplanade', 3400, 4.1, 'Wi-Fi,Air Conditioning'],
      ['Zostel Kolkata', 'Hostel', 'Park Street area', 649, 4.4, 'Wi-Fi'],
    ],
  },
  bengaluru: {
    stayArea: 'MG Road / Indiranagar / Koramangala', food: ['Masala dosa and filter coffee', 'Biryani and kebabs', 'Brewpub and café food'],
    packing: ['Light jacket — pleasant evenings', 'Walking shoes', 'Umbrella for sudden rain'],
    explore: [
      ['Cubbon Park & Vidhana Soudha', 'Cultural Tours', 'Bengaluru’s green heart and the grand Vidhana Soudha legislature.', 399, '3 Hours', 'Easy', 4.6],
      ['Lalbagh Botanical Garden', 'Cultural Tours', 'The 240-acre Lalbagh with its glass house and ancient rock.', 399, '3 Hours', 'Easy', 4.6],
      ['Bangalore Palace', 'Cultural Tours', 'The Tudor-style Bangalore Palace and its wood-panelled interiors.', 699, '3 Hours', 'Easy', 4.4],
      ['ISKCON Temple, Rajajinagar', 'Spiritual', 'One of the largest ISKCON temples, on Hare Krishna Hill.', 299, '2 Hours', 'Easy', 4.7],
      ['Nandi Hills Sunrise Day Trip', 'Adventure', 'Sunrise above the clouds at Nandi Hills, 60 km from Bengaluru.', 1299, '6 Hours', 'Moderate', 4.6],
      ['Heritage Dosa & Filter Coffee Trail', 'Food Experiences', 'Old Bengaluru dosa institutions and filter coffee.', 699, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['The Leela Palace, Bengaluru', 'Hotel', 'Old Airport Road', 16500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['Taj West End, Bengaluru', 'Hotel', 'Race Course Road', 14500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['The Paul Bangalore', 'Hotel', 'Domlur, near Indiranagar', 7200, 4.4, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Chalukya', 'Hotel', 'Race Course Road', 4200, 4.2, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Zostel Bengaluru', 'Hostel', 'Indiranagar', 699, 4.4, 'Wi-Fi'],
      ['The Hosteller Bengaluru', 'Hostel', 'Koramangala', 649, 4.3, 'Wi-Fi'],
    ],
  },
  chennai: {
    stayArea: 'Mylapore / Nungambakkam / Marina side', food: ['Idli-dosa and filter coffee', 'Chettinad chicken', 'Seafood by the Marina'],
    packing: ['Light cottons — hot and humid', 'Hat and sunscreen', 'Slip-on footwear for temples'],
    explore: [
      ['Marina Beach Sunrise', 'Beach Activities', 'Sunrise on one of the world’s longest urban beaches.', 299, '2 Hours', 'Easy', 4.5],
      ['Kapaleeshwarar Temple, Mylapore', 'Spiritual', 'The colourful Dravidian gopuram of Mylapore’s Shiva temple.', 299, '2 Hours', 'Easy', 4.8],
      ['Fort St George & Museum', 'Cultural Tours', 'The first English fortress in India and the Tamil Nadu legislature.', 499, '3 Hours', 'Easy', 4.4],
      ['San Thome Cathedral & Mylapore Walk', 'Cultural Tours', 'The basilica over St Thomas’s tomb and old Mylapore lanes.', 399, '3 Hours', 'Easy', 4.5],
      ['Elliot’s Beach, Besant Nagar', 'Beach Activities', 'Chennai’s café-lined beach and the Ashtalakshmi temple.', 399, '3 Hours', 'Easy', 4.4],
      ['Filter Coffee & Dosa Food Trail', 'Food Experiences', 'Tiffin rooms, filter coffee and Chettinad flavours.', 799, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Taj Coromandel, Chennai', 'Hotel', 'Nungambakkam', 13500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['ITC Grand Chola, Chennai', 'Hotel', 'Guindy', 14500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['The Leela Palace, Chennai', 'Hotel', 'MRC Nagar, Adyar', 15500, 4.8, 'Wi-Fi,Swimming Pool,Sea View,Spa'],
      ['The Residency Towers', 'Hotel', 'T Nagar', 6800, 4.4, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Savera', 'Hotel', 'Mylapore', 4600, 4.2, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Zostel Chennai', 'Hostel', 'Near Nungambakkam', 649, 4.3, 'Wi-Fi'],
    ],
  },
  hyderabad: {
    stayArea: 'Banjara Hills / Abids / Old City for heritage', food: ['Hyderabadi dum biryani', 'Irani chai and Osmania biscuits', 'Haleem in season, kebabs year-round'],
    packing: ['Cottons and hat', 'Walking shoes', 'Light jacket in winter'],
    explore: [
      ['Charminar & Laad Bazaar', 'Cultural Tours', 'The 1591 Charminar and bangle shopping in Laad Bazaar.', 499, '3 Hours', 'Moderate', 4.7],
      ['Golconda Fort', 'Cultural Tours', 'The acoustic marvels and ramparts of Golconda Fort.', 699, '4 Hours', 'Moderate', 4.7],
      ['Qutb Shahi Tombs', 'Cultural Tours', 'The domed royal tombs of the Qutb Shahi sultans near Golconda.', 499, '3 Hours', 'Easy', 4.6],
      ['Hussain Sagar & Lumbini Park', 'Cultural Tours', 'Boating to the Buddha statue in Hussain Sagar lake.', 499, '3 Hours', 'Easy', 4.4],
      ['Salar Jung Museum', 'Cultural Tours', 'One of India’s largest one-man art collections on the Musi river.', 599, '4 Hours', 'Easy', 4.6],
      ['Hyderabadi Biryani & Irani Chai Trail', 'Food Experiences', 'Dum biryani, kebabs, Irani chai and Osmania biscuits.', 999, '3 Hours', 'Easy', 4.8],
    ],
    stays: [
      ['Taj Falaknuma Palace, Hyderabad', 'Hotel', 'Falaknuma, Old City', 34000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['ITC Kohenur, Hyderabad', 'Hotel', 'HITEC City', 13500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Taj Krishna, Hyderabad', 'Hotel', 'Banjara Hills', 11500, 4.6, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['The Park Hyderabad', 'Hotel', 'Somajiguda, Hussain Sagar', 8200, 4.4, 'Wi-Fi,Swimming Pool,Air Conditioning'],
      ['Zostel Hyderabad', 'Hostel', 'Jubilee Hills', 649, 4.4, 'Wi-Fi'],
      ['goSTOPS Hyderabad', 'Hostel', 'Near HITEC City', 599, 4.3, 'Wi-Fi'],
    ],
  },
  kochi: {
    stayArea: 'Fort Kochi', food: ['Kerala seafood and appam with stew', 'Karimeen pollichathu', 'Banana-leaf sadya'],
    packing: ['Light cottons', 'Umbrella', 'Mosquito repellent'],
    explore: [
      ['Fort Kochi Chinese Fishing Nets', 'Cultural Tours', 'The iconic cantilevered Chinese nets and Fort Kochi seafront at sunset.', 399, '3 Hours', 'Easy', 4.6],
      ['Mattancherry Palace & Jew Town', 'Cultural Tours', 'The Dutch Palace murals, Paradesi Synagogue and spice shops of Jew Town.', 499, '3 Hours', 'Easy', 4.6],
      ['St Francis Church & Vasco House Area', 'Spiritual', 'India’s oldest European church, where Vasco da Gama was first buried.', 299, '2 Hours', 'Easy', 4.5],
      ['Kochi Harbour Sunset Cruise', 'Adventure', 'Cruise past Bolgatty and Vallarpadam islands in Kochi harbour.', 899, '2 Hours', 'Easy', 4.5],
      ['Kathakali Performance, Fort Kochi', 'Cultural Tours', 'Make-up demonstration and Kathakali dance-drama at a Fort Kochi centre.', 599, '3 Hours', 'Easy', 4.7],
      ['Kerala Seafood & Appam Food Trail', 'Food Experiences', 'Appam-stew, karimeen and toddy-shop style seafood in Fort Kochi.', 999, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Brunton Boatyard, Kochi', 'Hotel', 'Fort Kochi', 16500, 4.8, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Taj Malabar Resort & Spa, Kochi', 'Resort', 'Willingdon Island', 14500, 4.7, 'Wi-Fi,Swimming Pool,Sea View,Spa'],
      ['Fragrant Nature, Kochi', 'Hotel', 'Fort Kochi', 9800, 4.7, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Old Harbour Hotel', 'Homestay', 'Fort Kochi', 8500, 4.6, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Zostel Kochi', 'Hostel', 'Fort Kochi', 649, 4.4, 'Wi-Fi'],
      ['goSTOPS Kochi', 'Hostel', 'Fort Kochi', 599, 4.3, 'Wi-Fi'],
    ],
  },
  munnar: {
    stayArea: 'Munnar town / Chithirapuram', food: ['Kerala meals on banana leaf', 'Fresh tea and cardamom coffee', 'Homemade chocolates'],
    packing: ['Warm layer — cool evenings', 'Rain jacket', 'Walking shoes'],
    explore: [
      ['Munnar Tea Gardens & Tea Museum', 'Cultural Tours', 'Rolling tea estates and the KDHP Tea Museum in Munnar town.', 599, '4 Hours', 'Easy', 4.6],
      ['Eravikulam National Park, Rajamalai', 'Adventure', 'Nilgiri tahr and shola grasslands in Eravikulam National Park.', 899, '5 Hours', 'Moderate', 4.7],
      ['Mattupetty Dam & Echo Point', 'Cultural Tours', 'Boating at Mattupetty and shouting across Echo Point lake.', 699, '4 Hours', 'Easy', 4.5],
      ['Top Station Viewpoint', 'Trekking', 'The highest viewpoint near Munnar, looking into Tamil Nadu.', 999, '5 Hours', 'Moderate', 4.7],
      ['Lakkam Waterfalls & Spice Garden', 'Adventure', 'Forest waterfall and a guided spice garden walk near Munnar.', 799, '4 Hours', 'Moderate', 4.5],
      ['Kerala Meals & Tea Tasting Trail', 'Food Experiences', 'Banana-leaf meals, fresh teas and homemade chocolates.', 799, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Blanket Hotel & Spa, Munnar', 'Hotel', 'Attukad Waterfall Road', 9800, 4.7, 'Wi-Fi,Mountain View,Spa,Free Breakfast'],
      ['Fragrant Nature, Munnar', 'Resort', 'Pothamedu', 12500, 4.7, 'Wi-Fi,Mountain View,Spa,Free Breakfast'],
      ['Tea County Munnar (KTDC)', 'Hotel', 'Munnar town', 6200, 4.3, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Elysium Gardens Hill Resort', 'Resort', 'Munnar town', 5400, 4.3, 'Wi-Fi,Mountain View,Parking'],
      ['Zostel Munnar', 'Hostel', 'Near Munnar town', 699, 4.4, 'Wi-Fi,Mountain View'],
      ['Munnar tea-estate camp (suggested)', 'Camp', 'Tea estate outskirts', 2200, 4.3, 'Bonfire & BBQ,Free Breakfast,Mountain View', 1],
    ],
  },
  'alleppey-alappuzha': {
    stayArea: 'Houseboat jetty / Marari beach side', food: ['Karimeen pollichathu', 'Kerala sadya', 'Toddy-shop style seafood'],
    packing: ['Light cottons', 'Sunscreen and hat', 'Mosquito repellent'],
    explore: [
      ['Alleppey Houseboat Backwater Cruise', 'Cultural Tours', 'A day (or night) on a kettuvallam houseboat through canals and paddy fields.', 4999, '1 Day', 'Easy', 4.7],
      ['Shikara Canal Ride, Alappuzha', 'Adventure', 'Small-boat ride through narrow village canals a houseboat cannot enter.', 999, '3 Hours', 'Easy', 4.6],
      ['Marari Beach', 'Beach Activities', 'Quiet fishing-village beach 11 km from Alleppey town.', 499, '4 Hours', 'Easy', 4.5],
      ['Alappuzha Beach & Old Pier', 'Beach Activities', 'Sunset at Alappuzha beach beside the 150-year-old pier.', 299, '2 Hours', 'Easy', 4.3],
      ['Pathiramanal Island Boating', 'Adventure', 'Boat to the bird-rich Pathiramanal island in Vembanad Lake.', 1299, '4 Hours', 'Easy', 4.5],
      ['Karimeen & Kerala Meals Food Trail', 'Food Experiences', 'Pearl-spot fish, duck curry and banana-leaf meals.', 999, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Punnamada Resort, Alleppey', 'Resort', 'Punnamada backwaters', 11500, 4.6, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Lake Palace Resort, Alleppey', 'Resort', 'Thirumala ward, backwaters', 9800, 4.5, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Lemon Tree Vembanad Lake Resort', 'Resort', 'Muhamma, Vembanad Lake', 10500, 4.5, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Marari Beach Resort (CGH Earth)', 'Resort', 'Mararikulam', 14500, 4.7, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Zostel Alleppey', 'Hostel', 'Near Alleppey beach', 649, 4.4, 'Wi-Fi'],
      ['Alleppey houseboat stay (suggested)', 'Villa', 'Punnamada jetty', 7500, 4.5, 'Free Breakfast,Air Conditioning', 1],
    ],
  },
  rishikesh: {
    stayArea: 'Tapovan for cafés and yoga', food: ['Chotiwala thali', 'Tapovan bakery cafés', 'Aloo puri breakfast'],
    packing: ['Quick-dry clothes for rafting', 'Modest clothes for ashrams', 'Sandals with grip'],
    explore: [
      ['White-Water Rafting from Shivpuri', 'Adventure', '16 km of Ganga rapids from Shivpuri to Rishikesh with safety kayakers.', 1499, '4 Hours', 'Moderate', 4.8],
      ['Triveni Ghat Ganga Aarti', 'Spiritual', 'Evening aarti on the Ganga at Triveni Ghat.', 299, '2 Hours', 'Easy', 4.7],
      ['Lakshman Jhula & Ram Jhula Walk', 'Cultural Tours', 'Cross the suspension bridges and explore ashram lanes on both banks.', 399, '3 Hours', 'Easy', 4.6],
      ['Beatles Ashram (Chaurasi Kutia)', 'Cultural Tours', 'Graffiti-covered meditation domes where the Beatles stayed in 1968.', 499, '3 Hours', 'Moderate', 4.5],
      ['Neer Garh Waterfall Trek', 'Trekking', 'Forest trail and natural pools at Neer Garh waterfall.', 499, '3 Hours', 'Moderate', 4.5],
      ['Yoga & Tapovan Café Food Trail', 'Food Experiences', 'Morning yoga, then Tapovan’s bakery cafés and thalis.', 799, '4 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Taj Rishikesh Resort & Spa', 'Resort', 'Singtali, Ganga bank', 18500, 4.8, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Anand Kashi by the Ganges', 'Resort', 'Singtali', 16500, 4.7, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Ganga Kinare', 'Hotel', 'Ganga bank, Rishikesh', 8500, 4.5, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Zostel Rishikesh', 'Hostel', 'Tapovan', 649, 4.5, 'Wi-Fi'],
      ['The Hosteller Rishikesh', 'Hostel', 'Tapovan', 599, 4.4, 'Wi-Fi,Bonfire & BBQ'],
      ['Shivpuri riverside camp (suggested)', 'Camp', 'Shivpuri, Ganga bank', 2200, 4.4, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
  haridwar: {
    stayArea: 'Near Har Ki Pauri / Bhupatwala', food: ['Aloo puri at Haridwar bazaar', 'Kachori and lassi', 'Sweets near Har Ki Pauri'],
    packing: ['Modest clothes for temples', 'Slip-on footwear', 'Small bag for temple security'],
    explore: [
      ['Har Ki Pauri Ganga Aarti', 'Spiritual', 'The famous evening aarti where the Ganga leaves the hills at Haridwar.', 299, '2 Hours', 'Easy', 4.9],
      ['Mansa Devi Temple Ropeway', 'Spiritual', 'Ropeway up Bilwa Parvat to the Mansa Devi temple.', 499, '3 Hours', 'Easy', 4.6],
      ['Chandi Devi Temple', 'Spiritual', 'Hilltop Chandi Devi temple across the Ganga, by ropeway or trek.', 599, '4 Hours', 'Moderate', 4.6],
      ['Daksha Mahadev Temple, Kankhal', 'Spiritual', 'The ancient Daksha temple and Kankhal’s ashrams south of Haridwar.', 399, '3 Hours', 'Easy', 4.5],
      ['Rajaji National Park Safari', 'Adventure', 'Jeep safari for elephants and birds in Rajaji, near Haridwar.', 2499, '5 Hours', 'Easy', 4.5],
      ['Haridwar Bazaar Food Trail', 'Food Experiences', 'Aloo puri, kachori, lassi and sweets in the old bazaar.', 599, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Pilibhit House, Haridwar', 'Hotel', 'Ganga bank, Haridwar', 14500, 4.7, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Haveli Hari Ganga', 'Homestay', 'Ram Ghat, Har Ki Pauri', 6800, 4.5, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Hotel Ganga Lahari', 'Hotel', 'Har Ki Pauri', 5600, 4.4, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Hotel Alpana', 'Hotel', 'Near Har Ki Pauri', 3200, 4.1, 'Wi-Fi,Air Conditioning'],
      ['Haridwar backpackers hostel (suggested)', 'Hostel', 'Bhupatwala', 599, 4.2, 'Wi-Fi', 1],
      ['Ganga-side camp, outskirts (suggested)', 'Camp', 'Chilla, Rajaji side', 2400, 4.3, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
  amritsar: {
    stayArea: 'Near Golden Temple / Ranjit Avenue', food: ['Amritsari kulcha with chole', 'Sweet lassi', 'Langar at the Golden Temple'],
    packing: ['Head covering for the Golden Temple', 'Walking shoes', 'Warm layer in winter'],
    explore: [
      ['Golden Temple (Sri Harmandir Sahib)', 'Spiritual', 'The golden Harmandir Sahib and its community kitchen, open to all.', 299, '3 Hours', 'Easy', 4.9],
      ['Jallianwala Bagh', 'Cultural Tours', 'The memorial garden of the 1919 massacre, minutes from the Golden Temple.', 299, '2 Hours', 'Easy', 4.7],
      ['Wagah Border Ceremony', 'Cultural Tours', 'The daily flag-lowering ceremony at the India–Pakistan border.', 799, '5 Hours', 'Easy', 4.7],
      ['Partition Museum, Town Hall', 'Cultural Tours', 'Stories and artefacts of the 1947 Partition in Amritsar’s Town Hall.', 399, '2 Hours', 'Easy', 4.7],
      ['Gobindgarh Fort', 'Cultural Tours', 'Maharaja Ranjit Singh’s fort with shows and museums.', 599, '3 Hours', 'Easy', 4.4],
      ['Amritsari Kulcha & Lassi Food Trail', 'Food Experiences', 'Kulcha-chole, lassi and old-city sweets.', 699, '3 Hours', 'Easy', 4.8],
    ],
    stays: [
      ['Taj Swarna, Amritsar', 'Hotel', 'Near Golden Temple', 9500, 4.6, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hyatt Regency Amritsar', 'Hotel', 'Mall Road', 8500, 4.5, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Ranjit’s Svaasa', 'Homestay', 'Mall Road heritage house', 7200, 4.6, 'Wi-Fi,Free Breakfast,Parking'],
      ['Hotel City Heart', 'Hotel', 'Near Golden Temple', 3400, 4.2, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['goSTOPS Amritsar', 'Hostel', 'Near Golden Temple', 549, 4.3, 'Wi-Fi'],
      ['Amritsar backpackers hostel (suggested)', 'Hostel', 'Ranjit Avenue', 599, 4.2, 'Wi-Fi', 1],
    ],
  },
  srinagar: {
    stayArea: 'Dal Lake boulevard / houseboat', food: ['Kashmiri wazwan', 'Kahwa and bakery items', 'Rogan josh and gushtaba'],
    packing: ['Warm layers', 'Walking shoes', 'ID for checkpoints'],
    explore: [
      ['Dal Lake Shikara Ride', 'Cultural Tours', 'Shikara through Dal Lake’s floating gardens and markets.', 899, '2 Hours', 'Easy', 4.8],
      ['Mughal Gardens: Nishat & Shalimar Bagh', 'Cultural Tours', 'Terraced Mughal gardens on the eastern shore of Dal Lake.', 599, '4 Hours', 'Easy', 4.6],
      ['Shankaracharya Temple', 'Spiritual', 'Hilltop Shiva temple with panoramic views over Srinagar.', 399, '3 Hours', 'Moderate', 4.6],
      ['Hazratbal Shrine & Dal Lake North Shore', 'Spiritual', 'The white-marble Hazratbal shrine on Dal Lake’s north shore.', 399, '3 Hours', 'Easy', 4.6],
      ['Old City: Jamia Masjid & Bazaars', 'Cultural Tours', 'The wooden-pillared Jamia Masjid and old Srinagar bazaars.', 499, '4 Hours', 'Moderate', 4.5],
      ['Wazwan & Kahwa Food Trail', 'Food Experiences', 'Rogan josh, gushtaba, kahwa and Kashmiri bakery.', 1299, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['The Lalit Grand Palace, Srinagar', 'Hotel', 'Gupkar Road', 16500, 4.7, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking'],
      ['Vivanta Dal View, Srinagar', 'Hotel', 'Kralsangri, Dal Lake view', 14500, 4.6, 'Wi-Fi,Mountain View,Spa,Free Breakfast'],
      ['Hotel Heevan, Srinagar', 'Hotel', 'Boulevard Road, Dal Lake', 6800, 4.3, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Hotel Dar-Es-Salam', 'Homestay', 'Nigeen Lake side', 6200, 4.6, 'Wi-Fi,Free Breakfast,Parking'],
      ['Dal Lake houseboat stay (suggested)', 'Villa', 'Dal Lake', 4500, 4.4, 'Free Breakfast,Sea View', 1],
      ['Srinagar backpackers hostel (suggested)', 'Hostel', 'Rajbagh', 699, 4.2, 'Wi-Fi', 1],
    ],
  },
  leh: {
    stayArea: 'Leh town, first 2 nights for acclimatisation', food: ['Thukpa and skyu', 'Butter tea and apricot products', 'Tibetan bread and momos'],
    packing: ['Heavy warm layers and gloves', 'Sunscreen and lip balm', 'Personal medicines — high altitude'],
    explore: [
      ['Leh Palace & Old Town', 'Cultural Tours', 'The nine-storey Leh Palace and old-town lanes above the bazaar.', 499, '3 Hours', 'Moderate', 4.6],
      ['Shanti Stupa Sunset', 'Spiritual', 'The white Shanti Stupa above Leh at sunset.', 399, '2 Hours', 'Moderate', 4.7],
      ['Thiksey Monastery Morning Prayers', 'Spiritual', 'Dawn prayers at Thiksey, Ladakh’s most photographed monastery.', 899, '4 Hours', 'Easy', 4.8],
      ['Hemis Monastery Day Trip', 'Cultural Tours', 'Ladakh’s largest monastery in a side valley of the Indus.', 1299, '5 Hours', 'Easy', 4.7],
      ['Khardung La Pass Drive', 'Adventure', 'Drive to one of the world’s highest motorable passes above Leh.', 1999, '5 Hours', 'Easy', 4.7],
      ['Magnetic Hill & Indus–Zanskar Sangam', 'Adventure', 'The magnetic hill illusion and the two-colour river confluence.', 1499, '5 Hours', 'Easy', 4.5],
    ],
    stays: [
      ['The Grand Dragon Ladakh', 'Hotel', 'Old Road, Leh', 12500, 4.7, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Hotel Ladakh Sarai', 'Resort', 'Saboo village, near Leh', 9800, 4.6, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Hotel Singge Palace', 'Hotel', 'Leh town', 5800, 4.3, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Zostel Leh', 'Hostel', 'Leh town', 799, 4.4, 'Wi-Fi,Mountain View'],
      ['The Hosteller Leh', 'Hostel', 'Leh town', 749, 4.3, 'Wi-Fi'],
      ['Leh garden camp (suggested)', 'Camp', 'Choglamsar, Indus bank', 2600, 4.3, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
  hampi: {
    stayArea: 'Hampi bazaar side or Virupapur across the river', food: ['Banana-leaf meals', 'Café breakfasts in Virupapur', 'South Indian tiffin'],
    packing: ['Hat, sunscreen and water bottle', 'Walking shoes for ruins', 'Torch for early starts'],
    explore: [
      ['Virupaksha Temple & Hampi Bazaar', 'Spiritual', 'The living Virupaksha temple at the heart of the Hampi ruins.', 499, '3 Hours', 'Easy', 4.8],
      ['Vittala Temple & Stone Chariot', 'Cultural Tours', 'Hampi’s famous stone chariot and musical pillars.', 699, '4 Hours', 'Moderate', 4.9],
      ['Matanga Hill Sunrise Trek', 'Trekking', 'Sunrise over the boulder landscape from Matanga Hill.', 499, '3 Hours', 'Moderate', 4.8],
      ['Royal Enclosure & Lotus Mahal', 'Cultural Tours', 'Palace bases, stepped tank and the Lotus Mahal in the royal centre.', 599, '4 Hours', 'Moderate', 4.6],
      ['Coracle Ride on the Tungabhadra', 'Adventure', 'Round-boat ride past riverside shrines and boulders.', 699, '2 Hours', 'Easy', 4.5],
      ['Virupapur Café & Banana-Leaf Meals', 'Food Experiences', 'Slow café food across the river and banana-leaf meals.', 699, '3 Hours', 'Easy', 4.5],
    ],
    stays: [
      ['Evolve Back, Kamalapura Palace', 'Resort', 'Kamalapura, near Hampi', 26000, 4.9, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Heritage Resort Hampi', 'Resort', 'Hosapete road', 9500, 4.5, 'Wi-Fi,Swimming Pool,Free Breakfast,Parking'],
      ['Hotel Malligi, Hosapete', 'Hotel', 'Hosapete town', 5200, 4.3, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Zostel Hampi', 'Hostel', 'Near Hampi ruins', 649, 4.4, 'Wi-Fi'],
      ['goSTOPS Hampi', 'Hostel', 'Near Virupapur', 599, 4.3, 'Wi-Fi,Bonfire & BBQ'],
      ['Virupapur homestay (suggested)', 'Homestay', 'Virupapur Gadde', 1400, 4.4, 'Free Breakfast', 1],
    ],
  },
  mysuru: {
    stayArea: 'Near Mysore Palace / Devaraja Market', food: ['Mysore pak', 'Mysore masala dosa', 'Filter coffee'],
    packing: ['Cottons', 'Walking shoes', 'Light jacket in winter'],
    explore: [
      ['Mysore Palace', 'Cultural Tours', 'The illuminated Amba Vilas Palace of the Wodeyars.', 699, '3 Hours', 'Easy', 4.8],
      ['Chamundi Hill & Nandi Statue', 'Spiritual', 'Chamundeshwari temple and the giant Nandi on Chamundi Hill.', 499, '3 Hours', 'Moderate', 4.6],
      ['Brindavan Gardens Evening', 'Cultural Tours', 'Terraced gardens and musical fountain below KRS Dam.', 699, '4 Hours', 'Easy', 4.4],
      ['St Philomena’s Cathedral', 'Spiritual', 'One of India’s tallest churches, in neo-Gothic style.', 299, '2 Hours', 'Easy', 4.5],
      ['Devaraja Market Walk', 'Cultural Tours', 'Flowers, spices, silk and sandalwood in Mysuru’s royal market.', 399, '2 Hours', 'Easy', 4.5],
      ['Mysore Pak & Dosa Food Trail', 'Food Experiences', 'Mysore pak, masala dosa and filter coffee institutions.', 699, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Radisson Blu Plaza, Mysore', 'Hotel', 'Near Mysore Palace', 9500, 4.6, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Royal Orchid Metropole, Mysuru', 'Hotel', 'Jhansi Rani Lakshmibai Road', 7800, 4.5, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Hotel Pai Vista, Mysuru', 'Hotel', 'Near Mysore Palace', 4800, 4.3, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Hotel Sandesh The Prince', 'Hotel', 'Nazarbad', 5600, 4.3, 'Wi-Fi,Swimming Pool,Free Breakfast'],
      ['Zostel Mysore', 'Hostel', 'Near Devaraja Market', 599, 4.4, 'Wi-Fi'],
      ['Mysuru heritage homestay (suggested)', 'Homestay', 'Lakshmipuram', 2800, 4.5, 'Wi-Fi,Free Breakfast', 1],
    ],
  },
  ooty: {
    stayArea: 'Near Charing Cross / Ooty Lake', food: ['Homemade chocolates', 'Nilgiri tea', 'South Indian meals and bakery items'],
    packing: ['Warm jacket — cold evenings', 'Walking shoes', 'Umbrella'],
    explore: [
      ['Nilgiri Mountain Railway Toy Train', 'Cultural Tours', 'The UNESCO-listed rack railway from Mettupalayam to Ooty.', 899, '5 Hours', 'Easy', 4.8],
      ['Ooty Lake Boating', 'Adventure', 'Boating on Ooty Lake with eucalyptus groves around.', 499, '2 Hours', 'Easy', 4.3],
      ['Government Botanical Gardens', 'Cultural Tours', 'Terraced gardens, fern house and the fossil tree trunk.', 399, '3 Hours', 'Easy', 4.6],
      ['Doddabetta Peak Viewpoint', 'Trekking', 'The highest peak in the Nilgiris above Ooty.', 599, '3 Hours', 'Moderate', 4.5],
      ['Rose Garden & Thread Garden', 'Cultural Tours', 'Thousands of rose varieties on the slopes of Elk Hill.', 399, '2 Hours', 'Moderate', 4.4],
      ['Tea & Homemade Chocolate Trail', 'Food Experiences', 'Nilgiri tea tasting and Ooty’s famous homemade chocolates.', 699, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Taj Savoy, Ooty', 'Hotel', 'Sylks Road', 13500, 4.7, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Sterling Ooty Fern Hill', 'Resort', 'Fern Hill', 8500, 4.4, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Hotel Lakeview, Ooty', 'Hotel', 'West Lake Road', 5200, 4.2, 'Wi-Fi,Mountain View,Parking'],
      ['King’s Cliff, Ooty', 'Homestay', 'Havelock Road', 6800, 4.5, 'Wi-Fi,Free Breakfast,Mountain View'],
      ['Zostel Ooty', 'Hostel', 'Near Charing Cross', 699, 4.4, 'Wi-Fi,Mountain View'],
      ['goSTOPS Ooty', 'Hostel', 'Near Ooty Lake', 649, 4.3, 'Wi-Fi'],
    ],
  },
  kanyakumari: {
    stayArea: 'Near the beach / temple area', food: ['Fresh seafood meals', 'Banana chips and halwa', 'Filter coffee'],
    packing: ['Light cottons and hat', 'Sunscreen', 'Slip-on footwear'],
    explore: [
      ['Vivekananda Rock Memorial Ferry', 'Spiritual', 'Ferry to the rock where Swami Vivekananda meditated, off the southern tip.', 499, '3 Hours', 'Easy', 4.8],
      ['Sunrise Where Three Seas Meet', 'Beach Activities', 'Watch the sun rise over the confluence of three seas at Kanyakumari.', 299, '2 Hours', 'Easy', 4.8],
      ['Kumari Amman Temple', 'Spiritual', 'The seaside temple of Goddess Kanyakumari at the land’s end.', 299, '2 Hours', 'Easy', 4.7],
      ['Thiruvalluvar Statue', 'Cultural Tours', 'The 133-foot statue of the Tamil poet-saint Thiruvalluvar.', 399, '2 Hours', 'Easy', 4.6],
      ['Gandhi Memorial & Sunset Point', 'Cultural Tours', 'The Gandhi Mandapam and Kanyakumari’s famous sunset.', 299, '2 Hours', 'Easy', 4.5],
      ['Seafood & Banana Chips Food Trail', 'Food Experiences', 'Coastal seafood meals, banana chips and Tirunelveli halwa.', 799, '3 Hours', 'Easy', 4.5],
    ],
  },
  puri: {
    stayArea: 'Near Jagannath Temple / Marine Drive beach', food: ['Jagannath mahaprasad', 'Seafood on Marine Drive', 'Chhena poda sweets'],
    packing: ['Modest clothes for the temple', 'Slip-on footwear', 'Sunscreen for the beach'],
    explore: [
      ['Jagannath Temple Darshan, Puri', 'Spiritual', 'Darshan at the Jagannath Temple, one of the Char Dham.', 399, '3 Hours', 'Easy', 4.9],
      ['Puri Beach Sunrise & Golden Beach', 'Beach Activities', 'Sunrise and morning walks on Puri’s Golden Beach.', 299, '2 Hours', 'Easy', 4.6],
      ['Konark Sun Temple Day Trip', 'Cultural Tours', 'The 13th-century chariot-shaped Sun Temple at Konark.', 1299, '6 Hours', 'Moderate', 4.8],
      ['Chilika Lake Dolphins, Satapada', 'Adventure', 'Boat ride to spot Irrawaddy dolphins in Chilika lagoon.', 1499, '6 Hours', 'Easy', 4.6],
      ['Raghurajpur Art Village', 'Cultural Tours', 'Pattachitra painters’ village near Puri.', 799, '4 Hours', 'Easy', 4.7],
      ['Mahaprasad & Seafood Food Trail', 'Food Experiences', 'Temple mahaprasad, seafood and chhena poda.', 799, '3 Hours', 'Easy', 4.7],
    ],
    stays: [
      ['Mayfair Heritage, Puri', 'Resort', 'Marine Drive', 11500, 4.6, 'Wi-Fi,Swimming Pool,Sea View,Free Breakfast'],
      ['Toshali Sands, Puri', 'Resort', 'Konark Marine Drive', 8500, 4.4, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['Hotel Holiday Resort, Puri', 'Hotel', 'Marine Drive beach', 6200, 4.3, 'Wi-Fi,Swimming Pool,Sea View'],
      ['Hotel Sonar Bangla, Puri', 'Hotel', 'Marine Drive', 4800, 4.2, 'Wi-Fi,Sea View,Free Breakfast'],
      ['Puri backpackers hostel (suggested)', 'Hostel', 'Near Golden Beach', 599, 4.2, 'Wi-Fi', 1],
      ['Puri family homestay (suggested)', 'Homestay', 'Near Jagannath Temple', 2200, 4.4, 'Wi-Fi,Free Breakfast', 1],
    ],
  },
  shillong: {
    stayArea: 'Police Bazar / Laitumkhrah', food: ['Khasi jadoh (rice and meat)', 'Dohneiiong pork curry', 'Café food and local pineapples'],
    packing: ['Rain jacket', 'Warm layer', 'Grip shoes for waterfalls'],
    explore: [
      ['Ward’s Lake & Police Bazar', 'Cultural Tours', 'Boating on Ward’s Lake and Shillong’s main market streets.', 399, '3 Hours', 'Easy', 4.5],
      ['Don Bosco Museum', 'Cultural Tours', 'Seven floors on the cultures of North-East India.', 499, '3 Hours', 'Moderate', 4.7],
      ['Elephant Falls', 'Adventure', 'The three-tiered Elephant Falls on the outskirts of Shillong.', 599, '3 Hours', 'Moderate', 4.5],
      ['Umiam Lake Boating', 'Adventure', 'Boating and viewpoints at Umiam (Barapani) Lake.', 899, '4 Hours', 'Easy', 4.6],
      ['Laitlum Canyons Day Trip', 'Trekking', 'Dramatic canyon views and village trails at Laitlum.', 1299, '6 Hours', 'Moderate', 4.8],
      ['Khasi Food & Café Music Trail', 'Food Experiences', 'Jadoh, dohneiiong and Shillong’s café-music scene.', 899, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Ri Kynjai – Serenity by the Lake', 'Resort', 'Umiam Lake', 13500, 4.7, 'Wi-Fi,Mountain View,Free Breakfast,Parking'],
      ['Hotel Polo Towers, Shillong', 'Hotel', 'Polo Grounds', 7800, 4.4, 'Wi-Fi,Free Breakfast,Air Conditioning'],
      ['Hotel Centre Point, Shillong', 'Hotel', 'Police Bazar', 5600, 4.2, 'Wi-Fi,Free Breakfast'],
      ['Café Shillong Bed & Breakfast', 'Homestay', 'Laitumkhrah', 4200, 4.5, 'Wi-Fi,Free Breakfast'],
      ['Zostel Shillong', 'Hostel', 'Near Police Bazar', 699, 4.3, 'Wi-Fi'],
      ['Shillong pine homestay (suggested)', 'Homestay', 'Upper Shillong', 2600, 4.5, 'Wi-Fi,Mountain View,Free Breakfast', 1],
    ],
  },
  gangtok: {
    stayArea: 'Near MG Marg', food: ['Momos and thukpa', 'Phagshapa pork curry', 'Butter tea and bakery items'],
    packing: ['Warm jacket', 'ID and photos for Nathu La permit', 'Walking shoes'],
    explore: [
      ['MG Marg Promenade, Gangtok', 'Cultural Tours', 'Gangtok’s pedestrian heart — cafés, shops and mountain views.', 299, '3 Hours', 'Easy', 4.6],
      ['Rumtek Monastery', 'Spiritual', 'The seat of the Karmapa, Sikkim’s largest monastery.', 799, '4 Hours', 'Moderate', 4.8],
      ['Tsomgo Lake Day Trip', 'Adventure', 'The sacred glacial Tsomgo Lake on the Nathu La road.', 1799, '6 Hours', 'Easy', 4.7],
      ['Nathu La Pass Day Trip (Permit)', 'Adventure', 'The India–China border pass at 14,140 ft — permit required.', 2499, '1 Day', 'Moderate', 4.8],
      ['Tashi Viewpoint & Ganesh Tok', 'Cultural Tours', 'Kanchenjunga viewpoints around Gangtok.', 599, '3 Hours', 'Easy', 4.5],
      ['Momos & Thukpa Food Trail', 'Food Experiences', 'Sikkimese momos, thukpa and bakery stops near MG Marg.', 699, '3 Hours', 'Easy', 4.6],
    ],
    stays: [
      ['Mayfair Spa Resort & Casino, Gangtok', 'Resort', 'Ranipool', 14500, 4.6, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast'],
      ['The Elgin Nor-Khill, Gangtok', 'Hotel', 'Near Raj Bhavan', 11500, 4.6, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Summit Norling Resort, Gangtok', 'Resort', 'Near MG Marg', 7200, 4.3, 'Wi-Fi,Mountain View,Free Breakfast'],
      ['Hotel Sonam Delek, Gangtok', 'Hotel', 'Near MG Marg', 4600, 4.3, 'Wi-Fi,Mountain View'],
      ['Zostel Gangtok', 'Hostel', 'Near MG Marg', 699, 4.4, 'Wi-Fi,Mountain View'],
      ['Gangtok family homestay (suggested)', 'Homestay', 'Tadong', 2400, 4.5, 'Wi-Fi,Free Breakfast', 1],
    ],
  },
  netarhat: {
    stayArea: 'Netarhat town, near Prabhat Vihar', food: ['Jharkhandi thali and litti', 'Local forest honey', 'Simple homestay meals'],
    packing: ['Warm jacket — cold mornings', 'Torch for sunrise walks', 'Walking shoes'],
    explore: [
      ['Magnolia Point Sunset, Netarhat', 'Adventure', 'Netarhat’s famous sunset over the Chotanagpur hills from Magnolia Point.', 499, '3 Hours', 'Easy', 4.8],
      ['Upper Ghaghri Falls', 'Adventure', 'The upper Ghaghri waterfall in the Netarhat forests.', 599, '3 Hours', 'Moderate', 4.5],
      ['Lower Ghaghri Falls Trek', 'Trekking', 'Forest trek down to the Lower Ghaghri falls.', 799, '5 Hours', 'Challenging', 4.6],
      ['Koel Viewpoint', 'Cultural Tours', 'Views over the Koel river valley from the Netarhat plateau edge.', 399, '2 Hours', 'Easy', 4.6],
      ['Netarhat Pine Forest Walk', 'Trekking', 'Quiet walks through Netarhat’s pine and sal forests.', 399, '3 Hours', 'Easy', 4.5],
      ['Netarhat Sunrise Point (Prabhat Vihar)', 'Adventure', 'Sunrise over misty hills — why Netarhat is the Queen of Chotanagpur.', 399, '2 Hours', 'Easy', 4.7],
    ],
  },
  ranchi: {
    stayArea: 'Main Road / Lalpur', food: ['Litti chokha', 'Jharkhandi thali', 'Street chaat on Main Road'],
    packing: ['Walking shoes for waterfall steps', 'Rain cover in monsoon', 'Light jacket in winter'],
    explore: [
      ['Hundru Falls Day Trip', 'Adventure', 'The Subarnarekha plunging 98 m at Hundru Falls near Ranchi.', 999, '5 Hours', 'Moderate', 4.6],
      ['Dassam Falls', 'Adventure', 'The Kanchi river’s Dassam Falls, 40 km from Ranchi.', 999, '5 Hours', 'Moderate', 4.5],
      ['Jonha Falls & Gautamdhara', 'Trekking', 'Steps down to Jonha Falls and the Gautamdhara temple.', 899, '5 Hours', 'Moderate', 4.4],
      ['Rock Garden & Kanke Dam', 'Cultural Tours', 'Sculpted rock garden above Kanke Dam in Ranchi.', 399, '3 Hours', 'Easy', 4.3],
      ['Jagannath Temple, Ranchi', 'Spiritual', 'The hilltop Jagannath temple, Ranchi’s Rath Yatra centre.', 299, '2 Hours', 'Moderate', 4.5],
      ['Litti Chokha & Main Road Food Trail', 'Food Experiences', 'Litti chokha, chaat and sweets along Ranchi’s Main Road.', 599, '3 Hours', 'Easy', 4.5],
    ],
  },
  patna: {
    stayArea: 'Fraser Road / Gandhi Maidan', food: ['Litti chokha', 'Patna chaat and sweets', 'Bihari thali'],
    packing: ['Cottons', 'Walking shoes', 'Light jacket in winter'],
    explore: [
      ['Golghar, Patna', 'Cultural Tours', 'The 1786 beehive granary with Ganga views from the top.', 299, '2 Hours', 'Moderate', 4.4],
      ['Takht Sri Patna Sahib', 'Spiritual', 'The birthplace gurudwara of Guru Gobind Singh in Patna City.', 399, '3 Hours', 'Easy', 4.8],
      ['Bihar Museum', 'Cultural Tours', 'Patna’s modern museum of Bihar’s history and art.', 499, '3 Hours', 'Easy', 4.6],
      ['Mahavir Mandir, Patna', 'Spiritual', 'One of India’s most visited Hanuman temples, by Patna Junction.', 299, '2 Hours', 'Easy', 4.7],
      ['Gandhi Ghat Ganga Aarti & Boat', 'Spiritual', 'Evening aarti and a Ganga boat ride at Gandhi Ghat.', 499, '3 Hours', 'Easy', 4.5],
      ['Litti Chokha Food Trail, Patna', 'Food Experiences', 'Litti chokha, chaat and Bihari sweets across Patna.', 599, '3 Hours', 'Easy', 4.6],
    ],
  },
  bhagalpur: {
    name: 'Bhagalpur', state: 'Bihar', perDay: 1400, bestSeason: 'October to March',
    description: 'Silk city on the Ganga in eastern Bihar, gateway to Vikramshila ruins and the Gangetic dolphin sanctuary.',
    stayArea: 'Near Bhagalpur Junction / Tilkamanjhi', food: ['Litti chokha and Bihari thali', 'Bhagalpuri sweets and chaat', 'River fish curry'],
    packing: ['Cottons', 'Walking shoes', 'Light jacket in winter'],
    explore: [
      ['Vikramshila University Ruins', 'Cultural Tours', 'Excavated ruins of the ancient Vikramshila Mahavihara near Antichak, about 50 km from Bhagalpur.', 999, '6 Hours', 'Moderate', 4.6],
      ['Ajgaibinath Dham, Sultanganj', 'Spiritual', 'The Shiva temple on a rock in the Ganga at Sultanganj, start of the Shravani Mela kanwar route.', 699, '5 Hours', 'Easy', 4.7],
      ['Gangetic Dolphin Sanctuary Boat Ride', 'Adventure', 'Boat on the Ganga in the Vikramshila Gangetic Dolphin Sanctuary to spot river dolphins.', 899, '3 Hours', 'Easy', 4.6],
      ['Kuppa Ghat & Ganga Riverside', 'Spiritual', 'The historic Kuppa Ghat and riverside ashrams on the Bhagalpur Ganga front.', 299, '2 Hours', 'Easy', 4.4],
      ['Budhanath Temple, Bhagalpur', 'Spiritual', 'The old Shiva temple at Budhanath, among Bhagalpur’s most revered shrines.', 299, '2 Hours', 'Easy', 4.5],
      ['Bhagalpur Tussar Silk Weaving', 'Cultural Tours', 'See Bhagalpur’s famous tussar silk weaving and shop with local weavers; finish with Bihari snacks.', 599, '3 Hours', 'Easy', 4.5],
    ],
    stays: [
      ['Hotel Rajhans International (suggested)', 'Hotel', 'Near Bhagalpur Junction', 2800, 4.1, 'Wi-Fi,Air Conditioning,Parking', 1],
      ['Bhagalpur Grand Hotel (suggested)', 'Hotel', 'Tilkamanjhi', 2400, 4.0, 'Wi-Fi,Air Conditioning', 1],
      ['Bhagalpur Backpackers Hostel (suggested)', 'Hostel', 'Near station road', 549, 4.0, 'Wi-Fi', 1],
      ['Bhagalpur Family Homestay (suggested)', 'Homestay', 'Barari', 1500, 4.3, 'Wi-Fi,Free Breakfast', 1],
      ['Ganga View Villa, Bhagalpur (suggested)', 'Villa', 'Kuppa Ghat side', 4200, 4.2, 'Wi-Fi,Parking,Air Conditioning', 1],
      ['Bhagalpur Riverside Camp (suggested)', 'Camp', 'Ganga bank outskirts', 1600, 4.1, 'Bonfire & BBQ,Free Breakfast', 1],
    ],
  },
};

// Extra all-India city coverage (51 more cities with real famous sights)
// plus Bokaro. These override generic catalogue templates where present.
const BOKARO = {
  name: 'Bokaro', state: 'Jharkhand', perDay: 1400, bestSeason: 'October to March',
  description: 'Steel city of Jharkhand with City Park, Bokaro Steel Plant township and Damodar river surroundings.',
  stayArea: 'City Centre / Sector 4', food: ['Litti chokha', 'Jharkhandi thali', 'Bokaro chaat and sweets'],
  packing: ['Cottons', 'Walking shoes', 'Light jacket in winter'],
  explore: [
    ['City Park, Bokaro', 'Cultural Tours', 'Bokaro’s large landscaped City Park with lake and musical fountain area.', 299, '3 Hours', 'Easy', 4.4],
    ['Jagannath Temple, Bokaro', 'Spiritual', 'The Jagannath temple in Sector 4, centre of Bokaro Rath Yatra.', 299, '2 Hours', 'Easy', 4.5],
    ['Bokaro Steel Plant Township Drive', 'Cultural Tours', 'Planned sectors, wide avenues and the steel-city story of Bokaro.', 399, '3 Hours', 'Easy', 4.3],
    ['Garga Dam & Riverside', 'Adventure', 'Dam and riverside picnic spot near Bokaro.', 499, '3 Hours', 'Easy', 4.3],
    ['Tenughat Dam Day Trip', 'Adventure', 'The Damodar river Tenughat Dam, a popular day trip from Bokaro.', 899, '5 Hours', 'Easy', 4.5],
    ['Bokaro Food Trail: Litti & Chaat', 'Food Experiences', 'Litti chokha, chaat and sweets around City Centre.', 499, '3 Hours', 'Easy', 4.4],
  ],
  stays: [
    ['Hotel Hans Regency, Bokaro (suggested)', 'Hotel', 'City Centre', 2600, 4.1, 'Wi-Fi,Air Conditioning,Parking', 1],
    ['Bokaro Grand Hotel (suggested)', 'Hotel', 'Sector 4', 2200, 4.0, 'Wi-Fi,Air Conditioning', 1],
    ['Bokaro Backpackers Hostel (suggested)', 'Hostel', 'Near bus stand', 549, 4.0, 'Wi-Fi', 1],
    ['Bokaro Family Homestay (suggested)', 'Homestay', 'Sector 9', 1500, 4.3, 'Wi-Fi,Free Breakfast', 1],
    ['Damodar View Villa, Bokaro (suggested)', 'Villa', 'Riverside outskirts', 4200, 4.2, 'Wi-Fi,Parking,Air Conditioning', 1],
    ['Bokaro Nature Camp (suggested)', 'Camp', 'Garga side outskirts', 1600, 4.1, 'Bonfire & BBQ,Free Breakfast', 1],
  ],
};
for (const [slug, data] of Object.entries({ ...EXTRA_CITIES_A, ...EXTRA_CITIES_B, bokaro: BOKARO })) {
  CURATED[slug] = { ...(CURATED[slug] || {}), ...data };
}
// Distinct real-property stays for Ranchi / Patna / Bokaro (prices estimated)
CURATED.ranchi = { ...(CURATED.ranchi || {}), stays: [
  ['Radisson Blu Hotel, Ranchi', 'Hotel', 'Main Road, near Ranchi station', 6500, 4.5, 'Wi-Fi,Swimming Pool,Spa,Free Breakfast,Parking', 0, 'Upscale hotel on Main Road with pool, spa and multiple restaurants; easy for station and airport.'],
  ['Chanakya BNR Hotel, Ranchi', 'Hotel', 'Station Road', 4200, 4.3, 'Wi-Fi,Air Conditioning,Free Breakfast,Parking', 0, 'Heritage railway-era hotel by Ranchi station with lawns and old-world rooms.'],
  ['Le Lac Sarovar Portico, Ranchi', 'Hotel', 'Near Ranchi Lake / Main Road', 4800, 4.4, 'Wi-Fi,Air Conditioning,Free Breakfast', 0, 'Business hotel near Ranchi Lake, popular for family stays and events.'],
  ['Hotel Capitol Hill, Ranchi', 'Hotel', 'Main Road', 3800, 4.2, 'Wi-Fi,Air Conditioning,Parking', 0, 'Central Main Road hotel, walkable to markets and food streets.'],
  ['Hotel Yuvraj Palace, Ranchi (suggested)', 'Hotel', 'Doranda', 2400, 4.0, 'Wi-Fi,Air Conditioning,Parking', 1, 'Suggested budget-mid hotel in Doranda — verify current price and reviews.'],
  ['Nomad Nest Hostel, Ranchi (suggested)', 'Hostel', 'Near Lalpur', 599, 4.3, 'Wi-Fi', 1, 'Suggested backpacker dorm near Lalpur cafes; verify before booking.'],
]};
CURATED.patna = { ...(CURATED.patna || {}), stays: [
  ['Hotel Maurya, Patna', 'Hotel', 'Fraser Road', 5500, 4.4, 'Wi-Fi,Swimming Pool,Free Breakfast,Parking', 0, 'Patna landmark hotel on Fraser Road with pool and restaurants.'],
  ['Lemon Tree Premier, Patna', 'Hotel', 'Exhibition Road', 5200, 4.4, 'Wi-Fi,Air Conditioning,Free Breakfast', 0, 'Modern business hotel near Gandhi Maidan and Patna Junction.'],
  ['Hotel Chanakya, Patna', 'Hotel', 'Bir Chand Patel Marg', 3600, 4.1, 'Wi-Fi,Air Conditioning,Parking', 0, 'Classic central Patna hotel near R Block and Gandhi Maidan.'],
  ['Gargee Grand, Patna', 'Hotel', 'Exhibition Road', 3400, 4.1, 'Wi-Fi,Air Conditioning,Free Breakfast', 0, 'Mid-range Exhibition Road hotel, handy for station and Maidan.'],
  ['Hotel Patliputra Continental, Patna', 'Hotel', 'Anisabad', 3000, 4.0, 'Wi-Fi,Air Conditioning,Parking', 0, 'Older Patna hotel in Anisabad with spacious rooms and lawns.'],
  ['Travellers Den Hostel, Patna (suggested)', 'Hostel', 'Near Patna Junction', 549, 4.2, 'Wi-Fi', 1, 'Suggested dorm near the junction for backpackers — verify before booking.'],
]};
CURATED.bokaro.stays = [
  ['Hotel Hans Regency, Bokaro', 'Hotel', 'City Centre, Sector 4', 2800, 4.1, 'Wi-Fi,Air Conditioning,Parking', 1, 'Well-known City Centre hotel in Bokaro steel township; price estimated, verify.'],
  ['Classic Residency, Bokaro (suggested)', 'Hotel', 'Sector 4', 2400, 4.0, 'Wi-Fi,Air Conditioning', 1, 'Suggested Sector 4 stay near City Park — verify name/price.'],
  ['Hotel Sagar, Bokaro (suggested)', 'Hotel', 'Near Bokaro Steel City station', 1800, 3.9, 'Wi-Fi,Parking', 1, 'Suggested budget hotel near the station for short halts.'],
  ['Sector 9 Family Homestay, Bokaro (suggested)', 'Homestay', 'Sector 9', 1500, 4.3, 'Wi-Fi,Free Breakfast', 1, 'Suggested family homestay in a quiet Bokaro sector with home food.'],
  ['Damodar View Villa, Bokaro (suggested)', 'Villa', 'Riverside outskirts', 4200, 4.2, 'Wi-Fi,Parking,Air Conditioning', 1, 'Suggested group villa towards the Damodar side; verify property.'],
  ['Garga Riverside Camp, Bokaro (suggested)', 'Camp', 'Garga Dam side', 1600, 4.1, 'Bonfire & BBQ,Free Breakfast', 1, 'Suggested tent camp near Garga Dam for a weekend night.'],
];

// ---------------------------------------------------------------------------
// Place matching (exact / alias / contains, then similarity suggestions)
// ---------------------------------------------------------------------------
const CATALOGUE = new Map(DESTINATIONS.map((d) => [d.slug, d]));
const ALL_SLUGS = [...new Set([...CATALOGUE.keys(), ...Object.keys(CURATED)])];

function placeMeta(slug) {
  const d = CATALOGUE.get(slug);
  const c = CURATED[slug] || {};
  if (!d && !c.name) return null;
  return {
    slug,
    name: c.name || d.name,
    short: shortName(c.name || d.name),
    state: c.state || d.state,
    category: d?.category || 'City',
    tags: d?.tags || [],
    description: c.description || d?.description || '',
    perDay: c.perDay || d?.budgetPerDay || 2000,
    bestSeason: c.bestSeason || d?.bestSeason || 'October to March',
    image: d?.image ? d.image.replace(/^\//, '') : null,
    curated: Boolean(CURATED[slug]),
    inCatalogue: Boolean(d),
  };
}

function matchSlug(query) {
  const q = normalizePlace(query);
  if (!q) return null;
  if (ALIASES[q] && placeMeta(ALIASES[q])) return ALIASES[q];
  let contains = null;
  for (const slug of ALL_SLUGS) {
    const m = placeMeta(slug);
    const names = [normalizePlace(m.name), normalizePlace(m.short), normalizePlace(slug)];
    if (names.includes(q)) return slug;
    // e.g. "shimla mall road" contains "shimla"; "allep" is inside "alleppey"
    for (const n of names) {
      if (n.length >= 3 && q.includes(n) && (!contains || n.length > contains.len)) {
        contains = { slug, len: n.length };
      } else if (q.length >= 4 && n.includes(q) && (!contains || contains.len < q.length)) {
        contains = { slug, len: q.length };
      }
    }
  }
  return contains?.slug || null;
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

const STATE_HINTS = {
  bokaro: ['ranchi', 'netarhat', 'deoghar', 'dhanbad'],
  godda: ['deoghar', 'bhagalpur', 'dumka', 'ranchi'],
  dumka: ['deoghar', 'godda', 'bhagalpur', 'ranchi'],
  dhanbad: ['bokaro', 'ranchi', 'deoghar', 'hazaribagh'],
  jamshedpur: ['ranchi', 'bokaro', 'hazaribagh', 'netarhat'],
  hazaribagh: ['ranchi', 'netarhat', 'bokaro', 'deoghar'],
  patna: ['gaya', 'bhagalpur', 'ranchi', 'deoghar'],
  siliguri: ['darjeeling', 'gangtok', 'shillong', 'guwahati'],
  surat: ['vadodara', 'ahmedabad', 'rajkot', 'mumbai'],
  ajmer: ['jaipur', 'pushkar', 'udaipur', 'jodhpur'],
  nagpur: ['jabalpur', 'raipur', 'bhopal', 'indore'],
};
export function suggestionsFor(query, limit = 4) {
  const q = normalizePlace(query);
  if (!q) return [];
  const hinted = STATE_HINTS[q.replace(/\s+/g, '-') ] || STATE_HINTS[q];
  if (hinted) {
    return hinted.filter((slug) => placeMeta(slug)).slice(0, limit)
      .map((slug) => { const m = placeMeta(slug); return { name: m.short, slug, state: m.state, score: 1 }; });
  }
  const scored = ALL_SLUGS.map((slug) => {
    const m = placeMeta(slug);
    const candidates = [normalizePlace(m.short), normalizePlace(m.name),
      ...Object.entries(ALIASES).filter(([, v]) => v === slug).map(([k]) => k)];
    let best = 0;
    for (const c of candidates) {
      const sim = 1 - levenshtein(q, c) / Math.max(q.length, c.length, 1);
      const prefix = c.startsWith(q) || q.startsWith(c) ? 0.25 : 0;
      best = Math.max(best, sim + prefix);
    }
    return { name: m.short, slug, state: m.state, score: Math.round(Math.min(best, 1) * 100) / 100 };
  }).sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

// ---------------------------------------------------------------------------
// Generated experiences for catalogue destinations without curated data.
// Templates are chosen by the destination's category/tags/description and
// filled with its own name/state/tag, so titles stay place-specific.
// ---------------------------------------------------------------------------
function archetype(meta) {
  const hay = `${meta.category} ${meta.tags.join(' ')} ${meta.description}`.toLowerCase();
  if (/beach|island|coast|sea\b/.test(hay) && meta.category !== 'Spiritual') return 'beach';
  if (meta.category === 'Beaches') return 'beach';
  if (meta.category === 'Backwaters') return 'backwaters';
  if (meta.category === 'Desert') return 'desert';
  if (meta.category === 'Wildlife') return 'wildlife';
  if (meta.category === 'Spiritual') return 'spiritual';
  if (meta.category === 'Heritage') return 'heritage';
  if (meta.category === 'Mountains' || meta.category === 'Hill Station') return 'mountains';
  if (meta.category === 'Adventure') return 'adventure';
  return 'city';
}

const TEMPLATES = {
  beach: [
    ['{name} Beach Sunrise & Shore Walk', 'Beach Activities', 'Sunrise on the main beach of {name}, {state}, with local fishing boats coming in.', 0.15, '2 Hours', 'Easy'],
    ['{name} Water Sports Morning', 'Beach Activities', 'Jet-ski, banana boat and parasailing options on the {name} coast (seasonal, weather permitting).', 0.7, '3 Hours', 'Moderate'],
    ['{name} Old Town & Coastal Heritage Walk', 'Cultural Tours', 'Churches, old houses and harbour lanes that tell the story of {name}.', 0.25, '3 Hours', 'Easy'],
    ['{name} Sunset Point & Lighthouse View', 'Beach Activities', 'The best sunset vantage near {name} as the sky turns over the sea.', 0.2, '2 Hours', 'Easy'],
    ['{name} Seafood & Beach Shack Food Trail', 'Food Experiences', 'Fresh catch, coastal curries and beach-shack favourites in {name}.', 0.45, '3 Hours', 'Easy'],
    ['Day Trip Around {name}: {tag}', 'Adventure', 'Explore {tag} and the coast around {name} with a local driver-guide.', 0.8, '6 Hours', 'Easy'],
  ],
  mountains: [
    ['{name} Viewpoint Sunrise Walk', 'Trekking', 'Early-morning walk to the best viewpoint above {name}, {state}.', 0.2, '3 Hours', 'Moderate'],
    ['{name} Forest & Waterfall Trail', 'Trekking', 'Pine/deodar forest trail to the waterfalls near {name}.', 0.35, '4 Hours', 'Moderate'],
    ['{name} Mall Road & Old Town Walk', 'Cultural Tours', 'Cafés, colonial buildings and the main bazaar of {name}.', 0.2, '3 Hours', 'Easy'],
    ['{name} Nearby Village Day Trip: {tag}', 'Adventure', 'A day out to {tag} and the villages around {name}.', 0.7, '6 Hours', 'Easy'],
    ['Camping Night Near {name}', 'Camping', 'Bonfire, stars and a tent night in the hills outside {name}.', 0.9, '1 Day', 'Easy'],
    ['{name} Café & Local Food Trail', 'Food Experiences', 'Momos, thukpa, bakery stops and regional dishes in {name}.', 0.4, '3 Hours', 'Easy'],
  ],
  heritage: [
    ['{name} Heritage Core Walk', 'Cultural Tours', 'The historic heart of {name}, {state} — {description}', 0.3, '4 Hours', 'Easy'],
    ['{name} Fort / Palace Complex Tour', 'Cultural Tours', 'Guided tour of the main fort-palace complex of {name}.', 0.4, '4 Hours', 'Moderate'],
    ['{name} Old Bazaar & Craft Walk', 'Cultural Tours', 'Traditional crafts, textiles and street life in the old bazaar of {name}.', 0.25, '3 Hours', 'Easy'],
    ['{name} Sunrise Photography Point', 'Adventure', 'Golden-hour views over the monuments of {name}.', 0.2, '2 Hours', 'Easy'],
    ['{tag} Day Trip from {name}', 'Cultural Tours', 'A day trip built around {tag}, the signature sight near {name}.', 0.7, '6 Hours', 'Easy'],
    ['{name} Royal / Regional Food Trail', 'Food Experiences', 'The dishes {name} is famous for, from old-city kitchens to sweets.', 0.45, '3 Hours', 'Easy'],
  ],
  spiritual: [
    ['{name} Main Temple Darshan', 'Spiritual', 'Darshan at the principal temple of {name}, {state}, with a local guide for timings and rituals.', 0.15, '3 Hours', 'Easy'],
    ['{name} Evening Aarti / Prayer Ceremony', 'Spiritual', 'The evening aarti or prayer ceremony that defines {name}.', 0.15, '2 Hours', 'Easy'],
    ['{name} Sacred River / Lake Walk', 'Spiritual', 'Ghats, shrines and morning rituals along the sacred water of {name}.', 0.2, '3 Hours', 'Easy'],
    ['{name} Old City & Ashram Lanes', 'Cultural Tours', 'Ashrams, dharamshalas and old lanes around the temple town of {name}.', 0.25, '3 Hours', 'Moderate'],
    ['{tag} Excursion from {name}', 'Cultural Tours', 'A half-day excursion to {tag} near {name}.', 0.5, '5 Hours', 'Easy'],
    ['{name} Satvik Food & Sweets Trail', 'Food Experiences', 'Temple-town breakfasts, satvik thalis and famous local sweets in {name}.', 0.35, '3 Hours', 'Easy'],
  ],
  desert: [
    ['{name} Dunes Sunset Safari', 'Adventure', 'Camel/jeep safari into the dunes near {name} at sunset.', 0.8, '4 Hours', 'Easy'],
    ['Desert Camp Night Near {name}', 'Camping', 'Folk music, dinner and a tent night under desert stars outside {name}.', 1.1, '1 Day', 'Easy'],
    ['{name} Fort & Old Town Walk', 'Cultural Tours', 'The fort, havelis and lanes of desert town {name}, {state}.', 0.3, '4 Hours', 'Moderate'],
    ['{name} Village & Craft Trail: {tag}', 'Cultural Tours', 'Craft villages and {tag} around {name}.', 0.5, '5 Hours', 'Easy'],
    ['{name} Sunrise Over the Desert', 'Adventure', 'Dawn colours over the {name} desert from a high dune.', 0.4, '2 Hours', 'Easy'],
    ['{name} Desert Food Trail', 'Food Experiences', 'Ker sangri, bajra roti and regional sweets in {name}.', 0.45, '3 Hours', 'Easy'],
  ],
  backwaters: [
    ['{name} Backwater Boat Cruise', 'Cultural Tours', 'Slow cruise through the canals and lagoons of {name}, {state}.', 0.9, '4 Hours', 'Easy'],
    ['{name} Village Canal Walk & Ferry', 'Cultural Tours', 'Village life, coir-making and local ferries around {name}.', 0.35, '3 Hours', 'Easy'],
    ['{name} Sunrise Over the Backwaters', 'Adventure', 'Dawn mist and fishing nets on the {name} backwaters.', 0.3, '2 Hours', 'Easy'],
    ['{tag} Day Trip from {name}', 'Adventure', 'A day built around {tag} near {name}.', 0.7, '6 Hours', 'Easy'],
    ['{name} Beach / Lakefront Evening', 'Beach Activities', 'Sunset by the water near {name}.', 0.2, '2 Hours', 'Easy'],
    ['{name} Kerala Meals & Seafood Trail', 'Food Experiences', 'Banana-leaf meals, karimeen and toddy-shop style dishes in {name}.', 0.45, '3 Hours', 'Easy'],
  ],
  wildlife: [
    ['{name} Morning Jeep Safari', 'Adventure', 'Guided jeep safari in {name}, {state} — book permits in advance.', 1.2, '4 Hours', 'Easy'],
    ['{name} Evening Safari & Birding', 'Adventure', 'Second safari window with a naturalist, best for birds and deer.', 1.1, '3 Hours', 'Easy'],
    ['{name} Nature Trail & Interpretation Centre', 'Trekking', 'Forest-edge trail and the park interpretation centre at {name}.', 0.35, '3 Hours', 'Moderate'],
    ['Village & Buffer-Zone Walk Near {name}', 'Cultural Tours', 'Meet communities living alongside {name}.', 0.3, '3 Hours', 'Easy'],
    ['{tag} Excursion from {name}', 'Cultural Tours', 'A half-day excursion to {tag} near {name}.', 0.6, '5 Hours', 'Easy'],
    ['{name} Campfire & Local Food Evening', 'Food Experiences', 'Regional dinner and safari stories at a lodge near {name}.', 0.5, '3 Hours', 'Easy'],
  ],
  adventure: [
    ['{name} Signature Adventure Day: {tag}', 'Adventure', 'The headline outdoor experience of {name}, {state} — {tag}.', 0.9, '6 Hours', 'Moderate'],
    ['{name} Ridge / Valley Trek', 'Trekking', 'Guided trek to the viewpoints above {name}.', 0.6, '5 Hours', 'Moderate'],
    ['Camping Night Near {name}', 'Camping', 'Tent night, bonfire and stars outside {name}.', 0.9, '1 Day', 'Easy'],
    ['{name} Village & Monastery / Heritage Walk', 'Cultural Tours', 'Local culture and heritage in and around {name}.', 0.3, '3 Hours', 'Easy'],
    ['{name} Sunrise Point', 'Adventure', 'Sunrise over the landscape that makes {name} famous.', 0.25, '2 Hours', 'Easy'],
    ['{name} Local Food Trail', 'Food Experiences', 'Regional dishes and café stops in {name}.', 0.4, '3 Hours', 'Easy'],
  ],
  city: [
    ['{name} Landmarks & Old City Walk', 'Cultural Tours', 'The essential sights of {name}, {state} — {description}', 0.3, '4 Hours', 'Easy'],
    ['{name} Museum & Heritage Quarter', 'Cultural Tours', 'Museums and the heritage quarter of {name}.', 0.3, '3 Hours', 'Easy'],
    ['{name} Market & Shopping Trail', 'Cultural Tours', 'Main markets, crafts and street life in {name}.', 0.2, '3 Hours', 'Easy'],
    ['{tag} Excursion in {name}', 'Adventure', 'A half-day built around {tag}, a signature of {name}.', 0.5, '4 Hours', 'Easy'],
    ['{name} Sunset Viewpoint / Lakefront', 'Adventure', 'Evening views from the best vantage in {name}.', 0.2, '2 Hours', 'Easy'],
    ['{name} Street Food Trail', 'Food Experiences', 'The snacks and dishes {name} is loved for.', 0.4, '3 Hours', 'Easy'],
  ],
};

const fill = (tpl, meta) => {
  const tag = meta.tags.find((t) => normalizePlace(t) !== normalizePlace(meta.state)
    && !normalizePlace(meta.state).includes(normalizePlace(t))) || meta.short;
  return tpl.replaceAll('{name}', meta.short).replaceAll('{state}', meta.state)
    .replaceAll('{tag}', titleCase(tag)).replaceAll('{description}', meta.description);
};
const round50 = (n) => Math.max(199, Math.round(n / 50) * 50);

function exploreItems(meta) {
  const curated = CURATED[meta.slug]?.explore;
  const raw = curated || TEMPLATES[archetype(meta)].map(([t, c, d, f, dur, diff]) =>
    [fill(t, meta), c, fill(d, meta), round50(meta.perDay * f), dur, diff,
     Math.round((4.3 + (hash(meta.slug + t) % 6) / 10) * 10) / 10]);
  return raw.map(([title, category, description, price, duration, difficulty, rating], i) => ({
    _id: `place-exp-${meta.slug}-${i + 1}`,
    title, category, description, price, duration, difficulty, rating,
    city: meta.short, destination: meta.name, state: meta.state,
    reviewCount: 40 + (hash(meta.slug + title) % 260),
    // First card uses the destination's own catalogue photo; the rest
    // rotate the known-good category pool.
    image: i === 0 && meta.image ? meta.image
      : poolImage(STATE_POOL[meta.state] || POOL[category] || POOL['Cultural Tours'], meta.slug + category, i),
    isCurated: Boolean(curated),
  }));
}

function unknownMeta(query) {
  const city = titleCase(String(query || '').trim().slice(0, 60)) || 'Your Destination';
  return { slug: slugify(city) || 'unknown', name: city, short: city, state: 'India', category: 'City', tags: [], description: `the best-known sights and local life of ${city}`, perDay: 1600, bestSeason: 'October to March', image: null, curated: false };
}

export function exploreForPlace(query) {
  const slug = matchSlug(query);
  if (!slug) {
    const meta = unknownMeta(query);
    const items = exploreItems(meta).map((i) => ({
      ...i, isSuggested: true, isCurated: false,
      description: `Suggested idea for ${meta.short} (limited data — verify locally): ${i.description}`,
    }));
    return { known: false, suggested: true, name: meta.short, slug: null, state: null, curated: false, items, suggestions: suggestionsFor(query) };
  }
  const meta = placeMeta(slug);
  return {
    known: true, name: meta.short, slug, state: meta.state, curated: meta.curated,
    items: exploreItems(meta), suggestions: [],
  };
}

// ---------------------------------------------------------------------------
// Stays: curated real properties where listed; otherwise suggested stays
// named for the city (never an empty list, never fake brand claims).
// ---------------------------------------------------------------------------
function stayObject(meta, [name, propertyType, area, price, rating, amenities, suggested, desc], i) {
  return {
    _id: `place-stay-${meta.slug}-${i + 1}`,
    name, propertyType, area, distanceFromCenter: area,
    city: meta.short, destination: meta.short, state: meta.state,
    pricePerNight: price, rating,
    reviewCount: 35 + (hash(meta.slug + name) % 320),
    amenities: amenities.split(',').map((a) => a.trim()).filter(Boolean),
    heroImage: stayImageFor(propertyType, `${meta.slug}|${name}`),
    description: desc || (suggested
      ? `Suggested ${propertyType.toLowerCase()} to look for in ${meta.short} — verify the property, price and reviews before booking.`
      : `${propertyType} in ${area}, ${meta.short}. Price is an estimate — confirm before booking.`),
    roomTypes: [{ title: propertyType === 'Hostel' ? 'Dorm Bed' : 'Standard Room', pricePerNight: price }],
    isSuggested: Boolean(suggested),
    isCurated: !suggested,
  };
}

function suggestedStays(meta) {
  const c = meta.short;
  const base = meta.perDay || 1800;
  const arch = archetype(meta);
  const pick = (pool, salt) => pool[(hash(meta.slug + salt) + salt.length) % pool.length];
  const hotelName = pick([
    `Hotel Shree Palace, ${c}`, `Hotel Raj Mahal, ${c}`, `The ${c} Residency`,
    `Hotel City Crown, ${c}`, `Hotel Anand Regency, ${c}`, `Hotel Pearl Inn, ${c}`,
    `Hotel Sunrise Palace, ${c}`, `The Grand ${c} Hotel`,
  ], 'hotel');
  const hostelName = pick([
    `Zostel-style Backpacker Hostel, ${c}`, `Nomad Nest Hostel, ${c}`,
    `Travellers Den Hostel, ${c}`, `Backpacker Panda-style Hostel, ${c}`,
    `The Hosteller-style Dorms, ${c}`, `Wanderer Hostel, ${c}`,
  ], 'hostel');
  const homestayName = pick([
    `Sharma Family Homestay, ${c}`, `Green Courtyard Homestay, ${c}`,
    `Annapurna Homestay, ${c}`, `Riverbend Family Stay, ${c}`,
    `Old Town Heritage Homestay, ${c}`, `Mango Tree Homestay, ${c}`,
  ], 'home');
  const villaName = arch === 'beach' || arch === 'backwaters'
    ? pick([`Palm Breeze Villa, ${c}`, `Sea Shell Villa, ${c}`, `Coconut Grove Villa, ${c}`], 'villa')
    : pick([`Bougainvillea Villa, ${c}`, `Lakeview Courtyard Villa, ${c}`, `Heritage Garden Villa, ${c}`, `Sunset Terrace Villa, ${c}`], 'villa');
  const resortName = arch === 'mountains' || arch === 'adventure'
    ? pick([`Pine Valley Resort, ${c}`, `Mistwood Hill Resort, ${c}`, `Cloud Nine Resort, ${c}`], 'resort')
    : arch === 'beach' ? pick([`Palm Grove Beach Resort, ${c}`, `Coral Bay Resort, ${c}`], 'resort')
    : pick([`Riverside Retreat Resort, ${c}`, `Emerald Lawns Resort, ${c}`, `Lotus Pond Resort, ${c}`], 'resort');
  const campName = pick([
    `Starlight Nature Camp, ${c}`, `Riverside Tent Camp, ${c}`,
    `Forest Edge Camp, ${c}`, `Bonfire Meadows Camp, ${c}`,
  ], 'camp');
  const view = arch === 'beach' || arch === 'backwaters' ? 'Sea View'
    : arch === 'mountains' || arch === 'adventure' ? 'Mountain View' : 'Free Breakfast';
  const rows = [
    [hotelName, 'Hotel', pick(['Main market road', 'Station road', 'City centre', 'Civil lines'], 'area1'), round50(base * 1.55), 4.2, 'Wi-Fi,Air Conditioning,Free Breakfast,Parking', 1,
      `Suggested mid-range hotel in ${c} with family rooms and in-house restaurant — verify name, price and reviews before booking.`],
    [hostelName, 'Hostel', pick(['Near bus stand', 'Old town lanes', 'Near railway station'], 'area2'), round50(base * 0.38), 4.3, 'Wi-Fi', 1,
      `Suggested dorm stay for backpackers in ${c}: common room, lockers and shared kitchen. Verify before booking.`],
    [homestayName, 'Homestay', pick(['Residential colony', 'Old neighbourhood', 'Near main temple/market'], 'area3'), round50(base * 0.75), 4.6, `Wi-Fi,Free Breakfast${view !== 'Free Breakfast' ? `,${view}` : ''}`, 1,
      `Suggested family-run homestay in ${c} with home-cooked breakfast and local tips from the host.`],
    [villaName, 'Villa', arch === 'beach' ? 'Walking distance from beach' : 'Quiet green outskirts', round50(base * 2.3), 4.5, `Wi-Fi,Swimming Pool,Air Conditioning,Parking${view !== 'Free Breakfast' ? `,${view}` : ''}`, 1,
      `Suggested private villa near ${c} for groups/families — garden, kitchen and parking. Verify property before paying.`],
    [resortName, 'Resort', 'Outskirts with gardens', round50(base * 2.7), 4.4, `Wi-Fi,Swimming Pool,Spa,Free Breakfast${view !== 'Free Breakfast' ? `,${view}` : ''}`, 1,
      `Suggested resort stay outside ${c} with pool and lawns, good for a slow weekend. Price is an estimate.`],
    [campName, 'Camp', 'Nature spot outside town', round50(base * 0.85), 4.3, 'Bonfire & BBQ,Free Breakfast', 1,
      `Suggested tent camp near ${c}: bonfire evening, simple dinner and sunrise views. Confirm season and facilities.`],
  ];
  return rows.map((r, i) => stayObject(meta, r, i));
}

export function staysForPlace(query) {
  const slug = matchSlug(query);
  if (!slug) {
    const city = titleCase(String(query || '').trim().slice(0, 60)) || 'Your Destination';
    const meta = { slug: slugify(city) || 'unknown', name: city, short: city, state: 'India', category: 'City', tags: [], description: '', perDay: 1800, image: null };
    return { known: false, name: city, slug: null, state: null, curated: false, items: distinctStayImages(suggestedStays(meta)), suggestions: suggestionsFor(query) };
  }
  const meta = placeMeta(slug);
  const curated = CURATED[slug]?.stays;
  return {
    known: true, name: meta.short, slug, state: meta.state,
    curated: Boolean(curated?.some((r) => !r[6])),
    items: distinctStayImages(curated ? curated.map((r, i) => stayObject(meta, r, i)) : suggestedStays(meta)),
    suggestions: [],
  };
}

// ---------------------------------------------------------------------------
// AI planner knowledge
// ---------------------------------------------------------------------------
const ARCH_FOOD = {
  beach: ['Fresh seafood and coastal curry', 'Beach-shack breakfast', 'Local sweets and coconut desserts'],
  mountains: ['Momos and thukpa', 'Regional thali', 'Bakery and café breakfast'],
  heritage: ['Regional royal thali', 'Old-city street food', 'Famous local sweets'],
  spiritual: ['Satvik thali', 'Temple-town breakfast', 'Local sweets and lassi'],
  desert: ['Ker sangri and bajra roti', 'Regional thali', 'Local sweets'],
  backwaters: ['Banana-leaf Kerala meals', 'Karimeen / seafood curry', 'Appam with stew'],
  wildlife: ['Lodge regional dinner', 'Local thali', 'Campfire snacks'],
  adventure: ['Regional thali', 'Café breakfast', 'Local snacks and tea'],
  city: ['Famous local street food', 'Regional thali', 'Well-rated café breakfast'],
};
const ARCH_PACKING = {
  beach: ['Beachwear', 'Sunscreen SPF 50', 'Waterproof phone pouch'],
  mountains: ['Warm jacket', 'Trekking shoes', 'Sunscreen and sunglasses'],
  heritage: ['Walking shoes', 'Hat and sunscreen', 'Modest clothes for religious sites'],
  spiritual: ['Modest clothes for temples', 'Slip-on footwear', 'Small bag for security checks'],
  desert: ['Hat and sunscreen', 'Warm layer for nights', 'Sandals for dunes'],
  backwaters: ['Light cottons', 'Umbrella', 'Mosquito repellent'],
  wildlife: ['Neutral-colour clothes for safari', 'Binoculars if you have them', 'Insect repellent'],
  adventure: ['Trekking shoes', 'Warm layers', 'Sunscreen and lip balm'],
  city: ['Walking shoes', 'Light layers', 'UPI / metro card for local travel'],
};

export function planKnowledgeFor(query) {
  const slug = matchSlug(query);
  if (!slug) {
    const meta = unknownMeta(query);
    return {
      name: meta.short, slug: null, state: 'India', curated: false, limited: true, suggested: true,
      perDay: meta.perDay, bestSeason: meta.bestSeason,
      stayArea: `Central ${meta.short}, near the main market / bus stand (limited data — verify stays)`,
      stay: `Central ${meta.short}, near the main market / bus stand (limited data — verify stays)`,
      food: ARCH_FOOD.city,
      places: exploreForPlace(query).items.map((i) => i.title),
      packing: ARCH_PACKING.city,
      description: meta.description,
    };
  }
  const meta = placeMeta(slug);
  const c = CURATED[slug] || {};
  const arch = archetype(meta);
  const places = exploreItems(meta).map((i) => i.title);
  return {
    name: meta.short, slug, state: meta.state, curated: meta.curated,
    perDay: meta.perDay, bestSeason: meta.bestSeason,
    stayArea: c.stayArea || `Central ${meta.short}, near the main market and transport`,
    stay: c.stayArea || `Central ${meta.short}, near the main market and transport`,
    food: c.food || ARCH_FOOD[arch],
    places,
    packing: c.packing || ARCH_PACKING[arch],
    description: meta.description,
  };
}

// Find a covered place named inside free text (AI chat), longest match wins.
export function findPlaceInText(text) {
  const q = ` ${normalizePlace(text)} `;
  let best = null;
  const consider = (phrase, slug) => {
    if (phrase.length >= 3 && q.includes(` ${phrase} `) && (!best || phrase.length > best.len)) {
      best = { slug, len: phrase.length };
    }
  };
  for (const [alias, slug] of Object.entries(ALIASES)) consider(alias, slug);
  for (const slug of ALL_SLUGS) {
    const m = placeMeta(slug);
    consider(normalizePlace(m.short), slug);
    consider(normalizePlace(m.name), slug);
  }
  return best ? planKnowledgeFor(best.slug) : null;
}

// ---------------------------------------------------------------------------
// Popular mixes for empty-search Explore / Stays
// ---------------------------------------------------------------------------
export const POPULAR_PLACES = ['Shimla', 'Goa', 'Varanasi', 'Manali', 'Jaipur', 'Udaipur', 'Rishikesh', 'Darjeeling'];

const interleave = (lists, perList) => {
  const out = [];
  for (let i = 0; i < perList; i++) for (const list of lists) if (list[i]) out.push(list[i]);
  return out;
};

export function popularExploreItems(perPlace = 3) {
  return interleave(POPULAR_PLACES.map((p) => exploreForPlace(p).items), perPlace);
}

export function popularStays(perPlace = 2) {
  return distinctStayImages(interleave(POPULAR_PLACES.map((p) => staysForPlace(p).items), perPlace));
}

// TripShare India — destinations dataset (123 destinations, Kashmir to Kanyakumari).
// Generated from a single source list; server/seed/destinationsList.js holds the same array for seeding.
// image: local place-specific photo in client/public/destinations/<slug>.webp (Wikimedia Commons; see docs/destination-image-credits.md).

export const DESTINATION_CATEGORIES = ["Mountains","Beaches","Heritage","Spiritual","Wildlife","Hill Station","City","Adventure","Backwaters","Desert"];

export const REGIONS = ["North","South","East","West","Central","Northeast","Islands"];

export const DESTINATIONS = [
  {
    "id": 1,
    "slug": "manali",
    "name": "Manali",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 2200,
    "rating": 4.6,
    "description": "Beas river town with pine forests, Old Manali cafes and the road to Rohtang and Atal Tunnel.",
    "image": "destinations/manali.webp",
    "tags": [
      "snow",
      "mountains",
      "honeymoon",
      "adventure",
      "himachal"
    ]
  },
  {
    "id": 2,
    "slug": "shimla",
    "name": "Shimla",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "March to June, October to February",
    "budgetPerDay": 2000,
    "rating": 4.5,
    "description": "Former summer capital with the Mall Road, Ridge, toy train and colonial-era buildings.",
    "image": "destinations/shimla.webp",
    "tags": [
      "toy train",
      "colonial",
      "snow",
      "himachal"
    ]
  },
  {
    "id": 3,
    "slug": "kasol",
    "name": "Kasol",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Mountains",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 1500,
    "rating": 4.4,
    "description": "Parvati valley village popular for riverside cafes, treks to Kheerganga and nearby hamlets.",
    "image": "destinations/kasol.webp",
    "tags": [
      "parvati valley",
      "trekking",
      "backpacking",
      "himachal"
    ]
  },
  {
    "id": 4,
    "slug": "dharamshala-mcleod-ganj",
    "name": "Dharamshala (McLeod Ganj)",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 1700,
    "rating": 4.5,
    "description": "Home of the Dalai Lama, with Tibetan monasteries, Triund trek and Dhauladhar views.",
    "image": "destinations/dharamshala-mcleod-ganj.webp",
    "tags": [
      "mcleod ganj",
      "tibetan",
      "monastery",
      "triund",
      "himachal"
    ]
  },
  {
    "id": 5,
    "slug": "dalhousie",
    "name": "Dalhousie",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 1800,
    "rating": 4.3,
    "description": "Quiet pine-covered hill town near Khajjiar meadow and Chamba valley.",
    "image": "destinations/dalhousie.webp",
    "tags": [
      "khajjiar",
      "pine",
      "quiet",
      "himachal"
    ]
  },
  {
    "id": 6,
    "slug": "spiti-valley",
    "name": "Spiti Valley",
    "state": "Himachal Pradesh",
    "region": "North",
    "category": "Adventure",
    "bestSeason": "June to October",
    "budgetPerDay": 2400,
    "rating": 4.8,
    "description": "Cold desert valley of monasteries, fossil villages and high villages like Kaza, Kibber and Hikkim.",
    "image": "destinations/spiti-valley.webp",
    "tags": [
      "kaza",
      "key monastery",
      "chandratal",
      "cold desert",
      "himachal"
    ]
  },
  {
    "id": 7,
    "slug": "srinagar",
    "name": "Srinagar",
    "state": "Jammu and Kashmir",
    "region": "North",
    "category": "City",
    "bestSeason": "April to October",
    "budgetPerDay": 2300,
    "rating": 4.6,
    "description": "Dal Lake houseboats, Mughal gardens and old-city bazaars in the Kashmir valley.",
    "image": "destinations/srinagar.webp",
    "tags": [
      "dal lake",
      "houseboat",
      "kashmir",
      "gardens"
    ]
  },
  {
    "id": 8,
    "slug": "gulmarg",
    "name": "Gulmarg",
    "state": "Jammu and Kashmir",
    "region": "North",
    "category": "Adventure",
    "bestSeason": "December to March for snow, April to June for meadows",
    "budgetPerDay": 3200,
    "rating": 4.7,
    "description": "Meadow resort famous for the Gondola cable car, skiing and snow in winter.",
    "image": "destinations/gulmarg.webp",
    "tags": [
      "skiing",
      "gondola",
      "snow",
      "kashmir"
    ]
  },
  {
    "id": 9,
    "slug": "pahalgam",
    "name": "Pahalgam",
    "state": "Jammu and Kashmir",
    "region": "North",
    "category": "Mountains",
    "bestSeason": "April to October",
    "budgetPerDay": 2400,
    "rating": 4.6,
    "description": "Lidder river town with Betaab and Aru valleys, pony rides and pine forests.",
    "image": "destinations/pahalgam.webp",
    "tags": [
      "lidder",
      "aru valley",
      "betaab valley",
      "kashmir"
    ]
  },
  {
    "id": 10,
    "slug": "vaishno-devi-katra",
    "name": "Vaishno Devi, Katra",
    "state": "Jammu and Kashmir",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "Year-round, September to April preferred",
    "budgetPerDay": 1500,
    "rating": 4.7,
    "description": "Pilgrimage trek from Katra to the Vaishno Devi shrine in the Trikuta hills, near Jammu.",
    "image": "destinations/vaishno-devi-katra.webp",
    "tags": [
      "jammu",
      "katra",
      "pilgrimage",
      "mata vaishno devi",
      "temple"
    ]
  },
  {
    "id": 11,
    "slug": "leh",
    "name": "Leh",
    "state": "Ladakh",
    "region": "North",
    "category": "Mountains",
    "bestSeason": "May to September",
    "budgetPerDay": 3000,
    "rating": 4.8,
    "description": "High-altitude capital of Ladakh with monasteries, Leh Palace and acclimatisation stop for Nubra and Pangong.",
    "image": "destinations/leh.webp",
    "tags": [
      "ladakh",
      "monastery",
      "himalayas",
      "leh palace"
    ]
  },
  {
    "id": 12,
    "slug": "nubra-valley",
    "name": "Nubra Valley",
    "state": "Ladakh",
    "region": "North",
    "category": "Adventure",
    "bestSeason": "May to September",
    "budgetPerDay": 3200,
    "rating": 4.7,
    "description": "Sand dunes at Hunder, double-humped camels and Diskit monastery beyond Khardung La.",
    "image": "destinations/nubra-valley.webp",
    "tags": [
      "hunder",
      "khardung la",
      "sand dunes",
      "ladakh"
    ]
  },
  {
    "id": 13,
    "slug": "pangong-tso",
    "name": "Pangong Tso",
    "state": "Ladakh",
    "region": "North",
    "category": "Mountains",
    "bestSeason": "May to September",
    "budgetPerDay": 3400,
    "rating": 4.8,
    "description": "Long high-altitude lake near the China border, known for changing shades of blue.",
    "image": "destinations/pangong-tso.webp",
    "tags": [
      "pangong lake",
      "ladakh",
      "lake",
      "camping"
    ]
  },
  {
    "id": 14,
    "slug": "dehradun",
    "name": "Dehradun",
    "state": "Uttarakhand",
    "region": "North",
    "category": "City",
    "bestSeason": "October to June",
    "budgetPerDay": 1800,
    "rating": 4.2,
    "description": "Gateway to Mussoorie and Rishikesh, with Robbers Cave, Sahastradhara and forest research campus.",
    "image": "destinations/dehradun.webp",
    "tags": [
      "gateway",
      "uttarakhand",
      "caves"
    ]
  },
  {
    "id": 15,
    "slug": "mussoorie",
    "name": "Mussoorie",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 2100,
    "rating": 4.4,
    "description": "Queen of the Hills with Mall Road, Kempty Falls and Doon valley views.",
    "image": "destinations/mussoorie.webp",
    "tags": [
      "mall road",
      "kempty falls",
      "uttarakhand"
    ]
  },
  {
    "id": 16,
    "slug": "nainital",
    "name": "Nainital",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Hill Station",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 2000,
    "rating": 4.4,
    "description": "Lake town around Naini Lake with boating, ropeway and nearby Bhimtal and Sattal.",
    "image": "destinations/nainital.webp",
    "tags": [
      "naini lake",
      "boating",
      "kumaon",
      "uttarakhand"
    ]
  },
  {
    "id": 17,
    "slug": "rishikesh",
    "name": "Rishikesh",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "September to June",
    "budgetPerDay": 1600,
    "rating": 4.6,
    "description": "Yoga capital on the Ganga with ashrams, Ganga aarti, rafting and Lakshman Jhula.",
    "image": "destinations/rishikesh.webp",
    "tags": [
      "yoga",
      "ganga",
      "rafting",
      "ashram",
      "uttarakhand"
    ]
  },
  {
    "id": 18,
    "slug": "haridwar",
    "name": "Haridwar",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to April",
    "budgetPerDay": 1400,
    "rating": 4.5,
    "description": "Sacred Ganga city known for Har Ki Pauri aarti and Kumbh Mela.",
    "image": "destinations/haridwar.webp",
    "tags": [
      "ganga aarti",
      "har ki pauri",
      "kumbh",
      "uttarakhand"
    ]
  },
  {
    "id": 19,
    "slug": "kedarnath",
    "name": "Kedarnath",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "May to June, September to October",
    "budgetPerDay": 2200,
    "rating": 4.8,
    "description": "One of the Char Dham and Jyotirlinga shrines, reached by trek from Gaurikund.",
    "image": "destinations/kedarnath.webp",
    "tags": [
      "char dham",
      "jyotirlinga",
      "trek",
      "temple",
      "uttarakhand"
    ]
  },
  {
    "id": 20,
    "slug": "badrinath",
    "name": "Badrinath",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "May to June, September to October",
    "budgetPerDay": 2000,
    "rating": 4.7,
    "description": "Char Dham Vishnu temple town on the Alaknanda, near Mana village and Vasudhara Falls.",
    "image": "destinations/badrinath.webp",
    "tags": [
      "char dham",
      "mana",
      "temple",
      "uttarakhand"
    ]
  },
  {
    "id": 21,
    "slug": "auli",
    "name": "Auli",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Adventure",
    "bestSeason": "December to March for snow",
    "budgetPerDay": 2800,
    "rating": 4.5,
    "description": "Skiing slopes and ropeway views of Nanda Devi near Joshimath.",
    "image": "destinations/auli.webp",
    "tags": [
      "skiing",
      "snow",
      "nanda devi",
      "uttarakhand"
    ]
  },
  {
    "id": 22,
    "slug": "jim-corbett-national-park",
    "name": "Jim Corbett National Park",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Wildlife",
    "bestSeason": "November to June",
    "budgetPerDay": 3000,
    "rating": 4.6,
    "description": "India oldest national park, known for Bengal tigers, elephants and Dhikala grasslands.",
    "image": "destinations/jim-corbett-national-park.webp",
    "tags": [
      "tiger safari",
      "corbett",
      "jungle",
      "uttarakhand"
    ]
  },
  {
    "id": 23,
    "slug": "valley-of-flowers",
    "name": "Valley of Flowers",
    "state": "Uttarakhand",
    "region": "North",
    "category": "Adventure",
    "bestSeason": "July to September",
    "budgetPerDay": 2200,
    "rating": 4.7,
    "description": "UNESCO alpine valley that blooms in monsoon, combined with Hemkund Sahib trek.",
    "image": "destinations/valley-of-flowers.webp",
    "tags": [
      "trekking",
      "flowers",
      "hemkund",
      "uttarakhand"
    ]
  },
  {
    "id": 24,
    "slug": "delhi",
    "name": "Delhi",
    "state": "Delhi",
    "region": "North",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 2500,
    "rating": 4.5,
    "description": "Capital with Red Fort, India Gate, Humayun Tomb, Qutub Minar and famous street food.",
    "image": "destinations/delhi.webp",
    "tags": [
      "capital",
      "red fort",
      "india gate",
      "old delhi",
      "heritage"
    ]
  },
  {
    "id": 25,
    "slug": "amritsar",
    "name": "Amritsar",
    "state": "Punjab",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.7,
    "description": "Golden Temple, Jallianwala Bagh and Wagah border ceremony, plus famous Punjabi food.",
    "image": "destinations/amritsar.webp",
    "tags": [
      "golden temple",
      "wagah",
      "punjab",
      "food"
    ]
  },
  {
    "id": 26,
    "slug": "chandigarh",
    "name": "Chandigarh",
    "state": "Chandigarh",
    "region": "North",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.3,
    "description": "Planned city by Le Corbusier with Rock Garden, Sukhna Lake and Rose Garden.",
    "image": "destinations/chandigarh.webp",
    "tags": [
      "rock garden",
      "sukhna lake",
      "planned city"
    ]
  },
  {
    "id": 27,
    "slug": "kurukshetra",
    "name": "Kurukshetra",
    "state": "Haryana",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1400,
    "rating": 4.2,
    "description": "Mahabharata land of Brahma Sarovar, Jyotisar and Krishna-related sites.",
    "image": "destinations/kurukshetra.webp",
    "tags": [
      "mahabharata",
      "brahma sarovar",
      "haryana",
      "krishna"
    ]
  },
  {
    "id": 28,
    "slug": "agra",
    "name": "Agra",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.7,
    "description": "Home of the Taj Mahal, Agra Fort and Mehtab Bagh on the Yamuna.",
    "image": "destinations/agra.webp",
    "tags": [
      "taj mahal",
      "agra fort",
      "mughal",
      "uttar pradesh"
    ]
  },
  {
    "id": 29,
    "slug": "varanasi",
    "name": "Varanasi",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.7,
    "description": "Ancient Ganga city of ghats, evening aarti, Kashi Vishwanath and Sarnath nearby.",
    "image": "destinations/varanasi.webp",
    "tags": [
      "kashi",
      "banaras",
      "ganga",
      "ghats",
      "uttar pradesh"
    ]
  },
  {
    "id": 30,
    "slug": "lucknow",
    "name": "Lucknow",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.4,
    "description": "Nawabi city of Bara Imambara, Rumi Darwaza, kebabs and chikankari.",
    "image": "destinations/lucknow.webp",
    "tags": [
      "nawab",
      "imambara",
      "food",
      "uttar pradesh"
    ]
  },
  {
    "id": 31,
    "slug": "ayodhya",
    "name": "Ayodhya",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.6,
    "description": "Ram Janmabhoomi temple city on the Saryu river.",
    "image": "destinations/ayodhya.webp",
    "tags": [
      "ram mandir",
      "saryu",
      "temple",
      "uttar pradesh"
    ]
  },
  {
    "id": 32,
    "slug": "prayagraj",
    "name": "Prayagraj",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.5,
    "description": "Triveni Sangam of Ganga, Yamuna and Saraswati, host of Kumbh Mela.",
    "image": "destinations/prayagraj.webp",
    "tags": [
      "sangam",
      "kumbh",
      "allahabad",
      "uttar pradesh"
    ]
  },
  {
    "id": 33,
    "slug": "mathura-and-vrindavan",
    "name": "Mathura and Vrindavan",
    "state": "Uttar Pradesh",
    "region": "North",
    "category": "Spiritual",
    "bestSeason": "October to March, Holi season",
    "budgetPerDay": 1500,
    "rating": 4.6,
    "description": "Krishna birthplace and childhood towns with Banke Bihari and Prem Mandir.",
    "image": "destinations/mathura-and-vrindavan.webp",
    "tags": [
      "krishna",
      "holi",
      "temple",
      "uttar pradesh"
    ]
  },
  {
    "id": 34,
    "slug": "jaipur",
    "name": "Jaipur",
    "state": "Rajasthan",
    "region": "West",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 2300,
    "rating": 4.6,
    "description": "Pink City with Hawa Mahal, Amber Fort, City Palace and bazaars.",
    "image": "destinations/jaipur.webp",
    "tags": [
      "pink city",
      "hawa mahal",
      "amber fort",
      "rajasthan"
    ]
  },
  {
    "id": 35,
    "slug": "udaipur",
    "name": "Udaipur",
    "state": "Rajasthan",
    "region": "West",
    "category": "Heritage",
    "bestSeason": "September to March",
    "budgetPerDay": 2400,
    "rating": 4.7,
    "description": "City of Lakes with Lake Pichola, City Palace and Sajjangarh views.",
    "image": "destinations/udaipur.webp",
    "tags": [
      "lake pichola",
      "city palace",
      "rajasthan",
      "lakes"
    ]
  },
  {
    "id": 36,
    "slug": "jaisalmer",
    "name": "Jaisalmer",
    "state": "Rajasthan",
    "region": "West",
    "category": "Desert",
    "bestSeason": "October to March",
    "budgetPerDay": 2200,
    "rating": 4.6,
    "description": "Golden fort city with Sam sand dunes, desert camps and havelis.",
    "image": "destinations/jaisalmer.webp",
    "tags": [
      "thar desert",
      "sam dunes",
      "fort",
      "rajasthan"
    ]
  },
  {
    "id": 37,
    "slug": "jodhpur",
    "name": "Jodhpur",
    "state": "Rajasthan",
    "region": "West",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 2100,
    "rating": 4.5,
    "description": "Blue City under Mehrangarh Fort, with Jaswant Thada and clock tower markets.",
    "image": "destinations/jodhpur.webp",
    "tags": [
      "blue city",
      "mehrangarh",
      "rajasthan"
    ]
  },
  {
    "id": 38,
    "slug": "pushkar",
    "name": "Pushkar",
    "state": "Rajasthan",
    "region": "West",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.4,
    "description": "Sacred lake town with Brahma temple, ghats and the famous camel fair.",
    "image": "destinations/pushkar.webp",
    "tags": [
      "brahma temple",
      "camel fair",
      "lake",
      "rajasthan"
    ]
  },
  {
    "id": 39,
    "slug": "ranthambore-national-park",
    "name": "Ranthambore National Park",
    "state": "Rajasthan",
    "region": "West",
    "category": "Wildlife",
    "bestSeason": "October to June",
    "budgetPerDay": 3200,
    "rating": 4.6,
    "description": "Tiger reserve with fort ruins, lakes and jeep safaris near Sawai Madhopur.",
    "image": "destinations/ranthambore-national-park.webp",
    "tags": [
      "tiger safari",
      "jungle",
      "rajasthan"
    ]
  },
  {
    "id": 40,
    "slug": "mount-abu",
    "name": "Mount Abu",
    "state": "Rajasthan",
    "region": "West",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 2000,
    "rating": 4.3,
    "description": "Only hill station of Rajasthan, known for Dilwara Jain temples and Nakki Lake.",
    "image": "destinations/mount-abu.webp",
    "tags": [
      "dilwara",
      "nakki lake",
      "rajasthan"
    ]
  },
  {
    "id": 41,
    "slug": "ahmedabad",
    "name": "Ahmedabad",
    "state": "Gujarat",
    "region": "West",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.3,
    "description": "Heritage city with Sabarmati Ashram, old-city pols, stepwells and street food.",
    "image": "destinations/ahmedabad.webp",
    "tags": [
      "sabarmati ashram",
      "heritage city",
      "gujarat"
    ]
  },
  {
    "id": 42,
    "slug": "rann-of-kutch",
    "name": "Rann of Kutch",
    "state": "Gujarat",
    "region": "West",
    "category": "Desert",
    "bestSeason": "November to February",
    "budgetPerDay": 3000,
    "rating": 4.7,
    "description": "White salt desert near Dhordo, famous for Rann Utsav, full-moon nights and Kutchi crafts.",
    "image": "destinations/rann-of-kutch.webp",
    "tags": [
      "white rann",
      "rann utsav",
      "dhordo",
      "kutch",
      "gujarat",
      "salt desert"
    ]
  },
  {
    "id": 43,
    "slug": "somnath",
    "name": "Somnath",
    "state": "Gujarat",
    "region": "West",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.6,
    "description": "First Jyotirlinga temple on the Arabian Sea coast near Veraval.",
    "image": "destinations/somnath.webp",
    "tags": [
      "jyotirlinga",
      "temple",
      "gujarat",
      "sea"
    ]
  },
  {
    "id": 44,
    "slug": "dwarka",
    "name": "Dwarka",
    "state": "Gujarat",
    "region": "West",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.6,
    "description": "Krishna capital and Char Dham town with Dwarkadhish temple and Bet Dwarka.",
    "image": "destinations/dwarka.webp",
    "tags": [
      "krishna",
      "char dham",
      "temple",
      "gujarat"
    ]
  },
  {
    "id": 45,
    "slug": "gir-national-park",
    "name": "Gir National Park",
    "state": "Gujarat",
    "region": "West",
    "category": "Wildlife",
    "bestSeason": "December to April",
    "budgetPerDay": 3200,
    "rating": 4.6,
    "description": "Only wild home of Asiatic lions, with safaris from Sasan Gir.",
    "image": "destinations/gir-national-park.webp",
    "tags": [
      "asiatic lion",
      "safari",
      "sasan gir",
      "gujarat"
    ]
  },
  {
    "id": 46,
    "slug": "statue-of-unity-kevadia",
    "name": "Statue of Unity, Kevadia",
    "state": "Gujarat",
    "region": "West",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "World tallest statue of Sardar Patel at Ekta Nagar with valley attractions.",
    "image": "destinations/statue-of-unity-kevadia.webp",
    "tags": [
      "sardar patel",
      "ekta nagar",
      "kevadia",
      "gujarat"
    ]
  },
  {
    "id": 47,
    "slug": "mumbai",
    "name": "Mumbai",
    "state": "Maharashtra",
    "region": "West",
    "category": "City",
    "bestSeason": "November to February",
    "budgetPerDay": 3500,
    "rating": 4.5,
    "description": "Gateway of India, Marine Drive, Elephanta Caves, Bollywood and local trains.",
    "image": "destinations/mumbai.webp",
    "tags": [
      "gateway of india",
      "marine drive",
      "bollywood",
      "maharashtra"
    ]
  },
  {
    "id": 48,
    "slug": "pune",
    "name": "Pune",
    "state": "Maharashtra",
    "region": "West",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 2200,
    "rating": 4.3,
    "description": "Student and IT city with Shaniwar Wada, Aga Khan Palace and nearby hill forts.",
    "image": "destinations/pune.webp",
    "tags": [
      "shaniwar wada",
      "maharashtra",
      "forts"
    ]
  },
  {
    "id": 49,
    "slug": "lonavala",
    "name": "Lonavala",
    "state": "Maharashtra",
    "region": "West",
    "category": "Hill Station",
    "bestSeason": "June to September, October to February",
    "budgetPerDay": 2000,
    "rating": 4.3,
    "description": "Monsoon getaway between Mumbai and Pune with waterfalls, caves and Tiger Point.",
    "image": "destinations/lonavala.webp",
    "tags": [
      "monsoon",
      "waterfalls",
      "maharashtra",
      "weekend"
    ]
  },
  {
    "id": 50,
    "slug": "mahabaleshwar",
    "name": "Mahabaleshwar",
    "state": "Maharashtra",
    "region": "West",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 2300,
    "rating": 4.4,
    "description": "Strawberry town with Venna Lake, viewpoints and Pratapgad nearby.",
    "image": "destinations/mahabaleshwar.webp",
    "tags": [
      "strawberry",
      "venna lake",
      "maharashtra"
    ]
  },
  {
    "id": 51,
    "slug": "ajanta-and-ellora-caves",
    "name": "Ajanta and Ellora Caves",
    "state": "Maharashtra",
    "region": "West",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.8,
    "description": "UNESCO rock-cut Buddhist, Hindu and Jain caves near Aurangabad (Chhatrapati Sambhajinagar).",
    "image": "destinations/ajanta-and-ellora-caves.webp",
    "tags": [
      "ajanta",
      "ellora",
      "aurangabad",
      "unesco",
      "maharashtra",
      "caves"
    ]
  },
  {
    "id": 52,
    "slug": "nashik",
    "name": "Nashik",
    "state": "Maharashtra",
    "region": "West",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1900,
    "rating": 4.4,
    "description": "Godavari ghats, Trimbakeshwar Jyotirlinga and Sula vineyards.",
    "image": "destinations/nashik.webp",
    "tags": [
      "trimbakeshwar",
      "wine",
      "godavari",
      "maharashtra"
    ]
  },
  {
    "id": 53,
    "slug": "goa",
    "name": "Goa",
    "state": "Goa",
    "region": "West",
    "category": "Beaches",
    "bestSeason": "November to March",
    "budgetPerDay": 2600,
    "rating": 4.6,
    "description": "Beaches, Portuguese churches in Old Goa, Fontainhas lanes and Dudhsagar Falls.",
    "image": "destinations/goa.webp",
    "tags": [
      "beach",
      "old goa",
      "dudhsagar",
      "nightlife",
      "panaji"
    ]
  },
  {
    "id": 54,
    "slug": "diu",
    "name": "Diu",
    "state": "Dadra and Nagar Haveli and Daman and Diu",
    "region": "West",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.3,
    "description": "Quiet island town with Diu Fort, Nagoa Beach and Portuguese heritage.",
    "image": "destinations/diu.webp",
    "tags": [
      "beach",
      "fort",
      "island"
    ]
  },
  {
    "id": 55,
    "slug": "silvassa",
    "name": "Silvassa",
    "state": "Dadra and Nagar Haveli and Daman and Diu",
    "region": "West",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4,
    "description": "Green UT capital near Vanganga Lake, tribal museum and Dudhani lake boating.",
    "image": "destinations/silvassa.webp",
    "tags": [
      "vanganga",
      "tribal museum",
      "dadra"
    ]
  },
  {
    "id": 56,
    "slug": "khajuraho",
    "name": "Khajuraho",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1900,
    "rating": 4.7,
    "description": "UNESCO temple group famous for intricate stone sculpture.",
    "image": "destinations/khajuraho.webp",
    "tags": [
      "temples",
      "unesco",
      "madhya pradesh"
    ]
  },
  {
    "id": 57,
    "slug": "orchha",
    "name": "Orchha",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.5,
    "description": "Bundela palaces, cenotaphs and Ram Raja temple on the Betwa river.",
    "image": "destinations/orchha.webp",
    "tags": [
      "palace",
      "betwa",
      "madhya pradesh"
    ]
  },
  {
    "id": 58,
    "slug": "bhopal",
    "name": "Bhopal",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.2,
    "description": "City of Lakes with Upper Lake, tribal museum and Sanchi day trip.",
    "image": "destinations/bhopal.webp",
    "tags": [
      "lakes",
      "sanchi",
      "madhya pradesh"
    ]
  },
  {
    "id": 59,
    "slug": "indore",
    "name": "Indore",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1900,
    "rating": 4.3,
    "description": "Cleanest-city fame, Sarafa night food market and Rajwada palace.",
    "image": "destinations/indore.webp",
    "tags": [
      "sarafa",
      "food",
      "rajwada",
      "madhya pradesh"
    ]
  },
  {
    "id": 60,
    "slug": "pachmarhi",
    "name": "Pachmarhi",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 1900,
    "rating": 4.4,
    "description": "Satpura hill station with Bee Falls, caves and Dhoopgarh sunset point.",
    "image": "destinations/pachmarhi.webp",
    "tags": [
      "satpura",
      "waterfalls",
      "madhya pradesh"
    ]
  },
  {
    "id": 61,
    "slug": "ujjain",
    "name": "Ujjain",
    "state": "Madhya Pradesh",
    "region": "Central",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.6,
    "description": "Mahakaleshwar Jyotirlinga city on the Shipra, host of Simhastha Kumbh.",
    "image": "destinations/ujjain.webp",
    "tags": [
      "mahakal",
      "jyotirlinga",
      "kumbh",
      "madhya pradesh"
    ]
  },
  {
    "id": 62,
    "slug": "chitrakote-falls",
    "name": "Chitrakote Falls",
    "state": "Chhattisgarh",
    "region": "Central",
    "category": "Adventure",
    "bestSeason": "July to February",
    "budgetPerDay": 1700,
    "rating": 4.5,
    "description": "Wide horseshoe waterfall on the Indravati near Jagdalpur, often called India Niagara; Raipur is the usual gateway.",
    "image": "destinations/chitrakote-falls.webp",
    "tags": [
      "waterfall",
      "jagdalpur",
      "raipur",
      "bastar",
      "chhattisgarh"
    ]
  },
  {
    "id": 63,
    "slug": "ranchi",
    "name": "Ranchi",
    "state": "Jharkhand",
    "region": "East",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.2,
    "description": "Waterfall city gateway to Hundru, Dassam and Jonha falls.",
    "image": "destinations/ranchi.webp",
    "tags": [
      "waterfalls",
      "hundru",
      "jharkhand"
    ]
  },
  {
    "id": 64,
    "slug": "netarhat",
    "name": "Netarhat",
    "state": "Jharkhand",
    "region": "East",
    "category": "Hill Station",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.3,
    "description": "Queen of Chotanagpur, known for sunrise and sunset points over forested hills.",
    "image": "destinations/netarhat.webp",
    "tags": [
      "chotanagpur",
      "sunrise",
      "jharkhand"
    ]
  },
  {
    "id": 65,
    "slug": "bodh-gaya",
    "name": "Bodh Gaya",
    "state": "Bihar",
    "region": "East",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.7,
    "description": "Where Buddha attained enlightenment, with Mahabodhi Temple and Bodhi tree.",
    "image": "destinations/bodh-gaya.webp",
    "tags": [
      "buddha",
      "mahabodhi",
      "bihar"
    ]
  },
  {
    "id": 66,
    "slug": "patna",
    "name": "Patna",
    "state": "Bihar",
    "region": "East",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.1,
    "description": "Ganga-side capital with Golghar, Patna Sahib gurudwara and museum.",
    "image": "destinations/patna.webp",
    "tags": [
      "golghar",
      "patna sahib",
      "bihar"
    ]
  },
  {
    "id": 67,
    "slug": "rajgir-and-nalanda",
    "name": "Rajgir and Nalanda",
    "state": "Bihar",
    "region": "East",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.4,
    "description": "Ancient university ruins at Nalanda and hills, hot springs and Vishwa Shanti Stupa at Rajgir.",
    "image": "destinations/rajgir-and-nalanda.webp",
    "tags": [
      "nalanda university",
      "buddhist",
      "bihar"
    ]
  },
  {
    "id": 68,
    "slug": "kolkata",
    "name": "Kolkata",
    "state": "West Bengal",
    "region": "East",
    "category": "City",
    "bestSeason": "October to February",
    "budgetPerDay": 2000,
    "rating": 4.5,
    "description": "Victoria Memorial, Howrah Bridge, trams, Durga Puja and Bengali food.",
    "image": "destinations/kolkata.webp",
    "tags": [
      "victoria memorial",
      "howrah bridge",
      "durga puja",
      "west bengal"
    ]
  },
  {
    "id": 69,
    "slug": "darjeeling",
    "name": "Darjeeling",
    "state": "West Bengal",
    "region": "East",
    "category": "Hill Station",
    "bestSeason": "March to May, September to November",
    "budgetPerDay": 2200,
    "rating": 4.6,
    "description": "Tea gardens, Himalayan toy train and Kanchenjunga sunrise from Tiger Hill.",
    "image": "destinations/darjeeling.webp",
    "tags": [
      "tea",
      "toy train",
      "kanchenjunga",
      "tiger hill",
      "west bengal"
    ]
  },
  {
    "id": 70,
    "slug": "sundarbans",
    "name": "Sundarbans",
    "state": "West Bengal",
    "region": "East",
    "category": "Wildlife",
    "bestSeason": "September to March",
    "budgetPerDay": 2600,
    "rating": 4.5,
    "description": "Mangrove delta boat safaris for Royal Bengal tigers and estuarine wildlife.",
    "image": "destinations/sundarbans.webp",
    "tags": [
      "mangrove",
      "tiger",
      "delta",
      "west bengal"
    ]
  },
  {
    "id": 71,
    "slug": "digha",
    "name": "Digha",
    "state": "West Bengal",
    "region": "East",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.1,
    "description": "Popular Bengal sea beach town near Mandarmani and Tajpur.",
    "image": "destinations/digha.webp",
    "tags": [
      "beach",
      "mandarmani",
      "west bengal"
    ]
  },
  {
    "id": 72,
    "slug": "shantiniketan",
    "name": "Shantiniketan",
    "state": "West Bengal",
    "region": "East",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1500,
    "rating": 4.4,
    "description": "Tagore Visva-Bharati university town with open-air classes, art and Poush Mela.",
    "image": "destinations/shantiniketan.webp",
    "tags": [
      "tagore",
      "visva bharati",
      "bolpur",
      "west bengal"
    ]
  },
  {
    "id": 73,
    "slug": "puri",
    "name": "Puri",
    "state": "Odisha",
    "region": "East",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.6,
    "description": "Jagannath Temple and Rath Yatra town with a long sea beach.",
    "image": "destinations/puri.webp",
    "tags": [
      "jagannath",
      "rath yatra",
      "beach",
      "odisha"
    ]
  },
  {
    "id": 74,
    "slug": "bhubaneswar",
    "name": "Bhubaneswar",
    "state": "Odisha",
    "region": "East",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.4,
    "description": "Temple city with Lingaraj Temple, Udayagiri caves and Dhauli peace pagoda.",
    "image": "destinations/bhubaneswar.webp",
    "tags": [
      "lingaraj",
      "temple city",
      "odisha"
    ]
  },
  {
    "id": 75,
    "slug": "konark",
    "name": "Konark",
    "state": "Odisha",
    "region": "East",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.6,
    "description": "13th-century Sun Temple shaped as a giant chariot, a UNESCO site.",
    "image": "destinations/konark.webp",
    "tags": [
      "sun temple",
      "unesco",
      "odisha"
    ]
  },
  {
    "id": 76,
    "slug": "chilika-lake",
    "name": "Chilika Lake",
    "state": "Odisha",
    "region": "East",
    "category": "Backwaters",
    "bestSeason": "November to February",
    "budgetPerDay": 1800,
    "rating": 4.4,
    "description": "Asia large brackish lagoon with Irrawaddy dolphins at Satapada and migratory birds.",
    "image": "destinations/chilika-lake.webp",
    "tags": [
      "dolphins",
      "lagoon",
      "satapada",
      "odisha",
      "birds"
    ]
  },
  {
    "id": 77,
    "slug": "shillong",
    "name": "Shillong",
    "state": "Meghalaya",
    "region": "Northeast",
    "category": "Hill Station",
    "bestSeason": "September to May",
    "budgetPerDay": 2100,
    "rating": 4.5,
    "description": "Scotland of the East with Ward Lake, cafes, music scene and waterfalls nearby.",
    "image": "destinations/shillong.webp",
    "tags": [
      "meghalaya",
      "waterfalls",
      "music"
    ]
  },
  {
    "id": 78,
    "slug": "cherrapunji-sohra",
    "name": "Cherrapunji (Sohra)",
    "state": "Meghalaya",
    "region": "Northeast",
    "category": "Mountains",
    "bestSeason": "September to May",
    "budgetPerDay": 2200,
    "rating": 4.7,
    "description": "Rain-soaked cliffs, Nohkalikai Falls, caves and living root bridges nearby.",
    "image": "destinations/cherrapunji-sohra.webp",
    "tags": [
      "sohra",
      "nohkalikai",
      "root bridges",
      "meghalaya",
      "waterfalls"
    ]
  },
  {
    "id": 79,
    "slug": "guwahati-and-kamakhya",
    "name": "Guwahati and Kamakhya",
    "state": "Assam",
    "region": "Northeast",
    "category": "Spiritual",
    "bestSeason": "October to April",
    "budgetPerDay": 1900,
    "rating": 4.5,
    "description": "Brahmaputra city with Kamakhya Temple on Nilachal Hill and river cruises.",
    "image": "destinations/guwahati-and-kamakhya.webp",
    "tags": [
      "kamakhya",
      "brahmaputra",
      "assam"
    ]
  },
  {
    "id": 80,
    "slug": "kaziranga-national-park",
    "name": "Kaziranga National Park",
    "state": "Assam",
    "region": "Northeast",
    "category": "Wildlife",
    "bestSeason": "November to April",
    "budgetPerDay": 3000,
    "rating": 4.7,
    "description": "UNESCO grasslands famous for one-horned rhinoceros and elephant safaris.",
    "image": "destinations/kaziranga-national-park.webp",
    "tags": [
      "rhino",
      "safari",
      "assam"
    ]
  },
  {
    "id": 81,
    "slug": "majuli",
    "name": "Majuli",
    "state": "Assam",
    "region": "Northeast",
    "category": "Backwaters",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.4,
    "description": "Brahmaputra river island of satras, mask-making and Mishing villages.",
    "image": "destinations/majuli.webp",
    "tags": [
      "river island",
      "satra",
      "brahmaputra",
      "assam"
    ]
  },
  {
    "id": 82,
    "slug": "gangtok",
    "name": "Gangtok",
    "state": "Sikkim",
    "region": "Northeast",
    "category": "Hill Station",
    "bestSeason": "March to June, September to November",
    "budgetPerDay": 2200,
    "rating": 4.6,
    "description": "Sikkim capital with MG Marg, monasteries and day trips to Tsomgo Lake and Nathu La.",
    "image": "destinations/gangtok.webp",
    "tags": [
      "tsomgo lake",
      "nathu la",
      "monastery",
      "sikkim"
    ]
  },
  {
    "id": 83,
    "slug": "tawang",
    "name": "Tawang",
    "state": "Arunachal Pradesh",
    "region": "Northeast",
    "category": "Mountains",
    "bestSeason": "March to October",
    "budgetPerDay": 2600,
    "rating": 4.7,
    "description": "High Himalayan town with a large Buddhist monastery and Sela Pass on the way.",
    "image": "destinations/tawang.webp",
    "tags": [
      "monastery",
      "sela pass",
      "arunachal"
    ]
  },
  {
    "id": 84,
    "slug": "itanagar",
    "name": "Itanagar",
    "state": "Arunachal Pradesh",
    "region": "Northeast",
    "category": "City",
    "bestSeason": "October to April",
    "budgetPerDay": 1800,
    "rating": 4.1,
    "description": "Arunachal capital with Ita Fort, Ganga Lake and Jawaharlal Nehru museum.",
    "image": "destinations/itanagar.webp",
    "tags": [
      "ita fort",
      "ganga lake",
      "arunachal"
    ]
  },
  {
    "id": 85,
    "slug": "ziro-valley",
    "name": "Ziro Valley",
    "state": "Arunachal Pradesh",
    "region": "Northeast",
    "category": "Mountains",
    "bestSeason": "March to October",
    "budgetPerDay": 2000,
    "rating": 4.5,
    "description": "Apatani tribal valley of rice fields, pine hills and the Ziro music festival.",
    "image": "destinations/ziro-valley.webp",
    "tags": [
      "apatani",
      "ziro festival",
      "arunachal"
    ]
  },
  {
    "id": 86,
    "slug": "kohima",
    "name": "Kohima",
    "state": "Nagaland",
    "region": "Northeast",
    "category": "Hill Station",
    "bestSeason": "October to May",
    "budgetPerDay": 1900,
    "rating": 4.3,
    "description": "Naga capital with war cemetery, cathedral and Kisama Hornbill Festival village nearby.",
    "image": "destinations/kohima.webp",
    "tags": [
      "hornbill festival",
      "kisama",
      "nagaland"
    ]
  },
  {
    "id": 87,
    "slug": "imphal",
    "name": "Imphal",
    "state": "Manipur",
    "region": "Northeast",
    "category": "City",
    "bestSeason": "October to April",
    "budgetPerDay": 1800,
    "rating": 4.3,
    "description": "Manipur capital near Loktak Lake floating islands and Kangla Fort.",
    "image": "destinations/imphal.webp",
    "tags": [
      "loktak lake",
      "kangla",
      "manipur"
    ]
  },
  {
    "id": 88,
    "slug": "aizawl",
    "name": "Aizawl",
    "state": "Mizoram",
    "region": "Northeast",
    "category": "Hill Station",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.2,
    "description": "Hill capital of Mizoram with viewpoints, Solomon Temple and local markets.",
    "image": "destinations/aizawl.webp",
    "tags": [
      "mizoram",
      "hills"
    ]
  },
  {
    "id": 89,
    "slug": "agartala",
    "name": "Agartala",
    "state": "Tripura",
    "region": "Northeast",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.2,
    "description": "Tripura capital with Ujjayanta Palace and Neermahal water palace day trip.",
    "image": "destinations/agartala.webp",
    "tags": [
      "ujjayanta palace",
      "neermahal",
      "tripura"
    ]
  },
  {
    "id": 90,
    "slug": "hyderabad",
    "name": "Hyderabad",
    "state": "Telangana",
    "region": "South",
    "category": "City",
    "bestSeason": "October to February",
    "budgetPerDay": 2300,
    "rating": 4.5,
    "description": "Charminar, Golconda Fort, Hussain Sagar and famous Hyderabadi biryani.",
    "image": "destinations/hyderabad.webp",
    "tags": [
      "charminar",
      "golconda",
      "biryani",
      "telangana"
    ]
  },
  {
    "id": 91,
    "slug": "warangal",
    "name": "Warangal",
    "state": "Telangana",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "October to February",
    "budgetPerDay": 1600,
    "rating": 4.3,
    "description": "Kakatiya temples, Thousand Pillar Temple and Warangal Fort.",
    "image": "destinations/warangal.webp",
    "tags": [
      "kakatiya",
      "temple",
      "telangana"
    ]
  },
  {
    "id": 92,
    "slug": "visakhapatnam",
    "name": "Visakhapatnam",
    "state": "Andhra Pradesh",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.4,
    "description": "Port city with RK Beach, Kailasagiri hill and submarine museum.",
    "image": "destinations/visakhapatnam.webp",
    "tags": [
      "vizag",
      "rk beach",
      "andhra pradesh"
    ]
  },
  {
    "id": 93,
    "slug": "araku-valley",
    "name": "Araku Valley",
    "state": "Andhra Pradesh",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "October to March",
    "budgetPerDay": 1900,
    "rating": 4.4,
    "description": "Coffee valley reached by scenic train through tunnels, near Borra Caves.",
    "image": "destinations/araku-valley.webp",
    "tags": [
      "coffee",
      "borra caves",
      "train",
      "andhra pradesh"
    ]
  },
  {
    "id": 94,
    "slug": "vijayawada",
    "name": "Vijayawada",
    "state": "Andhra Pradesh",
    "region": "South",
    "category": "City",
    "bestSeason": "October to February",
    "budgetPerDay": 1700,
    "rating": 4.2,
    "description": "Krishna river city with Kanaka Durga Temple and Prakasam Barrage.",
    "image": "destinations/vijayawada.webp",
    "tags": [
      "kanaka durga",
      "krishna river",
      "andhra pradesh"
    ]
  },
  {
    "id": 95,
    "slug": "tirupati",
    "name": "Tirupati",
    "state": "Andhra Pradesh",
    "region": "South",
    "category": "Spiritual",
    "bestSeason": "September to February",
    "budgetPerDay": 1700,
    "rating": 4.7,
    "description": "Sri Venkateswara temple town at Tirumala, among the most visited pilgrimage sites.",
    "image": "destinations/tirupati.webp",
    "tags": [
      "tirumala",
      "venkateswara",
      "temple",
      "andhra pradesh"
    ]
  },
  {
    "id": 96,
    "slug": "bengaluru",
    "name": "Bengaluru",
    "state": "Karnataka",
    "region": "South",
    "category": "City",
    "bestSeason": "October to February",
    "budgetPerDay": 2600,
    "rating": 4.4,
    "description": "Garden and tech city with Cubbon Park, Lalbagh and palace.",
    "image": "destinations/bengaluru.webp",
    "tags": [
      "bangalore",
      "cubbon park",
      "lalbagh",
      "karnataka"
    ]
  },
  {
    "id": 97,
    "slug": "mysuru",
    "name": "Mysuru",
    "state": "Karnataka",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "October to February",
    "budgetPerDay": 1900,
    "rating": 4.6,
    "description": "Mysore Palace, Chamundi Hill and Dasara celebrations.",
    "image": "destinations/mysuru.webp",
    "tags": [
      "mysore palace",
      "dasara",
      "karnataka"
    ]
  },
  {
    "id": 98,
    "slug": "hampi",
    "name": "Hampi",
    "state": "Karnataka",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "October to February",
    "budgetPerDay": 1800,
    "rating": 4.7,
    "description": "UNESCO ruins of Vijayanagara with Virupaksha Temple and boulder landscapes.",
    "image": "destinations/hampi.webp",
    "tags": [
      "vijayanagara",
      "unesco",
      "ruins",
      "karnataka"
    ]
  },
  {
    "id": 99,
    "slug": "coorg-kodagu",
    "name": "Coorg (Kodagu)",
    "state": "Karnataka",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "October to March",
    "budgetPerDay": 2400,
    "rating": 4.6,
    "description": "Coffee estates, Abbey Falls, Raja Seat and Dubare elephant camp.",
    "image": "destinations/coorg-kodagu.webp",
    "tags": [
      "coffee",
      "madikeri",
      "abbey falls",
      "karnataka"
    ]
  },
  {
    "id": 100,
    "slug": "chikmagalur",
    "name": "Chikmagalur",
    "state": "Karnataka",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "September to March",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "Coffee hills with Mullayanagiri peak and Baba Budangiri.",
    "image": "destinations/chikmagalur.webp",
    "tags": [
      "coffee",
      "mullayanagiri",
      "karnataka"
    ]
  },
  {
    "id": 101,
    "slug": "gokarna",
    "name": "Gokarna",
    "state": "Karnataka",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.5,
    "description": "Temple town with Om, Kudle and Half Moon beaches.",
    "image": "destinations/gokarna.webp",
    "tags": [
      "om beach",
      "temple",
      "karnataka",
      "beach"
    ]
  },
  {
    "id": 102,
    "slug": "udupi",
    "name": "Udupi",
    "state": "Karnataka",
    "region": "South",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.4,
    "description": "Krishna Matha temple town near Malpe beach and St Mary Island.",
    "image": "destinations/udupi.webp",
    "tags": [
      "krishna matha",
      "malpe",
      "karnataka"
    ]
  },
  {
    "id": 103,
    "slug": "kochi",
    "name": "Kochi",
    "state": "Kerala",
    "region": "South",
    "category": "Backwaters",
    "bestSeason": "October to March",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "Fort Kochi Chinese fishing nets, Mattancherry palace and harbour cruises.",
    "image": "destinations/kochi.webp",
    "tags": [
      "fort kochi",
      "chinese nets",
      "kerala",
      "backwaters"
    ]
  },
  {
    "id": 104,
    "slug": "munnar",
    "name": "Munnar",
    "state": "Kerala",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "September to March",
    "budgetPerDay": 2400,
    "rating": 4.7,
    "description": "Tea gardens, Eravikulam National Park and misty Western Ghats viewpoints.",
    "image": "destinations/munnar.webp",
    "tags": [
      "tea gardens",
      "eravikulam",
      "kerala",
      "hills"
    ]
  },
  {
    "id": 105,
    "slug": "alleppey-alappuzha",
    "name": "Alleppey (Alappuzha)",
    "state": "Kerala",
    "region": "South",
    "category": "Backwaters",
    "bestSeason": "October to March",
    "budgetPerDay": 2600,
    "rating": 4.6,
    "description": "Houseboat cruises through Kerala backwaters, canals and paddy fields.",
    "image": "destinations/alleppey-alappuzha.webp",
    "tags": [
      "houseboat",
      "backwaters",
      "kerala",
      "alappuzha"
    ]
  },
  {
    "id": 106,
    "slug": "wayanad",
    "name": "Wayanad",
    "state": "Kerala",
    "region": "South",
    "category": "Mountains",
    "bestSeason": "October to May",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "Green highland district with Edakkal caves, waterfalls and wildlife sanctuary.",
    "image": "destinations/wayanad.webp",
    "tags": [
      "edakkal caves",
      "waterfalls",
      "kerala"
    ]
  },
  {
    "id": 107,
    "slug": "thekkady-periyar",
    "name": "Thekkady (Periyar)",
    "state": "Kerala",
    "region": "South",
    "category": "Wildlife",
    "bestSeason": "October to March",
    "budgetPerDay": 2400,
    "rating": 4.5,
    "description": "Periyar tiger reserve lake boating, spice gardens and bamboo rafting.",
    "image": "destinations/thekkady-periyar.webp",
    "tags": [
      "periyar",
      "spice",
      "kerala",
      "wildlife"
    ]
  },
  {
    "id": 108,
    "slug": "kovalam",
    "name": "Kovalam",
    "state": "Kerala",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 2400,
    "rating": 4.4,
    "description": "Lighthouse beach resort town near Thiruvananthapuram.",
    "image": "destinations/kovalam.webp",
    "tags": [
      "lighthouse beach",
      "kerala",
      "trivandrum"
    ]
  },
  {
    "id": 109,
    "slug": "varkala",
    "name": "Varkala",
    "state": "Kerala",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 2000,
    "rating": 4.5,
    "description": "Cliff-top beach with cafes, Janardhana temple and sunset views.",
    "image": "destinations/varkala.webp",
    "tags": [
      "cliff beach",
      "kerala",
      "sunset"
    ]
  },
  {
    "id": 110,
    "slug": "chennai",
    "name": "Chennai",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "City",
    "bestSeason": "November to February",
    "budgetPerDay": 2300,
    "rating": 4.3,
    "description": "Marina Beach, Kapaleeshwarar Temple, Fort St George and filter coffee.",
    "image": "destinations/chennai.webp",
    "tags": [
      "marina beach",
      "madras",
      "tamil nadu"
    ]
  },
  {
    "id": 111,
    "slug": "mahabalipuram",
    "name": "Mahabalipuram",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "November to February",
    "budgetPerDay": 2000,
    "rating": 4.6,
    "description": "UNESCO shore temple, Pancha Rathas and stone carvings by the sea.",
    "image": "destinations/mahabalipuram.webp",
    "tags": [
      "shore temple",
      "unesco",
      "tamil nadu"
    ]
  },
  {
    "id": 112,
    "slug": "pondicherry-puducherry",
    "name": "Pondicherry (Puducherry)",
    "state": "Puducherry",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "French Quarter lanes, Promenade beach, Auroville and Sri Aurobindo Ashram.",
    "image": "destinations/pondicherry-puducherry.webp",
    "tags": [
      "french quarter",
      "auroville",
      "pondicherry"
    ]
  },
  {
    "id": 113,
    "slug": "ooty",
    "name": "Ooty",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 2200,
    "rating": 4.5,
    "description": "Nilgiri hill station with botanical gardens, lake and mountain railway.",
    "image": "destinations/ooty.webp",
    "tags": [
      "nilgiris",
      "toy train",
      "ooty lake",
      "tamil nadu"
    ]
  },
  {
    "id": 114,
    "slug": "kodaikanal",
    "name": "Kodaikanal",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Hill Station",
    "bestSeason": "October to June",
    "budgetPerDay": 2100,
    "rating": 4.5,
    "description": "Princess of Hill Stations with star-shaped lake, Coaker Walk and pine forests.",
    "image": "destinations/kodaikanal.webp",
    "tags": [
      "lake",
      "coaker walk",
      "tamil nadu"
    ]
  },
  {
    "id": 115,
    "slug": "madurai",
    "name": "Madurai",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Spiritual",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.6,
    "description": "Meenakshi Amman Temple city, one of the oldest continuously inhabited cities.",
    "image": "destinations/madurai.webp",
    "tags": [
      "meenakshi temple",
      "tamil nadu"
    ]
  },
  {
    "id": 116,
    "slug": "rameswaram",
    "name": "Rameswaram",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Spiritual",
    "bestSeason": "October to April",
    "budgetPerDay": 1800,
    "rating": 4.6,
    "description": "Ramanathaswamy Jyotirlinga temple and Pamban Bridge, near Dhanushkodi.",
    "image": "destinations/rameswaram.webp",
    "tags": [
      "jyotirlinga",
      "pamban bridge",
      "dhanushkodi",
      "tamil nadu"
    ]
  },
  {
    "id": 117,
    "slug": "kanyakumari",
    "name": "Kanyakumari",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Beaches",
    "bestSeason": "October to March",
    "budgetPerDay": 1800,
    "rating": 4.5,
    "description": "Southern tip of mainland India where three seas meet, with Vivekananda Rock and sunrise-sunset views.",
    "image": "destinations/kanyakumari.webp",
    "tags": [
      "vivekananda rock",
      "sunrise",
      "southern tip",
      "tamil nadu"
    ]
  },
  {
    "id": 118,
    "slug": "thanjavur",
    "name": "Thanjavur",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1700,
    "rating": 4.6,
    "description": "Brihadeeswarar Temple, a UNESCO Chola masterpiece, and palace art gallery.",
    "image": "destinations/thanjavur.webp",
    "tags": [
      "brihadeeswarar",
      "chola",
      "unesco",
      "tamil nadu"
    ]
  },
  {
    "id": 119,
    "slug": "tiruchirappalli-trichy",
    "name": "Tiruchirappalli (Trichy)",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "Heritage",
    "bestSeason": "October to March",
    "budgetPerDay": 1600,
    "rating": 4.4,
    "description": "Rockfort temple, Srirangam Ranganathaswamy Temple and Kaveri river views.",
    "image": "destinations/tiruchirappalli-trichy.webp",
    "tags": [
      "trichy",
      "rockfort",
      "srirangam",
      "tamil nadu"
    ]
  },
  {
    "id": 120,
    "slug": "coimbatore",
    "name": "Coimbatore",
    "state": "Tamil Nadu",
    "region": "South",
    "category": "City",
    "bestSeason": "October to March",
    "budgetPerDay": 1900,
    "rating": 4.2,
    "description": "Gateway to Ooty and Valparai, with Marudhamalai temple and Adiyogi nearby.",
    "image": "destinations/coimbatore.webp",
    "tags": [
      "adiyogi",
      "gateway",
      "tamil nadu"
    ]
  },
  {
    "id": 121,
    "slug": "havelock-island-swaraj-dweep",
    "name": "Havelock Island (Swaraj Dweep)",
    "state": "Andaman and Nicobar Islands",
    "region": "Islands",
    "category": "Beaches",
    "bestSeason": "October to May",
    "budgetPerDay": 4500,
    "rating": 4.8,
    "description": "Radhanagar Beach, scuba diving and clear turquoise water in the Andamans.",
    "image": "destinations/havelock-island-swaraj-dweep.webp",
    "tags": [
      "radhanagar",
      "scuba",
      "andaman",
      "beach"
    ]
  },
  {
    "id": 122,
    "slug": "port-blair-sri-vijaya-puram",
    "name": "Port Blair (Sri Vijaya Puram)",
    "state": "Andaman and Nicobar Islands",
    "region": "Islands",
    "category": "Heritage",
    "bestSeason": "October to May",
    "budgetPerDay": 3500,
    "rating": 4.4,
    "description": "Cellular Jail, Corbyn Cove and ferry gateway to Havelock and Neil islands.",
    "image": "destinations/port-blair-sri-vijaya-puram.webp",
    "tags": [
      "cellular jail",
      "andaman",
      "port blair"
    ]
  },
  {
    "id": 123,
    "slug": "lakshadweep",
    "name": "Lakshadweep",
    "state": "Lakshadweep",
    "region": "Islands",
    "category": "Beaches",
    "bestSeason": "October to May",
    "budgetPerDay": 6000,
    "rating": 4.7,
    "description": "Coral atolls like Agatti and Bangaram with lagoons, snorkelling and permit-based entry.",
    "image": "destinations/lakshadweep.webp",
    "tags": [
      "agatti",
      "bangaram",
      "coral",
      "lagoon",
      "island"
    ]
  }
];

/**
 * Case-insensitive search over name, state, category and tags.
 * Ranking: name starts-with first, then name contains, then state,
 * then category/tags, then multi-word token matches. Ties break by rating.
 * Empty query returns the top-rated destinations.
 */
export function searchDestinations(query, limit = 20) {
  const q = String(query || '').trim().toLowerCase();
  const byRating = (a, b) => b.rating - a.rating || a.name.localeCompare(b.name);
  if (!q) return [...DESTINATIONS].sort(byRating).slice(0, limit);

  const tokens = q.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const d of DESTINATIONS) {
    const name = d.name.toLowerCase();
    const state = d.state.toLowerCase();
    const category = d.category.toLowerCase();
    const tags = d.tags.map((t) => t.toLowerCase());
    let score = null;
    if (name.startsWith(q)) score = 0;
    else if (name.includes(q)) score = 1;
    else if (state.startsWith(q) || state.includes(q)) score = 2;
    else if (category.includes(q) || tags.some((t) => t.includes(q))) score = 3;
    else {
      const haystack = [name, state, category, ...tags].join(' ');
      if (tokens.length > 1 && tokens.every((t) => haystack.includes(t))) score = 4;
    }
    if (score !== null) scored.push({ d, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || byRating(a.d, b.d))
    .slice(0, limit)
    .map((x) => x.d);
}

export default DESTINATIONS;

// AI Trip Planner controller.
//
// Modes:
//   - "gpt"     : a real LLM answered (OpenAI if OPENAI_API_KEY is set,
//                 otherwise Gemini if GEMINI_API_KEY is set).
//   - "offline" : no key configured (or the LLM call failed) — a built-in
//                 rule-based planner with a knowledge map of major Indian
//                 destinations generates the itinerary instead, so the
//                 feature always works.
//
// No API keys are hardcoded; they are read from the environment only.
// See server/.env.example (OPENAI_API_KEY / GEMINI_API_KEY / OPENAI_MODEL).

'use strict';

// ---------------------------------------------------------------------------
// Knowledge map: real famous places, food, season and packing notes.
// perDay = rough mid-range cost per person per day in INR (stay+food+local
// transport+activities, excluding long-distance travel to the destination).
// ---------------------------------------------------------------------------
const DESTINATIONS = [
  { name: 'Manali', aliases: ['manali', 'kullu'], bestSeason: 'October to June (snow: Dec-Feb, pleasant: Mar-Jun & Sep-Nov)', perDay: 2200,
    places: ['Hadimba Devi Temple in the cedar forest', 'Solang Valley (paragliding, ropeway, snow activities)', 'Old Manali cafes and Manu Temple', 'Jogini Waterfall trek from Vashisht', 'Vashisht hot springs', 'Mall Road evening walk and Tibetan Monastery', 'Atal Tunnel drive to Sissu in Lahaul', 'Naggar Castle and Roerich Art Gallery'],
    stay: 'Stay near Mall Road / Old Manali for cafes and easy taxi access', food: ['Siddu with ghee', 'Trout fish', 'Thukpa and momos in Old Manali'],
    packing: ['Warm jacket and thermals (nights are cold even in summer)', 'Comfortable trekking shoes', 'Sunscreen and sunglasses for high-altitude sun'],
    tip: 'Rohtang Pass needs an online permit and is closed on Tuesdays; Atal Tunnel to Sissu is the easier snow option.' },
  { name: 'Goa', aliases: ['goa', 'panaji', 'panjim', 'baga', 'calangute'], bestSeason: 'November to February (avoid peak monsoon Jun-Aug for beach plans)', perDay: 2500,
    places: ['Baga and Calangute beach stretch', 'Fort Aguada and Sinquerim Beach', 'Anjuna flea market and Vagator cliffs', 'Basilica of Bom Jesus and Se Cathedral, Old Goa', 'Fontainhas Latin Quarter, Panaji', 'Palolem Beach and Butterfly Beach boat ride', 'Dudhsagar Falls (jeep safari from Kulem)', 'Chapora Fort sunset'],
    stay: 'North Goa (Baga/Anjuna) for nightlife, South Goa (Palolem) for quiet beaches', food: ['Fish thali with sol kadhi', 'Prawn balchao', 'Bebinca dessert'],
    packing: ['Beachwear and quick-dry clothes', 'Sunscreen SPF 50 and hat', 'Waterproof pouch for phone on boat rides'],
    tip: 'Rent a scooter (carry your driving licence) — it is the cheapest way to cover both North and South Goa.' },
  { name: 'Jaipur', aliases: ['jaipur', 'pink city'], bestSeason: 'October to March', perDay: 2000,
    places: ['Amber Fort (go early, elephant/jeep up)', 'Hawa Mahal and City Palace', 'Jantar Mantar observatory', 'Nahargarh Fort sunset over the Pink City', 'Jal Mahal photo stop on Man Sagar Lake', 'Johari Bazaar and Bapu Bazaar shopping', 'Albert Hall Museum', 'Chokhi Dhani ethnic village dinner'],
    stay: 'Stay in the old city / Bani Park area to be close to forts and bazaars', food: ['Pyaaz kachori at Rawat', 'Laal maas', 'Lassi at Lassiwala, MI Road'],
    packing: ['Cotton clothes and a hat for fort climbs', 'Comfortable walking shoes', 'Light jacket for winter evenings'],
    tip: 'Buy the composite ticket covering Amber Fort, Hawa Mahal, Jantar Mantar and Albert Hall — it saves money and queues.' },
  { name: 'Varanasi', aliases: ['varanasi', 'banaras', 'kashi'], bestSeason: 'October to March (Dev Deepawali in Nov is special)', perDay: 1500,
    places: ['Sunrise boat ride on the Ganga past the ghats', 'Kashi Vishwanath Temple and corridor', 'Dashashwamedh Ghat Ganga Aarti at sunset', 'Assi Ghat morning Subah-e-Banaras', 'Sarnath (Dhamek Stupa, museum) day trip', 'Old city galis: Thatheri Bazaar and Vishwanath Gali', 'Manikarnika Ghat (view respectfully from boat)', 'Banaras Hindu University and New Vishwanath Temple'],
    stay: 'Stay near Assi Ghat or Godowlia for ghat access; lanes near ghats are walk-only', food: ['Kachori sabzi breakfast', 'Banarasi paan', 'Malaiyyo (winter only) and lassi'],
    packing: ['Modest clothes for temples', 'Slip-on footwear (removed often at temples)', 'Light shawl for early-morning boat ride'],
    tip: 'Book the sunrise boat a day ahead and agree the price before boarding; keep small cash for offerings and chai.' },
  { name: 'Ladakh', aliases: ['ladakh', 'leh', 'nubra', 'pangong'], bestSeason: 'May to September (passes open; winters are extreme)', perDay: 3500,
    places: ['Leh Palace and Shanti Stupa', 'Thiksey Monastery morning prayers', 'Hemis and Shey monasteries', 'Khardung La pass to Nubra Valley', 'Hunder sand dunes and double-humped camels', 'Pangong Tso lake (overnight by the shore)', 'Magnetic Hill and Sangam of Indus-Zanskar', 'Hall of Fame museum and Leh Main Bazaar'],
    stay: 'Leh town for acclimatisation, then camps/guesthouses in Nubra and Pangong', food: ['Thukpa and skyu', 'Butter tea', 'Apricot products from local shops'],
    packing: ['Heavy warm layers, gloves and woollen cap', 'Sunscreen, lip balm and sunglasses (very strong UV)', 'Personal medicines; Diamox only after doctor advice'],
    tip: 'Rest the full first day in Leh to acclimatise to altitude — do not rush to Khardung La or Pangong on day one.' },
  { name: 'Kerala (Munnar & Alleppey)', aliases: ['kerala', 'munnar', 'alleppey', 'alappuzha', 'kochi', 'cochin', 'thekkady', 'wayanad'], bestSeason: 'September to March (monsoon Jun-Aug is lush but wet)', perDay: 2600,
    places: ['Munnar tea gardens and Tea Museum', 'Eravikulam National Park (Nilgiri tahr)', 'Mattupetty Dam and Echo Point', 'Alleppey houseboat cruise on backwaters', 'Alleppey beach and lighthouse', 'Fort Kochi: Chinese fishing nets and Jew Town', 'Kathakali performance in Kochi', 'Kumarakom bird sanctuary / Vembanad Lake'],
    stay: 'Hill resort/homestay in Munnar, one night on an Alleppey houseboat', food: ['Kerala sadya on banana leaf', 'Karimeen pollichathu (pearl spot fish)', 'Appam with stew'],
    packing: ['Light cottons plus one warm layer for Munnar nights', 'Umbrella or rain jacket (sudden showers)', 'Mosquito repellent for backwaters'],
    tip: 'Book the houseboat with all meals included and confirm AC timings (usually night-only) before paying.' },
  { name: 'Meghalaya', aliases: ['meghalaya', 'shillong', 'cherrapunji', 'sohra', 'dawki', 'mawlynnong'], bestSeason: 'October to April (monsoon waterfalls are grand but roads are slippery)', perDay: 2400,
    places: ['Umiam Lake viewpoint en route from Guwahati', 'Shillong: Police Bazaar, Ward\u2019s Lake, Don Bosco Museum', 'Elephant Falls and Shillong Peak', 'Cherrapunji: Nohkalikai Falls and Seven Sisters Falls', 'Mawsmai Cave and Arwah Cave', 'Double Decker Living Root Bridge trek, Nongriat', 'Dawki river boating on crystal-clear Umngot', 'Mawlynnong, Asia\u2019s cleanest village, and balancing rock'],
    stay: 'Shillong as base, one night in Cherrapunji/Sohra for waterfalls', food: ['Jadoh (rice and meat)', 'Dohneiiong (pork in black sesame)', 'Local pineapples and oranges'],
    packing: ['Rain jacket and waterproof shoe covers', 'Good grip trekking shoes for root-bridge steps', 'Warm layer — Shillong evenings are chilly'],
    tip: 'The Double Decker Root Bridge is ~3,500 steps each way; start early and carry water, or stay a night in Nongriat.' },
  { name: 'Darjeeling', aliases: ['darjeeling'], bestSeason: 'March to May and October to December', perDay: 2100,
    places: ['Tiger Hill sunrise over Kanchenjunga', 'Batasia Loop and Darjeeling Himalayan Railway joy ride', 'Ghoom Monastery', 'Happy Valley Tea Estate tour and tasting', 'Padmaja Naidu Himalayan Zoological Park (red pandas)', 'Himalayan Mountaineering Institute', 'Peace Pagoda and Japanese Temple', 'Mall Road / Chowrasta evening'],
    stay: 'Stay near Chowrasta/Mall Road for walkable evenings', food: ['Darjeeling tea at a garden outlet', 'Momos and thukpa', 'English breakfast at Keventers / Glenary\u2019s bakery'],
    packing: ['Warm jacket — mornings are near freezing in winter', 'Comfortable shoes for steep lanes', 'Camera for Kanchenjunga views'],
    tip: 'Tiger Hill sunrise needs a 4 AM start; book a shared taxi the previous evening and check the weather forecast.' },
  { name: 'Rishikesh', aliases: ['rishikesh', 'haridwar'], bestSeason: 'September to June (rafting Sep-Nov & Mar-Jun; avoid monsoon rafting)', perDay: 1700,
    places: ['Lakshman Jhula and Ram Jhula bridges', 'Triveni Ghat Ganga Aarti', 'White-water rafting from Shivpuri (16 km stretch)', 'Beatles Ashram (Chaurasi Kutia)', 'Neer Garh Waterfall trek', 'Parmarth Niketan ashram and yoga session', 'Haridwar: Har Ki Pauri Ganga Aarti (day trip)', 'Cafe-hopping in Tapovan'],
    stay: 'Tapovan for cafes/yoga, near Triveni Ghat for aarti access', food: ['Chotiwala thali', 'German Bakery in Tapovan', 'Aloo puri breakfast near the ghats'],
    packing: ['Quick-dry clothes for rafting', 'Modest clothes for ashrams/temples', 'Sandals with grip for wet ghat steps'],
    tip: 'Rishikesh is a vegetarian, alcohol-free town; book rafting only with licensed operators and wear the life jacket properly.' },
  { name: 'Udaipur', aliases: ['udaipur', 'city of lakes'], bestSeason: 'September to March', perDay: 2200,
    places: ['City Palace and Crystal Gallery', 'Lake Pichola boat ride to Jag Mandir', 'Jagdish Temple', 'Saheliyon ki Bari gardens', 'Fateh Sagar Lake and Nehru Garden', 'Sajjangarh Monsoon Palace sunset', 'Bagore Ki Haveli dance show (evening)', 'Old city bazaars: Hathi Pol and Bada Bazaar'],
    stay: 'Lake-facing haveli hotel near Lal Ghat / Gangaur Ghat', food: ['Dal baati churma', 'Rooftop dinner overlooking Lake Pichola', 'Kachori and jalebi breakfast'],
    packing: ['Cottons and sunglasses', 'Comfortable shoes for palace steps', 'Light jacket for lake evenings in winter'],
    tip: 'The Bagore Ki Haveli folk dance show sells out — buy tickets in the morning for the 7 PM show.' },
  { name: 'Jaisalmer', aliases: ['jaisalmer', 'golden city', 'sam sand dunes'], bestSeason: 'October to March', perDay: 2100,
    places: ['Jaisalmer Fort (Sonar Quila) and Jain temples inside', 'Patwon Ki Haveli and Nathmal Ki Haveli', 'Gadisar Lake boating at sunset', 'Sam Sand Dunes camel safari and sunset', 'Desert camp night with folk music (Sam/Khuri)', 'Kuldhara abandoned village', 'Bada Bagh cenotaphs', 'Thar Heritage Museum and local bazaars'],
    stay: 'One night inside/near the fort, one night in a Sam or Khuri desert camp', food: ['Ker sangri and gatte ki sabzi', 'Dal baati at a rooftop cafe', 'Camel milk kulfi near the fort'],
    packing: ['Scarf/hat and sunscreen for the desert', 'Warm layer — desert nights get cold', 'Torch for camp areas'],
    tip: 'Khuri dunes are quieter than Sam; confirm camp inclusions (camel ride, dinner, folk show) in writing before booking.' },
  { name: 'Hampi', aliases: ['hampi'], bestSeason: 'October to February', perDay: 1600,
    places: ['Virupaksha Temple and Hampi Bazaar', 'Vittala Temple and the Stone Chariot', 'Lotus Mahal and Elephant Stables', 'Matanga Hill sunrise', 'Hemakuta Hill temples at sunset', 'Coracle ride on the Tungabhadra river', 'Achyutaraya Temple and Courtesans\u2019 Street', 'Sanapur Lake and cliff jumping spots (with locals)'],
    stay: 'Hampi side for temples; across the river (Virupapur Gadda) for laid-back cafes', food: ['South Indian thali at Mango Tree', 'Banana pancakes in Virupapur Gadda cafes', 'Fresh coconut water between ruins'],
    packing: ['Hat, sunscreen and 2L water bottle — shade is scarce', 'Sturdy sandals/shoes for rocky terrain', 'Torch for early sunrise climbs'],
    tip: 'Rent a bicycle or scooter for the ruins circuit; start at sunrise to beat the heat and crowds.' },
  { name: 'Coorg', aliases: ['coorg', 'kodagu', 'madikeri'], bestSeason: 'October to March (monsoon is misty and green)', perDay: 2300,
    places: ['Abbey Falls', 'Raja\u2019s Seat sunset viewpoint, Madikeri', 'Dubare Elephant Camp (morning session)', 'Namdroling Monastery, Bylakuppe (Golden Temple)', 'Talacauvery, origin of the Kaveri', 'Coffee estate tour and tasting', 'Mandalpatti viewpoint jeep ride', 'Iruppu Falls and Nagarhole safari (day trip)'],
    stay: 'Coffee-estate homestay around Madikeri or Kushalnagar', food: ['Pandi curry (Kodava pork) with akki roti', 'Kadambuttu rice dumplings', 'Filter coffee at the estate'],
    packing: ['Rain jacket in monsoon months', 'Warm layer for misty mornings', 'Leech socks for waterfall trails in monsoon'],
    tip: 'Dubare Elephant Camp activities are best in the morning session; reach before 9 AM on weekends.' },
  { name: 'Ooty', aliases: ['ooty', 'udhagamandalam', 'coonoor'], bestSeason: 'March to June and September to November', perDay: 2100,
    places: ['Nilgiri Mountain Railway toy train to Coonoor', 'Ooty Lake boating', 'Government Botanical Garden', 'Doddabetta Peak viewpoint', 'Rose Garden', 'Coonoor: Sim\u2019s Park and Dolphin\u2019s Nose', 'Tea factory and museum', 'Pykara Lake and falls'],
    stay: 'Stay near Charing Cross / Commercial Road for easy access', food: ['Homemade chocolates from local shops', 'Ooty varkey with tea', 'South Indian meals on Commercial Road'],
    packing: ['Warm jacket — nights drop below 10\u00B0C', 'Umbrella for sudden hill showers', 'Motion-sickness medicine for ghat roads if needed'],
    tip: 'Toy-train tickets (Ooty-Coonoor) sell out weeks ahead on IRCTC; book the first-class or reserved seats early.' },
  { name: 'Kanyakumari', aliases: ['kanyakumari', 'cape comorin'], bestSeason: 'October to March', perDay: 1600,
    places: ['Sunrise at Kanyakumari beach (three seas meet)', 'Vivekananda Rock Memorial and Thiruvalluvar Statue (ferry)', 'Kumari Amman Temple', 'Sunset point and view tower', 'Gandhi Memorial Mandapam', 'Padmanabhapuram Palace (day trip)', 'Suchindram Thanumalayan Temple', 'Vattakottai Fort by the sea'],
    stay: 'Stay near the beach/temple area so sunrise is a short walk', food: ['South Indian meals on banana leaf', 'Fresh seafood near the harbour', 'Filter coffee and banana bajji'],
    packing: ['Light cottons and hat — it is hot and humid', 'Sunscreen for the ferry and rock memorial', 'Slip-on footwear for temple visits'],
    tip: 'Take the first ferry to Vivekananda Rock to avoid long queues, and watch both sunrise and sunset — rare in one place.' },
  { name: 'Rann of Kutch', aliases: ['rann of kutch', 'rann', 'kutch', 'dhordo', 'bhuj'], bestSeason: 'November to February (Rann Utsav season; full-moon nights are best)', perDay: 2800,
    places: ['White Rann salt desert at sunset and moonrise', 'Rann Utsav cultural programmes at Dhordo', 'Kalo Dungar (Black Hill) viewpoint', 'Bhuj: Aina Mahal and Prag Mahal', 'Bhujodi handicraft village (weaving, block print)', 'Mandvi beach and Vijay Vilas Palace', 'Hodka village embroidery and mud houses', 'Smritivan Earthquake Memorial, Bhuj'],
    stay: 'Tent city / resort near Dhordo for the Rann; Bhuj as a budget base', food: ['Kutchi dabeli', 'Gujarati thali', 'Bajra rotla with white butter'],
    packing: ['Warm jacket — desert nights are cold', 'Sunglasses (white salt glare)', 'Cash — network and card machines are patchy'],
    tip: 'You need a permit to enter the White Rann (available online / at Bhirandiyara checkpost); carry a government ID.' },
  { name: 'Amritsar', aliases: ['amritsar'], bestSeason: 'October to March', perDay: 1700,
    places: ['Golden Temple (Sri Harmandir Sahib) — go at dawn', 'Langar community kitchen experience', 'Jallianwala Bagh memorial', 'Wagah Border beating-retreat ceremony (afternoon)', 'Partition Museum', 'Gobindgarh Fort', 'Old city food walk: Hall Bazaar', 'Ram Bagh and Maharaja Ranjit Singh Museum'],
    stay: 'Stay near the Golden Temple / Hall Bazaar for walkable mornings', food: ['Amritsari kulcha with chole', 'Lassi in a tall glass', 'Jalebi and pinni sweets'],
    packing: ['Head covering (scarf/handkerchief) for the Golden Temple', 'Slip-on footwear', 'Warm layer in winter'],
    tip: 'Reach Wagah Border by 3 PM for good seats; carry only essentials — bags are restricted at the venue.' },
  { name: 'Agra', aliases: ['agra', 'taj mahal'], bestSeason: 'October to March', perDay: 1900,
    places: ['Taj Mahal at sunrise (closed on Fridays)', 'Agra Fort', 'Mehtab Bagh sunset view across the Yamuna', 'Itimad-ud-Daulah (Baby Taj)', 'Fatehpur Sikri day trip', 'Sadar Bazaar food and shopping', 'Taj nature walk / Yamuna riverfront', 'Marble inlay craft workshops'],
    stay: 'Taj East Gate / Fatehabad Road area for sunrise entry', food: ['Bedai and jalebi breakfast', 'Petha sweets', 'Mughlai kebabs in Sadar Bazaar'],
    packing: ['Comfortable shoes — Taj complex is large', 'Hat and sunscreen', 'Small bag only (strict security at Taj)'],
    tip: 'Buy Taj tickets online and enter from the East Gate at opening time for the quietest sunrise views.' },
  { name: 'Mumbai', aliases: ['mumbai', 'bombay'], bestSeason: 'November to February', perDay: 3000,
    places: ['Gateway of India and Colaba Causeway', 'Marine Drive sunset (Queen\u2019s Necklace)', 'Elephanta Caves ferry from Gateway', 'Bandra: Bandstand, Linking Road, street art', 'Chhatrapati Shivaji Terminus and Kala Ghoda', 'Juhu Beach and street food', 'Siddhivinayak Temple and Dadar flower market', 'Sanjay Gandhi National Park / Kanheri Caves'],
    stay: 'Colaba/Fort for sightseeing, Bandra/Andheri for nightlife and airport access', food: ['Vada pav and pav bhaji', 'Bombay sandwich', 'Seafood at a Maharashtrian restaurant'],
    packing: ['Light cottons; humidity is high', 'Umbrella in monsoon (Jun-Sep)', 'Comfortable shoes for local-train days'],
    tip: 'Use local trains + metro to beat traffic; avoid peak-hour trains (8-10 AM, 6-9 PM) with luggage.' },
  { name: 'Hyderabad', aliases: ['hyderabad'], bestSeason: 'October to February', perDay: 2200,
    places: ['Charminar and Laad Bazaar bangles', 'Golconda Fort (sound-and-light show)', 'Qutb Shahi Tombs', 'Chowmahalla Palace', 'Hussain Sagar lake and Buddha statue boat', 'Ramoji Film City (full day)', 'Salar Jung Museum', 'Hitech City / Cyber Towers and Shilparamam crafts'],
    stay: 'Banjara Hills / Madhapur for food and metro; old city for heritage mornings', food: ['Hyderabadi dum biryani', 'Irani chai and Osmania biscuits', 'Haleem (Ramzan season)'],
    packing: ['Cottons and sunglasses', 'Comfortable shoes for Golconda steps', 'Light jacket for winter evenings'],
    tip: 'Combine Golconda Fort + Qutb Shahi Tombs in one half-day; they are 1 km apart.' },
  { name: 'Bengaluru', aliases: ['bengaluru', 'bangalore'], bestSeason: 'Year-round; best September to February', perDay: 2400,
    places: ['Lalbagh Botanical Garden morning walk', 'Cubbon Park and Vidhana Soudha', 'Bangalore Palace', 'ISKCON Temple, Rajajinagar', 'Commercial Street and MG Road shopping', 'Nandi Hills sunrise (early morning drive)', 'Bannerghatta National Park safari', 'UB City / Church Street cafes and breweries'],
    stay: 'MG Road/Indiranagar for cafes; Koramangala for food streets', food: ['Masala dosa at CTR / Vidyarthi Bhavan', 'Filter coffee', 'Benne dosa and Mangalore buns'],
    packing: ['Light jacket — evenings are pleasant-cool', 'Umbrella for sudden showers', 'Comfortable walking shoes'],
    tip: 'Traffic is the real itinerary risk: use the metro where possible and keep buffer time between areas.' },
  { name: 'Kolkata', aliases: ['kolkata', 'calcutta'], bestSeason: 'October to February (Durga Puja in Sep/Oct is iconic)', perDay: 1900,
    places: ['Victoria Memorial and Maidan', 'Howrah Bridge and Mullik Ghat flower market', 'Dakshineswar Kali Temple and Belur Math (ferry)', 'Kumartuli potters\u2019 quarter', 'College Street book market and Coffee House', 'Park Street food and nightlife', 'Indian Museum', 'Tram ride and New Market shopping'],
    stay: 'Park Street / Esplanade for central access and food', food: ['Kathi roll at Nizam\u2019s', 'Mishti doi and rosogolla', 'Kosha mangsho with luchi'],
    packing: ['Light cottons; winter needs one warm layer', 'Umbrella in monsoon', 'Comfortable shoes for old-city walks'],
    tip: 'Ride the heritage tram and the ferry across the Hooghly — both are experiences, not just transport.' },
  { name: 'Puri', aliases: ['puri', 'konark', 'bhubaneswar'], bestSeason: 'October to March (Rath Yatra in Jun/Jul is massive)', perDay: 1600,
    places: ['Jagannath Temple darshan (non-Hindus view from outside)', 'Puri Golden Beach sunrise', 'Konark Sun Temple (day trip)', 'Chandrabhaga Beach near Konark', 'Chilika Lake dolphins at Satapada', 'Bhubaneswar: Lingaraj Temple and Udayagiri caves', 'Raghurajpur heritage craft village (Pattachitra)', 'Marine Drive road Puri-Konark'],
    stay: 'Marine Drive / Swargadwar area near the beach and temple', food: ['Odia thali with dalma', 'Mahaprasad at Jagannath Temple', 'Chhena poda sweet'],
    packing: ['Modest clothes for the temple', 'Beachwear and sunscreen', 'Slip-on footwear'],
    tip: 'Phones and leather items are not allowed inside Jagannath Temple — use the official lockers outside.' },
  { name: 'Andaman', aliases: ['andaman', 'port blair', 'havelock', 'swaraj dweep', 'neil island'], bestSeason: 'October to May (monsoon seas are rough)', perDay: 3800,
    places: ['Cellular Jail and light-and-sound show, Port Blair', 'Radhanagar Beach, Havelock (Swaraj Dweep)', 'Scuba diving / snorkelling at Elephant Beach', 'Neil Island: Natural Bridge and Laxmanpur sunset', 'Ross Island (Netaji Subhas Chandra Bose Island)', 'North Bay coral viewing (glass-bottom boat)', 'Chidiya Tapu sunset point', 'Kalapathar Beach sunrise'],
    stay: 'Port Blair 1 night, Havelock 2-3 nights, Neil 1 night', food: ['Fresh seafood grills', 'Coconut-based curries', 'Island cafe breakfasts in Havelock'],
    packing: ['Reef-safe sunscreen and swimwear', 'Waterproof bag for ferry rides', 'Motion-sickness tablets for ferries'],
    tip: 'Book government/private ferries between islands in advance in peak season; keep buffer days for weather.' },
  { name: 'Srinagar / Kashmir', aliases: ['srinagar', 'kashmir', 'gulmarg', 'pahalgam', 'sonamarg', 'dal lake'], bestSeason: 'March to October (tulips in April; snow in Gulmarg Dec-Feb)', perDay: 3000,
    places: ['Dal Lake shikara ride and floating vegetable market', 'Houseboat stay on Dal / Nigeen Lake', 'Mughal Gardens: Nishat, Shalimar, Chashme Shahi', 'Gulmarg gondola (Phase 1 & 2, book online)', 'Pahalgam: Betaab Valley and Lidder river', 'Sonamarg meadows and Thajiwas glacier', 'Shankaracharya Temple viewpoint', 'Old Srinagar: Jamia Masjid and spice markets'],
    stay: 'Houseboat for a night + hotel near Dal Lake; Gulmarg/Pahalgam for mountain nights', food: ['Wazwan dishes (rogan josh, gushtaba)', 'Kahwa saffron tea', 'Harissa (winter breakfast)'],
    packing: ['Warm layers year-round; heavy woollens in winter', 'Sunscreen and sunglasses for snow glare', 'Comfortable walking shoes'],
    tip: 'Gulmarg gondola tickets are online-only and sell out — book as soon as dates are fixed.' },
  { name: 'Shimla', aliases: ['shimla'], bestSeason: 'March to June and September to December (snow Dec-Jan)', perDay: 2100,
    places: ['The Ridge and Christ Church', 'Mall Road and Lakkar Bazaar', 'Jakhoo Temple (Hanuman statue) walk', 'Kufri day trip (snow activities in winter)', 'Kalka-Shimla toy train (UNESCO heritage)', 'Annandale and Army Heritage Museum', 'Chadwick Falls / Glen forest walk', 'Tara Devi Temple viewpoint'],
    stay: 'Near Mall Road/The Ridge — note many hotels need a steep walk, check access', food: ['Siddu and madra (Himachali thali)', 'Bakery stops on Mall Road', 'Tibetan momos near Lakkar Bazaar'],
    packing: ['Warm jacket even in summer evenings', 'Good walking shoes for steep lanes', 'Umbrella in monsoon'],
    tip: 'The Mall Road core is vehicle-free; confirm how far your hotel is from the lift/taxi point if travelling with elders.' },
  { name: 'Jodhpur', aliases: ['jodhpur', 'blue city'], bestSeason: 'October to March', perDay: 2000,
    places: ['Mehrangarh Fort and museum', 'Jaswant Thada marble cenotaph', 'Blue city lanes of the old town', 'Umaid Bhawan Palace museum', 'Clock Tower and Sardar Market', 'Mandore Gardens', 'Rao Jodha Desert Rock Park walk', 'Toorji Ka Jhalra stepwell cafes'],
    stay: 'Old city near the fort/clock tower for views and food', food: ['Mirchi bada and mawa kachori', 'Makhaniya lassi', 'Laal maas'],
    packing: ['Hat and sunscreen for the fort', 'Cottons; warm layer for winter nights', 'Comfortable shoes for cobbled lanes'],
    tip: 'Mehrangarh\u2019s audio guide is excellent — take it, and go in the morning before tour groups.' },
  { name: 'Pondicherry', aliases: ['pondicherry', 'puducherry', 'auroville'], bestSeason: 'October to March', perDay: 2000,
    places: ['White Town French quarter walk', 'Promenade Beach sunrise', 'Sri Aurobindo Ashram', 'Auroville and Matrimandir viewing point', 'Paradise Beach boat ride', 'Serenity Beach surfing', 'Manakula Vinayagar Temple', 'Cafe-hopping on Mission Street'],
    stay: 'White Town for charm; Serenity Beach side for surf stays', food: ['French bakeries and crepes', 'Tamil meals on banana leaf', 'Seafood at beach shacks'],
    packing: ['Light cottons and hat', 'Beachwear and sunscreen', 'Bicycle-friendly clothes — cycling is the best way around'],
    tip: 'Rent a bicycle in White Town; most sights, cafes and the promenade are within 2 km.' },
  { name: 'Netarhat', aliases: ['netarhat'], bestSeason: 'October to March', perDay: 1400,
    places: ['Magnolia Point for the famous Netarhat sunset', 'Sunrise Point near the Netarhat Residential School', 'Upper Ghaghri Falls picnic spot', 'Lower Ghaghri Falls trek', 'Koel River viewpoint', 'Pine forest walk and Lodh Falls day trip'],
    stay: 'Jharkhand Tourism hotel / forest rest house in Netarhat; book early, options are few', food: ['Jharkhandi thali', 'Litti chokha', 'Local dhaba meals on the Latehar road'],
    packing: ['Warm jacket (hill station nights)', 'Torch for early sunrise walks', 'Cash — few ATMs/card machines'],
    tip: 'Netarhat is the Queen of Chotanagpur: sunrise and sunset points are the whole show, reach Magnolia Point 30 minutes early.' },
  { name: 'Bhagalpur', aliases: ['bhagalpur'], bestSeason: 'October to March', perDay: 1300,
    places: ['Vikramshila University ruins near Antichak (ancient Buddhist university)', 'Ajgaibinath Dham, Sultanganj', 'Vikramshila Gangetic Dolphin Sanctuary boat ride', 'Kuppa Ghat on the Ganga', 'Budhanath Temple', 'Bhagalpur silk (Tussar) weaving lanes'],
    stay: 'Hotels near Bhagalpur railway station / Tilka Manjhi Chowk', food: ['Litti chokha', 'Sattu paratha', 'Bihari thali and peda sweets'],
    packing: ['Light cottons', 'Walking shoes for ruins', 'Cash for local transport'],
    tip: 'Combine Bhagalpur with Sultanganj and Vikramshila in one day by cab; dolphin sightings are best in winter mornings.' },
  { name: 'Ranchi', aliases: ['ranchi'], bestSeason: 'October to March', perDay: 1500,
    places: ['Hundru Falls', 'Jonha Falls', 'Dassam Falls', 'Rock Garden and Kanke Dam', 'Tagore Hill viewpoint', 'Jagannath Temple, Dhurwa'],
    stay: 'Hotels near Main Road / Lalpur', food: ['Jharkhandi thali', 'Dhuska with aloo sabzi', 'Litti chokha'],
    packing: ['Grip shoes for wet waterfall rocks', 'Light jacket', 'Daypack'],
    tip: 'Waterfalls are 40-50 km out; hire a cab for the Hundru-Jonha-Dassam circuit in one day.' },
  { name: 'Kasol', aliases: ['kasol', 'parvati valley'], bestSeason: 'March to June, September to November', perDay: 1500,
    places: ['Parvati River cafes in Kasol', 'Chalal village walk across the bridge', 'Manikaran Sahib Gurudwara and hot springs', 'Tosh village day trip', 'Kheerganga trek (overnight)', 'Malana village visit (respect local rules)'],
    stay: 'Riverside hostels/guesthouses in Kasol or Chalal', food: ['Israeli cafe food', 'Thukpa and momos', 'Himachali siddu'],
    packing: ['Trekking shoes', 'Warm layer', 'Cash — ATMs are limited'],
    tip: 'Base in Kasol/Chalal and day-trip Tosh and Manikaran; Kheerganga needs a full day up and down.' },
  { name: 'Spiti Valley', aliases: ['spiti', 'kaza'], bestSeason: 'May to October', perDay: 2600,
    places: ['Key Monastery', 'Kibber and Chicham Bridge', 'Hikkim post office and Langza Buddha', 'Komic village', 'Chandratal Lake (seasonal)', 'Tabo Monastery and Dhankar'],
    stay: 'Homestays in Kaza; book fuel/cash in advance', food: ['Thukpa and skyu', 'Butter tea', 'Seabuckthorn juice'],
    packing: ['Heavy warm layers', 'Sunscreen and lip balm', 'Altitude medicines'],
    tip: 'Acclimatise in Kaza first; roads close in winter and fuel stations are rare.' },
  { name: 'Godda', aliases: ['godda'], bestSeason: 'October to March', perDay: 1200,
    places: ['Sundar Dam picnic spot', 'Yogini Asthan temple', 'Pathargama and village trails', 'Godda town market and local sweets', 'Day trip towards Deoghar (Baidyanath Dham)', 'Rajmahal hills side trip'],
    stay: 'Near Godda bus stand / main market', food: ['Litti chokha', 'Jharkhandi thali', 'Local sweets'],
    packing: ['Cottons', 'Walking shoes', 'Cash — small town'], tip: 'Godda is a small town; keep Deoghar/Bhagalpur as railheads and confirm local transport.' },
  { name: 'Siliguri', aliases: ['siliguri', 'new jalpaiguri', 'njp'], bestSeason: 'October to April', perDay: 1600,
    places: ['Hong Kong Market shopping', 'Mahananda Wildlife Sanctuary', 'ISKCON Siliguri temple', 'Darjeeling Himalayan Railway from NJP', 'Sevoke and Coronation Bridge day trip', 'Salugara Monastery'],
    stay: 'Sevoke Road / near NJP station', food: ['Momos and thukpa', 'Bengali sweets', 'Tea-garden fresh tea'],
    packing: ['Light jacket', 'Umbrella', 'Walking shoes'], tip: 'Siliguri is the gateway to Darjeeling, Gangtok and Bhutan — keep buffer for hill traffic.' },
  { name: 'Indore', aliases: ['indore'], bestSeason: 'October to March', perDay: 1700,
    places: ['Sarafa Bazar night food street', 'Rajwada Palace', '56 Dukan food street', 'Lal Bagh Palace', 'Khajrana Ganesh Temple', 'Mandav day trip'],
    stay: 'Vijay Nagar / near Rajwada', food: ['Poha jalebi', 'Bhutte ka kees', 'Sarafa chaat and sweets'],
    packing: ['Cottons', 'Walking shoes', 'Appetite for street food'], tip: 'Sarafa Bazar food stalls start late evening — go hungry after 8 PM.' },
  { name: 'Kochi', aliases: ['kochi', 'cochin', 'fort kochi'], bestSeason: 'October to March', perDay: 2100,
    places: ['Fort Kochi Chinese fishing nets', 'Jew Town and Mattancherry Palace', 'St Francis Church', 'Marine Drive and Kochi backwaters', 'Kathakali performance', 'Cherai Beach day trip'],
    stay: 'Fort Kochi homestays', food: ['Kerala seafood', 'Appam with stew', 'Banana-leaf meals'],
    packing: ['Light cottons', 'Umbrella', 'Mosquito repellent'], tip: 'Stay in Fort Kochi and use ferries to Ernakulam/Vypin.' },
  { name: 'Dehradun', aliases: ['dehradun'], bestSeason: 'March to June and September to November', perDay: 1700,
    places: ['Robber\u2019s Cave (Guchhupani)', 'Sahastradhara', 'Mindrolling Monastery', 'Forest Research Institute', 'Tapkeshwar Temple', 'Mussoorie day trip'],
    stay: 'Rajpur Road / Clock Tower area', food: ['Garhwali thali', 'Bakery treats', 'Momos'],
    packing: ['Light jacket', 'Walking shoes', 'Umbrella'], tip: 'Combine Dehradun with Mussoorie/Rishikesh in one circuit.' },
  { name: 'Patna', aliases: ['patna'], bestSeason: 'October to March', perDay: 1400,
    places: ['Golghar', 'Takht Sri Patna Sahib', 'Bihar Museum', 'Mahavir Mandir', 'Gandhi Ghat Ganga aarti', 'Nalanda-Rajgir day trip'],
    stay: 'Fraser Road / Gandhi Maidan', food: ['Litti chokha', 'Bihari thali', 'Patna chaat'],
    packing: ['Cottons', 'Walking shoes'], tip: 'Nalanda and Rajgir make a full-day trip from Patna.' },
  { name: 'Surat', aliases: ['surat'], bestSeason: 'November to February', perDay: 1700,
    places: ['Dumas Beach', 'Sardar Patel Museum', 'Gopi Talav', 'Textile markets of Ring Road', 'Surat Castle', 'Ubharat Beach day trip'],
    stay: 'Athwalines / Adajan', food: ['Locho', 'Surti undhiyu (winter)', 'Gujarati thali'],
    packing: ['Cottons', 'Sunscreen'], tip: 'Surat is a food city — start with locho breakfast.' },
  { name: 'Mysuru', aliases: ['mysuru', 'mysore'], bestSeason: 'October to March', perDay: 1800,
    places: ['Mysore Palace', 'Chamundi Hill temple', 'Brindavan Gardens', 'St Philomena\u2019s Cathedral', 'Devaraja Market', 'Srirangapatna day trip'],
    stay: 'Near Mysore Palace / Devaraja Market', food: ['Mysore pak', 'Masala dosa', 'Filter coffee'],
    packing: ['Cottons', 'Walking shoes'], tip: 'Palace illumination is on Sunday/holiday evenings.' },
  { name: 'Shillong', aliases: ['shillong'], bestSeason: 'October to April', perDay: 2000,
    places: ['Ward\u2019s Lake and Police Bazar', 'Don Bosco Museum', 'Elephant Falls', 'Shillong Peak', 'Umiam Lake', 'Cherrapunji day trip'],
    stay: 'Police Bazar area', food: ['Khasi jadoh', 'Dohneiiong', 'Local pineapples'],
    packing: ['Warm layer', 'Rain jacket'], tip: 'Base in Shillong for Cherrapunji/Dawki day trips.' },
  { name: 'Ajmer', aliases: ['ajmer'], bestSeason: 'October to March', perDay: 1500,
    places: ['Ajmer Sharif Dargah', 'Ana Sagar Lake', 'Taragarh Fort', 'Adhai Din Ka Jhonpra', 'Pushkar day trip (Brahma Temple and lake)', 'Nareli Jain Temple'],
    stay: 'Near Dargah Bazaar / Ana Sagar', food: ['Rajasthani thali', 'Sohan halwa', 'Street chaat'],
    packing: ['Head covering for Dargah', 'Walking shoes'], tip: 'Combine Ajmer with Pushkar, 15 km away.' },
];

const INTEREST_ACTIVITIES = {
  adventure: 'Add an adventure slot: the most popular local adventure activity (rafting/trek/paragliding/safari as available) with a licensed operator',
  nature: 'Slow nature time: sunrise/sunset viewpoint, garden or riverside walk with no fixed agenda',
  food: 'Food trail: try the 3 most famous local dishes and one old, much-loved eatery',
  history: 'Heritage deep-dive: oldest monument/museum with a local guide for context',
  culture: 'Culture slot: local market, craft workshop or a traditional performance if available',
  beach: 'Beach time: swim/sunrise walk and a shack meal by the water',
  photography: 'Golden-hour photo walk at the most scenic spot; carry a power bank',
  spiritual: 'Spiritual start: main temple/mosque/church/monastery at opening time for a peaceful visit',
  shopping: 'Shopping hour at the main local bazaar — bargain politely, carry cash',
  nightlife: 'Evening out: best-rated cafe/bar street or night market',
  family: 'Family-friendly pick: easy, low-walking attraction with rest stops',
  romantic: 'Couple time: sunset point and a dinner with a view',
  honeymoon: 'Couple time: sunset point and a dinner with a view',
  budget: 'Budget saver: use public transport/shared autos and eat where locals queue',
  backpacking: 'Backpacker hour: hostel common room / traveller cafe to meet fellow travellers'
};

const BASE_PACKING = [
  'Government ID (Aadhaar/passport) and booking confirmations (offline copies)',
  'Power bank and charging cables',
  'Basic medicines and any personal prescriptions',
  'Reusable water bottle',
  'Small daypack for sightseeing'
];

function normalise(value) {
  return String(value || '').toLowerCase().trim();
}

function findDestination(input) {
  const q = normalise(input);
  if (!q) return null;
  // Exact alias first, then substring either way (e.g. "kerala trip", "leh ladakh").
  let match = DESTINATIONS.find((d) => d.aliases.includes(q));
  if (match) return match;
  match = DESTINATIONS.find((d) => d.aliases.some((a) => q.includes(a) || a.includes(q)));
  return match || null;
}

function clampInt(value, min, max, fallback) {
  const n = parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function budgetSplit(total, perPersonPerDay) {
  // Cheaper trips spend relatively more on transport; pricier ones on stay.
  let pct;
  if (perPersonPerDay < 1500) pct = { stay: 30, food: 25, transport: 30, activities: 15 };
  else if (perPersonPerDay < 3000) pct = { stay: 35, food: 25, transport: 20, activities: 20 };
  else pct = { stay: 40, food: 22, transport: 18, activities: 20 };
  const amounts = {};
  Object.keys(pct).forEach((k) => { amounts[k] = Math.round((total * pct[k]) / 100); });
  return { percentages: pct, amounts };
}

/**
 * Rule-based offline planner. Exported for testability.
 * input: { destination, days, budget, interests[], travelers, startCity }
 */
function generateOfflinePlan(input = {}) {
  const destinationInput = String(input.destination || 'India').trim() || 'India';
  const days = clampInt(input.days, 1, 30, 3);
  const travelers = clampInt(input.travelers, 1, 50, 1);
  const interests = Array.isArray(input.interests)
    ? input.interests.map((i) => normalise(i)).filter(Boolean)
    : [];
  const startCity = String(input.startCity || '').trim();
  const userBudget = Number(input.budget) > 0 ? Math.round(Number(input.budget)) : null;

  const known = findDestination(destinationInput);
  const name = known ? known.name : destinationInput;
  const perDay = known ? known.perDay : 2000;
  const estimatedBudget = userBudget || perDay * days * travelers;
  const perPersonPerDay = Math.round(estimatedBudget / days / travelers);
  const split = budgetSplit(estimatedBudget, perPersonPerDay);

  const places = known ? known.places : [
    `Explore the main landmark / old town area of ${name}`,
    `Visit the most famous temple / heritage site in ${name}`,
    `Walk the main local market of ${name} and try street food`,
    `Sunrise or sunset at the best viewpoint near ${name}`,
    `Day trip to the most popular nearby attraction from ${name}`,
    `Museum / cultural centre of ${name}`,
    `Nature spot near ${name}: lake, garden, waterfall or hill (as available)`,
    `Slow evening: best-rated cafe street in ${name}`
  ];

  const interestLines = interests
    .map((i) => INTEREST_ACTIVITIES[i] || INTEREST_ACTIVITIES[Object.keys(INTEREST_ACTIVITIES).find((k) => i.includes(k))])
    .filter(Boolean);

  const itinerary = [];
  let cursor = 0;
  for (let day = 1; day <= days; day += 1) {
    const isFirst = day === 1;
    const isLast = day === days && days > 1;
    const count = isFirst || isLast ? 2 : 3;
    const dayPlaces = [];
    for (let i = 0; i < count; i += 1) {
      dayPlaces.push(places[cursor % places.length]);
      cursor += 1;
    }
    const activities = [];
    if (isFirst) {
      activities.push(startCity
        ? `Arrive in ${name} from ${startCity}, check in and freshen up`
        : `Arrive in ${name}, check in and freshen up`);
    }
    dayPlaces.forEach((p) => activities.push(p));
    if (interestLines.length) {
      activities.push(interestLines[(day - 1) % interestLines.length]);
    }
    if (isLast) activities.push(`Souvenir shopping, pack up and depart from ${name}`);

    const food = known
      ? `Try: ${known.food[(day - 1) % known.food.length]}`
      : 'Eat at a well-rated local place; try the regional speciality';
    const title = isFirst
      ? `Arrival in ${name} & first impressions`
      : isLast
        ? `Last day in ${name} & departure`
        : `Explore ${dayPlaces[0].split('(')[0].split(',')[0].trim()}`;

    itinerary.push({
      day,
      title,
      activities,
      stay: known ? known.stay : `Stay centrally in ${name} to cut daily travel time`,
      food,
      tips: known && day === 1
        ? known.tip
        : 'Start early to beat crowds and heat; keep the afternoon flexible.'
    });
  }

  const packingTips = [...new Set([...(known ? known.packing : []), ...BASE_PACKING])];

  return {
    mode: 'offline',
    provider: 'offline',
    destination: name,
    days,
    travelers,
    startCity: startCity || undefined,
    currency: 'INR',
    estimatedBudget,
    perPerson: Math.round(estimatedBudget / travelers),
    perPersonPerDay,
    budgetBreakdown: split,
    itinerary,
    packingTips,
    bestSeason: known ? known.bestSeason : 'October to March is pleasant for most of India; check local weather before booking',
    knownDestination: Boolean(known),
    note: known
      ? 'Smart offline planner with real places for this destination. Add OPENAI_API_KEY (or GEMINI_API_KEY) on the server for live GPT itineraries.'
      : 'Limited data: we do not have curated places for this destination yet, so this is a general framework — verify places locally or try a nearby known destination.'
  };
}

// ---------------------------------------------------------------------------
// LLM providers (only used when a key is present in the environment)
// ---------------------------------------------------------------------------
async function fetchWithTimeout(url, options, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function planPrompt(input) {
  return [
    'You are an expert India travel planner for TripShare India.',
    `Create a ${input.days}-day itinerary for ${input.destination} for ${input.travelers} traveller(s).`,
    input.startCity ? `They start from ${input.startCity}.` : '',
    input.budget ? `Total budget is about INR ${input.budget}.` : 'Suggest a realistic mid-range budget in INR.',
    input.interests && input.interests.length ? `Interests: ${input.interests.join(', ')}.` : '',
    'Use real, famous places. Reply with ONLY valid JSON in exactly this shape:',
    '{"destination":string,"days":number,"estimatedBudget":number,"bestSeason":string,',
    '"packingTips":[string],"itinerary":[{"day":number,"title":string,"activities":[string],',
    '"stay":string,"food":string,"tips":string}]}'
  ].filter(Boolean).join(' ');
}

function parsePlanJson(text, input, provider) {
  if (!text) throw new Error('Empty LLM response');
  const cleaned = String(text).replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON in LLM response');
  const data = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(data.itinerary) || data.itinerary.length === 0) {
    throw new Error('LLM itinerary missing');
  }
  const estimatedBudget = Number(data.estimatedBudget) > 0
    ? Math.round(Number(data.estimatedBudget))
    : (Number(input.budget) > 0 ? Math.round(Number(input.budget)) : 2000 * input.days * input.travelers);
  return {
    mode: 'gpt',
    provider,
    destination: String(data.destination || input.destination),
    days: input.days,
    travelers: input.travelers,
    startCity: input.startCity || undefined,
    currency: 'INR',
    estimatedBudget,
    perPerson: Math.round(estimatedBudget / input.travelers),
    perPersonPerDay: Math.round(estimatedBudget / input.days / input.travelers),
    budgetBreakdown: budgetSplit(estimatedBudget, estimatedBudget / input.days / input.travelers),
    itinerary: data.itinerary.slice(0, input.days).map((d, i) => ({
      day: i + 1,
      title: String(d.title || `Day ${i + 1}`),
      activities: Array.isArray(d.activities) ? d.activities.map(String) : [],
      stay: String(d.stay || ''),
      food: String(d.food || ''),
      tips: String(d.tips || '')
    })),
    packingTips: Array.isArray(data.packingTips) ? data.packingTips.map(String) : BASE_PACKING,
    bestSeason: String(data.bestSeason || ''),
    note: provider === 'gemini' ? 'Generated live by Gemini.' : 'Generated live by GPT.'
  };
}

async function planWithOpenAI(input) {
  const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You reply with valid JSON only.' },
        { role: 'user', content: planPrompt(input) }
      ]
    })
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = await res.json();
  return parsePlanJson(data.choices?.[0]?.message?.content, input, 'openai');
}

async function planWithGemini(input) {
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: planPrompt(input) }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('');
  return parsePlanJson(text, input, 'gemini');
}

async function chatWithOpenAI(message) {
  const res = await fetchWithTimeout('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You are the TripShare India travel assistant. Help with India trip planning, budgets, seasons, places, packing, travel buddies and using TripShare. Be concise, practical and friendly. Use INR for money.' },
        { role: 'user', content: message }
      ]
    })
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('Empty OpenAI reply');
  return { mode: 'gpt', provider: 'openai', reply };
}

async function chatWithGemini(message) {
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`;
  const res = await fetchWithTimeout(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: `You are the TripShare India travel assistant. Answer concisely and practically, using INR for money.\n\nUser: ${message}` }] }]
    })
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!reply) throw new Error('Empty Gemini reply');
  return { mode: 'gpt', provider: 'gemini', reply };
}

// ---------------------------------------------------------------------------
// Offline chat: rule-based answers for common intents
// ---------------------------------------------------------------------------
function offlineChatReply(message) {
  const q = normalise(message);
  const known = DESTINATIONS.find((d) => d.aliases.some((a) => q.includes(a)));

  if (/(^|\b)(hi|hello|hey|namaste)(\b|!)/.test(q)) {
    return 'Namaste! I can help you plan a trip anywhere in India — try asking "3 days in Manali budget", "best time to visit Goa", or "places to see in Jaipur". You can also use the AI Trip Planner form above for a full day-wise itinerary.';
  }
  if (/buddy|partner|companion|travel mate|group/.test(q)) {
    return 'Looking for company? Open the Travel Buddy section on TripShare: set your destination and dates, and we match you with travellers heading the same way. Always chat inside the app first, meet in a public place, and split costs using the Expense Manager.';
  }
  if (/pay|payment|refund|upi|card|booking charge/.test(q)) {
    return 'On TripShare you only pay for confirmed bookings (stays/experiences) through the checkout shown on the booking page — never transfer money directly to another user or outside the app. For cancellations/refunds, open My Trips > your booking to see the policy for that stay. If anyone asks for advance payment outside TripShare, report them.';
  }
  if (/pack|carry|wear|clothes|luggage/.test(q)) {
    const base = 'Packing basics: government ID, power bank, basic medicines, reusable water bottle, comfortable walking shoes and a small daypack.';
    return known
      ? `For ${known.name}: ${known.packing.join('; ')}. ${base}`
      : `${base} Tell me the destination (e.g. "packing for Ladakh") and I will give place-specific tips.`;
  }
  if (/best time|when to|season|weather|month/.test(q)) {
    return known
      ? `Best time for ${known.name}: ${known.bestSeason}. ${known.tip}`
      : 'For most of India, October to March is the most pleasant window. Hills (Manali, Ladakh, Kashmir) shine April-June; beaches (Goa, Andaman) November-February. Tell me a destination for exact months.';
  }
  if (/budget|cost|price|expensive|cheap|how much|rupee|inr|₹/.test(q)) {
    if (known) {
      const three = known.perDay * 3;
      return `A mid-range ${known.name} trip costs roughly \u20B9${known.perDay.toLocaleString('en-IN')} per person per day (stay, food, local transport, activities; long-distance travel extra). So 3 days \u2248 \u20B9${three.toLocaleString('en-IN')} per person. Rough split: stay 35%, food 25%, transport 20%, activities 20%. Use the planner form above with your days and budget for a full plan.`;
    }
    return 'Typical India trip costs per person per day: budget \u20B91,200-1,800, mid-range \u20B92,000-3,000, premium \u20B94,000+. Rough split: stay 35%, food 25%, transport 20%, activities 20%. Tell me the destination and days for a sharper estimate.';
  }
  if (/itinerary|plan|days? in|trip to|visit/.test(q) && known) {
    const dayMatch = q.match(/(\d+)\s*days?/);
    const days = clampInt(dayMatch ? dayMatch[1] : 3, 1, 14, 3);
    const plan = generateOfflinePlan({ destination: known.name, days });
    const lines = plan.itinerary.map((d) => `Day ${d.day}: ${d.activities.slice(0, 3).join('; ')}`);
    return `Here is a quick ${days}-day ${known.name} plan (estimated \u20B9${plan.estimatedBudget.toLocaleString('en-IN')} per person):\n${lines.join('\n')}\nBest season: ${known.bestSeason}. Use the planner form above for the full version with stay, food and packing tips.`;
  }
  if (/places|see|visit|attraction|sight|famous|things to do/.test(q) && known) {
    return `Top places in ${known.name}: ${known.places.slice(0, 6).join('; ')}. Best season: ${known.bestSeason}. Want a day-wise plan? Ask me "${known.name} 3 day itinerary" or use the planner form above.`;
  }
  if (/food|eat|restaurant|dish/.test(q) && known) {
    return `Must-try food in ${known.name}: ${known.food.join(', ')}. ${known.stay}.`;
  }
  if (known) {
    return `${known.name} is a great pick. Best season: ${known.bestSeason}. Budget: about \u20B9${known.perDay.toLocaleString('en-IN')} per person per day. Top spots: ${known.places.slice(0, 4).join('; ')}. Ask me for an itinerary, budget or packing list — or generate the full plan in the form above.`;
  }
  return 'I can help with itineraries, budgets, best seasons, places to see, food, packing, travel buddies and payments for trips across India. Try: "3 days in Goa budget", "best time for Ladakh", or "places to see in Varanasi". For a full day-wise plan, use the AI Trip Planner form above.';
}

// ---------------------------------------------------------------------------
// Rate limit: basic in-memory per-IP guard to protect the LLM key.
// ---------------------------------------------------------------------------
const rateBuckets = new Map();
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 60 * 60 * 1000;

function aiRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (bucket.length >= RATE_LIMIT) {
    return res.status(429).json({
      success: false,
      message: 'Too many AI requests from this connection. Please try again in a while.'
    });
  }
  bucket.push(now);
  rateBuckets.set(ip, bucket);
  if (rateBuckets.size > 5000) rateBuckets.clear(); // crude memory guard
  return next();
}

// ---------------------------------------------------------------------------
// Route handlers
// ---------------------------------------------------------------------------
function sanitisePlanInput(body = {}) {
  return {
    destination: String(body.destination || '').trim().slice(0, 120),
    days: clampInt(body.days, 1, 30, 3),
    budget: Number(body.budget) > 0 ? Math.round(Number(body.budget)) : null,
    interests: Array.isArray(body.interests)
      ? body.interests.map((i) => String(i).trim().slice(0, 40)).filter(Boolean).slice(0, 10)
      : [],
    travelers: clampInt(body.travelers, 1, 50, 1),
    startCity: String(body.startCity || '').trim().slice(0, 80)
  };
}

// POST /api/ai/plan
const createPlan = async (req, res) => {
  const input = sanitisePlanInput(req.body);
  if (!input.destination) {
    return res.status(400).json({ success: false, message: 'Please provide a destination.' });
  }
  try {
    if (process.env.OPENAI_API_KEY) {
      try {
        return res.json({ success: true, ...(await planWithOpenAI(input)) });
      } catch (err) {
        console.error('OpenAI plan failed, falling back to offline planner:', err.message);
      }
    } else if (process.env.GEMINI_API_KEY) {
      try {
        return res.json({ success: true, ...(await planWithGemini(input)) });
      } catch (err) {
        console.error('Gemini plan failed, falling back to offline planner:', err.message);
      }
    }
    return res.json({ success: true, ...generateOfflinePlan(input) });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Could not generate a plan. Please try again.' });
  }
};

// POST /api/ai/chat
const chat = async (req, res) => {
  const message = String(req.body?.message || '').trim().slice(0, 2000);
  if (!message) {
    return res.status(400).json({ success: false, message: 'Please provide a message.' });
  }
  try {
    if (process.env.OPENAI_API_KEY) {
      try {
        return res.json({ success: true, ...(await chatWithOpenAI(message)) });
      } catch (err) {
        console.error('OpenAI chat failed, falling back to offline replies:', err.message);
      }
    } else if (process.env.GEMINI_API_KEY) {
      try {
        return res.json({ success: true, ...(await chatWithGemini(message)) });
      } catch (err) {
        console.error('Gemini chat failed, falling back to offline replies:', err.message);
      }
    }
    return res.json({ success: true, mode: 'offline', provider: 'offline', reply: offlineChatReply(message) });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Chat is unavailable right now. Please try again.' });
  }
};

module.exports = {
  createPlan,
  chat,
  aiRateLimit,
  generateOfflinePlan,
  offlineChatReply,
  DESTINATIONS
};

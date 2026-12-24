// Curated globe cities/routes (lat/lng not present in destinationsData.js).
// Kept separate from ThreeHeroGlobe.jsx so Home can read route data without
// pulling the globe component (and Three.js) into the main bundle.

export const DESTINATIONS = [
  { id: 'delhi', name: 'Delhi', state: 'NCR', lat: 28.6139, lng: 77.209, travellers: 480, tag: 'Capital Hub', bestTime: 'Oct - Mar' },
  { id: 'manali', name: 'Manali', state: 'Himachal Pradesh', lat: 32.2396, lng: 77.1887, travellers: 320, tag: 'Alpine Gateway', bestTime: 'May - Oct' },
  { id: 'leh', name: 'Leh Ladakh', state: 'Ladakh', lat: 34.1526, lng: 77.5771, travellers: 210, tag: 'High Altitude', bestTime: 'Jun - Sep' },
  { id: 'srinagar', name: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973, travellers: 190, tag: 'Paradise Valley', bestTime: 'Apr - Oct' },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676, travellers: 360, tag: 'Yoga & Rafting', bestTime: 'Sep - May' },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873, travellers: 290, tag: 'Pink City', bestTime: 'Oct - Mar' },
  { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125, travellers: 240, tag: 'City of Lakes', bestTime: 'Sep - Mar' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777, travellers: 540, tag: 'Coastal Megacity', bestTime: 'Nov - Feb' },
  { id: 'goa', name: 'Goa', state: 'Goa', lat: 15.2993, lng: 74.124, travellers: 620, tag: 'Tropical Escape', bestTime: 'Nov - Apr' },
  { id: 'bangalore', name: 'Bangalore', state: 'Karnataka', lat: 12.9716, lng: 77.5946, travellers: 410, tag: 'Southern Hub', bestTime: 'Year-round' },
  { id: 'kerala', name: 'Munnar / Kerala', state: 'Kerala', lat: 10.0889, lng: 77.0595, travellers: 330, tag: 'Backwaters & Tea', bestTime: 'Sep - Mar' },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739, travellers: 280, tag: 'Spiritual Cradle', bestTime: 'Oct - Mar' },
  { id: 'amritsar', name: 'Amritsar', state: 'Punjab', lat: 31.634, lng: 74.8723, travellers: 230, tag: 'Golden Sanctuary', bestTime: 'Oct - Mar' },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639, travellers: 260, tag: 'Cultural Capital', bestTime: 'Oct - Mar' },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, travellers: 350, tag: 'Gateway to the South', bestTime: 'Nov - Feb' },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867, travellers: 390, tag: 'City of Pearls', bestTime: 'Oct - Feb' },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567, travellers: 300, tag: 'Monsoon Hills', bestTime: 'Jul - Feb' },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714, travellers: 220, tag: 'Heritage City', bestTime: 'Nov - Feb' },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673, travellers: 270, tag: 'Queen of the Arabian Sea', bestTime: 'Oct - Mar' },
  { id: 'guwahati', name: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362, travellers: 180, tag: 'Gateway to the Northeast', bestTime: 'Oct - Apr' },
  { id: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245, travellers: 170, tag: 'Temple City', bestTime: 'Oct - Mar' },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577, travellers: 200, tag: 'Food Capital', bestTime: 'Oct - Mar' },
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462, travellers: 210, tag: 'City of Nawabs', bestTime: 'Oct - Mar' },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794, travellers: 240, tag: 'The City Beautiful', bestTime: 'Sep - Mar' },
  { id: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322, travellers: 230, tag: 'Doon Valley', bestTime: 'Mar - Jun' },
  { id: 'mysuru', name: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394, travellers: 190, tag: 'Palace City', bestTime: 'Oct - Feb' },
];

export const POPULAR_ROUTES = [
  { id: 'r1', from: 'delhi', to: 'manali', label: 'Delhi → Manali', distance: '540 km', duration: '12h', popularity: '98% Popular', travelMode: 'Volvo / Road' },
  { id: 'r2', from: 'mumbai', to: 'goa', label: 'Mumbai → Goa', distance: '585 km', duration: '10h', popularity: '96% Popular', travelMode: 'Express Train / Drive' },
  { id: 'r3', from: 'delhi', to: 'leh', label: 'Delhi → Leh Ladakh', distance: '980 km', duration: '2 Days', popularity: '94% High Altitude', travelMode: 'Motorcycle / Flight' },
  { id: 'r4', from: 'jaipur', to: 'udaipur', label: 'Jaipur → Udaipur', distance: '395 km', duration: '7h', popularity: '91% Heritage', travelMode: 'Royal Highway' },
  { id: 'r5', from: 'bangalore', to: 'kerala', label: 'Bangalore → Kerala', distance: '475 km', duration: '9h', popularity: '93% Nature', travelMode: 'Scenic Drive' },
  { id: 'r6', from: 'delhi', to: 'rishikesh', label: 'Delhi → Rishikesh', distance: '240 km', duration: '5h', popularity: '95% Adventure', travelMode: 'Train / Highway' },
  { id: 'r7', from: 'delhi', to: 'kolkata', label: 'Delhi → Kolkata', distance: '1,500 km', duration: '17h', popularity: '92% Classic', travelMode: 'Rajdhani Express' },
  { id: 'r8', from: 'mumbai', to: 'bangalore', label: 'Mumbai → Bangalore', distance: '980 km', duration: '16h', popularity: '94% Popular', travelMode: 'Flight / Train' },
];


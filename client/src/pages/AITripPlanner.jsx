import React, { useMemo, useRef, useState } from 'react';
import {
  Sparkles, MapPin, CalendarDays, Users, IndianRupee, Send, Bot,
  Backpack, UtensilsCrossed, BedDouble, Lightbulb, Wallet, Compass,
  Loader2, Sun, Copy, CheckCircle2, MessageCircle
} from 'lucide-react';
import { request, formatMoney } from '../services/api';

// AI Trip Planner page.
// Talks to POST /api/ai/plan and POST /api/ai/chat. If the backend is
// unreachable (or has no AI key), a built-in smart offline planner in this
// component still generates a full itinerary, so the section always works.
// Badge reflects the mode returned by the server: GPT Connected vs
// Smart Offline Planner.

const SUGGESTIONS = [
  'Manali', 'Goa', 'Jaipur', 'Varanasi', 'Ladakh', 'Kerala', 'Munnar',
  'Alleppey', 'Meghalaya', 'Shillong', 'Darjeeling', 'Rishikesh', 'Udaipur',
  'Jaisalmer', 'Hampi', 'Coorg', 'Ooty', 'Kanyakumari', 'Rann of Kutch',
  'Amritsar', 'Agra', 'Mumbai', 'Hyderabad', 'Bengaluru', 'Kolkata', 'Puri',
  'Andaman', 'Srinagar', 'Kashmir', 'Shimla', 'Jodhpur', 'Pondicherry'
];

const INTERESTS = [
  'Adventure', 'Nature', 'Food', 'History', 'Culture', 'Beach',
  'Photography', 'Spiritual', 'Shopping', 'Nightlife', 'Family', 'Romantic'
];

// Compact client-side knowledge for the offline fallback (server has the
// full 28-destination map; this keeps the page useful with no backend).
const LOCAL_KNOWLEDGE = {
  manali: { name: 'Manali', perDay: 2200, bestSeason: 'October to June', stay: 'Near Mall Road / Old Manali', food: ['Siddu with ghee', 'Trout fish', 'Thukpa and momos'], places: ['Hadimba Devi Temple', 'Solang Valley', 'Old Manali cafes and Manu Temple', 'Jogini Waterfall, Vashisht', 'Mall Road and Tibetan Monastery', 'Atal Tunnel drive to Sissu'], packing: ['Warm jacket and thermals', 'Trekking shoes', 'Sunscreen and sunglasses'] },
  goa: { name: 'Goa', perDay: 2500, bestSeason: 'November to February', stay: 'North Goa for nightlife, South Goa for quiet beaches', food: ['Fish thali with sol kadhi', 'Prawn balchao', 'Bebinca'], places: ['Baga and Calangute beaches', 'Fort Aguada', 'Anjuna and Vagator', 'Basilica of Bom Jesus, Old Goa', 'Fontainhas Latin Quarter, Panaji', 'Palolem Beach'], packing: ['Beachwear', 'Sunscreen SPF 50', 'Waterproof phone pouch'] },
  jaipur: { name: 'Jaipur', perDay: 2000, bestSeason: 'October to March', stay: 'Old city / Bani Park area', food: ['Pyaaz kachori', 'Laal maas', 'Lassi on MI Road'], places: ['Amber Fort', 'Hawa Mahal and City Palace', 'Jantar Mantar', 'Nahargarh Fort sunset', 'Jal Mahal', 'Johari Bazaar shopping'], packing: ['Cottons and a hat', 'Walking shoes', 'Light jacket for evenings'] },
  varanasi: { name: 'Varanasi', perDay: 1500, bestSeason: 'October to March', stay: 'Near Assi Ghat or Godowlia', food: ['Kachori sabzi', 'Banarasi paan', 'Lassi'], places: ['Sunrise boat ride on the Ganga', 'Kashi Vishwanath Temple', 'Dashashwamedh Ghat Aarti', 'Assi Ghat morning', 'Sarnath day trip', 'Old city galis'], packing: ['Modest clothes for temples', 'Slip-on footwear', 'Light shawl for the boat ride'] },
  ladakh: { name: 'Ladakh', perDay: 3500, bestSeason: 'May to September', stay: 'Leh first, then Nubra/Pangong camps', food: ['Thukpa and skyu', 'Butter tea', 'Apricot products'], places: ['Leh Palace and Shanti Stupa', 'Thiksey Monastery', 'Khardung La to Nubra Valley', 'Hunder sand dunes', 'Pangong Tso lake', 'Magnetic Hill and Sangam'], packing: ['Heavy warm layers and gloves', 'Sunscreen and lip balm', 'Personal medicines'] },
  kerala: { name: 'Kerala (Munnar & Alleppey)', perDay: 2600, bestSeason: 'September to March', stay: 'Munnar homestay + Alleppey houseboat', food: ['Kerala sadya', 'Karimeen pollichathu', 'Appam with stew'], places: ['Munnar tea gardens', 'Eravikulam National Park', 'Mattupetty Dam', 'Alleppey houseboat cruise', 'Fort Kochi Chinese fishing nets', 'Kathakali performance'], packing: ['Light cottons + warm layer for Munnar', 'Umbrella', 'Mosquito repellent'] },
  meghalaya: { name: 'Meghalaya', perDay: 2400, bestSeason: 'October to April', stay: 'Shillong base + a night in Cherrapunji', food: ['Jadoh', 'Dohneiiong', 'Local pineapples'], places: ['Umiam Lake', 'Shillong: Ward\u2019s Lake, Don Bosco Museum', 'Elephant Falls', 'Nohkalikai Falls, Cherrapunji', 'Mawsmai Cave', 'Dawki river boating', 'Mawlynnong village'], packing: ['Rain jacket', 'Grip trekking shoes', 'Warm layer'] },
  kanyakumari: { name: 'Kanyakumari', perDay: 1600, bestSeason: 'October to March', stay: 'Near the beach/temple area', food: ['South Indian meals', 'Fresh seafood', 'Filter coffee'], places: ['Sunrise where three seas meet', 'Vivekananda Rock Memorial (ferry)', 'Kumari Amman Temple', 'Sunset point', 'Gandhi Memorial', 'Padmanabhapuram Palace'], packing: ['Light cottons and hat', 'Sunscreen', 'Slip-on footwear'] },
  kolkata: { name: 'Kolkata', perDay: 1900, bestSeason: 'October to February', stay: 'Park Street / Esplanade', food: ['Kathi roll', 'Mishti doi and rosogolla', 'Kosha mangsho'], places: ['Victoria Memorial and Maidan', 'Howrah Bridge and flower market', 'Dakshineswar and Belur Math', 'Kumartuli potters\u2019 quarter', 'College Street and Coffee House', 'Park Street food walk'], packing: ['Light cottons', 'Umbrella in monsoon', 'Walking shoes'] },
  agra: { name: 'Agra', perDay: 1900, bestSeason: 'October to March', stay: 'Taj East Gate / Fatehabad Road', food: ['Bedai and jalebi', 'Petha', 'Mughlai kebabs'], places: ['Taj Mahal at sunrise', 'Agra Fort', 'Mehtab Bagh sunset', 'Baby Taj (Itimad-ud-Daulah)', 'Fatehpur Sikri day trip', 'Sadar Bazaar'], packing: ['Comfortable shoes', 'Hat and sunscreen', 'Small bag only for Taj security'] },
  rishikesh: { name: 'Rishikesh', perDay: 1700, bestSeason: 'September to June', stay: 'Tapovan for cafes and yoga', food: ['Chotiwala thali', 'Tapovan bakery cafes', 'Aloo puri breakfast'], places: ['Lakshman Jhula and Ram Jhula', 'Triveni Ghat Aarti', 'Rafting from Shivpuri', 'Beatles Ashram', 'Neer Garh Waterfall', 'Haridwar Har Ki Pauri day trip'], packing: ['Quick-dry clothes for rafting', 'Modest clothes for ashrams', 'Sandals with grip'] },
  udaipur: { name: 'Udaipur', perDay: 2200, bestSeason: 'September to March', stay: 'Lake-facing haveli near Lal Ghat', food: ['Dal baati churma', 'Rooftop dinner by Lake Pichola', 'Kachori breakfast'], places: ['City Palace', 'Lake Pichola boat to Jag Mandir', 'Jagdish Temple', 'Saheliyon ki Bari', 'Fateh Sagar Lake', 'Sajjangarh sunset'], packing: ['Cottons and sunglasses', 'Walking shoes', 'Light jacket'] },
  shimla: { name: 'Shimla', perDay: 2100, bestSeason: 'March to June, September to December', stay: 'Near Mall Road / The Ridge', food: ['Himachali thali', 'Mall Road bakeries', 'Tibetan momos'], places: ['The Ridge and Christ Church', 'Mall Road and Lakkar Bazaar', 'Jakhoo Temple', 'Kufri day trip', 'Toy train ride', 'Tara Devi Temple'], packing: ['Warm jacket', 'Walking shoes for steep lanes', 'Umbrella'] },
  andaman: { name: 'Andaman', perDay: 3800, bestSeason: 'October to May', stay: 'Port Blair 1N, Havelock 2-3N, Neil 1N', food: ['Seafood grills', 'Coconut curries', 'Island cafe breakfasts'], places: ['Cellular Jail, Port Blair', 'Radhanagar Beach, Havelock', 'Scuba at Elephant Beach', 'Neil Island Natural Bridge', 'Ross Island', 'Chidiya Tapu sunset'], packing: ['Reef-safe sunscreen', 'Waterproof bag', 'Motion-sickness tablets'] }
};

function localPlan({ destination, days, budget, travelers, interests, startCity }) {
  const key = Object.keys(LOCAL_KNOWLEDGE).find(
    (k) => destination.toLowerCase().includes(k) || k.includes(destination.toLowerCase())
  );
  const known = key ? LOCAL_KNOWLEDGE[key] : null;
  const name = known ? known.name : destination;
  const estimatedBudget = budget > 0 ? budget : (known ? known.perDay : 2000) * days * travelers;
  const places = known ? known.places : [
    `Main landmark / old town of ${name}`, `Most famous heritage site in ${name}`,
    `Local market and street food in ${name}`, `Best sunrise/sunset viewpoint near ${name}`,
    `Popular day trip from ${name}`, `Museum / cultural centre of ${name}`
  ];
  let cursor = 0;
  const itinerary = Array.from({ length: days }, (_, i) => {
    const day = i + 1;
    const count = day === 1 || day === days ? 2 : 3;
    const dayPlaces = Array.from({ length: count }, () => places[cursor++ % places.length]);
    const activities = [
      ...(day === 1 ? [`Arrive in ${name}${startCity ? ` from ${startCity}` : ''}, check in and freshen up`] : []),
      ...dayPlaces,
      ...(interests.length ? [`${interests[i % interests.length]} pick: ask locals for the best-rated spot and go in the evening`] : []),
      ...(day === days && days > 1 ? [`Souvenir shopping, pack up and depart from ${name}`] : [])
    ];
    return {
      day,
      title: day === 1 ? `Arrival in ${name}` : day === days && days > 1 ? `Last day in ${name}` : `Explore ${dayPlaces[0]}`,
      activities,
      stay: known ? known.stay : `Stay centrally in ${name}`,
      food: known ? `Try: ${known.food[i % known.food.length]}` : 'Try the regional speciality at a well-rated local place',
      tips: 'Start early to beat crowds and heat; keep the afternoon flexible.'
    };
  });
  return {
    mode: 'offline', provider: 'offline', destination: name, days, travelers,
    estimatedBudget, perPerson: Math.round(estimatedBudget / travelers),
    budgetBreakdown: {
      percentages: { stay: 35, food: 25, transport: 20, activities: 20 },
      amounts: {
        stay: Math.round(estimatedBudget * 0.35), food: Math.round(estimatedBudget * 0.25),
        transport: Math.round(estimatedBudget * 0.2), activities: Math.round(estimatedBudget * 0.2)
      }
    },
    itinerary,
    packingTips: [...(known ? known.packing : []), 'Government ID and booking copies', 'Power bank', 'Basic medicines', 'Reusable water bottle'],
    bestSeason: known ? known.bestSeason : 'October to March for most of India',
    note: 'Smart offline planner (backend unreachable or AI key not connected).'
  };
}

function localChatReply(message) {
  const q = message.toLowerCase();
  const key = Object.keys(LOCAL_KNOWLEDGE).find((k) => q.includes(k));
  const known = key ? LOCAL_KNOWLEDGE[key] : null;
  if (/buddy|partner|companion/.test(q)) return 'Open the Travel Buddy section on TripShare, set your destination and dates, and match with travellers heading the same way. Chat in the app first and meet in a public place.';
  if (/pay|payment|refund|upi/.test(q)) return 'Only pay for confirmed bookings through the TripShare checkout — never transfer money directly to another user. Check My Trips > your booking for its cancellation policy.';
  if (/pack|carry|wear/.test(q)) return known ? `For ${known.name}: ${known.packing.join('; ')}. Plus ID, power bank, medicines and a water bottle.` : 'Pack ID, power bank, medicines, walking shoes and a daypack. Tell me the destination for specific tips.';
  if (/best time|when|season|weather/.test(q)) return known ? `Best time for ${known.name}: ${known.bestSeason}.` : 'October to March suits most of India; hills April-June, beaches November-February. Which destination?';
  if (/budget|cost|price|how much/.test(q)) return known ? `${known.name} costs about ${formatMoney(known.perDay)} per person per day mid-range. Use the planner form for a full estimate.` : 'Mid-range India trips run about ₹2,000-3,000 per person per day. Tell me destination + days for a sharper number.';
  if (known) return `${known.name}: best season ${known.bestSeason}, about ${formatMoney(known.perDay)}/person/day. Top spots: ${known.places.slice(0, 4).join('; ')}. Generate the full plan in the form!`;
  return 'Ask me about itineraries, budgets, best seasons, places, food, packing, buddies or payments — e.g. "best time for Goa" or "Manali budget".';
}

const inputClass = 'w-full rounded-2xl border border-[#e8ecf2] bg-white px-4 py-3 text-sm text-[#14181F] placeholder-[#7a8494] outline-none transition focus:border-[#FF3355] focus:ring-4 focus:ring-[#FF3355]/10';
const labelClass = 'mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#5b6575]';

export default function AITripPlanner() {
  const [destination, setDestination] = useState('');
  const [days, setDays] = useState(3);
  const [budget, setBudget] = useState('');
  const [travelers, setTravelers] = useState(2);
  const [startCity, setStartCity] = useState('');
  const [interests, setInterests] = useState(['Nature', 'Food']);
  const [plan, setPlan] = useState(null);
  const [mode, setMode] = useState(null); // 'gpt' | 'offline' | null
  const [provider, setProvider] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [messages, setMessages] = useState([
    { from: 'ai', text: 'Namaste! Ask me anything about your India trip — budgets, best seasons, places, packing, buddies or payments.' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  const badge = useMemo(() => {
    if (mode === 'gpt') return provider === 'gemini' ? 'Gemini Connected' : 'GPT Connected';
    if (mode === 'offline') return 'Smart Offline Planner';
    return 'AI Planner';
  }, [mode, provider]);

  const toggleInterest = (interest) =>
    setInterests((prev) => (prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest]));

  const generate = async (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError('Please enter a destination, e.g. Manali or Kanyakumari.');
      return;
    }
    setError('');
    setLoading(true);
    const payload = {
      destination: destination.trim(),
      days: Math.min(30, Math.max(1, Number(days) || 3)),
      budget: Number(budget) > 0 ? Number(budget) : undefined,
      travelers: Math.min(50, Math.max(1, Number(travelers) || 1)),
      interests,
      startCity: startCity.trim() || undefined
    };
    try {
      const res = await request('/ai/plan', { method: 'POST', body: payload });
      if (!res || !Array.isArray(res.itinerary)) throw new Error('Bad plan response');
      setPlan(res);
      setMode(res.mode || 'offline');
      setProvider(res.provider || null);
    } catch (err) {
      // Backend unreachable — generate locally so the section always works.
      const fallback = localPlan({ ...payload, budget: payload.budget || 0 });
      setPlan(fallback);
      setMode('offline');
      setProvider('offline');
    } finally {
      setLoading(false);
    }
  };

  const sendChat = async (preset) => {
    const text = (preset || chatInput).trim();
    if (!text || chatLoading) return;
    setChatInput('');
    setMessages((prev) => [...prev, { from: 'user', text }]);
    setChatLoading(true);
    try {
      const res = await request('/ai/chat', { method: 'POST', body: { message: text } });
      if (!res || !res.reply) throw new Error('Bad chat response');
      setMessages((prev) => [...prev, { from: 'ai', text: res.reply }]);
      setMode(res.mode || 'offline');
      setProvider(res.provider || null);
    } catch (err) {
      setMessages((prev) => [...prev, { from: 'ai', text: localChatReply(text) }]);
      setMode('offline');
      setProvider('offline');
    } finally {
      setChatLoading(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    }
  };

  const copyPlan = async () => {
    if (!plan) return;
    const text = [
      `${plan.days}-day ${plan.destination} itinerary (est. ${formatMoney(plan.estimatedBudget)})`,
      ...plan.itinerary.map((d) => `Day ${d.day}: ${d.title}\n- ${d.activities.join('\n- ')}\nStay: ${d.stay} | Food: ${d.food}`)
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) { /* clipboard unavailable */ }
  };

  const breakdown = plan?.budgetBreakdown;
  const breakdownRows = breakdown ? [
    { label: 'Stay', key: 'stay', color: '#FF3355' },
    { label: 'Food', key: 'food', color: '#f59e0b' },
    { label: 'Transport', key: 'transport', color: '#00b4d8' },
    { label: 'Activities', key: 'activities', color: '#10b981' }
  ] : [];

  return (
    <div className="min-h-screen bg-white font-sans text-[#14181F]">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#fff1f4] via-white to-white pb-10 pt-28">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#FF3355]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 top-40 h-72 w-72 rounded-full bg-[#00b4d8]/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#FF3355]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#e0244d] shadow-sm">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{badge}</span>
            <span className={`h-2 w-2 rounded-full ${mode === 'gpt' ? 'bg-emerald-500' : 'bg-[#FF3355]'}`} />
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            AI Trip <span className="text-[#FF3355]">Planner</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#5b6575] sm:text-base">
            Tell us where, how many days and your budget — get a day-wise India itinerary with
            real places, stay and food picks, a budget split and packing tips in seconds.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Planner + result */}
          <div className="space-y-8 lg:col-span-2">
            <form onSubmit={generate} className="rounded-3xl border border-[#e8ecf2] bg-white p-6 shadow-[0_8px_24px_rgba(20,24,31,0.08)] sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="ai-destination" className={labelClass}>Destination</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF3355]" />
                    <input
                      id="ai-destination" list="ai-destination-suggestions" value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="e.g. Manali, Goa, Kanyakumari, Meghalaya…"
                      className={`${inputClass} pl-11`}
                    />
                    <datalist id="ai-destination-suggestions">
                      {SUGGESTIONS.map((s) => <option key={s} value={s} />)}
                    </datalist>
                  </div>
                </div>
                <div>
                  <label htmlFor="ai-days" className={labelClass}>Days</label>
                  <div className="relative">
                    <CalendarDays className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF3355]" />
                    <input id="ai-days" type="number" min="1" max="30" value={days}
                      onChange={(e) => setDays(e.target.value)} className={`${inputClass} pl-11`} />
                  </div>
                </div>
                <div>
                  <label htmlFor="ai-travelers" className={labelClass}>Travelers</label>
                  <div className="relative">
                    <Users className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF3355]" />
                    <input id="ai-travelers" type="number" min="1" max="50" value={travelers}
                      onChange={(e) => setTravelers(e.target.value)} className={`${inputClass} pl-11`} />
                  </div>
                </div>
                <div>
                  <label htmlFor="ai-budget" className={labelClass}>Total budget (₹, optional)</label>
                  <div className="relative">
                    <IndianRupee className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#FF3355]" />
                    <input id="ai-budget" type="number" min="0" value={budget}
                      onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 20000"
                      className={`${inputClass} pl-11`} />
                  </div>
                </div>
                <div>
                  <label htmlFor="ai-start" className={labelClass}>Starting city (optional)</label>
                  <input id="ai-start" value={startCity} onChange={(e) => setStartCity(e.target.value)}
                    placeholder="e.g. Kolkata" className={inputClass} />
                </div>
              </div>

              <div className="mt-6">
                <span className={labelClass}>Interests</span>
                <div className="flex flex-wrap gap-2">
                  {INTERESTS.map((interest) => {
                    const active = interests.includes(interest);
                    return (
                      <button key={interest} type="button" onClick={() => toggleInterest(interest)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#FF3355] bg-[#FF3355] text-white shadow-[0_8px_28px_rgba(255,51,85,0.25)]'
                            : 'border-[#e8ecf2] bg-white text-[#5b6575] hover:border-[#FF3355]/50 hover:text-[#e0244d]'
                        }`}>
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>

              {error && <p className="mt-4 rounded-2xl bg-[#fff1f4] px-4 py-3 text-sm font-medium text-[#e0244d]">{error}</p>}

              <button type="submit" disabled={loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#FF3355] px-6 py-3.5 text-sm font-bold text-white shadow-[0_8px_28px_rgba(255,51,85,0.25)] transition hover:bg-[#e0244d] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:px-10">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {loading ? 'Planning your trip…' : 'Generate My Itinerary'}
              </button>
            </form>

            {!plan && (
              <div className="rounded-3xl border border-dashed border-[#ffc2d1] bg-[#fff1f4]/50 px-6 py-12 text-center">
                <Compass className="mx-auto mb-3 h-10 w-10 text-[#FF3355]" />
                <p className="font-display text-lg font-bold">Your itinerary will appear here</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-[#5b6575]">
                  Try “Kanyakumari, 3 days” for sunrise where three seas meet, or “Meghalaya, 4 days”
                  for living root bridges and Dawki’s clear river.
                </p>
              </div>
            )}

            {plan && (
              <div className="space-y-6">
                <div className="rounded-3xl border border-[#e8ecf2] bg-white p-6 shadow-[0_8px_24px_rgba(20,24,31,0.08)] sm:p-8">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                        {plan.days} days in {plan.destination}
                      </h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-[#5b6575]">
                        <Sun className="h-4 w-4 text-[#f59e0b]" /> Best season: {plan.bestSeason}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                      mode === 'gpt' ? 'bg-emerald-50 text-emerald-600' : 'bg-[#fff1f4] text-[#e0244d]'
                    }`}>
                      <Sparkles className="h-3.5 w-3.5" /> {badge}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#f7f8fa] p-5">
                      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#5b6575]">
                        <Wallet className="h-4 w-4 text-[#FF3355]" /> Estimated budget
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold">{formatMoney(plan.estimatedBudget)}</p>
                      <p className="mt-1 text-sm text-[#5b6575]">
                        {formatMoney(plan.perPerson)} per person · {plan.travelers} traveler{plan.travelers > 1 ? 's' : ''}
                      </p>
                      <button type="button" onClick={copyPlan}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#e8ecf2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#14181F] transition hover:border-[#FF3355]/50 hover:text-[#e0244d]">
                        {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied!' : 'Copy itinerary'}
                      </button>
                    </div>
                    <div className="space-y-3.5">
                      {breakdownRows.map((row) => (
                        <div key={row.key}>
                          <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                            <span className="text-[#5b6575]">{row.label} · {breakdown.percentages[row.key]}%</span>
                            <span>{formatMoney(breakdown.amounts[row.key])}</span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-[#f2f4f7]">
                            <div className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${breakdown.percentages[row.key]}%`, backgroundColor: row.color }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  {plan.note && <p className="mt-5 text-xs leading-relaxed text-[#7a8494]">{plan.note}</p>}
                </div>

                {plan.itinerary.map((day) => (
                  <article key={day.day} className="rounded-3xl border border-[#e8ecf2] bg-white p-6 shadow-[0_2px_8px_rgba(20,24,31,0.08)] sm:p-7">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FF3355] font-display text-sm font-extrabold text-white shadow-[0_8px_28px_rgba(255,51,85,0.25)]">
                        {day.day}
                      </span>
                      <h3 className="font-display text-lg font-bold sm:text-xl">{day.title}</h3>
                    </div>
                    <ul className="mt-4 space-y-2">
                      {day.activities.map((activity, i) => (
                        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-[#14181F]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF3355]" />
                          <span>{activity}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
                      <p className="rounded-2xl bg-[#f7f8fa] p-3.5"><BedDouble className="mb-1 h-4 w-4 text-[#FF3355]" /><span className="block text-[#5b6575]">{day.stay}</span></p>
                      <p className="rounded-2xl bg-[#f7f8fa] p-3.5"><UtensilsCrossed className="mb-1 h-4 w-4 text-[#f59e0b]" /><span className="block text-[#5b6575]">{day.food}</span></p>
                      <p className="rounded-2xl bg-[#f7f8fa] p-3.5"><Lightbulb className="mb-1 h-4 w-4 text-[#00b4d8]" /><span className="block text-[#5b6575]">{day.tips}</span></p>
                    </div>
                  </article>
                ))}

                <div className="rounded-3xl border border-[#e8ecf2] bg-white p-6 shadow-[0_2px_8px_rgba(20,24,31,0.08)] sm:p-7">
                  <h3 className="flex items-center gap-2 font-display text-lg font-bold">
                    <Backpack className="h-5 w-5 text-[#FF3355]" /> Packing tips
                  </h3>
                  <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
                    {plan.packingTips.map((tip, i) => (
                      <li key={i} className="flex gap-2.5 text-sm text-[#5b6575]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /><span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* AI chat */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex max-h-[720px] flex-col overflow-hidden rounded-3xl border border-[#e8ecf2] bg-white shadow-[0_8px_24px_rgba(20,24,31,0.08)]">
              <div className="flex items-center gap-3 border-b border-[#e8ecf2] bg-gradient-to-r from-[#fff1f4] to-white px-5 py-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FF3355] text-white shadow-[0_8px_28px_rgba(255,51,85,0.25)]">
                  <Bot className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold">TripShare AI Assistant</p>
                  <p className="text-xs font-medium text-[#5b6575]">{badge}</p>
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.from === 'user'
                        ? 'rounded-br-md bg-[#FF3355] text-white'
                        : 'rounded-bl-md bg-[#f2f4f7] text-[#14181F]'
                    }`}>
                      {msg.text}
                    </p>
                  </div>
                ))}
                {chatLoading && (
                  <p className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-[#f2f4f7] px-4 py-3 text-sm text-[#5b6575]">
                    <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                  </p>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="border-t border-[#e8ecf2] px-5 py-4">
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {['Best time for Goa?', 'Manali 3 day budget', 'Packing for Ladakh'].map((q) => (
                    <button key={q} type="button" onClick={() => sendChat(q)}
                      className="rounded-full border border-[#e8ecf2] px-2.5 py-1 text-[11px] font-semibold text-[#5b6575] transition hover:border-[#FF3355]/50 hover:text-[#e0244d]">
                      {q}
                    </button>
                  ))}
                </div>
                <form onSubmit={(e) => { e.preventDefault(); sendChat(); }} className="flex gap-2">
                  <input value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask about your trip…"
                    className="min-w-0 flex-1 rounded-full border border-[#e8ecf2] px-4 py-2.5 text-sm outline-none transition focus:border-[#FF3355] focus:ring-4 focus:ring-[#FF3355]/10" />
                  <button type="submit" disabled={chatLoading || !chatInput.trim()} aria-label="Send message"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF3355] text-white shadow-[0_8px_28px_rgba(255,51,85,0.25)] transition hover:bg-[#e0244d] disabled:opacity-50">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
                <p className="mt-2.5 flex items-center gap-1 text-[11px] text-[#7a8494]">
                  <MessageCircle className="h-3 w-3" /> Answers are guidance — confirm prices and timings before booking.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

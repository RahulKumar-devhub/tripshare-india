import React, { useMemo, useRef, useState } from 'react';
import {
  Sparkles, MapPin, CalendarDays, Users, IndianRupee, Send, Bot,
  Backpack, UtensilsCrossed, BedDouble, Lightbulb, Wallet, Compass,
  Loader2, Sun, Copy, CheckCircle2, MessageCircle
} from 'lucide-react';
import { request, formatMoney } from '../services/api';
import { planKnowledgeFor, suggestionsFor, findPlaceInText } from '../data/placeData';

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
  'Andaman', 'Srinagar', 'Kashmir', 'Shimla', 'Jodhpur', 'Pondicherry',
  'Kasol', 'Spiti', 'Gangtok', 'Netarhat', 'Ranchi', 'Patna', 'Bhagalpur'
];

const INTERESTS = [
  'Adventure', 'Nature', 'Food', 'History', 'Culture', 'Beach',
  'Photography', 'Spiritual', 'Shopping', 'Nightlife', 'Family', 'Romantic'
];

// Offline planner + chat use placeData.js: hand-curated real places/food for
// 38 destinations, catalogue-derived knowledge for the other 123, and an
// honest "limited data" plan (never a fixed ₹20,000) for unknown places.
function localPlan({ destination, days, budget, travelers, interests, startCity }) {
  let known = planKnowledgeFor(destination);
  let closeMatchNote = '';
  let suggestions = [];
  if (known?.limited) {
    suggestions = suggestionsFor(destination);
    const top = suggestions[0];
    if (top && top.score >= 0.72) {
      known = planKnowledgeFor(top.name);
      closeMatchNote = `We don’t cover “${destination}” yet, so this plan is for ${known.name} (${top.state}), the closest match we cover. `;
    }
  }
  const limited = Boolean(known?.limited);
  const name = known ? known.name : destination.trim();
  const perDay = known ? known.perDay : 2000;
  const budgetEstimate = perDay * days * travelers;
  const estimatedBudget = budget > 0 ? budget : budgetEstimate;
  let budgetNote = '';
  if (budget > 0) {
    const ratio = budget / budgetEstimate;
    budgetNote = ratio < 0.8
      ? `Your budget ${formatMoney(budget)} is tight for ${days} day${days > 1 ? 's' : ''} in ${name} — our estimate is about ${formatMoney(budgetEstimate)} (${formatMoney(perDay)}/person/day). The split below is scaled to your budget: pick hostels/homestays, eat local and skip paid activities.`
      : ratio <= 1.25
        ? `Your budget ${formatMoney(budget)} is comfortable for ${name} — close to our estimate of about ${formatMoney(budgetEstimate)} (${formatMoney(perDay)}/person/day). The split below is scaled to your budget.`
        : `Your budget ${formatMoney(budget)} is generous for ${name} — our mid-range estimate is about ${formatMoney(budgetEstimate)} (${formatMoney(perDay)}/person/day), so you can upgrade stays and activities. The split below is scaled to your budget.`;
  }
  const places = known && !limited ? known.places : known ? known.places.map((x) => `${x} (suggested — limited data, verify locally)`) : [
    `Main landmark / old town of ${name} (generic suggestion — limited data)`,
    `Most famous heritage or religious site in ${name} (ask locally)`,
    `Local market and street food in ${name}`,
    `Best sunrise/sunset viewpoint near ${name} (ask locally)`,
    `Popular day trip from ${name} (ask locally)`,
    `Museum / cultural centre of ${name}, if any`
  ];
  // No repeats until every known place (then the extra ideas) is used up.
  const pool = [...places,
    `Local market and street-food evening in ${name}`,
    `Sunrise or sunset viewpoint near ${name}`,
    `Slow morning in ${name}: café, local shops and people-watching`,
    `Day trip to a nearby town or nature spot from ${name}`,
    `Souvenir shopping and local craft hunt in ${name}`
  ].filter((v, i, a) => a.indexOf(v) === i);
  let cursor = 0;
  const nextPlace = () => {
    const item = pool[cursor % pool.length];
    const revisited = cursor >= pool.length;
    cursor += 1;
    return revisited ? `Revisit at a slower pace: ${item}` : item;
  };
  const itinerary = Array.from({ length: days }, (_, i) => {
    const day = i + 1;
    const count = days === 1 ? 3 : day === 1 || day === days ? 2 : 3;
    const dayPlaces = Array.from({ length: count }, nextPlace);
    const interest = interests.length ? interests[i % interests.length] : null;
    const activities = [
      ...(day === 1 ? [`Arrive in ${name}${startCity ? ` from ${startCity}` : ''}, check in and freshen up`] : []),
      ...dayPlaces,
      ...(interest === 'Food' && known ? [`Food pick: try ${known.food[i % known.food.length]}`]
        : interest ? [`${interest} pick in ${name}: ask locals for the best-rated spot and go in the evening`] : []),
      ...(day === days && days > 1 ? [`Pack up and depart from ${name}`] : [])
    ];
    return {
      day,
      title: day === 1 ? `Arrival in ${name}` : day === days && days > 1 ? `Last day in ${name}` : `Explore ${dayPlaces[0].replace(/^Revisit at a slower pace: /, '')}`,
      activities,
      stay: known ? known.stayArea : `Stay centrally in ${name} (limited data — verify stays before booking)`,
      food: known ? `Try: ${known.food[i % known.food.length]}` : 'Try the regional speciality at a well-rated local place',
      tips: limited
        ? 'Limited data for this place — suggested ideas only, confirm timings, prices and transport locally.'
        : known
          ? `Best season for ${name}: ${known.bestSeason}. Start early to beat crowds.`
          : 'Limited data for this place — confirm timings, prices and transport locally.'
    };
  });
  const tight = budget > 0 && budget / budgetEstimate < 0.8;
  const percentages = tight
    ? { stay: 32, food: 28, transport: 24, activities: 16 }
    : { stay: 35, food: 25, transport: 20, activities: 20 };
  const amounts = Object.fromEntries(
    Object.entries(percentages).map(([k, v]) => [k, Math.round((estimatedBudget * v) / 100)])
  );
  const unknownNote = limited
    ? `Limited data: we don’t have hand-verified sights for “${name}” yet, so places above are suggested ideas named for ${name} and clearly labelled — verify locally. Estimate uses a rough ${formatMoney(perDay)}/person/day. Places we cover in detail nearby in our guide: ${suggestions.map((x) => x.name).join(', ')}. `
    : '';
  return {
    mode: 'offline', provider: 'offline', destination: name, days, travelers,
    estimatedBudget, budgetEstimate, budgetNote, perDay,
    perPerson: Math.round(estimatedBudget / travelers),
    budgetBreakdown: { percentages, amounts },
    itinerary,
    packingTips: [...(known ? known.packing : []), 'Government ID and booking copies', 'Power bank', 'Basic medicines', 'Reusable water bottle'],
    bestSeason: known ? known.bestSeason : 'October to March for most of India (limited data for this place)',
    note: `${closeMatchNote}${unknownNote}${budgetNote ? `${budgetNote} ` : ''}Smart offline planner with real place data (backend unreachable, AI key not connected, or server plan was generic).`
  };
}

function localChatReply(message) {
  const q = message.toLowerCase();
  const known = findPlaceInText(message);
  if (/buddy|partner|companion/.test(q)) return 'Open the Travel Buddy section on TripShare, set your destination and dates, and match with travellers heading the same way. Chat in the app first and meet in a public place.';
  if (/pay|payment|refund|upi/.test(q)) return 'Only pay for confirmed bookings through the TripShare checkout — never transfer money directly to another user. Check My Trips > your booking for its cancellation policy.';
  if (/pack|carry|wear/.test(q)) return known ? `For ${known.name}: ${known.packing.join('; ')}. Plus ID, power bank, medicines and a water bottle.` : 'Pack ID, power bank, medicines, walking shoes and a daypack. Tell me the destination (e.g. Shimla, Goa, Bhagalpur) for specific tips.';
  if (/best time|when|season|weather/.test(q)) return known ? `Best time for ${known.name}: ${known.bestSeason}.` : 'October to March suits most of India; hills April–June, beaches November–February. Which destination?';
  if (/budget|cost|price|how much/.test(q)) return known ? `${known.name} costs about ${formatMoney(known.perDay)} per person per day mid-range, so 3 days for 2 people is roughly ${formatMoney(known.perDay * 3 * 2)}. Use the planner form with your days, travelers and budget for a full split.` : 'Mid-range India trips run about ₹1,400–3,500 per person per day depending on the place. Tell me the destination + days for a sharper number.';
  if (/food|eat|dish|restaurant/.test(q) && known) return `In ${known.name}, try: ${known.food.join('; ')}.`;
  if (/stay|hotel|hostel|where to stay/.test(q) && known) return `Stay in ${known.name}: ${known.stayArea}. Check the Stays section for hotels, hostels and homestays there.`;
  if (known) return `${known.name} (${known.state}): best season ${known.bestSeason}, about ${formatMoney(known.perDay)}/person/day. Famous places: ${known.places.slice(0, 5).join('; ')}. Food to try: ${known.food.join('; ')}. Generate the full day-wise plan in the form!`;
  const guess = message.replace(/[^a-z ]/gi, ' ').trim().split(/\s+/)
    .filter((w) => w.length >= 4)
    .map((w) => suggestionsFor(w)[0])
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)[0];
  if (guess && guess.score >= 0.72) return `I don’t have detailed data for that place yet — did you mean ${guess.name}, ${guess.state}? Ask me about ${guess.name}, or generate a plan for it in the form.`;
  return 'Ask me about a place we cover — Shimla, Goa, Varanasi, Manali, Jaipur, Netarhat, Bhagalpur and 100+ more — e.g. "best time for Goa", "Shimla budget" or "famous places in Bhagalpur".';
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
      if (res.mode === 'gpt') {
        // Real AI plan from the server — keep it.
        setPlan(res);
        setMode('gpt');
        setProvider(res.provider || null);
      } else {
        // Server offline/generic plan: our local place data is better.
        setPlan(localPlan({ ...payload, budget: payload.budget || 0 }));
        setMode('offline');
        setProvider('offline');
      }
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
      if (res.mode === 'gpt') {
        setMessages((prev) => [...prev, { from: 'ai', text: res.reply }]);
        setMode('gpt');
        setProvider(res.provider || null);
      } else {
        // Offline/generic server reply: answer from local place data.
        setMessages((prev) => [...prev, { from: 'ai', text: localChatReply(text) }]);
        setMode('offline');
        setProvider('offline');
      }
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
                        <Wallet className="h-4 w-4 text-[#FF3355]" /> {plan.budgetEstimate && plan.estimatedBudget !== plan.budgetEstimate ? 'Your budget' : 'Estimated budget'}
                      </p>
                      <p className="mt-2 font-display text-3xl font-extrabold">{formatMoney(plan.estimatedBudget)}</p>
                      <p className="mt-1 text-sm text-[#5b6575]">
                        {formatMoney(plan.perPerson)} per person · {plan.travelers} traveler{plan.travelers > 1 ? 's' : ''}
                        {plan.perDay ? ` · about ${formatMoney(plan.perDay)}/person/day` : ''}
                      </p>
                      {plan.budgetNote && <p className="mt-2 text-xs leading-relaxed text-[#5b6575]">{plan.budgetNote}</p>}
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

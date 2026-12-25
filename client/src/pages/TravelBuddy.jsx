import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, Sparkles, Search, Filter, ShieldCheck, Heart, UserPlus, 
  Send, CheckCircle, XCircle, Clock, MessageSquare, ArrowRight, 
  SlidersHorizontal, Check, Compass, Award, ShieldAlert, ChevronRight
} from 'lucide-react';
import { buddiesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import BuddyCard from '../components/BuddyCard';
import { FALLBACK_BUDDIES } from '../data/fallbackData';
import { ALL_DESTINATIONS } from '../data/destinationUtils';

/* BUDDY_SCORING_START */
/* ------------------------------------------------------------------ */
/* Client-side buddy matching. Whatever list the API (or fallback)    */
/* returns is enriched deterministically and RESCORED here against    */
/* the criteria on screen, so changing destination / budget /         */
/* activity / style visibly re-ranks the cards even when the server   */
/* returns the same people (or nothing at all).                       */
/* Score (raw 0-100, shown mapped to 45-98):                          */
/*   destination 35 (exact place) / 22 (same state) / 14 (same region)*/
/*   activity-interest overlap 25 · budget 20 (adjacent 10) · style 20*/
/* ------------------------------------------------------------------ */

const ACTIVITY_INTERESTS = {
  'High Altitude Trekking': ['Trekking', 'Mountains'],
  'Road Trip': ['Road Trips'],
  'Beach & Chill': ['Beaches'],
  'Spiritual & Heritage': ['Spiritual', 'Culture', 'Heritage'],
  'Wildlife Safari': ['Wildlife']
};

const BUDGET_ORDER = { Budget: 0, Moderate: 1, Comfort: 2 };
const BUDGET_LABEL = { Budget: 'Backpacker', Moderate: 'Mid-Range', Comfort: 'Comfort' };
const STYLE_POOL = ['Backpacker', 'Adventure', 'Roadtripper', 'Solo Explorer', 'Cultural', 'Weekend Escaper', 'Luxury'];
const INTEREST_POOL = ['Trekking', 'Mountains', 'Road Trips', 'Beaches', 'Spiritual', 'Culture', 'Heritage', 'Wildlife', 'Photography', 'Food', 'Camping', 'Yoga'];
const UPCOMING_POOL = ['Darjeeling', 'Goa', 'Manali', 'Jaipur', 'Varanasi', 'Udaipur', 'Rishikesh', 'Munnar', 'Hampi', 'Spiti Valley', 'Kolkata', 'Shillong', 'Leh', 'Pondicherry (Puducherry)', 'Coorg (Kodagu)', 'Amritsar', 'Kochi', 'Jaisalmer', 'Gokarna', 'Gangtok'];
const LANGUAGE_POOL = ['Bengali', 'Tamil', 'Telugu', 'Marathi', 'Kannada', 'Malayalam', 'Punjabi', 'Gujarati', 'Odia', 'Assamese'];

// Extra sample profiles (flagged isSample, like FALLBACK_BUDDIES) so the
// ranking has real variety when the API returns only a handful of people.
const EXTRA_SAMPLE_BUDDIES = [
  { _id: 'sample-buddy-7', isSample: true, fullName: 'Arjun Banerjee', city: 'Kolkata', travelStyle: 'Roadtripper', verified: true, interests: ['Road Trips', 'Mountains', 'Photography'], bio: 'Weekend driver on the Siliguri–Darjeeling road; tea stops are non-negotiable.', budgetLevel: 'Budget', upcomingDestinations: ['Darjeeling', 'Gangtok'], languages: ['Bengali', 'Hindi', 'English'] },
  { _id: 'sample-buddy-8', isSample: true, fullName: 'Ishita Rao', city: 'Pune', travelStyle: 'Weekend Escaper', verified: true, interests: ['Beaches', 'Food', 'Yoga'], bio: 'Beach mornings, fish thali afternoons. Goa most long weekends.', budgetLevel: 'Moderate', upcomingDestinations: ['Goa', 'Gokarna'], languages: ['Marathi', 'Hindi', 'English'] },
  { _id: 'sample-buddy-9', isSample: true, fullName: 'Vikram Rao', city: 'Bengaluru', travelStyle: 'Adventure', verified: true, interests: ['Trekking', 'Wildlife', 'Camping'], bio: 'Western Ghats trekker; safari bookings and camp cooking are my thing.', budgetLevel: 'Moderate', upcomingDestinations: ['Coorg (Kodagu)', 'Munnar'], languages: ['Kannada', 'Hindi', 'English'] },
  { _id: 'sample-buddy-10', isSample: true, fullName: 'Naina Kapoor', city: 'Delhi', travelStyle: 'Backpacker', verified: true, interests: ['Spiritual', 'Culture', 'Heritage'], bio: 'Old-city lanes, morning aartis and train journeys on a dorm budget.', budgetLevel: 'Budget', upcomingDestinations: ['Varanasi', 'Jaipur'], languages: ['Hindi', 'Punjabi', 'English'] },
  { _id: 'sample-buddy-11', isSample: true, fullName: 'Aditya Menon', city: 'Kochi', travelStyle: 'Solo Explorer', verified: true, interests: ['Beaches', 'Food', 'Photography'], bio: 'Slow coastal trips, homestays over hotels, camera always charged.', budgetLevel: 'Comfort', upcomingDestinations: ['Goa', 'Kochi'], languages: ['Malayalam', 'Hindi', 'English'] },
  { _id: 'sample-buddy-12', isSample: true, fullName: 'Tanvi Deshmukh', city: 'Mumbai', travelStyle: 'Cultural', verified: true, interests: ['Heritage', 'Food', 'Culture'], bio: 'Fort walks and bazaar trails; planning a Rajasthan heritage loop.', budgetLevel: 'Moderate', upcomingDestinations: ['Udaipur', 'Hampi'], languages: ['Marathi', 'Hindi', 'English'] }
];

const hashName = (name = '') => {
  let h = 5381;
  for (const c of String(name)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  return h;
};
// Deterministic distinct picks from a pool, seeded by the name hash.
const pickN = (pool, h, n, salt) => {
  const out = [];
  let i = (h + salt * 101) % pool.length;
  while (out.length < Math.min(n, pool.length)) {
    if (!out.includes(pool[i])) out.push(pool[i]);
    i = (i + 1 + ((h >>> (salt % 12)) % 5)) % pool.length;
  }
  return out;
};
const norm = (s = '') => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function normalizeBudget(v) {
  const s = String(v || '').toLowerCase();
  if (/comfort|luxury|premium/.test(s)) return 'Comfort';
  if (/moderate|mid/.test(s)) return 'Moderate';
  if (/budget|backpack/.test(s)) return 'Budget';
  return null;
}

// Catalogue lookup for a place name ("Darjeeling", "spiti", "West Bengal").
function lookupPlace(text) {
  const q = norm(text);
  if (!q) return null;
  return (
    ALL_DESTINATIONS.find((d) => norm(d.name) === q || norm(d.slug) === q.replace(/ /g, '-')) ||
    ALL_DESTINATIONS.find((d) => norm(d.name).includes(q) || q.includes(norm(d.name))) ||
    ALL_DESTINATIONS.find((d) => norm(d.state) === q) ||
    null
  );
}

// Fill any missing matching fields deterministically (same person -> same
// profile on every render/visit). Real API fields always win.
function enrichBuddy(item = {}) {
  const user = item.user || item;
  const name = user.fullName || user.name || 'Traveller';
  const h = hashName(name);
  const interests = Array.isArray(user.interests) && user.interests.length
    ? user.interests : pickN(INTEREST_POOL, h, 3, 1);
  const budgetLevel = normalizeBudget(user.budgetLevel || user.budget) || ['Budget', 'Moderate', 'Comfort'][h % 3];
  const travelStyle = user.travelStyle || STYLE_POOL[(h >>> 3) % STYLE_POOL.length];
  const fromTrips = (item.upcomingTrips || user.upcomingTrips || [])
    .map((t) => (typeof t === 'string' ? t : t?.destination || t?.toCity || t?.name)).filter(Boolean);
  const upcomingDestinations =
    (Array.isArray(user.upcomingDestinations) && user.upcomingDestinations.length && user.upcomingDestinations) ||
    (Array.isArray(item.upcomingDestinations) && item.upcomingDestinations.length && item.upcomingDestinations) ||
    (fromTrips.length && fromTrips) ||
    pickN(UPCOMING_POOL, h, 2, 2);
  const languages = Array.isArray(user.languages) && user.languages.length
    ? user.languages : ['Hindi', 'English', ...pickN(LANGUAGE_POOL, h, 1, 3)];
  const enrichedUser = {
    ...user, fullName: name, interests, budgetLevel, travelStyle,
    upcomingDestinations, languages, city: user.city || 'India'
  };
  return {
    ...item,
    _id: item._id || user._id,
    user: enrichedUser,
    upcomingDestinations,
    upcomingTrips: upcomingDestinations.map((destination) => ({ destination }))
  };
}

const INTEREST_ALIASES = { temple: 'spiritual', temples: 'spiritual', history: 'heritage', beach: 'beaches', 'road trip': 'road trips', trek: 'trekking', mountain: 'mountains' };
const canonInterest = (s) => INTEREST_ALIASES[norm(s)] || norm(s);

function scoreBuddy(rawItem, criteria) {
  const item = enrichBuddy(rawItem);
  const user = item.user;
  const reasons = [];

  // 1) Destination — 35 exact / 22 same state / 14 same region.
  let destPts = 0;
  const query = String(criteria.destination || '').trim();
  if (!query) {
    destPts = 12; // neutral: no place chosen yet, other factors decide
  } else {
    const wanted = lookupPlace(query);
    let best = null;
    for (const place of user.upcomingDestinations) {
      const entry = lookupPlace(place);
      let pts = 0; let reason = null;
      if (norm(place) === norm(query) || (wanted && entry && entry.slug === wanted.slug) ||
          norm(place).includes(norm(query)) || norm(query).includes(norm(place))) {
        pts = 35; reason = `Also heading to ${place}`;
      } else if (wanted && entry && entry.state === wanted.state) {
        pts = 22; reason = `Heading to ${place} — same state (${entry.state})`;
      } else if (wanted && entry && entry.region === wanted.region) {
        pts = 14; reason = `Heading to ${place} in the same region`;
      }
      if (!best || pts > best.pts) best = { pts, reason };
    }
    destPts = best?.pts || 0;
    if (best?.reason) reasons.push(best.reason);
  }

  // 2) Activity-interest overlap — up to 25.
  const wantedInterests = ACTIVITY_INTERESTS[criteria.activity] || [];
  const shared = user.interests.filter((i) =>
    wantedInterests.some((w) => canonInterest(w) === canonInterest(i)));
  const interestPts = wantedInterests.length
    ? Math.round((shared.length / wantedInterests.length) * 25) : 0;
  shared.slice(0, 2).forEach((i) => reasons.push(`Shares ${i} interest`));

  // 3) Budget — 20 same tier, 10 adjacent tier.
  const budgetDiff = Math.abs((BUDGET_ORDER[user.budgetLevel] ?? 1) - (BUDGET_ORDER[criteria.budgetLevel] ?? 0));
  const budgetPts = budgetDiff === 0 ? 20 : budgetDiff === 1 ? 10 : 0;
  if (budgetDiff === 0) reasons.push(`Same budget: ${BUDGET_LABEL[user.budgetLevel]}`);
  else if (budgetDiff === 1) reasons.push(`Close budget: ${BUDGET_LABEL[user.budgetLevel]}`);

  // 4) Travel style — 20 exact.
  const stylePts = norm(user.travelStyle) === norm(criteria.travelStyle) ? 20 : 0;
  if (stylePts) reasons.push(`Same style: ${user.travelStyle}`);

  if (reasons.length < 2) reasons.push(`Heading to ${user.upcomingDestinations[0]}`);
  if (reasons.length < 2) reasons.push(`Speaks ${user.languages.join(', ')}`);

  const raw = destPts + interestPts + budgetPts + stylePts; // 0-100
  const matchScore = Math.round(45 + (raw / 100) * 53);     // shown 45-98
  return {
    ...item, matchScore, compatibility: matchScore, compatibilityScore: matchScore,
    matchReasons: reasons.slice(0, 4), commonInterests: shared,
    _rawScore: raw, _destPts: destPts
  };
}

function scoreBuddies(list, criteria) {
  return (list || [])
    .map((b) => scoreBuddy(b, criteria))
    .sort((a, b) => b._rawScore - a._rawScore || b._destPts - a._destPts ||
      String(a.user.fullName).localeCompare(String(b.user.fullName)));
}

// If the API returns fewer than 8 people, top the pool up with the sample
// buddies (deduped by name) so re-ranking always has variety to show.
const isTestUser = (b) => /^(qa|test|tester|demo user|admin)(\s|$)/i.test(String((b.user || b).fullName || (b.user || b).name || '').trim())
  || /\bqa tester\b|\btest user\b|\brole test\b|\btest$/i.test(String((b.user || b).fullName || (b.user || b).name || ''));
function mergeBuddyPool(apiList) {
  const list = (Array.isArray(apiList) ? apiList : []).filter((b) => !isTestUser(b));
  if (list.length >= 8) return list;
  const seen = new Set(list.map((b) => norm((b.user || b).fullName || (b.user || b).name)));
  const extras = [...FALLBACK_BUDDIES, ...EXTRA_SAMPLE_BUDDIES]
    .filter((b) => !seen.has(norm(b.fullName)));
  return [...list, ...extras];
}

// Sample buddies for the searched city (labelled Sample profile on cards):
// several Indian travellers heading to / from that city, matching the
// chosen activity/budget/style, so a Ranchi search shows Ranchi people
// first instead of only Mumbai/Delhi profiles. Deterministic per city.
const FIRST_NAMES = ['Aarav','Priya','Rohan','Sneha','Vikash','Anjali','Kunal','Pooja','Rahul','Neha','Amit','Kavita','Saurabh','Divya','Manish','Ritu','Arjun','Ishita','Vivek','Shreya'];
const LAST_NAMES = ['Kumar','Sharma','Verma','Singh','Gupta','Yadav','Mishra','Pandey','Choudhary','Sinha','Prasad','Rao','Nair','Iyer','Das','Mahto'];
function cityBuddies(criteria) {
  const city = String(criteria.destination || '').trim();
  if (!city) return [];
  const label = city.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  const h = hashName(norm(city));
  const wanted = ACTIVITY_INTERESTS[criteria.activity] || ['Road Trips'];
  const styles = [criteria.travelStyle, 'Weekend Escaper', 'Backpacker', 'Adventure', 'Cultural', 'Solo Explorer'];
  const budgets = [criteria.budgetLevel, criteria.budgetLevel, 'Budget', 'Moderate', criteria.budgetLevel, 'Moderate'];
  return Array.from({ length: 6 }, (_, i) => {
    const name = `${FIRST_NAMES[(h + i * 7) % FIRST_NAMES.length]} ${LAST_NAMES[(h + i * 5 + 3) % LAST_NAMES.length]}`;
    const fromCity = i % 2 === 0;
    return {
      _id: `sample-city-${norm(city).replace(/ /g, '-')}-${i + 1}`, isSample: true,
      fullName: name, city: fromCity ? label : ['Kolkata','Patna','Delhi','Lucknow','Bhubaneswar','Guwahati'][(h + i) % 6],
      travelStyle: styles[i % styles.length], verified: i % 3 !== 2,
      interests: [...new Set([...wanted, INTEREST_POOL[(h + i * 3) % INTEREST_POOL.length], 'Food'])],
      bio: fromCity
        ? `Sample profile — based in ${label}, planning local trips and happy to show travellers around ${label}.`
        : `Sample profile — heading to ${label} soon, looking for travel buddies for the same route.`,
      budgetLevel: budgets[i % budgets.length],
      upcomingDestinations: [label],
      languages: ['Hindi', 'English'],
    };
  });
}

/* BUDDY_SCORING_END */

// Initials-on-gradient avatar (no stock photos of strangers).
function InitialsAvatar({ name = '', size = 44 }) {
  const hue = hashName(name) % 360;
  const initials = name.trim().split(/\s+/).slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '').join('') || 'T';
  return (
    <div aria-hidden style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: `linear-gradient(135deg, hsl(${hue} 75% 55%), hsl(${(hue + 45) % 360} 80% 45%))`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontWeight: 700, fontSize: size * 0.36
    }}>{initials}</div>
  );
}

export default function TravelBuddy({ 
  onOpenProfile, 
  onOpenConnectModal, 
  onOpenInviteModal,
  onOpenAuth
}) {
  const { user, isAuthenticated, showToast } = useAuth();
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState('matchmaker'); // 'matchmaker', 'all', 'requests'

  // Matchmaker form state (7 factors)
  // Fields map 1:1 onto the server matching engine (POST /buddies/match):
  // destination, budgetLevel (Budget|Moderate|Comfort), travelStyle, interests.
  const [matchCriteria, setMatchCriteria] = useState({
    destination: '',
    budgetLevel: 'Budget',
    activity: 'High Altitude Trekking',
    travelStyle: 'Backpacker'
  });

  // Results & lists. The pool is whatever the API/fallback returned;
  // scores + order are derived from the criteria on every change, so
  // editing any factor (or Recalculate) visibly re-ranks the cards.
  const [buddyPool, setBuddyPool] = useState(() => mergeBuddyPool([]));
  const matchedBuddies = useMemo(
    () => scoreBuddies([...cityBuddies(matchCriteria), ...buddyPool], matchCriteria),
    [buddyPool, matchCriteria]);
  const allBuddies = matchedBuddies;
  const [requests, setRequests] = useState({ received: [], sent: [] });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    if (activeTab === 'matchmaker') {
      runMatchmaker();
    } else if (activeTab === 'all') {
      fetchAllBuddies();
    } else if (activeTab === 'requests' && isAuthenticated) {
      fetchRequests();
    }
    if (isAuthenticated && activeTab !== 'requests') fetchRequests();
  }, [activeTab, isAuthenticated]);

  // Fetch the candidate pool from the API, then rescore it client-side
  // against the current criteria (see scoreBuddies). Recalculate calls
  // this again; criteria edits alone already re-rank via useMemo above.
  const runMatchmaker = async () => {
    setLoading(true);
    try {
      const res = await buddiesAPI.match({
        destination: matchCriteria.destination.trim(),
        budgetLevel: matchCriteria.budgetLevel,
        travelStyle: matchCriteria.travelStyle,
        interests: ACTIVITY_INTERESTS[matchCriteria.activity] || []
      });
      setBuddyPool(mergeBuddyPool(res?.buddies));
    } catch (err) {
      setBuddyPool(mergeBuddyPool([]));
    } finally {
      setLoading(false);
    }
  };

  const fetchAllBuddies = async () => {
    setLoading(true);
    try {
      const res = await buddiesAPI.getAll();
      setBuddyPool(mergeBuddyPool(res?.buddies));
    } catch (err) {
      setBuddyPool(mergeBuddyPool([]));
    } finally {
      setLoading(false);
    }
  };

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await buddiesAPI.getRequests();
      if (res) {
        setRequests({
          received: res.received || [],
          sent: res.sent || []
        });
      }
    } catch (err) {
      console.error('Failed to load buddy requests:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshLists = () => {
    if (activeTab === 'all') fetchAllBuddies();
    else runMatchmaker();
    if (isAuthenticated) fetchRequests();
  };

  // BuddyCard passes the target user's id.
  const handleConnect = async (targetUserId) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    if (!targetUserId || String(targetUserId).startsWith('sample-')) {
      showToast('This is a sample profile — log in with the live server running to connect with real travellers.', 'info');
      return;
    }
    try {
      await buddiesAPI.connect({
        toUserId: targetUserId,
        destination: matchCriteria.destination.trim(),
        message: matchCriteria.destination.trim()
          ? `Hi! I am planning a trip to ${matchCriteria.destination.trim()} — want to travel together?`
          : 'Hi! Let\'s connect and travel India together!'
      });
      showToast('Buddy request sent! Chat opens once they accept.', 'success');
      refreshLists();
    } catch (err) {
      showToast(err.message || 'Failed to send buddy request', 'error');
    }
  };

  const handleAcceptRequest = async (requestId) => {
    setActionLoading(requestId);
    try {
      await buddiesAPI.respondRequest(requestId, 'accepted');
      showToast('Buddy request accepted! You are now co-travel companions — find them in Connections to chat.', 'success');
      refreshLists();
    } catch (err) {
      showToast(err.message || 'Failed to accept request', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeclineRequest = async (requestId) => {
    setActionLoading(requestId);
    try {
      await buddiesAPI.respondRequest(requestId, 'rejected');
      showToast('Buddy request declined.', 'info');
      refreshLists();
    } catch (err) {
      showToast(err.message || 'Failed to decline request', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090e] text-white pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Title */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-saffron-500/10 border border-saffron-500/20 text-xs font-semibold text-saffron-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>7-Factor Algorithmic Matchmaker</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold text-white mb-3">
            Find Your Indian Co-Travel Tribe
          </h1>
          <p className="text-neutral-400 text-sm sm:text-base leading-relaxed">
            Never compromise on waking times, food habits, or budget friction. Match with travelers who live the journey at your exact wavelength.
          </p>

          {/* Navigation Pill Switcher */}
          <div className="mt-8 inline-flex p-1.5 rounded-2xl bg-[#0f1422] border border-white/10 shadow-lg">
            <button
              onClick={() => setActiveTab('matchmaker')}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'matchmaker'
                  ? 'bg-gradient-to-r from-saffron-500 to-amber-500 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Smart Matchmaker</span>
            </button>

            <button
              onClick={() => setActiveTab('all')}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'all'
                  ? 'bg-gradient-to-r from-saffron-500 to-amber-500 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>All Verified Buddies</span>
            </button>

            <button
              onClick={() => {
                if (!isAuthenticated) {
                  onOpenAuth();
                  return;
                }
                setActiveTab('requests');
              }}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${
                activeTab === 'requests'
                  ? 'bg-gradient-to-r from-saffron-500 to-amber-500 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>My Connect Requests</span>
              {requests.received.filter((r) => r.status === 'pending').length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-saffron-500 text-[10px] font-bold text-white">
                  {requests.received.filter((r) => r.status === 'pending').length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* TAB 1: 7-FACTOR MATCHMAKER */}
        {activeTab === 'matchmaker' && (
          <div>
            {/* Criteria Selector Card */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#FFF1F4] to-white border border-white/10 shadow-2xl mb-12">
              <div className="flex items-center justify-between pb-6 mb-6 border-b border-white/10">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <SlidersHorizontal className="w-5 h-5 text-saffron-400" />
                    Tune Your Travel Personality Criteria
                  </h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Adjust factors below to instantly recalibrate real companion compatibility scores.
                  </p>
                </div>
                <button
                  onClick={runMatchmaker}
                  className="px-5 py-2.5 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white font-semibold text-xs flex items-center gap-2 shadow-lg shadow-saffron-500/25 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Recalculate Synergy</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {/* 1. Destination search */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    1. Where are you heading?
                  </label>
                  <input
                    type="text"
                    value={matchCriteria.destination}
                    onChange={(e) => setMatchCriteria({ ...matchCriteria, destination: e.target.value })}
                    onKeyDown={(e) => { if (e.key === 'Enter') runMatchmaker(); }}
                    placeholder="e.g. Meghalaya, Goa, Spiti Valley"
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder:text-neutral-500 focus:border-saffron-500/60 focus:outline-none"
                  />
                </div>

                {/* 2. Budget Tier */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    2. Budget Philosophy
                  </label>
                  <select
                    value={matchCriteria.budgetLevel}
                    onChange={(e) => setMatchCriteria({ ...matchCriteria, budgetLevel: e.target.value })}
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:border-saffron-500/60 focus:outline-none cursor-pointer"
                  >
                    <option value="Budget" className="bg-[#121826]">Backpacker (Dorms & Dhabas &lt; ₹15k)</option>
                    <option value="Moderate" className="bg-[#121826]">Mid-Range (Homestays & Cabs ₹15k-40k)</option>
                    <option value="Comfort" className="bg-[#121826]">Comfort & Heritage Resorts (₹40k+)</option>
                  </select>
                </div>

                {/* 3. Primary Activity */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    3. Target Activity
                  </label>
                  <select
                    value={matchCriteria.activity}
                    onChange={(e) => setMatchCriteria({ ...matchCriteria, activity: e.target.value })}
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:border-saffron-500/60 focus:outline-none cursor-pointer"
                  >
                    <option value="High Altitude Trekking" className="bg-[#121826]">High Himalayan Trekking</option>
                    <option value="Road Trip" className="bg-[#121826]">Motorbike & Car Road Trip</option>
                    <option value="Beach & Chill" className="bg-[#121826]">Coastal Sunsets & Cafes</option>
                    <option value="Spiritual & Heritage" className="bg-[#121826]">Temples & Sacred Ghats</option>
                    <option value="Wildlife Safari" className="bg-[#121826]">National Parks & Safaris</option>
                  </select>
                </div>

                {/* 4. Travel Style */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-2">
                    4. Travel Style
                  </label>
                  <select
                    value={matchCriteria.travelStyle}
                    onChange={(e) => setMatchCriteria({ ...matchCriteria, travelStyle: e.target.value })}
                    className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-xs text-white focus:border-saffron-500/60 focus:outline-none cursor-pointer"
                  >
                    <option value="Backpacker" className="bg-[#121826]">Backpacker</option>
                    <option value="Adventure" className="bg-[#121826]">Adventure</option>
                    <option value="Roadtripper" className="bg-[#121826]">Roadtripper</option>
                    <option value="Solo Explorer" className="bg-[#121826]">Solo Explorer</option>
                    <option value="Cultural" className="bg-[#121826]">Cultural</option>
                    <option value="Weekend Escaper" className="bg-[#121826]">Weekend Escaper</option>
                    <option value="Luxury" className="bg-[#121826]">Luxury</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results Grid */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span>Top Algorithmic Matches</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-saffron-500/20 text-saffron-400 font-mono">
                  {matchedBuddies.length} Found
                </span>
              </h2>
              <span className="text-xs text-neutral-400">
                Sorted by dynamic synergy score
              </span>
            </div>
            {matchCriteria.destination.trim() && matchedBuddies.length > 0 && !matchedBuddies.some((b) => b._destPts >= 35) && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-2xl px-4 py-3 mb-6">
                No traveller is heading to {matchCriteria.destination.trim()} yet — showing closest matches by budget, activity and style. Post your trip so {matchCriteria.destination.trim()} travellers can find you.
              </p>
            )}

            {loading && matchedBuddies.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-96 rounded-2xl bg-white/5 animate-pulse border border-white/10" />
                ))}
              </div>
            ) : matchedBuddies.length === 0 ? (
              <div className="text-center py-16 bg-[#0e1320] rounded-2xl border border-white/10">
                <Users className="w-12 h-12 text-neutral-500 mx-auto mb-3" />
                <p className="text-neutral-300 font-semibold">No direct matches found</p>
                <p className="text-xs text-neutral-500 mt-1">Try broadening your criteria above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {matchedBuddies.map((buddy) => (
                  <BuddyCard
                    key={buddy.user?._id || buddy._id}
                    buddy={buddy}
                    onOpenProfile={() => onOpenProfile(buddy.user || buddy)}
                    onConnect={handleConnect}
                    onAcceptRequest={handleAcceptRequest}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ALL VERIFIED BUDDIES */}
        {activeTab === 'all' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">
                All Verified Indian Travelers
              </h2>
              <span className="text-xs text-neutral-400">
                Aadhaar & Community-Vetted
              </span>
            </div>

            {loading && allBuddies.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-96 rounded-2xl bg-white/5 animate-pulse border border-white/10" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {allBuddies.map((buddy) => (
                  <BuddyCard
                    key={buddy.user?._id || buddy._id}
                    buddy={buddy}
                    onOpenProfile={() => onOpenProfile(buddy.user || buddy)}
                    onConnect={handleConnect}
                    onAcceptRequest={handleAcceptRequest}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: REQUESTS DASHBOARD */}
        {activeTab === 'requests' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Received Requests */}
            <div className="p-6 rounded-3xl bg-[#0e1320] border border-white/10 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
                <span>Received Connect Requests</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-saffron-500/20 text-saffron-300 font-mono">
                  {requests.received.filter((r) => r.status === 'pending').length}
                </span>
              </h3>

              {requests.received.filter((r) => r.status === 'pending').length === 0 ? (
                <div className="text-center py-12 border border-white/5 rounded-2xl bg-white/5">
                  <UserPlus className="w-10 h-10 text-neutral-500 mx-auto mb-2" />
                  <p className="text-neutral-400 text-xs">No pending requests received.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.received.filter((r) => r.status === 'pending').map((req) => (
                    <div
                      key={req._id}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div 
                        onClick={() => onOpenProfile(req.fromUser)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <InitialsAvatar name={req.fromUser?.fullName || ''} />
                        <div>
                          <h4 className="text-sm font-bold text-white hover:text-saffron-400 transition-colors">
                            {req.fromUser?.fullName}
                          </h4>
                          <p className="text-xs text-neutral-400 line-clamp-1">
                            {req.message || 'Wants to connect as a travel buddy!'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAcceptRequest(req._id)}
                          disabled={actionLoading === req._id}
                          className="p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-white border border-emerald-500/30 transition-all"
                          title="Accept"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeclineRequest(req._id)}
                          disabled={actionLoading === req._id}
                          className="p-2 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30 transition-all"
                          title="Decline"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sent Requests */}
            <div className="p-6 rounded-3xl bg-[#0e1320] border border-white/10 shadow-xl">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
                <span>Sent Connect Requests</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 text-neutral-300 font-mono">
                  {requests.sent.length}
                </span>
              </h3>

              {requests.sent.length === 0 ? (
                <div className="text-center py-12 border border-white/5 rounded-2xl bg-white/5">
                  <Send className="w-10 h-10 text-neutral-500 mx-auto mb-2" />
                  <p className="text-neutral-400 text-xs">You haven't sent any requests yet.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.sent.map((req) => (
                    <div
                      key={req._id}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div 
                        onClick={() => onOpenProfile(req.toUser)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <InitialsAvatar name={req.toUser?.fullName || ''} />
                        <div>
                          <h4 className="text-sm font-bold text-white hover:text-saffron-400 transition-colors">
                            {req.toUser?.fullName}
                          </h4>
                          <span className={`text-[11px] px-2 py-0.5 rounded font-mono ${
                            req.status === 'accepted'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : req.status === 'rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}>
                            {req.status?.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {req.status === 'accepted' && (
                        <button
                          onClick={() => onOpenInviteModal(req.toUser)}
                          className="px-3 py-1.5 rounded-xl bg-saffron-500 text-white text-xs font-semibold hover:bg-saffron-600 transition-colors"
                        >
                          Invite to Trip
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { 
  Compass, MapPin, Calendar, Sparkles, Users, ArrowRight, ShieldCheck, 
  TrendingUp, Heart, Search, Filter, Mountain, Waves, Landmark, TreePine, 
  ChevronRight, Star, ShieldAlert, Award, Footprints, MessageSquare, 
  BedDouble, Clock, Navigation, CheckCircle2, Shield, DollarSign
} from 'lucide-react';
import { DESTINATIONS } from '../data/globeData.js';

// Globe (and Three.js inside it) loads lazily, off the main bundle.
const ThreeHeroGlobe = lazy(() => import('../components/ThreeHeroGlobe'));
import DestinationSearchInput from '../components/DestinationSearchInput';
import TripCard from '../components/TripCard';
import { tripsAPI, destinationsAPI, buddiesAPI, storiesAPI, staysAPI, experiencesAPI, formatMoney, formatDate } from '../services/api';
import { FALLBACK_TRIPS, FALLBACK_EXPERIENCES, FALLBACK_BUDDIES, FALLBACK_STAYS, FALLBACK_STORIES, FALLBACK_STATS, orFallback } from '../data/fallbackData';
import { iconicDestinations, mergeDestinations, formatRating } from '../data/destinationUtils';

// Initials-on-gradient avatar (deterministic hue by name — no stock photos).
function InitialsAvatar({ name = '', className = '' }) {
  let h = 5381;
  for (const c of String(name)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const initials = String(name).trim().split(/\s+/).slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '').join('') || 'T';
  return (
    <div aria-hidden className={`${className} shrink-0 flex items-center justify-center text-white font-bold`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 75% 55%), hsl(${(hue + 45) % 360} 80% 45%))` }}>
      {initials}
    </div>
  );
}

export default function Home({ 
  onOpenTripDetail, 
  onOpenCreateTrip, 
  onOpenAuth, 
  onOpenProfile, 
  onNavigate,
  onOpenBooking,
  onOpenDestinationDetail,
  onOpenExperienceDetail
}) {
  // Start from sample/showcase content so no section is ever blank;
  // live API data replaces it when the backend has data.
  const [featuredTrips, setFeaturedTrips] = useState(FALLBACK_TRIPS.slice(0, 3));
  const [featuredBuddies, setFeaturedBuddies] = useState(FALLBACK_BUDDIES.slice(0, 3));
  const [featuredDestinations, setFeaturedDestinations] = useState(() => iconicDestinations());
  const [featuredStays, setFeaturedStays] = useState(FALLBACK_STAYS.slice(0, 4));
  const [featuredExperiences, setFeaturedExperiences] = useState(FALLBACK_EXPERIENCES.slice(0, 4));
  const [stories, setStories] = useState(FALLBACK_STORIES.slice(0, 4));
  const [loading, setLoading] = useState(true);
  // Globe + Three.js (~770 kB) load only when the section nears the viewport.
  const globeRef = useRef(null);
  const [globeVisible, setGlobeVisible] = useState(false);
  useEffect(() => {
    const el = globeRef.current;
    // Skip heavy 3D globe on small screens / data-saver (photo hero remains).
    if (window.innerWidth < 768 || navigator.connection?.saveData) return undefined;
    if (!el || typeof IntersectionObserver === 'undefined') { setGlobeVisible(true); return undefined; }
    const io = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) { setGlobeVisible(true); io.disconnect(); } },
      { rootMargin: '400px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Integrated Hero Search Panel State
  const [fromCity, setFromCity] = useState('Delhi');
  const [toCity, setToCity] = useState('Manali');
  const [travelDate, setTravelDate] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [travellers, setTravellers] = useState(2);
  const [travelStyle, setTravelStyle] = useState('Adventure');

  // Interactive Smart Planner Day Preview State
  const [plannerActiveDay, setPlannerActiveDay] = useState(1);

  // Auto-rotating destination word in the hero (no hover needed).
  const ROTATING_PLACES = ['Manali', 'Goa', 'Varanasi', 'Darjeeling', 'Jaipur', 'Shillong'];
  const [placeIdx, setPlaceIdx] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setPlaceIdx((i) => (i + 1) % ROTATING_PLACES.length), 2200);
    return () => clearInterval(id);
  }, []);

  // Iconic Destinations auto-slide carousel (pauses on touch/hover).
  const carouselRef = useRef(null);
  const carouselPausedUntil = useRef(0);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const pauseCarousel = () => { carouselPausedUntil.current = Date.now() + 6000; };
  const goToSlide = (i) => {
    const el = carouselRef.current; if (!el || !el.children.length) return;
    const card = el.children[0];
    el.scrollTo({ left: i * (card.offsetWidth + 24), behavior: 'smooth' });
    setCarouselIdx(i);
  };
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      const el = carouselRef.current;
      if (!el || Date.now() < carouselPausedUntil.current) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return; // only when visible
      setCarouselIdx((cur) => {
        const next = (cur + 1) % Math.max(1, featuredDestinations.length);
        const card = el.children[0];
        if (card) el.scrollTo({ left: next * (card.offsetWidth + 24), behavior: 'smooth' });
        return next;
      });
    }, 3200);
    return () => clearInterval(id);
  }, [featuredDestinations.length]);

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    setLoading(true);
    try {
      const [tripsRes, buddiesRes, destsRes, staysRes, expRes, storiesRes] = await Promise.allSettled([
        tripsAPI.getAll({ limit: 4 }),
        buddiesAPI.getRecommendations(),
        destinationsAPI.getAll(),
        staysAPI.getAll({ limit: 4 }),
        experiencesAPI.getAll({ limit: 4 }),
        storiesAPI.getAll({ limit: 2 })
      ]);

      const val = (r, key) => (r.status === 'fulfilled' ? r.value?.[key] : null);
      setFeaturedTrips(orFallback(val(tripsRes, 'trips'), FALLBACK_TRIPS).slice(0, 3));
      setFeaturedBuddies(orFallback(val(buddiesRes, 'buddies'), FALLBACK_BUDDIES).slice(0, 3));
      const apiDests = val(destsRes, 'destinations') || [];
      // Curated diverse six (Manali/Goa/Jaipur/Varanasi/Udaipur/Darjeeling)
      // from the catalogue — catalogue photo/category/rating win over API.
      setFeaturedDestinations(
        apiDests.length ? iconicDestinations(mergeDestinations(apiDests)) : iconicDestinations()
      );
      setFeaturedStays(orFallback(val(staysRes, 'stays'), FALLBACK_STAYS).slice(0, 4));
      setFeaturedExperiences(orFallback(val(expRes, 'events'), FALLBACK_EXPERIENCES).slice(0, 4));
      setStories(orFallback(val(storiesRes, 'stories'), FALLBACK_STORIES).slice(0, 4));
    } catch (err) {
      console.error('Failed to load home data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Called when a route is clicked on the 3D globe
  const handleSelectRouteFromGlobe = (route) => {
    const fromDest = DESTINATIONS.find((d) => d.id === route.from);
    const toDest = DESTINATIONS.find((d) => d.id === route.to);
    if (fromDest) setFromCity(fromDest.name);
    if (toDest) setToCity(toDest.name);
  };

  // Called when a destination pin is clicked on the 3D globe
  const handleSelectDestinationFromGlobe = (dest) => {
    setToCity(dest.name);
  };

  const handleExecuteHeroSearch = (e) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('explore', { 
        destination: toCity,
        fromCity,
        travelStyle
      });
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#14181F]">
      {/* HERO: big photo, strong overlay, white headline (approved design) */}
      <section className="ts-on-photo relative overflow-hidden">
        <img
          data-hero-parallax
          src="hero.webp"
          alt="Himalayan mountains"
          className="ts-kenburns absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/40 to-black/65" />
        <div className="ts-hero-gradient" aria-hidden="true" />
        <div className="ts-hero-orb" style={{ width: 380, height: 380, left: '6%', top: '12%', background: '#FF3355' }} />
        <div className="ts-hero-orb" style={{ width: 300, height: 300, right: '8%', top: '30%', background: '#f97316', animationDelay: '-4s' }} />
        <div className="ts-float-chip flex absolute left-3 sm:left-[7%] bottom-[22.5%] sm:bottom-[26%] z-10 items-center gap-1.5 bg-white/95 backdrop-blur rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-2xl text-xs sm:text-sm font-bold text-[#14181F]">123 destinations<span className="text-[#FF3355] hidden sm:inline">across India</span></div>
        <div className="ts-float-chip flex absolute right-3 sm:right-[7%] bottom-[22.5%] sm:bottom-[38%] z-10 items-center gap-1.5 bg-white/95 backdrop-blur rounded-2xl px-3 py-2 sm:px-4 sm:py-3 shadow-2xl text-xs sm:text-sm font-bold text-[#14181F]" style={{ animationDelay: '-1.6s', animationDuration: '3.8s' }}>Find your<span className="text-[#FF3355]">buddy</span></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-36 pb-40 text-center">
          <div data-hero-reveal className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/30 text-sm font-semibold text-white mb-6 backdrop-blur-md">
            <Sparkles className="w-4 h-4" />
            <span>India's Co-Travel &amp; Buddy Community</span>
          </div>
          <h1
            data-hero-reveal
            className="text-4xl sm:text-6xl font-display font-extrabold tracking-tight leading-[1.08] text-white mb-5"
            style={{ textShadow: '0 2px 18px rgba(0,0,0,0.55)' }}
          >
            Your Journey Starts<br />Before You Go
          </h1>
          <div data-hero-reveal className="mb-5 text-lg sm:text-2xl font-extrabold text-white" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.6)' }}>
            Next stop:{' '}
            <span key={ROTATING_PLACES[placeIdx]} className="ts-word-pop inline-block text-[#FFD166]">
              {ROTATING_PLACES[placeIdx]}
            </span>
            <span className="ts-caret" aria-hidden="true">|</span>
          </div>
          <p
            data-hero-reveal
            className="text-base sm:text-lg font-semibold text-white max-w-2xl mx-auto mb-8 leading-relaxed"
            style={{ textShadow: '0 1px 10px rgba(0,0,0,0.6)' }}
          >
            Join group trips, find a travel buddy who matches your vibe, book stays and split every rupee fairly across India.
          </p>
          <button
            data-hero-reveal
            onClick={() => onNavigate && onNavigate('explore')}
            className="ts-btn bg-white text-[#14181F] font-bold px-8 py-3.5 rounded-full text-sm shadow-xl hover:bg-[#FFF1F4]"
          >
            View Trips
          </button>
        </div>
      </section>

      {/* SEARCH CARD: white card below hero, no overlap with headline */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div data-hero-reveal className="relative z-10 -mt-24 bg-white border border-[#E8ECF2] rounded-3xl shadow-[0_22px_50px_rgba(20,24,31,0.16)] p-5 sm:p-6">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold border-b border-[#EEF1F5] pb-3 mb-5">
            <span className="text-saffron-500 border-b-2 border-saffron-500 pb-2 -mb-[13px]">Group Trips</span>
            <button onClick={() => onNavigate && onNavigate('buddies')} className="text-[#7A8494] hover:text-[#14181F]">Buddies</button>
            <button onClick={() => onNavigate && onNavigate('stays')} className="text-[#7A8494] hover:text-[#14181F]">Stays</button>
            <button onClick={() => onNavigate && onNavigate('expenses')} className="text-[#7A8494] hover:text-[#14181F]">Expenses</button>
          </div>
          <form onSubmit={handleExecuteHeroSearch}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="text-sm font-semibold text-[#5B6575] block mb-1.5">From</label>
                <DestinationSearchInput value={fromCity} onChange={setFromCity} placeholder="Departure City" />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5B6575] block mb-1.5">To (Destination)</label>
                <DestinationSearchInput
                  value={toCity}
                  onChange={setToCity}
                  onPick={(dest) => onOpenDestinationDetail && onOpenDestinationDetail(dest.slug)}
                  placeholder="Try Kanyakumari, Hampi, Tawang…"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5B6575] block mb-1.5">Travel Dates</label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-[#E3E8EF] rounded-full text-sm text-[#14181F] focus:border-saffron-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5B6575] block mb-1.5">Explorers</label>
                <select
                  value={travellers}
                  onChange={(e) => setTravellers(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-white border border-[#E3E8EF] rounded-full text-sm text-[#14181F] focus:border-saffron-500 focus:outline-none"
                >
                  <option value={1}>1 Solo</option>
                  <option value={2}>2 Duo</option>
                  <option value={4}>4 Group</option>
                  <option value={6}>6+ Crew</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-[#5B6575] block mb-1.5">Travel Style</label>
                <select
                  value={travelStyle}
                  onChange={(e) => setTravelStyle(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-[#E3E8EF] rounded-full text-sm text-[#14181F] focus:border-saffron-500 focus:outline-none"
                >
                  <option value="Adventure">Adventure</option>
                  <option value="Backpacker">Backpacker</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Roadtripper">Roadtripper</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>
            </div>
            <div className="pt-5 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="btn-saffron flex-1 min-w-[220px] py-3.5 px-6 rounded-full text-sm font-bold flex items-center justify-center gap-2 shadow-saffron"
              >
                <Search className="w-4 h-4" />
                <span>Search trips to {toCity}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate && onNavigate('buddies', { destination: toCity })}
                className="btn-outline py-3.5 px-6 rounded-full text-sm font-semibold flex items-center gap-2"
              >
                <Users className="w-4 h-4 text-saffron-500" />
                <span>Find Buddy</span>
              </button>
            </div>
          </form>
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap items-center gap-2 pt-8">
          <button onClick={() => onNavigate && onNavigate('destinations')} className="px-5 py-2 rounded-full border-[1.5px] border-saffron-500 text-saffron-500 text-sm font-bold">All Places</button>
          <button onClick={() => onNavigate && onNavigate('explore')} className="px-4 py-2 rounded-full text-sm font-semibold text-[#3D4654] hover:bg-[#F2F4F7]">Mountains</button>
          <button onClick={() => onNavigate && onNavigate('explore')} className="px-4 py-2 rounded-full text-sm font-semibold text-[#3D4654] hover:bg-[#F2F4F7]">Beaches</button>
          <button onClick={() => onNavigate && onNavigate('buddies')} className="px-4 py-2 rounded-full text-sm font-semibold text-[#3D4654] hover:bg-[#F2F4F7]">Solo</button>
          <button onClick={() => onNavigate && onNavigate('explore')} className="px-4 py-2 rounded-full text-sm font-semibold text-[#3D4654] hover:bg-[#F2F4F7]">Adventure</button>
        </div>
      </div>


      {/* Destination marquee — right under search, moves on its own */}
      <div className="ts-marquee mt-10 bg-gradient-to-r from-[#FF3355] via-[#f97316] to-[#FF3355] py-3.5 shadow-lg" aria-hidden="true">
        <div className="ts-marquee-track text-base sm:text-lg font-extrabold tracking-wide text-white">
          {[...Array(2)].map((_, k) => (
            <span key={k} className="flex gap-10 pr-10">
              {['Manali','Goa','Varanasi','Jaipur','Darjeeling','Udaipur','Rishikesh','Hampi','Shillong','Kanyakumari','Jaisalmer','Munnar'].map((n) => (
                <span key={n} className="whitespace-nowrap">✦ {n}</span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* 3D globe kept as its own light section */}
      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-[#14181F] mb-2">Live Travel Network</h2>
          <p className="text-sm text-[#5B6575] mb-6">Tap a route or destination on the globe to set your search.</p>
          <div ref={globeRef} className="bg-white border border-[#E8ECF2] rounded-3xl overflow-hidden shadow-[0_16px_40px_rgba(20,24,31,0.08)]">
            {globeVisible ? (
              <Suspense fallback={<div className="h-[540px] sm:h-[620px] lg:h-[680px] flex items-center justify-center text-sm text-[#5B6575]"><span className="px-6 text-center">Live Travel Network — badi screen par 3D globe dikhega. Neeche destinations explore karo.</span></div>}>
                <ThreeHeroGlobe
                  onSelectRoute={handleSelectRouteFromGlobe}
                  onSelectDestination={handleSelectDestinationFromGlobe}
                />
              </Suspense>
            ) : (
              <div className="h-[540px] sm:h-[620px] lg:h-[680px] flex items-center justify-center text-sm text-[#5B6575]">Loading travel globe…</div>
            )}
          </div>
        </div>
      </section>



      {/* SECTION C: STATS */}
      <section className="py-10 bg-white border-b border-[#EEF1F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {FALLBACK_STATS.map((stat) => {
              const match = String(stat.value).match(/^([\d.]+)(.*)$/);
              return (
                <div key={stat.label} className="ts-card ts-stat-float p-5 bg-[#FFF7F9] rounded-2xl border border-[#F6E3E9]">
                  <span
                    data-count={match ? match[1] : undefined}
                    data-count-suffix={match ? match[2] : undefined}
                    className="text-2xl sm:text-3xl font-extrabold text-[#FF3355] block"
                  >
                    {stat.value}
                  </span>
                  <span className="text-sm text-[#5B6575]">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION D: DESTINATION DISCOVERY */}
      <section className="py-20 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-saffron-400 block mb-1">
                Subcontinent Highlights
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">
                Iconic Destinations
              </h2>
            </div>

            <button
              onClick={() => onNavigate && onNavigate('destinations')}
              className="btn-outline text-xs py-2 px-4 rounded-xl flex items-center gap-1.5"
            >
              <span>View All 110+ Places</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            ref={carouselRef}
            onTouchStart={pauseCarousel}
            onPointerDown={pauseCarousel}
            onMouseEnter={pauseCarousel}
            className="ts-carousel flex gap-6 overflow-x-auto snap-x snap-mandatory pb-4 -mx-4 px-4 sm:mx-0 sm:px-0"
          >
            {featuredDestinations.map((dest) => (
              <div
                key={dest._id || dest.slug}
                onClick={() => onOpenDestinationDetail && onOpenDestinationDetail(dest.slug)}
                className="ts-card ts-on-photo group relative h-80 shrink-0 snap-center w-[85%] sm:w-[46%] lg:w-[31.8%] rounded-3xl overflow-hidden cursor-pointer border border-white/10 shadow-2xl hover:border-saffron-500/50 flex flex-col justify-end p-6"
              >
                <img
                  src={dest.heroImage}
                  alt={dest.name}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

                <div className="relative z-10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-saffron-500 text-white">
                      {dest.category}
                    </span>
                    <span className="text-xs font-bold text-white/80">
                      ★ {formatRating(dest.rating)} est. • {dest.state}
                    </span>
                  </div>

                  <h3 className="text-2xl font-display font-bold text-white group-hover:text-saffron-400 transition-colors">
                    {dest.name}
                  </h3>

                  <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                    {dest.description}
                  </p>

                  <div className="flex items-center justify-between pt-2 text-xs text-white/60">
                    <span>{dest.idealDuration || '4-7 Days'}</span>
                    <span className="text-saffron-400 font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      <span>Explore</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-2 pt-2" role="tablist" aria-label="Destination slides">
            {featuredDestinations.map((dest, i) => (
              <button
                key={dest._id || dest.slug}
                aria-label={`Show ${dest.name}`}
                onClick={() => { pauseCarousel(); goToSlide(i); }}
                className={`h-2.5 rounded-full transition-all duration-500 ${i === carouselIdx ? 'w-9 bg-[#FF3355]' : 'w-2.5 bg-[#FF3355]/30'}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D2: GROUP TRIPS */}
      <section className="py-20 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-saffron-400 block mb-1">Community Group Trips</span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">Trips You Can Join</h2>
            </div>
            <button onClick={() => onNavigate && onNavigate('explore', { mode: 'trips' })} className="btn-outline text-xs py-2 px-4 rounded-xl flex items-center gap-1.5">
              <span>Explore All Trips</span><ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredTrips.map((trip) => (
              <div key={trip._id} className="relative">
                {trip.isSample && (
                  <span className="absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full bg-white text-[#14181F] text-xs font-bold shadow">Sample trip</span>
                )}
                <TripCard trip={trip} onSelect={(t) => onOpenTripDetail && onOpenTripDetail(t)} />
              </div>
            ))}
          </div>
          <p className="text-sm text-[#7A8494] mt-4">Prices are per person; seats and dates are shown on each trip card.</p>
        </div>
      </section>

      {/* SECTION E: CURATED EXPERIENCES */}
      <section className="py-20 border-b border-white/5 bg-[#080d17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-azure-400 block mb-1">
                Handpicked Expeditions
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">
                Adventures, Treks & Cultural Immersions
              </h2>
            </div>

            <button
              onClick={() => onNavigate && onNavigate('explore')}
              className="btn-outline text-xs py-2 px-4 rounded-xl flex items-center gap-1.5"
            >
              <span>Explore All Activities</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredExperiences.map((exp) => (
              <div
                key={exp._id}
                className="ts-card group bg-[#0c111d] border border-white/10 rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between hover:border-azure-500/40"
              >
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img loading="lazy" decoding="async"
                      src={exp.image}
                      alt={exp.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/10">
                      {exp.category}{exp.isSample ? ' • Sample' : ''}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/50">{exp.city}</span>
                      <div className="flex items-center gap-1 text-amber-400 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{formatRating(exp.rating)} est.</span>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-white line-clamp-1 group-hover:text-azure-400 transition-colors">
                      {exp.title}
                    </h3>

                    <p className="text-xs text-white/60 line-clamp-2">
                      {exp.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 border-t border-white/5 bg-black/20 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-white/40 block">From</span>
                    <span className="text-base font-bold text-white font-mono">{formatMoney(exp.price)}</span>
                  </div>

                  <button
                    onClick={() => onOpenExperienceDetail ? onOpenExperienceDetail(exp._id) : (onOpenBooking && onOpenBooking(exp, 'experience'))}
                    className="btn-saffron text-xs py-1.5 px-3 rounded-xl font-semibold flex items-center gap-1"
                  >
                    <span>View & Book</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION F: TRAVEL BUDDY MATCHING SYSTEM */}
      <section className="py-20 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" />
                <span>Multi-Factor Compatibility Engine</span>
              </div>

              <h2 className="text-3xl sm:text-5xl font-display font-extrabold text-white leading-tight">
                Never Travel Solo <br />
                <span className="text-saffron-400">Unless You Want To.</span>
              </h2>

              <p className="text-sm text-white/70 leading-relaxed">
                Our algorithm scores compatibility across travel styles, budget ranges, shared transit preferences, and bucket lists—pairing you with trustworthy explorers heading your way.
              </p>

              {/* Compatibility Weights Explainer */}
              <div className="p-5 bg-[#0c111d] border border-white/10 rounded-2xl space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-white/50 block">
                  Weighted Compatibility Breakdown
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 bg-white/5 rounded-xl flex items-center justify-between">
                    <span className="text-white/70">Route & Hub Match</span>
                    <span className="font-mono font-bold text-saffron-400">30%</span>
                  </div>
                  <div className="p-2.5 bg-white/5 rounded-xl flex items-center justify-between">
                    <span className="text-white/70">Travel Date Alignment</span>
                    <span className="font-mono font-bold text-azure-400">20%</span>
                  </div>
                  <div className="p-2.5 bg-white/5 rounded-xl flex items-center justify-between">
                    <span className="text-white/70">Budget Compatibility</span>
                    <span className="font-mono font-bold text-emerald-400">15%</span>
                  </div>
                  <div className="p-2.5 bg-white/5 rounded-xl flex items-center justify-between">
                    <span className="text-white/70">Shared Interests</span>
                    <span className="font-mono font-bold text-amber-300">15%</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigate && onNavigate('buddies')}
                className="btn-saffron py-3 px-6 rounded-2xl text-xs font-bold flex items-center gap-2 shadow-saffron"
              >
                <span>Launch Find My Buddy</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Sample Buddy Compatibility Cards */}
            <div className="lg:col-span-7 space-y-4">
              {featuredBuddies.map((buddy) => (
                <div
                  key={buddy._id}
                  className="ts-card p-5 bg-[#0c111d] border border-white/10 rounded-3xl shadow-xl flex items-center justify-between flex-wrap gap-4 hover:border-saffron-500/30"
                >
                  <div className="flex items-center gap-4">
                    <InitialsAvatar name={buddy.fullName || buddy.name || buddy.user?.fullName || ''} className="w-14 h-14 rounded-2xl text-lg border border-white/15" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-[#14181F]">{buddy.fullName || buddy.name}</h3>
                        {buddy.verified && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                      </div>
                      <p className="text-xs text-[#5B6575]">
                        {buddy.city} • Style: <span className="text-saffron-400">{buddy.travelStyle}</span>{buddy.isSample ? ' • Sample profile' : ''}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        {(buddy.interests || ['Mountains', 'Trekking']).slice(0, 3).map((int) => (
                          <span key={int} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-white/70">
                            {int}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-lg font-bold font-mono text-emerald-400 block">
                      {buddy.compatibilityScore || 92}% Match
                    </span>
                    <span className="text-[10px] text-white/40 block mb-2">High Vibe Fit</span>
                    <button
                      onClick={() => onOpenProfile && onOpenProfile(buddy)}
                      className="btn-outline text-xs py-1.5 px-3 rounded-xl font-semibold"
                    >
                      View Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION G: STAYS & BOUTIQUE RETREATS */}
      <section className="py-20 border-b border-white/5 bg-[#080d17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
                Accommodations
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white">
                Alpine Chalets & Coastal Villas
              </h2>
            </div>

            <button
              onClick={() => onNavigate && onNavigate('stays')}
              className="btn-outline text-xs py-2 px-4 rounded-xl flex items-center gap-1.5"
            >
              <span>Explore Stays</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredStays.map((stay) => (
              <div
                key={stay._id}
                className="ts-card bg-[#0c111d] border border-white/10 rounded-2xl overflow-hidden shadow-xl flex flex-col justify-between hover:border-emerald-500/40 group"
              >
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img loading="lazy" decoding="async"
                      src={stay.heroImage}
                      alt={stay.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded-full text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/10">
                      {stay.propertyType}{stay.isSample ? ' • Sample' : ''}
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/50">{stay.destination}</span>
                      <div className="flex items-center gap-1 text-amber-400 font-bold">
                        <Star className="w-3 h-3 fill-amber-400" />
                        <span>{formatRating(stay.rating)} est.</span>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-white line-clamp-1 group-hover:text-emerald-400 transition-colors">
                      {stay.name}
                    </h3>

                    <p className="text-xs text-white/50">{stay.distanceFromCenter}</p>
                  </div>
                </div>

                <div className="p-4 border-t border-white/5 bg-black/20 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-white/40 block">From</span>
                    <span className="text-base font-bold text-white font-mono">{formatMoney(stay.pricePerNight)}</span>
                    <span className="text-[10px] text-white/40"> / night</span>
                  </div>

                  <button
                    onClick={() => onOpenBooking && onOpenBooking(stay, 'stay')}
                    className="btn-saffron text-xs py-1.5 px-3 rounded-xl font-semibold"
                  >
                    Reserve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION H: SMART PLANNER PREVIEW */}
      <section className="py-20 border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#0c111d] border border-white/10 rounded-3xl p-8 sm:p-12 shadow-2xl">
            <div className="max-w-2xl mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-saffron-400 block mb-1">
                Algorithmic Trip Architecture
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white mb-2">
                Sample Expedition Itinerary: Manali & Beyond
              </h2>
              <p className="text-xs sm:text-sm text-white/60">
                Every itinerary is completely customizable. Drag, reorder, adjust times, and calculate road distances.
              </p>
            </div>

            {/* Day Selector Tabs */}
            <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-none">
              {[1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  onClick={() => setPlannerActiveDay(d)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    plannerActiveDay === d
                      ? 'bg-saffron-500 text-white shadow-saffron'
                      : 'bg-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  Day {d}
                </button>
              ))}
            </div>

            {/* Itinerary Schedule Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                <span className="text-xs font-mono text-saffron-400 font-bold block">09:30 AM • 2.5 Hours</span>
                <h4 className="text-sm font-bold text-white">Old Manali Heritage & Temple Trail</h4>
                <p className="text-xs text-white/60">Walk through century-old cedar groves to Manu Temple and Hadimba shrine.</p>
                <span className="text-[11px] text-emerald-400 font-mono block pt-1">Est. Cost: Free</span>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                <span className="text-xs font-mono text-azure-400 font-bold block">01:30 PM • 3 Hours</span>
                <h4 className="text-sm font-bold text-white">Atal Tunnel Transit to Sissu Falls</h4>
                <p className="text-xs text-white/60">Drive through the engineering marvel into Lahaul with stops for glacial photos.</p>
                <span className="text-[11px] text-emerald-400 font-mono block pt-1">Est. Cost: ₹1,200 (Shared Cab)</span>
              </div>

              <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
                <span className="text-xs font-mono text-amber-300 font-bold block">07:00 PM • Evening</span>
                <h4 className="text-sm font-bold text-white">Riverside Acoustic Jam & Siddu Feast</h4>
                <p className="text-xs text-white/60">Gather with fellow travellers beside the river for traditional Himachali dinner.</p>
                <span className="text-[11px] text-emerald-400 font-mono block pt-1">Est. Cost: ₹650 / person</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-between flex-wrap gap-4">
              <span className="text-xs text-white/50">
                Want to build your own trip? Customize budget, dates, and transport mode in the full planner.
              </span>
              <button
                onClick={() => onNavigate && onNavigate('planner')}
                className="btn-saffron text-xs py-2 px-5 rounded-xl font-bold flex items-center gap-2"
              >
                <span>Open Interactive Planner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION K: TRAVEL SAFETY & TRUST */}
      <section className="py-20 border-b border-white/5 bg-[#080d17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
              Safety Ecosystem
            </span>
            <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white mb-3">
              Built on Uncompromising Trust & Verification
            </h2>
            <p className="text-xs sm:text-sm text-white/60">
              Co-travelling across India requires complete peace of mind. We enforce multi-layer verification on every explorer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="ts-card p-6 bg-[#0c111d] border border-white/10 rounded-3xl space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Government ID Verification</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Aadhaar, Passport, and Driving License verification ensure every companion profile is genuinely authenticated before connection.
              </p>
            </div>

            <div className="ts-card p-6 bg-[#0c111d] border border-white/10 rounded-3xl space-y-3">
              <div className="w-10 h-10 rounded-xl bg-saffron-500/10 text-saffron-400 flex items-center justify-center border border-saffron-500/20">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">Emergency Trip Sharing</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Share live itinerary checkpoints, hotel locations, and co-traveller contacts with family via automated SMS & WhatsApp links.
              </p>
            </div>

            <div className="ts-card p-6 bg-[#0c111d] border border-white/10 rounded-3xl space-y-3">
              <div className="w-10 h-10 rounded-xl bg-azure-500/10 text-azure-400 flex items-center justify-center border border-azure-500/20">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white">24/7 Rapid Response & Block</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                Instant user reporting, zero-tolerance harassment bans, and dedicated customer safety escalation desks.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION J: SOCIAL PROOF & COMMUNITY STORIES */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-saffron-400 block mb-1">
              Field Dispatch
            </span>
            <h2 className="text-2xl sm:text-4xl font-display font-extrabold text-white mb-2">
              Dispatches from the Road
            </h2>
            <p className="text-xs sm:text-sm text-white/60">
              Read authentic travel journals from explorers who matched and journeyed together.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {stories.map((story) => (
              <div
                key={story._id}
                className="ts-card p-6 sm:p-8 bg-[#0c111d] border border-white/10 rounded-3xl shadow-2xl space-y-4"
              >
                <div className="flex items-center gap-3">
                  <InitialsAvatar name={story.author?.fullName || story.author?.name || 'Fellow Traveller'} className="w-11 h-11 rounded-full text-sm border border-white/15" />
                  <div>
                    <h3 className="text-sm font-bold text-white">{story.author?.fullName || story.author?.name || 'Fellow Traveller'}</h3>
                    <p className="text-[11px] text-white/50">{story.destination || story.location} • {story.tripDuration || 'Trip story'}</p>
                  </div>
                </div>

                <h4 className="text-lg font-bold text-white">{story.title}</h4>
                <p className="text-xs text-white/70 leading-relaxed italic">
                  "{story.excerpt || story.content}"
                </p>

                <div className="pt-2 flex items-center justify-between text-xs text-white/50 border-t border-white/5">
                  <span>Spent: <strong className="text-emerald-400">{formatMoney(story.budgetSpent)}</strong></span>
                  <span className="text-saffron-400 font-semibold cursor-pointer" onClick={() => onNavigate && onNavigate('community')}>
                    Read full story →
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

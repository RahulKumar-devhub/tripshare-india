import React, { useState, useEffect, useMemo } from 'react';
import {
  MapPin, Compass, Calendar, ArrowRight, Sparkles, X, Info, Star, ChevronRight
} from 'lucide-react';
import { destinationsAPI } from '../services/api';
import DestinationSearchInput from '../components/DestinationSearchInput';
import {
  ALL_DESTINATIONS, mergeDestinations, searchAllDestinations, formatBudgetRange, formatRating,
  DESTINATION_CATEGORIES, REGIONS
} from '../data/destinationUtils';

const PAGE_SIZE = 24;

export default function Destinations({ onNavigate, onOpenDestinationDetail }) {
  const [destinations, setDestinations] = useState(ALL_DESTINATIONS);
  const [search, setSearch] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeModalDest, setActiveModalDest] = useState(null);

  useEffect(() => {
    // Static all-India catalogue renders instantly; API data merges in.
    destinationsAPI.getAll()
      .then((res) => { if (res?.destinations?.length) setDestinations(mergeDestinations(res.destinations)); })
      .catch(() => { /* catalogue already shown */ });
  }, []);

  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [search, selectedRegion, selectedCategory]);

  const filteredDestinations = useMemo(() => {
    let list = destinations;
    if (search.trim()) {
      const hits = searchAllDestinations(search, 200);
      const hitSlugs = new Set(hits.map((d) => d.slug));
      const q = search.toLowerCase();
      list = list.filter((d) => hitSlugs.has(d.slug) ||
        [d.name, d.state, d.region, d.category, d.description].join(' ').toLowerCase().includes(q));
      // Keep search ranking order where possible
      list.sort((a, b) => hits.findIndex((h) => h.slug === a.slug) - hits.findIndex((h) => h.slug === b.slug));
    }
    if (selectedRegion !== 'All') list = list.filter((d) => d.region === selectedRegion);
    if (selectedCategory !== 'All') list = list.filter((d) => d.categories.includes(selectedCategory));
    return list;
  }, [destinations, search, selectedRegion, selectedCategory]);

  const openDetail = (dest) => {
    if (onOpenDestinationDetail) onOpenDestinationDetail(dest.slug);
    else setActiveModalDest(dest);
  };

  const chip = (active) =>
    `px-4 py-1.5 rounded-full text-sm font-semibold transition-all border ${
      active
        ? 'bg-[#FF3355] text-white border-[#FF3355] shadow-[0_8px_20px_rgba(255,51,85,0.25)]'
        : 'bg-white text-[#3D4654] border-[#E3E8EF] hover:border-[#FF3355] hover:text-[#FF3355]'
    }`;

  return (
    <div className="min-h-screen bg-white text-[#14181F] pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1F4] border border-[#FFD3DD] text-sm font-semibold text-[#FF3355] mb-3">
            <Compass className="w-4 h-4" />
            <span>{destinations.length} destinations • Kashmir to Kanyakumari</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-display font-extrabold mb-3">Explore All of India</h1>
          <p className="text-[#5B6575] text-sm sm:text-base">
            From the Rann of Kutch to Tawang, Hampi to Kanyakumari — search any famous
            place, filter by region or category, and find buddies heading there.
          </p>
        </div>

        {/* Search with autocomplete */}
        <div className="max-w-xl mx-auto mb-6">
          <DestinationSearchInput
            value={search}
            onChange={setSearch}
            onPick={(dest) => openDetail(dest)}
            placeholder="Search Kanyakumari, Rann of Kutch, Tawang, Hampi…"
            inputClassName="w-full pl-11 pr-10 py-3.5 bg-white border border-[#E3E8EF] rounded-full text-sm text-[#14181F] placeholder-[#9AA3B0] focus:border-[#FF3355] focus:outline-none shadow-[0_10px_30px_rgba(20,24,31,0.08)]"
          />
          {search && (
            <button onClick={() => setSearch('')} className="mt-2 text-sm font-semibold text-[#FF3355] flex items-center gap-1 mx-auto">
              <X className="w-4 h-4" /> Clear search
            </button>
          )}
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
          {['All', ...DESTINATION_CATEGORIES].map((cat) => (
            <button key={cat} onClick={() => setSelectedCategory(cat)} className={chip(selectedCategory === cat)}>
              {cat}
            </button>
          ))}
        </div>
        {/* Region filters */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
          {['All', ...REGIONS].map((region) => (
            <button key={region} onClick={() => setSelectedRegion(region)} className={chip(selectedRegion === region)}>
              {region === 'All' ? 'All Regions' : region}
            </button>
          ))}
        </div>

        <p className="text-sm text-[#5B6575] mb-5">
          Showing <strong className="text-[#14181F]">{Math.min(visibleCount, filteredDestinations.length)}</strong> of{' '}
          <strong className="text-[#14181F]">{filteredDestinations.length}</strong> places
          {selectedCategory !== 'All' && <> in <strong>{selectedCategory}</strong></>}
          {selectedRegion !== 'All' && <> • <strong>{selectedRegion} India</strong></>}
        </p>

        {filteredDestinations.length === 0 ? (
          <div className="text-center py-20 bg-[#FFF7F9] rounded-3xl border border-[#F6E3E9] p-8">
            <MapPin className="w-14 h-14 text-[#FF3355]/50 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No destinations match “{search}”</h3>
            <p className="text-[#5B6575] text-sm max-w-md mx-auto mb-6">
              Try Kanyakumari, Rann of Kutch, Tawang, Hampi, or clear the filters.
            </p>
            <button
              onClick={() => { setSearch(''); setSelectedRegion('All'); setSelectedCategory('All'); }}
              className="px-5 py-2.5 rounded-full bg-[#FF3355] text-white text-sm font-bold"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDestinations.slice(0, visibleCount).map((dest) => (
                <div
                  key={dest.slug}
                  className="group rounded-3xl bg-white border border-[#E8ECF2] overflow-hidden hover:border-[#FF3355]/60 hover:shadow-[0_18px_44px_rgba(20,24,31,0.12)] transition-all flex flex-col"
                >
                  <button onClick={() => openDetail(dest)} className="ts-on-photo relative h-52 overflow-hidden text-left">
                    <img src={dest.image} alt={dest.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold bg-black/55 backdrop-blur-md text-white">
                      {dest.state}
                    </span>
                    <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full text-xs font-bold bg-white text-[#14181F] flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#B77900] text-[#B77900]" /> {formatRating(dest.rating)} <span className="font-medium text-[#7A8494]">est.</span>
                    </span>
                    <span className="absolute bottom-3 left-4 right-4">
                      <span className="block text-2xl font-display font-bold text-white">{dest.name}</span>
                      <span className="block text-sm text-white/85">{dest.category} • {dest.region} India</span>
                    </span>
                  </button>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <p className="text-sm text-[#5B6575] line-clamp-2 leading-relaxed mb-3">{dest.description}</p>
                      {dest.topAttractions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {dest.topAttractions.slice(0, 3).map((att) => (
                            <span key={att} className="px-2.5 py-1 rounded-full bg-[#FFF1F4] text-xs font-medium text-[#3D4654] capitalize">{att}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="pt-3 border-t border-[#EEF1F5]">
                      <div className="flex items-center justify-between text-sm text-[#5B6575] mb-4">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-[#FF3355]" /> Best: {dest.bestSeason}
                        </span>
                        <span className="text-right"><span className="block text-[10px] font-semibold uppercase tracking-wide text-[#7A8494]">Est. budget</span><span className="font-bold text-[#14181F]">{formatBudgetRange(dest.averageBudgetPerDay)}</span></span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => openDetail(dest)} className="py-2.5 rounded-full border border-[#E3E8EF] text-sm font-bold hover:border-[#FF3355] hover:text-[#FF3355] flex items-center justify-center gap-1.5">
                          <Info className="w-4 h-4" /> Travel Guide
                        </button>
                        <button onClick={() => onNavigate && onNavigate('explore', { destination: dest.name })} className="py-2.5 rounded-full bg-[#FF3355] text-white text-sm font-bold hover:bg-[#E0244D] flex items-center justify-center gap-1">
                          Find Trips <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {visibleCount < filteredDestinations.length && (
              <div className="text-center mt-10">
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-8 py-3 rounded-full bg-[#FF3355] text-white font-bold text-sm shadow-[0_10px_26px_rgba(255,51,85,0.3)] hover:bg-[#E0244D]"
                >
                  Show more places ({filteredDestinations.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}

        {/* Guide modal (used only when no detail-page handler is wired) */}
        {activeModalDest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl">
              <button onClick={() => setActiveModalDest(null)} className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/60 text-white">
                <X className="w-5 h-5" />
              </button>
              <div className="ts-on-photo relative h-56">
                <img src={activeModalDest.image} alt={activeModalDest.name} loading="lazy" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
                <div className="absolute bottom-5 left-6 right-6">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#FF3355] text-white">{activeModalDest.state}</span>
                  <h2 className="text-3xl font-display font-extrabold text-white mt-2">{activeModalDest.name}</h2>
                </div>
              </div>
              <div className="p-6 space-y-4 max-h-[55vh] overflow-y-auto">
                <p className="text-sm text-[#3D4654] leading-relaxed">{activeModalDest.description}</p>
                <p className="text-sm text-[#5B6575] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#FF3355]" />
                  Best time: {activeModalDest.bestSeason} • Est. budget {formatBudgetRange(activeModalDest.averageBudgetPerDay)} • ★ {formatRating(activeModalDest.rating)} est.
                </p>
                <button
                  onClick={() => { const n = activeModalDest.name; setActiveModalDest(null); onNavigate && onNavigate('explore', { destination: n }); }}
                  className="px-6 py-2.5 rounded-full bg-[#FF3355] text-white font-bold text-sm flex items-center gap-2"
                >
                  View trips to {activeModalDest.name} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

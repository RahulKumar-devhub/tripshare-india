import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Star } from 'lucide-react';
import { searchAllDestinations } from '../data/destinationUtils';

// Text input with an all-India destination autocomplete dropdown.
// onPick(destination) fires when a suggestion is chosen; typing still
// flows through onChange so plain-text search keeps working.
export default function DestinationSearchInput({
  value,
  onChange,
  onPick,
  placeholder = 'Search any place in India…',
  className = '',
  inputClassName = 'w-full pl-10 pr-3 py-3 bg-white border border-[#E3E8EF] rounded-full text-sm text-[#14181F] placeholder-[#9AA3B0] focus:border-saffron-500 focus:outline-none',
}) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleChange = (e) => {
    const v = e.target.value;
    onChange && onChange(v);
    const found = v.trim().length >= 2 ? searchAllDestinations(v, 7) : [];
    setSuggestions(found);
    setOpen(found.length > 0);
  };

  const pick = (dest) => {
    setOpen(false);
    onChange && onChange(dest.name);
    onPick && onPick(dest);
  };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-saffron-500 pointer-events-none z-10" />
      <input
        type="text"
        value={value}
        onChange={handleChange}
        onFocus={() => suggestions.length && setOpen(true)}
        placeholder={placeholder}
        autoComplete="off"
        className={inputClassName}
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-2 z-40 bg-white border border-[#E8ECF2] rounded-2xl shadow-[0_18px_44px_rgba(20,24,31,0.18)] overflow-hidden max-h-80 overflow-y-auto">
          {suggestions.map((d) => (
            <li key={d.slug}>
              <button
                type="button"
                onMouseDown={(e) => { e.preventDefault(); pick(d); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[#FFF1F4] transition-colors"
              >
                <img src={d.image} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" loading="lazy" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[#14181F] truncate">{d.name}</span>
                  <span className="block text-xs text-[#7A8494] truncate">{d.state} • {d.category}</span>
                </span>
                <span className="flex items-center gap-1 text-xs font-bold text-[#B77900] flex-shrink-0">
                  <Star className="w-3.5 h-3.5 fill-[#B77900]" /> {Number(d.rating).toFixed(1)} est.
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

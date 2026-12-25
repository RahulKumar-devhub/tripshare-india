import { isStockPhoto } from './Avatar';
import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  Users,
  MapPin,
  BookOpen,
  PlusCircle,
  Bell,
  User,
  LogOut,
  Menu,
  X,
  Luggage,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  BedDouble,
  Navigation,
  DollarSign,
  Heart,
  MessageSquare,
  Shield
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials, isDemoMode, DEMO_MODE_EVENT } from '../services/api';

export default function Navbar({
  currentView = 'home',
  onNavigate,
  onOpenCreateTrip,
  onOpenNotifications,
  onOpenProfile,
  onOpenEditProfile,
  onOpenAuth
}) {
  const { user, logout, openAuth, unreadNotifsCount, unreadMessagesCount } = useAuth();
  const [demoMode, setDemoMode] = useState(isDemoMode());
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // "Demo mode" badge: shown while no backend is configured/reachable and
  // the app is rendering bundled sample data (see services/api.js).
  useEffect(() => {
    const onDemoChange = (e) => setDemoMode(Boolean(e.detail?.demoMode));
    window.addEventListener(DEMO_MODE_EVENT, onDemoChange);
    setDemoMode(isDemoMode());
    return () => window.removeEventListener(DEMO_MODE_EVENT, onDemoChange);
  }, []);

  const navItems = [
    { id: 'home', label: 'Home', icon: Compass },
    { id: 'explore', label: 'Explore', icon: MapPin },
    { id: 'stays', label: 'Stays', icon: BedDouble, badge: 'Hotels' },
    { id: 'buddies', label: 'Find Buddy', icon: Users, badge: 'Match' },
    { id: 'planner', label: 'Planner', icon: Navigation },
    { id: 'ai-planner', label: 'AI Planner', icon: Sparkles, badge: 'AI' },
    { id: 'expenses', label: 'Expenses', icon: DollarSign },
    { id: 'saved', label: 'Saved', icon: Heart },
    ...(user ? [
      { id: 'connections', label: 'Messages', icon: MessageSquare },
      { id: 'mytrips', label: 'My Trips', icon: Luggage }
    ] : []),
    ...(user?.role === 'admin' ? [
      { id: 'admin', label: 'Admin', icon: Shield, badge: 'Control' }
    ] : [])
  ];

  const handleNav = (viewId) => {
    if (onNavigate) onNavigate(viewId);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-[#E8ECF2] shadow-[0_2px_16px_rgba(20,24,31,0.06)]">
      <div className="max-w-[1440px] mx-auto px-2 sm:px-5 flex items-center justify-between gap-2 h-[72px]">
        {/* Brand Logo */}
        <button
          onClick={() => handleNav('home')}
          className="flex items-center gap-1.5 sm:gap-2.5 text-left focus:outline-none group shrink min-w-0"
        >
          {/* Logo mark: gradient rounded square, pin + dotted route
              (same artwork as public/logo.svg / favicon.svg) */}
          <svg viewBox="0 0 64 64" aria-hidden="true"
            className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 drop-shadow-[0_6px_16px_rgba(255,51,85,0.35)] group-hover:scale-105 transition-transform">
            <defs>
              <linearGradient id="ts-logo-grad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                <stop offset="0" stopColor="#FF3355" />
                <stop offset="1" stopColor="#FF7A45" />
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ts-logo-grad)" />
            <path d="M15 49 C 21 42, 27 44, 33 37" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeDasharray="0.1 7.5" opacity="0.95" />
            <circle cx="15" cy="49" r="3.6" fill="#FFFFFF" />
            <path d="M42 37 C 42 37, 30.5 25, 30.5 17.8 a 11.5 11.5 0 1 1 23 0 C 53.5 25, 42 37, 42 37 Z" fill="#FFFFFF" />
            <circle cx="42" cy="17.8" r="4.6" fill="#FF3355" />
          </svg>
          <div>
            <div className="font-display text-[16px] sm:text-[19px] font-extrabold text-[#14181F] leading-none tracking-tight whitespace-nowrap">
              TripShare
            </div>
            <div className="text-[9px] sm:text-[10px] text-[#FF3355] tracking-[0.42em] uppercase font-bold mt-1 whitespace-nowrap">
              India
            </div>
          </div>
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`px-2 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-saffron-500/15 text-saffron-400 border border-saffron-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="hidden 2xl:inline text-[9px] px-1.5 py-0.2 rounded-full bg-saffron-500 text-white font-bold">
                    {item.badge}
                  </span>
                )}
                {item.id === 'connections' && unreadMessagesCount > 0 && (
                  <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#FF3355] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {demoMode && (
            <span
              title="No backend connected — showing sample data. Set VITE_API_URL to go live."
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-bold uppercase tracking-wide whitespace-nowrap"
            >
              Demo mode
            </span>
          )}

          {/* Plan Trip CTA */}
          <button
            onClick={onOpenCreateTrip}
            className="hidden 2xl:flex bg-[#FF3355] text-white py-2 px-3 whitespace-nowrap rounded-xl text-xs font-bold items-center gap-1.5"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Create Trip</span>
          </button>

          {/* User Logged In State */}
          {user ? (
            <div className="flex items-center gap-3">
              {/* Notifications Bell */}
              <button
                onClick={onOpenNotifications}
                className="relative w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-white/70 hover:text-white transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifsCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-saffron-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
                    {unreadNotifsCount}
                  </span>
                )}
              </button>

              {/* User Avatar Chip Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 py-1 pl-1.5 pr-2.5 rounded-xl text-white transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-saffron-500 text-white flex items-center justify-center text-xs font-bold overflow-hidden">
                    {user.profileImage && !isStockPhoto(user.profileImage) ? (
                      <img loading="lazy" decoding="async" src={user.profileImage} alt={user.fullName} className="w-full h-full object-cover" />
                    ) : (
                      initials(user.fullName)
                    )}
                  </div>
                  <span className="text-xs font-semibold max-w-[100px] truncate hidden md:block">
                    {user.fullName.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3 h-3 text-white/40" />
                </button>

                {/* Dropdown Menu */}
                {dropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#E8ECF2] rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="p-3 border-b border-white/10 mb-1">
                      <div className="text-xs font-bold text-white truncate">{user.fullName}</div>
                      <div className="text-[10px] text-white/40 truncate">{user.email} • {user.city}</div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <button
                        onClick={() => { setDropdownOpen(false); onOpenProfile(user); }}
                        className="w-full flex items-center gap-2 p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/5 transition-colors text-left"
                      >
                        <User className="w-3.5 h-3.5 text-saffron-400" />
                        <span>Public Travel Profile</span>
                      </button>

                      <button
                        onClick={() => { setDropdownOpen(false); onOpenEditProfile(); }}
                        className="w-full flex items-center gap-2 p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/5 transition-colors text-left"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-azure-400" />
                        <span>Edit Preferences</span>
                      </button>

                      <button
                        onClick={() => { setDropdownOpen(false); handleNav('saved'); }}
                        className="w-full flex items-center gap-2 p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/5 transition-colors text-left"
                      >
                        <Heart className="w-3.5 h-3.5 text-rose-400" />
                        <span>Saved Wishlist</span>
                      </button>

                      {user.role === 'admin' && (
                        <button
                          onClick={() => { setDropdownOpen(false); handleNav('admin'); }}
                          className="w-full flex items-center gap-2 p-2 rounded-xl text-amber-300 hover:bg-amber-500/10 transition-colors text-left font-semibold"
                        >
                          <Shield className="w-3.5 h-3.5" />
                          <span>Admin Dashboard</span>
                        </button>
                      )}

                      <div className="border-t border-white/10 pt-1">
                        <button
                          onClick={() => { setDropdownOpen(false); logout(); }}
                          className="w-full flex items-center gap-2 p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors text-left font-semibold"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Guest Auth Buttons */
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => onOpenAuth ? onOpenAuth('login') : openAuth('login')}
                className="btn-outline !py-1.5 !px-2.5 sm:!py-[0.7rem] sm:!px-[1.4rem] rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap"
              >
                Log In
              </button>
              <button
                onClick={() => onOpenAuth ? onOpenAuth('signup') : openAuth('signup')}
                className="btn-saffron !py-1.5 !px-2.5 sm:!py-[0.7rem] sm:!px-[1.4rem] rounded-xl text-[11px] sm:text-xs font-bold shadow-saffron whitespace-nowrap"
              >
                Join Free
              </button>
            </div>
          )}

          {/* Mobile Hamburger Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden w-8 h-8 sm:w-9 sm:h-9 shrink-0 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-white border-b border-[#E8ECF2] p-4 space-y-1.5 animate-in fade-in slide-in-from-top-4 max-h-[80vh] overflow-y-auto">
          {demoMode && (
            <div className="px-3 py-2 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-bold">
              Demo mode — sample data, backend not connected
            </div>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full p-3 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
                  isActive ? 'bg-saffron-500 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                {item.id === 'connections' && unreadMessagesCount > 0 ? (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF3355] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadMessagesCount}
                  </span>
                ) : item.badge && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
}

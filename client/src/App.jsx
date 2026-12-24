import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { WAKING_EVENT } from './services/api';

const WakingBanner = () => {
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    const h = (e) => setWaking(Boolean(e.detail?.waking));
    window.addEventListener(WAKING_EVENT, h);
    return () => window.removeEventListener(WAKING_EVENT, h);
  }, []);
  if (!waking) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] bg-[#14181F] text-white text-sm font-medium px-4 py-2.5 rounded-full shadow-xl flex items-center gap-2">
      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
      Server waking up… free server sota hai, ~30-50 sec lag sakta hai
    </div>
  );
};

// Pages — Home is the landing view and stays in the main bundle; every
// other page is code-split and loads on first navigation to it.
import Home from './pages/Home';
const Explore = lazy(() => import('./pages/Explore'));
const Stays = lazy(() => import('./pages/Stays'));
const TravelBuddy = lazy(() => import('./pages/TravelBuddy'));
const TripPlanner = lazy(() => import('./pages/TripPlanner'));
const ExpenseManager = lazy(() => import('./pages/ExpenseManager'));
const SavedItems = lazy(() => import('./pages/SavedItems'));
const Connections = lazy(() => import('./pages/Connections'));
const Destinations = lazy(() => import('./pages/Destinations'));
const DestinationDetail = lazy(() => import('./pages/DestinationDetail'));
const ExperienceDetail = lazy(() => import('./pages/ExperienceDetail'));
const Community = lazy(() => import('./pages/Community'));
const MyTrips = lazy(() => import('./pages/MyTrips'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AITripPlanner = lazy(() => import('./pages/AITripPlanner'));

// Modals — only rendered when open, so they are lazy too.
const AuthModal = lazy(() => import('./components/Modals/AuthModal'));
const TripDetailModal = lazy(() => import('./components/Modals/TripDetailModal'));
const CreateTripModal = lazy(() => import('./components/Modals/CreateTripModal'));
const UserProfileModal = lazy(() => import('./components/Modals/UserProfileModal'));
const EditProfileModal = lazy(() => import('./components/Modals/EditProfileModal'));
const InviteBuddyModal = lazy(() => import('./components/Modals/InviteBuddyModal'));
const MultiStepBookingModal = lazy(() => import('./components/Modals/MultiStepBookingModal'));
const NotificationDrawer = lazy(() => import('./components/NotificationDrawer'));

const PageFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <span className="w-6 h-6 border-2 border-[#FF3355] border-t-transparent rounded-full animate-spin" aria-label="Loading" />
  </div>
);

// ---------------------------------------------------------------------------
// Hash routing: page state <-> location.hash, so back/forward and deep
// links work on static hosting (GitHub Pages) with no server rewrites.
//   #/home #/explore #/destinations #/destination/<slug> #/buddies
//   #/stays #/ai #/planner #/expenses #/saved #/connections #/community
//   #/mytrips #/admin #/experience/<id>
// Aliases accepted on read: #/messages, #/my-trips, #/ai-planner.
// ---------------------------------------------------------------------------
const VIEW_TO_HASH = {
  home: '#/home',
  explore: '#/explore',
  stays: '#/stays',
  buddies: '#/buddies',
  planner: '#/planner',
  expenses: '#/expenses',
  saved: '#/saved',
  connections: '#/connections',
  destinations: '#/destinations',
  community: '#/community',
  mytrips: '#/mytrips',
  'ai-planner': '#/ai',
  admin: '#/admin'
};
const HASH_ALIASES = { messages: 'connections', 'my-trips': 'mytrips', 'ai-planner': 'ai-planner', ai: 'ai-planner', '': 'home' };

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [head, param] = raw.split('/');
  const view = HASH_ALIASES[head] || head;
  if (view === 'destination' && param) {
    return { view: 'destination-detail', slug: decodeURIComponent(param) };
  }
  if (view === 'experience' && param) {
    return { view: 'experience-detail', experienceId: decodeURIComponent(param) };
  }
  if (Object.prototype.hasOwnProperty.call(VIEW_TO_HASH, view)) return { view };
  return { view: 'home' };
}

function hashFor(view, slug, experienceId) {
  if (view === 'destination-detail') return `#/destination/${encodeURIComponent(slug || 'manali')}`;
  if (view === 'experience-detail' && experienceId) return `#/experience/${encodeURIComponent(experienceId)}`;
  return VIEW_TO_HASH[view] || '#/home';
}

import { buddiesAPI } from './services/api';

export default function App() {
  const { 
    user, 
    isAuthenticated, 
    unreadCount, 
    toasts, 
    removeToast,
    showToast
  } = useAuth();

  // Navigation State (initialised from the URL hash for deep links)
  const [initialRoute] = useState(parseHash);
  const [currentView, setCurrentView] = useState(initialRoute.view);
  const [viewFilters, setViewFilters] = useState({});

  // Dynamic Detail State
  const [selectedDestinationSlug, setSelectedDestinationSlug] = useState(initialRoute.slug || 'manali');
  const [selectedExperienceId, setSelectedExperienceId] = useState(initialRoute.experienceId || null);

  // Back/forward + manually edited hashes drive the page state.
  useEffect(() => {
    const onHashChange = () => {
      const route = parseHash();
      if (route.slug) setSelectedDestinationSlug(route.slug);
      if (route.experienceId) setSelectedExperienceId(route.experienceId);
      setCurrentView(route.view);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Page state drives the hash (pushes a history entry per navigation).
  // The first sync only normalises the URL (replace, no extra entry), and
  // a hash that already matches (back/forward) is left untouched.
  const hashSyncedRef = useRef(false);
  useEffect(() => {
    const target = hashFor(currentView, selectedDestinationSlug, selectedExperienceId);
    if (window.location.hash === target) { hashSyncedRef.current = true; return; }
    if (!hashSyncedRef.current) {
      hashSyncedRef.current = true;
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${target}`);
    } else {
      window.location.hash = target;
    }
  }, [currentView, selectedDestinationSlug, selectedExperienceId]);

  // Booking Modal State
  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    item: null,
    itemType: 'experience'
  });

  // Other Modal States
  const [authModal, setAuthModal] = useState({ isOpen: false, mode: 'login', resetToken: '', resetEmail: '' });
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isCreateTripOpen, setIsCreateTripOpen] = useState(false);
  const [selectedProfileUser, setSelectedProfileUser] = useState(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [selectedInviteBuddy, setSelectedInviteBuddy] = useState(null);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);

  // Premium motion (GSAP + Lenis) loads as its own lazy chunk so it never
  // blocks first paint; see src/animations.js. Navigation jumps to the top
  // instantly (through Lenis when active) and reveals re-scan the new view.
  const animationsRef = useRef(null);
  useEffect(() => {
    let cancelled = false;
    import('./animations.js')
      .then((mod) => {
        if (cancelled) return;
        if (!animationsRef.current) animationsRef.current = mod.initAnimations();
        animationsRef.current.scrollToTop();
        animationsRef.current.refresh(currentView);
      })
      .catch(() => {
        // Motion is progressive enhancement: never break the page for it.
        document.documentElement.classList.remove('ts-anim-pending');
        window.scrollTo(0, 0);
      });
    return () => { cancelled = true; };
  }, [currentView]);

  // Password-reset email links land here as
  // /reset-password?email=...&token=... (also accept ?resetToken=...).
  // Auto-open the auth modal on the reset form with token/email filled,
  // then strip the token from the address bar so it is not kept in
  // browser history or shared by copying the URL. The token itself is
  // only consumed when the new password is submitted, so the email
  // link still works if the modal is closed and the link reopened.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const isResetPath = window.location.pathname.includes('reset-password');
    const resetToken = params.get('resetToken') || (isResetPath ? params.get('token') : null);
    if (!resetToken) return;
    setAuthModal({
      isOpen: true,
      mode: 'forgot',
      resetToken,
      resetEmail: params.get('email') || ''
    });
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  const handleNavigate = (view, filters = {}) => {
    setViewFilters(filters);
    setCurrentView(view);
  };

  const handleOpenAuth = (mode = 'login') => {
    setAuthModal({ isOpen: true, mode, resetToken: '', resetEmail: '' });
  };

  const handleOpenProfile = (targetUser) => {
    if (!targetUser) return;
    setSelectedProfileUser(targetUser);
  };

  const handleOpenInvite = (buddy) => {
    if (!isAuthenticated) {
      handleOpenAuth('login');
      return;
    }
    setSelectedInviteBuddy(buddy);
  };

  const handleOpenCreateTrip = () => {
    if (!isAuthenticated) {
      handleOpenAuth('login');
      return;
    }
    setIsCreateTripOpen(true);
  };

  const handleOpenBooking = (item, itemType = 'experience') => {
    if (!item) return;
    setBookingModal({
      isOpen: true,
      item,
      itemType
    });
  };

  const handleOpenDestinationDetail = (slug) => {
    setSelectedDestinationSlug(slug);
    setCurrentView('destination-detail');
  };

  const handleOpenExperienceDetail = (id) => {
    setSelectedExperienceId(id);
    setCurrentView('experience-detail');
  };

  return (
    <div className="min-h-screen bg-white text-[#14181F] flex flex-col selection:bg-saffron-500 selection:text-white">
      {/* GLOBAL NAVBAR */}
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenAuth={handleOpenAuth}
        onOpenCreateTrip={handleOpenCreateTrip}
        onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
        onOpenProfile={handleOpenProfile}
      />

      {/* MAIN VIEW CONTAINER */}
      <main className="flex-grow">
        <Suspense fallback={<PageFallback />}>
        {currentView === 'home' && (
          <Home
            onOpenTripDetail={(trip) => setSelectedTrip(trip)}
            onOpenCreateTrip={handleOpenCreateTrip}
            onOpenAuth={() => handleOpenAuth('login')}
            onOpenProfile={handleOpenProfile}
            onNavigate={handleNavigate}
            onOpenBooking={handleOpenBooking}
            onOpenDestinationDetail={handleOpenDestinationDetail}
            onOpenExperienceDetail={handleOpenExperienceDetail}
          />
        )}

        {currentView === 'explore' && (
          <Explore
            initialFilters={viewFilters}
            onOpenTripDetail={(trip) => setSelectedTrip(trip)}
            onOpenCreateTrip={handleOpenCreateTrip}
            onOpenProfile={handleOpenProfile}
            onOpenBooking={handleOpenBooking}
            onOpenExperienceDetail={handleOpenExperienceDetail}
            onOpenDestinationDetail={handleOpenDestinationDetail}
          />
        )}

        {currentView === 'stays' && (
          <Stays
            onOpenStayBooking={(stay) => handleOpenBooking(stay, 'stay')}
            onOpenStayDetail={(stay) => handleOpenBooking(stay, 'stay')}
          />
        )}

        {currentView === 'buddies' && (
          <TravelBuddy
            onOpenProfile={handleOpenProfile}
            onOpenConnectModal={handleOpenProfile}
            onOpenInviteModal={handleOpenInvite}
            onOpenAuth={() => handleOpenAuth('login')}
          />
        )}

        {currentView === 'planner' && (
          <TripPlanner
            onTripCreated={(newTrip) => {
              setSelectedTrip(newTrip);
              setCurrentView('mytrips');
            }}
          />
        )}

        {currentView === 'expenses' && (
          <ExpenseManager />
        )}

        {currentView === 'saved' && (
          <SavedItems
            onOpenBooking={handleOpenBooking}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'connections' && (
          <Connections
            initialActiveTab="messages"
            onOpenProfile={handleOpenProfile}
          />
        )}

        {currentView === 'destinations' && (
          <Destinations
            onNavigate={handleNavigate}
            onOpenDestinationDetail={handleOpenDestinationDetail}
          />
        )}

        {currentView === 'destination-detail' && (
          <DestinationDetail
            destinationSlug={selectedDestinationSlug}
            onBack={() => setCurrentView('explore')}
            onOpenBooking={handleOpenBooking}
            onOpenProfile={handleOpenProfile}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'experience-detail' && (
          <ExperienceDetail
            experienceId={selectedExperienceId}
            onBack={() => setCurrentView('explore')}
            onOpenBooking={(item, itemType = 'experience') => handleOpenBooking(item, itemType)}
          />
        )}

        {currentView === 'community' && (
          <Community
            onOpenProfile={handleOpenProfile}
            onOpenAuth={() => handleOpenAuth('login')}
          />
        )}

        {currentView === 'mytrips' && (
          <MyTrips
            onOpenTripDetail={(trip) => setSelectedTrip(trip)}
            onOpenCreateTrip={handleOpenCreateTrip}
            onOpenProfile={handleOpenProfile}
            onOpenAuth={() => handleOpenAuth('login')}
          />
        )}

        {currentView === 'ai-planner' && (
          <AITripPlanner onNavigate={handleNavigate} />
        )}

        {currentView === 'admin' && (
          <AdminDashboard onOpenAuth={handleOpenAuth} />
        )}
        </Suspense>
      </main>

      {/* GLOBAL FOOTER */}
      <WakingBanner />
      <Footer onNavigate={handleNavigate} />

      {/* NOTIFICATION DRAWER */}
      {isNotificationDrawerOpen && (
        <Suspense fallback={null}>
          <NotificationDrawer
            isOpen={isNotificationDrawerOpen}
            onClose={() => setIsNotificationDrawerOpen(false)}
            onNavigate={handleNavigate}
          />
        </Suspense>
      )}

      <Suspense fallback={null}>
      {/* 7-STEP BOOKING WIZARD MODAL */}
      {bookingModal.isOpen && (
        <MultiStepBookingModal
          isOpen={bookingModal.isOpen}
          item={bookingModal.item}
          itemType={bookingModal.itemType}
          onClose={() => setBookingModal({ isOpen: false, item: null, itemType: 'experience' })}
          onBookingSuccess={(booking) => {
            showToast(`Booking ${booking?.bookingReference || 'confirmed'} created successfully!`, 'success');
          }}
        />
      )}

      {/* AUTH MODAL */}
      {authModal.isOpen && (
        <AuthModal
          isOpen={authModal.isOpen}
          initialMode={authModal.mode}
          initialResetToken={authModal.resetToken}
          initialResetEmail={authModal.resetEmail}
          onClose={() => setAuthModal({ isOpen: false, mode: 'login', resetToken: '', resetEmail: '' })}
        />
      )}

      {/* TRIP DETAIL MODAL */}
      {selectedTrip && (
        <TripDetailModal
          trip={selectedTrip}
          isOpen={!!selectedTrip}
          onClose={() => setSelectedTrip(null)}
          onOpenProfile={handleOpenProfile}
          onOpenAuth={() => handleOpenAuth('login')}
          onTripUpdated={(updatedTrip) => setSelectedTrip(updatedTrip)}
        />
      )}

      {/* CREATE TRIP MODAL */}
      {isCreateTripOpen && (
        <CreateTripModal
          isOpen={isCreateTripOpen}
          onClose={() => setIsCreateTripOpen(false)}
          onTripCreated={(newTrip) => {
            setIsCreateTripOpen(false);
            setSelectedTrip(newTrip);
            showToast('Expedition created successfully!', 'success');
          }}
        />
      )}

      {/* USER PROFILE MODAL */}
      {selectedProfileUser && (
        <UserProfileModal
          userId={selectedProfileUser?._id || selectedProfileUser?.id || selectedProfileUser}
          onClose={() => setSelectedProfileUser(null)}
          onConnect={async (targetUserId) => {
            if (!isAuthenticated) { handleOpenAuth('login'); return; }
            try {
              await buddiesAPI.connect({ toUserId: targetUserId, message: "Hi! Let's connect and travel India together!" });
              showToast('Buddy request sent!', 'success');
            } catch (err) {
              showToast(err?.response?.data?.message || err?.message || 'Could not send buddy request', 'error');
            }
          }}
        />
      )}

      {/* EDIT PROFILE MODAL */}
      {isEditProfileOpen && (
        <EditProfileModal
          isOpen={isEditProfileOpen}
          onClose={() => setIsEditProfileOpen(false)}
        />
      )}

      {/* INVITE BUDDY MODAL */}
      {selectedInviteBuddy && (
        <InviteBuddyModal
          buddy={selectedInviteBuddy}
          isOpen={!!selectedInviteBuddy}
          onClose={() => setSelectedInviteBuddy(null)}
        />
      )}

      </Suspense>

      {/* TOAST SYSTEM CONTAINER */}
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            onClick={() => removeToast(toast.id)}
            className={`pointer-events-auto px-4 py-3 rounded-xl text-xs font-semibold shadow-2xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-3 transition-all cursor-pointer ${
              toast.type === 'error'
                ? 'bg-rose-500 text-white shadow-rose-500/30'
                : toast.type === 'success'
                ? 'bg-emerald-600 text-white shadow-emerald-500/30'
                : 'bg-[#151c2e] text-white border border-white/15'
            }`}
          >
            <span>{toast.message}</span>
            <span className="text-white/60 hover:text-white text-sm">×</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// API base resolution (first match wins):
//   1. window.__TRIPSHARE_API_URL__   — runtime override (set before app loads)
//   2. localStorage 'ts_api_url'      — per-browser override for testing, e.g.
//        localStorage.setItem('ts_api_url', 'https://api.example.com')
//   3. import.meta.env.VITE_API_URL   — build-time config (see .env.example)
//   4. '/api'                         — same origin (Render serves client+API;
//                                        Vite dev server proxies /api to :5000)
// Values may be an origin ('https://api.example.com') or already end in
// '/api' ('https://api.example.com/api'); both are accepted.
//
// Demo mode: on a static host (e.g. GitHub Pages) with no backend configured
// or reachable, requests fail fast and pages render their bundled sample
// data (src/data/fallbackData.js). The Navbar shows a "Demo mode" badge
// while this is active. Any successful JSON response clears demo mode, so a
// same-origin deployment self-corrects even without VITE_API_URL.
// ---------------------------------------------------------------------------
const normalizeApiBase = (value) => {
  const v = String(value || '').trim().replace(/\/+$/, '');
  if (!v) return '';
  return v.endsWith('/api') ? v : `${v}/api`;
};

const runtimeOverride = () => {
  try {
    return window.__TRIPSHARE_API_URL__ || localStorage.getItem('ts_api_url') || '';
  } catch {
    return '';
  }
};

export const isApiConfigured = () =>
  Boolean(normalizeApiBase(runtimeOverride() || import.meta.env.VITE_API_URL));

export const getApiBase = () =>
  normalizeApiBase(runtimeOverride() || import.meta.env.VITE_API_URL) || '/api';

// Starts on for production builds with no configured backend (static hosting);
// cleared by the first successful API response (same-origin backend).
let demoMode = !import.meta.env.DEV && !isApiConfigured();
export const isDemoMode = () => demoMode;
export const DEMO_MODE_EVENT = 'tripshare:demo-mode';
export const WAKING_EVENT = 'tripshare:server-waking';
let wakingCount = 0;
const setWaking = (on) => {
  wakingCount = Math.max(0, wakingCount + (on ? 1 : -1));
  try { window.dispatchEvent(new CustomEvent(WAKING_EVENT, { detail: { waking: wakingCount > 0 } })); } catch {}
};
// Keep-alive: ping health every 4 min while tab visible (free tier sleeps ~15 min idle).
if (typeof window !== 'undefined') {
  setInterval(() => {
    if (document.visibilityState === 'visible' && isApiConfigured()) {
      fetch(`${getApiBase()}/health`).catch(() => {});
    }
  }, 4 * 60 * 1000);
}
const setDemoMode = (next) => {
  if (demoMode === next) return;
  demoMode = next;
  try {
    window.dispatchEvent(new CustomEvent(DEMO_MODE_EVENT, { detail: { demoMode } }));
  } catch { /* non-browser environment */ }
};

export const getToken = () => localStorage.getItem('ts_token');
export const setToken = (token) => {
  if (token) localStorage.setItem('ts_token', token);
  else localStorage.removeItem('ts_token');
};

export async function request(path, { method = 'GET', body, isForm = false } = {}) {
  const token = getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isForm && body) headers['Content-Type'] = 'application/json';

  let res;
  const wakeTimer = setTimeout(() => setWaking(true), 2500);
  let woke = false;
  const clearWake = () => { clearTimeout(wakeTimer); if (!woke) { /* timer may have fired */ } setWaking(false); };
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      method,
      headers,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
      // Never let a sleeping/absent backend hang the UI (or a poll) forever.
      signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout
        ? AbortSignal.timeout(65000)
        : undefined
    });
    clearWake();
  } catch {
    clearWake();
    // Network error / timeout / CORS: backend unreachable -> demo fallback.
    setDemoMode(true);
    throw new Error('Demo mode: the TripShare backend is not connected, so sample data is shown.');
  }

  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!isJson && (res.status === 404 || res.status === 405)) {
    // A static host answering /api/* with its HTML 404 page: no backend here.
    setDemoMode(true);
    throw new Error('Demo mode: the TripShare backend is not connected, so sample data is shown.');
  }
  // Any other response (including 4xx JSON errors) means a backend answered.
  setDemoMode(false);
  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }
  return data;
}

// Formatting helpers
export const formatDate = (d) => {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

export const formatMoney = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

// Ratings shown in the UI are estimates: clamp to 0-5, one decimal.
export const clampRating = (r) => {
  const n = Number(r);
  if (!Number.isFinite(n) || n <= 0) return 4.7;
  return Math.round(Math.min(5, Math.max(0, n)) * 10) / 10;
};
export const formatRating = (r) => clampRating(r).toFixed(1);

export const imageUrl = (path) => {
  if (!path) return 'https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=800&q=80';
  if (path.startsWith('http')) return path;
  return path;
};

export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || 'U';

// Base API
export const api = {
  // Auth
  signup: (userData) => request('/auth/signup', { method: 'POST', body: userData }),
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  getMe: () => request('/auth/me'),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (payload) => request('/auth/reset-password', { method: 'POST', body: payload }),

  // Trips
  getTrips: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) query.append(k, v);
    });
    const qs = query.toString();
    return request(`/trips${qs ? `?${qs}` : ''}`);
  },
  getTripById: (id) => request(`/trips/${id}`),
  createTrip: (tripData) => request('/trips', { method: 'POST', body: tripData }),
  updateTrip: (id, tripData) => request(`/trips/${id}`, { method: 'PUT', body: tripData }),
  deleteTrip: (id) => request(`/trips/${id}`, { method: 'DELETE' }),
  joinTrip: (id) => request(`/trips/${id}/join`, { method: 'POST' }),
  leaveTrip: (id) => request(`/trips/${id}/leave`, { method: 'POST' }),
  getMyTrips: () => request('/trips/my'),

  // Stays
  getStays: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) query.append(k, v);
    });
    const qs = query.toString();
    return request(`/stays${qs ? `?${qs}` : ''}`);
  },
  getStayById: (id) => request(`/stays/${id}`),

  // Experiences / Events
  getExperiences: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) query.append(k, v);
    });
    const qs = query.toString();
    return request(`/events${qs ? `?${qs}` : ''}`);
  },
  getExperienceById: (id) => request(`/events/${id}`),

  // Bookings
  createBooking: (bookingData) => request('/bookings', { method: 'POST', body: bookingData }),
  getMyBookings: () => request('/bookings/my'),
  getBookingById: (id) => request(`/bookings/detail/${id}`),
  cancelBooking: (id) => request(`/bookings/${id}/cancel`, { method: 'PUT' }),

  // Expenses & Settlements
  createExpense: (data) => request('/expenses', { method: 'POST', body: data }),
  getMyExpenses: () => request('/expenses/my'),
  getTripExpenses: (tripId) => request(`/expenses/trip/${tripId}`),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  // Travel Buddy Matcher & Connections
  matchBuddies: (criteria = {}) => request('/buddies/match', { method: 'POST', body: criteria }),
  sendBuddyRequest: (payload) => request('/buddies/connect', { method: 'POST', body: payload }),
  getMyBuddyRequests: () => request('/buddies/requests'),
  respondBuddyRequest: (id, status) => request(`/buddies/requests/${id}`, { method: 'PUT', body: { status } }),
  getConnectedBuddies: () => request('/buddies/connected'),
  getBuddyStatus: (userId) => request(`/buddies/status/${userId}`),

  // Real Persistent Messages
  getConversations: () => request('/messages/conversations'),
  getThread: (userId) => request(`/messages/thread/${userId}`),
  sendMessage: (payload) => request('/messages', { method: 'POST', body: payload }),
  markThreadRead: (senderId) => request(`/messages/read/${senderId}`, { method: 'PUT' }),
  getUnreadMessagesCount: () => request('/messages/unread-count'),

  // Saved Bookmarks
  getSavedItems: () => request('/users/saved'),
  toggleSavedItem: (payload) => request('/users/saved', { method: 'POST', body: payload }),
  removeSavedItem: (itemType, itemId) => request(`/users/saved/${itemType}/${itemId}`, { method: 'DELETE' }),

  // Admin APIs
  getAdminMetrics: () => request('/admin/metrics'),
  getAdminAnalytics: () => request('/admin/analytics'),
  getAdminUsers: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.append(k, v);
    });
    return request(`/admin/users?${query.toString()}`);
  },
  updateAdminUser: (id, data) => request(`/admin/users/${id}`, { method: 'PATCH', body: data }),
  updateAdminBooking: (id, status) => request(`/admin/bookings/${id}/status`, { method: 'PATCH', body: { status } }),
  // Admin (new endpoints; admin JWT via Authorization header in request())
  getAdminStats: () => request('/admin/stats'),
  getAdminCustomers: (params = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.append(k, v); });
    const qs = q.toString();
    return request(`/admin/customers${qs ? `?${qs}` : ''}`);
  },
  getAdminCustomer: (id) => request(`/admin/customers/${id}`),
  getAdminBookings: () => request('/admin/bookings'),
  getAdminPayments: () => request('/admin/payments'),
  getAdminTrips: () => request('/admin/trips'),
  getAdminMessages: () => request('/admin/messages'),

  // Payments (Razorpay real mode / demo mode)
  getPaymentConfig: () => request('/payments/config'),
  createPaymentOrder: (bookingId) => request('/payments/create-order', { method: 'POST', body: { bookingId } }),
  verifyPayment: (payload) => request('/payments/verify', { method: 'POST', body: payload }),
  demoConfirmPayment: (payload) => request('/payments/demo-confirm', { method: 'POST', body: payload }),

  // AI trip planner
  aiPlanTrip: (payload) => request('/ai/plan', { method: 'POST', body: payload }),
  aiChat: (payload) => request('/ai/chat', { method: 'POST', body: payload }),

  // Destinations
  getDestinations: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.append(k, v);
    });
    const qs = query.toString();
    return request(`/destinations${qs ? `?${qs}` : ''}`);
  },
  getDestinationBySlug: (slug) => request(`/destinations/${slug}`),

  // Stories
  getStories: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.append(k, v);
    });
    return request(`/stories?${query.toString()}`);
  },
  getStoryById: (id) => request(`/stories/${id}`),
  createStory: (storyData) => request('/stories', { method: 'POST', body: storyData }),
  toggleLikeStory: (id) => request(`/stories/${id}/like`, { method: 'POST' }),
  addStoryComment: (id, text) => request(`/stories/${id}/comments`, { method: 'POST', body: { text } }),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PUT' }),

  // User Profile
  getUserProfile: (id) => request(`/users/profile/${id}`),
  updateProfile: (profileData) => request('/users/profile', { method: 'PUT', body: profileData })
};

// Aliased Services
export const tripsAPI = {
  getAll: (params) => api.getTrips(params),
  getById: (id) => api.getTripById(id),
  create: (data) => api.createTrip(data),
  update: (id, data) => api.updateTrip(id, data),
  delete: (id) => api.deleteTrip(id),
  join: (id) => api.joinTrip(id),
  leave: (id) => api.leaveTrip(id),
  getMyHostedTrips: () => request('/trips/my-hosted'),
  getMyJoinedTrips: () => request('/trips/my-joined')
};

export const staysAPI = {
  getAll: (params) => api.getStays(params),
  getById: (id) => api.getStayById(id)
};

export const experiencesAPI = {
  getAll: (params) => api.getExperiences(params),
  getById: (id) => api.getExperienceById(id)
};

export const bookingsAPI = {
  create: (data) => api.createBooking(data),
  getMy: () => api.getMyBookings(),
  getById: (id) => api.getBookingById(id),
  cancel: (id) => api.cancelBooking(id)
};

export const expensesAPI = {
  create: (data) => api.createExpense(data),
  getMy: () => api.getMyExpenses(),
  getTripExpenses: (tripId) => api.getTripExpenses(tripId),
  delete: (id) => api.deleteExpense(id)
};

export const messagesAPI = {
  getConversations: () => api.getConversations(),
  getThread: (userId) => api.getThread(userId),
  sendMessage: (data) => api.sendMessage(data),
  markRead: (senderId) => api.markThreadRead(senderId),
  getUnreadCount: () => api.getUnreadMessagesCount()
};

export const savedAPI = {
  getAll: () => api.getSavedItems(),
  toggle: (data) => api.toggleSavedItem(data),
  remove: (type, id) => api.removeSavedItem(type, id)
};

export const adminAPI = {
  getMetrics: () => api.getAdminMetrics(),
  getAnalytics: () => api.getAdminAnalytics(),
  getUsers: (params) => api.getAdminUsers(params),
  updateUser: (id, data) => api.updateAdminUser(id, data),
  updateBooking: (id, status) => api.updateAdminBooking(id, status),
  getStats: () => api.getAdminStats(),
  getCustomers: (params) => api.getAdminCustomers(params),
  getCustomer: (id) => api.getAdminCustomer(id),
  getBookings: () => api.getAdminBookings(),
  getPayments: () => api.getAdminPayments(),
  getTrips: () => api.getAdminTrips(),
  getMessages: () => api.getAdminMessages()
};

export const paymentsAPI = {
  getConfig: () => api.getPaymentConfig(),
  createOrder: (bookingId) => api.createPaymentOrder(bookingId),
  verify: (payload) => api.verifyPayment(payload),
  demoConfirm: (payload) => api.demoConfirmPayment(payload)
};

export const aiAPI = {
  planTrip: (payload) => api.aiPlanTrip(payload),
  chat: (payload) => api.aiChat(payload)
};

export const destinationsAPI = {
  getAll: (params) => api.getDestinations(params),
  getBySlug: (slug) => api.getDestinationBySlug(slug)
};

export const buddiesAPI = {
  match: (criteria) => api.matchBuddies(criteria),
  getRecommendations: () => api.matchBuddies({}),
  getAll: () => api.matchBuddies({}),
  getRequests: () => api.getMyBuddyRequests(),
  connect: (payload) => api.sendBuddyRequest(payload),
  respondRequest: (id, status) => api.respondBuddyRequest(id, status),
  getConnected: () => api.getConnectedBuddies(),
  getStatus: (id) => api.getBuddyStatus(id)
};

export const storiesAPI = {
  getAll: (params) => api.getStories(params),
  getById: (id) => api.getStoryById(id),
  create: (data) => api.createStory(data),
  like: (id) => api.toggleLikeStory(id),
  addComment: (id, text) => api.addStoryComment(id, text)
};

export const usersAPI = {
  getProfile: (id) => api.getUserProfile(id),
  updateProfile: (data) => api.updateProfile(data)
};

export const invitationsAPI = {
  getMyInvitations: () => request('/invitations/my'),
  respond: (id, status) => request(`/invitations/${id}/respond`, { method: 'PUT', body: { status } }),
  inviteBuddy: (data) => request('/invitations', { method: 'POST', body: data })
};

export default api;

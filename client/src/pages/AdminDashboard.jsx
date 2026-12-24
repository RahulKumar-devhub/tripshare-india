import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, Users, Calendar, DollarSign, Compass, Search, X,
  RefreshCw, Check, MessageSquare, CreditCard, MapPin, AlertTriangle
} from 'lucide-react';
import { adminAPI, formatMoney, formatDate } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'customers', label: 'Customers' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'payments', label: 'Payments' },
  { id: 'trips', label: 'Trips' },
  { id: 'messages', label: 'Messages' },
];

const badge = (status) => {
  const map = {
    confirmed: 'bg-emerald-100 text-emerald-700', paid: 'bg-emerald-100 text-emerald-700',
    completed: 'bg-sky-100 text-sky-700', demo: 'bg-amber-100 text-amber-800',
    pending: 'bg-amber-100 text-amber-800', created: 'bg-slate-100 text-slate-700',
    cancelled: 'bg-rose-100 text-rose-700', failed: 'bg-rose-100 text-rose-700',
    active: 'bg-emerald-100 text-emerald-700',
  };
  return `px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${map[status] || 'bg-slate-100 text-slate-700'}`;
};

function Table({ head, children, empty }) {
  return (
    <div className="bg-white border border-[#E8ECF2] rounded-3xl overflow-x-auto shadow-[0_10px_30px_rgba(20,24,31,0.06)]">
      <table className="w-full text-left text-sm min-w-[720px]">
        <thead>
          <tr className="border-b border-[#EEF1F5] bg-[#FFF7F9] text-[#7A8494] text-xs uppercase tracking-wide">
            {head.map((h) => <th key={h} className="p-4 font-bold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF1F5]">{children}</tbody>
      </table>
      {empty && <p className="p-8 text-center text-sm text-[#7A8494]">{empty}</p>}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mt-5">
      <h4 className="text-sm font-extrabold uppercase tracking-wide text-[#FF3355] mb-2">{title}</h4>
      {children}
    </div>
  );
}

export default function AdminDashboard({ onOpenAuth }) {
  const { user, isAuthenticated, showToast } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [trips, setTrips] = useState([]);
  const [messages, setMessages] = useState([]);
  const [bookingFilter, setBookingFilter] = useState('all');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerDetail, setCustomerDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const isAdmin = isAuthenticated && user?.role === 'admin';

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const [statsRes, custRes, bookRes, payRes, tripRes, msgRes] = await Promise.allSettled([
      adminAPI.getStats(),
      adminAPI.getCustomers({ search: customerSearch }),
      adminAPI.getBookings(),
      adminAPI.getPayments(),
      adminAPI.getTrips(),
      adminAPI.getMessages(),
    ]);
    const val = (r) => (r.status === 'fulfilled' ? r.value : null);
    if (val(statsRes)?.stats) { setStats(val(statsRes).stats); setRecentBookings(val(statsRes).recentBookings || []); }
    if (val(custRes)) setCustomers(val(custRes).customers || val(custRes).users || []);
    if (val(bookRes)) setBookings(val(bookRes).bookings || []);
    if (val(payRes)) setPayments(val(payRes).payments || []);
    if (val(tripRes)) setTrips(val(tripRes).trips || []);
    if (val(msgRes)) setMessages(val(msgRes).messages || []);
    const failed = [statsRes, custRes, bookRes, payRes, tripRes, msgRes].filter((r) => r.status === 'rejected');
    if (failed.length === 6) {
      setLoadError('Could not load admin data. The backend may be offline, or your admin session has expired — log in again as admin and tap Refresh.');
    } else if (failed.length > 0) {
      setLoadError('Some admin sections could not be loaded from the server. Showing what is available.');
    }
    setLoading(false);
  }, [customerSearch]);

  useEffect(() => { if (isAdmin) loadAdminData(); }, [isAdmin]); // initial load
  useEffect(() => {
    if (!isAdmin) return;
    const t = setTimeout(() => {
      adminAPI.getCustomers({ search: customerSearch })
        .then((res) => setCustomers(res.customers || res.users || []))
        .catch(() => {});
    }, 350);
    return () => clearTimeout(t);
  }, [customerSearch, isAdmin]);

  const openCustomer = async (customer) => {
    setSelectedCustomer(customer);
    setCustomerDetail(null);
    setDetailLoading(true);
    try {
      const res = await adminAPI.getCustomer(customer._id);
      setCustomerDetail(res);
    } catch (err) {
      showToast(err.message || 'Could not load customer detail', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleVerify = async (target) => {
    try {
      const res = await adminAPI.updateUser(target._id, { verified: !target.verified });
      if (res.success) {
        showToast(`User ${!target.verified ? 'verified' : 'unverified'} successfully!`, 'success');
        setCustomers((list) => list.map((u) => (u._id === target._id ? { ...u, verified: !u.verified } : u)));
      }
    } catch (err) {
      showToast('Could not update user', 'error');
    }
  };

  const handleBookingStatus = async (bookingId, status) => {
    try {
      const res = await adminAPI.updateBooking(bookingId, status);
      if (res.success) {
        showToast(`Booking marked as ${status}`, 'success');
        setBookings((list) => list.map((b) => (b._id === bookingId ? { ...b, status } : b)));
      }
    } catch (err) {
      showToast('Could not update booking status', 'error');
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-white pt-32 pb-20 flex items-center justify-center px-4">
        <div className="text-center max-w-md w-full p-8 bg-white rounded-3xl border border-[#E8ECF2] shadow-[0_18px_44px_rgba(20,24,31,0.10)]">
          <ShieldCheck className="w-12 h-12 text-[#FF3355] mx-auto mb-3" />
          <h2 className="text-2xl font-display font-extrabold text-[#14181F] mb-2">Admin Access Only</h2>
          <p className="text-sm text-[#5B6575] mb-4">
            {isAuthenticated
              ? `You are logged in as ${user?.email || 'a traveller'}, but this account does not have the admin role.`
              : 'You are not logged in. The admin panel needs an administrator account.'}
          </p>
          <div className="p-4 bg-[#FFF7F9] border border-[#F6E3E9] rounded-2xl text-sm text-[#3D4654] text-left space-y-1.5 mb-5">
            <p className="font-bold text-[#14181F]">How the admin logs in</p>
            <p>1. Tap <strong>Login</strong> and sign in with the admin email and password set up on the server (seeded admin account).</p>
            <p>2. Accounts with the <strong>admin</strong> role see the “Admin” link in the navbar.</p>
            <p>3. Passwords are never shown in this panel.</p>
          </div>
          {onOpenAuth && (
            <button onClick={() => onOpenAuth('login')} className="btn-saffron px-6 py-3 rounded-full text-sm font-bold">
              Login as Admin
            </button>
          )}
        </div>
      </div>
    );
  }

  const filteredBookings = bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);
  const statCards = [
    { label: 'Customers', value: stats?.users ?? customers.length, icon: Users },
    { label: 'Bookings', value: stats?.bookings ?? bookings.length, icon: Calendar },
    { label: 'Paid Revenue (real payments only)', value: formatMoney(stats?.revenue || 0), icon: DollarSign },
    { label: 'Payments', value: `${stats?.payments ?? payments.length}${stats?.demoPayments ? ` (${stats.demoPayments} demo)` : ''}`, icon: CreditCard },
    { label: 'Trips', value: stats?.trips ?? trips.length, icon: Compass },
    { label: 'Destinations', value: stats?.destinations ?? '—', icon: MapPin },
    { label: 'Messages', value: stats?.messages ?? messages.length, icon: MessageSquare },
    { label: 'Paid Payments', value: stats?.paidPayments ?? payments.filter((p) => p.status === 'paid').length, icon: ShieldCheck },
  ];

  const detail = customerDetail;
  const detailCustomer = detail?.customer || selectedCustomer;

  return (
    <div className="min-h-screen bg-white text-[#14181F] pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-start justify-between border-b border-[#EEF1F5] pb-6 mb-6 flex-wrap gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1F4] border border-[#FFD3DD] text-[#FF3355] text-xs font-bold uppercase tracking-wider mb-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Platform Administration
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-extrabold">TripShare India Admin</h1>
            <p className="text-sm text-[#5B6575]">Customers, bookings, payments, trips and messages — live from the server.</p>
          </div>
          <button onClick={loadAdminData} className="btn-outline px-4 py-2.5 rounded-full text-sm font-bold flex items-center gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-2 mb-8">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full text-sm font-bold border transition-all ${
                activeTab === tab.id
                  ? 'bg-[#FF3355] text-white border-[#FF3355] shadow-[0_8px_20px_rgba(255,51,85,0.25)]'
                  : 'bg-white text-[#3D4654] border-[#E3E8EF] hover:border-[#FF3355] hover:text-[#FF3355]'
              }`}
            >
              {tab.label}
              {tab.id === 'customers' && ` (${customers.length})`}
              {tab.id === 'bookings' && ` (${bookings.length})`}
              {tab.id === 'payments' && ` (${payments.length})`}
              {tab.id === 'trips' && ` (${trips.length})`}
              {tab.id === 'messages' && ` (${messages.length})`}
            </button>
          ))}
        </div>

        {loadError && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl text-sm text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {loadError}
          </div>
        )}
        {loading && <p className="text-sm text-[#7A8494] mb-4">Loading admin data…</p>}

        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {statCards.map(({ label, value, icon: Icon }) => (
                <div key={label} className="p-5 bg-white border border-[#E8ECF2] rounded-3xl shadow-[0_10px_30px_rgba(20,24,31,0.06)]">
                  <Icon className="w-5 h-5 text-[#FF3355] mb-2" />
                  <span className="text-2xl font-display font-extrabold block">{value}</span>
                  <span className="text-sm text-[#5B6575]">{label}</span>
                </div>
              ))}
            </div>
            <div>
              <h2 className="text-lg font-extrabold mb-3">Recent Bookings</h2>
              <Table head={['Reference', 'Item', 'Customer', 'Amount', 'Payment', 'Status']} empty={recentBookings.length ? null : 'No bookings yet.'}>
                {recentBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-[#FFF7F9]">
                    <td className="p-4 font-mono font-bold text-[#FF3355]">{b.bookingReference || b._id}</td>
                    <td className="p-4 font-semibold">{b.event?.title || b.stay?.name || b.bookingType || 'Booking'}</td>
                    <td className="p-4">{b.user?.fullName || b.customerInfo?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{b.user?.email || b.customerInfo?.email || ''}</span></td>
                    <td className="p-4 font-bold">{formatMoney(b.totalAmount)}</td>
                    <td className="p-4"><span className={badge(b.paymentStatus)}>{b.paymentStatus || 'pending'}</span></td>
                    <td className="p-4"><span className={badge(b.status)}>{b.status}</span></td>
                  </tr>
                ))}
              </Table>
            </div>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9AA3B0]" />
              <input
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers by name, email or city…"
                className="w-full pl-11 pr-4 py-3 bg-white border border-[#E3E8EF] rounded-full text-sm focus:border-[#FF3355] focus:outline-none"
              />
            </div>
            <Table head={['Customer', 'City', 'Style', 'Bookings', 'Total Spent (paid)', 'Verified', 'Role', '']} empty={customers.length ? null : 'No customers found.'}>
              {customers.map((c) => (
                <tr key={c._id} onClick={() => openCustomer(c)} className="hover:bg-[#FFF7F9] cursor-pointer">
                  <td className="p-4">
                    <span className="font-bold block">{c.fullName || c.name}</span>
                    <span className="text-xs text-[#7A8494]">{c.email}</span>
                  </td>
                  <td className="p-4">{c.city || 'India'}</td>
                  <td className="p-4">{c.travelStyle || '—'}</td>
                  <td className="p-4 font-semibold">{c.bookingsCount ?? '—'}</td>
                  <td className="p-4 font-semibold">{formatMoney(c.totalSpent || 0)}</td>
                  <td className="p-4">{c.verified
                    ? <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold inline-flex items-center gap-1"><Check className="w-3 h-3" /> Verified</span>
                    : <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">Unverified</span>}
                  </td>
                  <td className="p-4 uppercase text-xs font-bold text-[#5B6575]">{c.role}</td>
                  <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => handleToggleVerify(c)} className="btn-outline text-xs py-1.5 px-3 rounded-full font-semibold">
                      {c.verified ? 'Revoke Verify' : 'Verify'}
                    </button>
                  </td>
                </tr>
              ))}
            </Table>
            <p className="text-sm text-[#7A8494]">Click a customer row to see their full profile, bookings, payments, trips, expenses and messages.</p>
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map((status) => (
                <button key={status} onClick={() => setBookingFilter(status)}
                  className={`px-4 py-1.5 rounded-full text-sm font-bold border capitalize ${bookingFilter === status ? 'bg-[#FF3355] text-white border-[#FF3355]' : 'bg-white border-[#E3E8EF] text-[#3D4654]'}`}>
                  {status}
                </button>
              ))}
            </div>
            <Table head={['Reference', 'Item', 'Customer', 'Date', 'Amount', 'Payment', 'Status', 'Change']} empty={filteredBookings.length ? null : 'No bookings in this state.'}>
              {filteredBookings.map((b) => (
                <tr key={b._id} className="hover:bg-[#FFF7F9]">
                  <td className="p-4 font-mono font-bold text-[#FF3355]">{b.bookingReference || b._id}</td>
                  <td className="p-4"><span className="font-semibold block">{b.event?.title || b.stay?.name || 'Travel item'}</span><span className="text-xs text-[#7A8494] capitalize">{b.bookingType}</span></td>
                  <td className="p-4">{b.customerInfo?.fullName || b.user?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{b.customerInfo?.email || b.user?.email || ''}</span></td>
                  <td className="p-4">{formatDate(b.checkInDate || b.createdAt)}</td>
                  <td className="p-4 font-bold">{formatMoney(b.totalAmount)}</td>
                  <td className="p-4"><span className={badge(b.paymentStatus)}>{b.paymentStatus || 'pending'}</span></td>
                  <td className="p-4"><span className={badge(b.status)}>{b.status}</span></td>
                  <td className="p-4">
                    <select value={b.status} onChange={(e) => handleBookingStatus(b._id, e.target.value)}
                      className="border border-[#E3E8EF] rounded-full text-sm px-3 py-1.5 bg-white cursor-pointer">
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}

        {activeTab === 'payments' && (
          <Table head={['Payment / Order', 'Customer', 'Booking', 'Amount', 'Method', 'Status', 'Date']} empty={payments.length ? null : 'No payments recorded yet. Demo payments appear here labelled DEMO.'}>
            {payments.map((p) => (
              <tr key={p._id} className="hover:bg-[#FFF7F9]">
                <td className="p-4 font-mono text-xs">{p.razorpayPaymentId || p.razorpayOrderId || p._id}</td>
                <td className="p-4">{p.user?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{p.user?.email || ''}</span></td>
                <td className="p-4 font-mono text-xs">{p.booking?.bookingReference || '—'}</td>
                <td className="p-4 font-bold">{formatMoney(p.amount ?? (p.amountPaise || 0) / 100)}</td>
                <td className="p-4 capitalize">{p.method || (p.demo ? 'demo' : 'razorpay')}</td>
                <td className="p-4"><span className={badge(p.status)}>{p.status === 'demo' ? 'DEMO (no real money)' : p.status}</span></td>
                <td className="p-4">{formatDate(p.createdAt)}</td>
              </tr>
            ))}
          </Table>
        )}

        {activeTab === 'trips' && (
          <Table head={['Trip', 'Route', 'Organiser', 'Dates', 'Budget / person', 'Members', 'Status']} empty={trips.length ? null : 'No community trips yet.'}>
            {trips.map((t) => (
              <tr key={t._id} className="hover:bg-[#FFF7F9]">
                <td className="p-4 font-semibold">{t.title}<span className="block text-xs text-[#7A8494]">{t.destination}</span></td>
                <td className="p-4">{t.fromCity} → {t.toCity}</td>
                <td className="p-4">{t.organizer?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{t.organizer?.email || ''}</span></td>
                <td className="p-4">{formatDate(t.startDate)} – {formatDate(t.endDate)}</td>
                <td className="p-4 font-bold">{formatMoney(t.budget)}</td>
                <td className="p-4">{t.members?.length || 0} / {t.groupSize}</td>
                <td className="p-4"><span className={badge(t.status)}>{t.status}</span></td>
              </tr>
            ))}
          </Table>
        )}

        {activeTab === 'messages' && (
          <Table head={['From', 'To', 'Message', 'Trip', 'Date']} empty={messages.length ? null : 'No user messages yet.'}>
            {messages.map((m) => (
              <tr key={m._id} className="hover:bg-[#FFF7F9] align-top">
                <td className="p-4">{m.sender?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{m.sender?.email || ''}</span></td>
                <td className="p-4">{m.recipient?.fullName || '—'}<span className="block text-xs text-[#7A8494]">{m.recipient?.email || ''}</span></td>
                <td className="p-4 max-w-md"><span className="line-clamp-3">{m.text || m.content || m.message || ''}</span></td>
                <td className="p-4">{m.trip?.title || '—'}</td>
                <td className="p-4 whitespace-nowrap">{formatDate(m.createdAt)}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>

      {/* Customer detail drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-[80] bg-black/45" onClick={() => setSelectedCustomer(null)}>
          <aside
            className="absolute right-0 top-0 h-full w-full max-w-xl bg-white shadow-2xl overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-display font-extrabold">{detailCustomer?.fullName || detailCustomer?.name}</h3>
                <p className="text-sm text-[#5B6575]">{detailCustomer?.email} • {detailCustomer?.city || 'India'} • {detailCustomer?.travelStyle || 'Traveller'}</p>
                <p className="text-sm text-[#5B6575] mt-1">
                  Role: <strong className="uppercase">{detailCustomer?.role}</strong> • {detailCustomer?.verified ? 'Verified' : 'Unverified'}
                  {detailCustomer?.createdAt ? ` • Joined ${formatDate(detailCustomer.createdAt)}` : ''}
                </p>
                {detailCustomer?.bio && <p className="text-sm text-[#3D4654] mt-2">{detailCustomer.bio}</p>}
                {(detailCustomer?.interests || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {detailCustomer.interests.map((i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-[#FFF1F4] text-xs font-semibold text-[#3D4654]">{i}</span>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="p-2 rounded-full border border-[#E3E8EF] hover:border-[#FF3355] hover:text-[#FF3355]" aria-label="Close customer detail">
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading && <p className="text-sm text-[#7A8494] mt-6">Loading full customer record…</p>}

            {detail && (
              <>
                <div className="grid grid-cols-3 gap-3 mt-5 text-center">
                  {[
                    ['Bookings', detail.summary?.bookingsCount ?? detail.bookings?.length ?? 0],
                    ['Total spent (paid)', formatMoney(detail.summary?.totalSpent || 0)],
                    ['Messages', detail.summary?.messagesCount ?? detail.messages?.length ?? 0],
                  ].map(([label, value]) => (
                    <div key={label} className="p-3 bg-[#FFF7F9] border border-[#F6E3E9] rounded-2xl">
                      <span className="font-extrabold block">{value}</span>
                      <span className="text-xs text-[#5B6575]">{label}</span>
                    </div>
                  ))}
                </div>

                <Section title={`Bookings (${detail.bookings?.length || 0})`}>
                  {(detail.bookings || []).length === 0 ? <p className="text-sm text-[#7A8494]">No bookings.</p> :
                    detail.bookings.map((b) => (
                      <div key={b._id} className="flex items-center justify-between gap-3 py-2 border-b border-[#EEF1F5] text-sm">
                        <span><strong className="font-mono text-[#FF3355]">{b.bookingReference || b._id}</strong>
                          <span className="block text-xs text-[#7A8494]">{b.event?.title || b.stay?.name || b.bookingType} • {formatDate(b.checkInDate || b.createdAt)}</span></span>
                        <span className="text-right"><strong>{formatMoney(b.totalAmount)}</strong>
                          <span className="block"><span className={badge(b.paymentStatus)}>{b.paymentStatus || 'pending'}</span></span></span>
                      </div>
                    ))}
                </Section>

                <Section title={`Payments (${detail.payments?.length || 0})`}>
                  {(detail.payments || []).length === 0 ? <p className="text-sm text-[#7A8494]">No payments.</p> :
                    detail.payments.map((p) => (
                      <div key={p._id} className="flex items-center justify-between gap-3 py-2 border-b border-[#EEF1F5] text-sm">
                        <span className="font-mono text-xs">{p.razorpayPaymentId || p.razorpayOrderId || p._id}
                          <span className="block text-xs text-[#7A8494]">{formatDate(p.createdAt)}</span></span>
                        <span className="text-right"><strong>{formatMoney(p.amount ?? (p.amountPaise || 0) / 100)}</strong>
                          <span className="block"><span className={badge(p.status)}>{p.status === 'demo' ? 'DEMO' : p.status}</span></span></span>
                      </div>
                    ))}
                </Section>

                <Section title={`Trips created (${detail.tripsCreated?.length || 0}) • joined (${detail.tripsJoined?.length || 0})`}>
                  {[...(detail.tripsCreated || []), ...(detail.tripsJoined || [])].length === 0
                    ? <p className="text-sm text-[#7A8494]">No trips.</p>
                    : [...(detail.tripsCreated || []), ...(detail.tripsJoined || [])].map((t) => (
                      <div key={t._id} className="py-2 border-b border-[#EEF1F5] text-sm">
                        <strong>{t.title}</strong>
                        <span className="block text-xs text-[#7A8494]">{t.fromCity} → {t.toCity} • {formatDate(t.startDate)} • {formatMoney(t.budget)}/person</span>
                      </div>
                    ))}
                </Section>

                <Section title={`Expenses (${detail.expenses?.length || 0})`}>
                  {(detail.expenses || []).length === 0 ? <p className="text-sm text-[#7A8494]">No expenses.</p> :
                    detail.expenses.map((e) => (
                      <div key={e._id} className="flex items-center justify-between py-2 border-b border-[#EEF1F5] text-sm">
                        <span>{e.title || e.description || e.category || 'Expense'}
                          <span className="block text-xs text-[#7A8494]">{formatDate(e.date || e.createdAt)}</span></span>
                        <strong>{formatMoney(e.amount)}</strong>
                      </div>
                    ))}
                </Section>

                <Section title={`Messages (${detail.messages?.length || 0})`}>
                  {(detail.messages || []).length === 0 ? <p className="text-sm text-[#7A8494]">No messages.</p> :
                    detail.messages.slice(0, 20).map((m) => (
                      <div key={m._id} className="py-2 border-b border-[#EEF1F5] text-sm">
                        <span className="text-xs text-[#7A8494]">{m.sender?.fullName || 'Customer'} → {m.recipient?.fullName || '—'} • {formatDate(m.createdAt)}</span>
                        <span className="block">{m.text || m.content || m.message || ''}</span>
                      </div>
                    ))}
                </Section>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

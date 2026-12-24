import React, { useState, useEffect, useId } from 'react';
import { 
  X, Check, Calendar, Users, ShieldCheck, Sparkles, CreditCard, 
  Download, Printer, ArrowRight, ArrowLeft, Building2, MapPin, 
  CheckCircle2, Clock, AlertCircle, Info, ChevronRight,
  Train, Bus, Plane, ExternalLink
} from 'lucide-react';
import { bookingsAPI, paymentsAPI, formatMoney, formatDate } from '../../services/api';
import { useAuth } from '../../context/AuthContext';


/* ------------------------------------------------------------------ */
/* External train / bus / flight booking links.                        */
/* TripShare does NOT sell transport tickets: these links open the     */
/* official/partner site in a new tab, where the traveller searches,   */
/* pays and receives the ticket. Route/date are prefilled only where   */
/* the external site accepts them in the URL:                          */
/*  - redBus: /bus-tickets/<from>-to-<to>?fromCityName&toCityName      */
/*    &onward=DD-Mon-YYYY (redBus also uses numeric city IDs, which    */
/*    we cannot know for every city, so confirm the route there).      */
/*  - Google Flights: ?q=Flights from <from> to <to> on <date>.        */
/*  - IRCTC: its train search does not accept prefilled links, so we   */
/*    link to the official search and show the route/date to enter.    */
/* ------------------------------------------------------------------ */

const cleanCityName = (value) =>
  String(value || '').split(',')[0].replace(/\([^)]*\)/g, '').trim();

const slugifyCity = (value) =>
  cleanCityName(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const toRedBusDate = (isoDate) => {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
};

export function buildExternalTransportLinks({ from, to, date }) {
  const fromCity = cleanCityName(from);
  const toCity = cleanCityName(to);
  const redBusDate = toRedBusDate(date);
  return {
    // Official IRCTC train search (no prefill params supported).
    irctc: 'https://www.irctc.co.in/nget/train-search',
    redBus:
      `https://www.redbus.in/bus-tickets/${slugifyCity(fromCity)}-to-${slugifyCity(toCity)}` +
      `?fromCityName=${encodeURIComponent(fromCity)}&toCityName=${encodeURIComponent(toCity)}` +
      (redBusDate ? `&onward=${redBusDate}&doj=${redBusDate}` : ''),
    googleFlights:
      'https://www.google.com/travel/flights?q=' +
      encodeURIComponent(`Flights from ${fromCity} to ${toCity}${date ? ` on ${date}` : ''}`) +
      '&hl=en&curr=INR'
  };
}

export function ExternalTransportBooking({ to, defaultFrom = '', defaultDate = '' }) {
  const toCity = cleanCityName(to);
  const fieldId = useId().replace(/:/g, '');
  const [fromCity, setFromCity] = useState(cleanCityName(defaultFrom) || 'Delhi');
  const [travelDate, setTravelDate] = useState(
    defaultDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  if (!toCity) return null;

  const links = buildExternalTransportLinks({ from: fromCity, to: toCity, date: travelDate });
  const routeReady = Boolean(cleanCityName(fromCity));
  const prettyDate = travelDate
    ? new Date(`${travelDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  const options = [
    {
      key: 'train',
      icon: Train,
      title: 'Train — IRCTC (official)',
      href: links.irctc,
      note: `Opens IRCTC train search. Enter ${fromCity || 'your city'} \u2192 ${toCity}${prettyDate ? `, ${prettyDate}` : ''} there \u2014 IRCTC does not accept prefilled links.`
    },
    {
      key: 'bus',
      icon: Bus,
      title: 'Bus — redBus',
      href: links.redBus,
      note: `Prefilled ${fromCity || '\u2026'} \u2192 ${toCity}${prettyDate ? `, ${prettyDate}` : ''}. Confirm route and date on redBus before paying.`
    },
    {
      key: 'flight',
      icon: Plane,
      title: 'Flight — Google Flights',
      href: links.googleFlights,
      note: `Prefilled ${fromCity || '\u2026'} \u2192 ${toCity}${prettyDate ? `, ${prettyDate}` : ''}. You book with the airline/site Google Flights shows.`
    }
  ];

  return (
    <section aria-label={`External train, bus and flight booking to ${toCity}`} className="bg-white border border-[#e8ecf2] rounded-2xl p-4 sm:p-5 shadow-sm">
      <h3 className="text-sm font-bold text-[#14181F]">
        Getting to {toCity}: train, bus &amp; flight tickets
      </h3>
      <p className="text-xs text-[#5B6575] mt-1 leading-relaxed">
        <span className="font-semibold text-[#FF3355]">External booking:</span> TripShare does not sell
        transport tickets. These links open the official/partner site in a new tab, where you search,
        pay and get your ticket.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
        <div>
          <label htmlFor={`ext-from-${fieldId}`} className="block text-xs font-semibold text-[#14181F] mb-1">
            Travelling from
          </label>
          <input
            id={`ext-from-${fieldId}`}
            type="text"
            value={fromCity}
            onChange={(e) => setFromCity(e.target.value)}
            placeholder="Your starting city, e.g. Delhi"
            className="input-field text-sm py-2.5"
          />
        </div>
        <div>
          <label htmlFor={`ext-date-${fieldId}`} className="block text-xs font-semibold text-[#14181F] mb-1">
            Travel date
          </label>
          <input
            id={`ext-date-${fieldId}`}
            type="date"
            value={travelDate}
            min={new Date().toISOString().split('T')[0]}
            onChange={(e) => setTravelDate(e.target.value)}
            className="input-field text-sm py-2.5"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
        {options.map(({ key, icon: Icon, title, href, note }) => (
          <a
            key={key}
            href={routeReady ? href : undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!routeReady}
            onClick={(e) => { if (!routeReady) e.preventDefault(); }}
            className={`block rounded-xl border border-[#e8ecf2] bg-white p-3.5 transition-all hover:border-[#FF3355] hover:shadow-md ${routeReady ? '' : 'opacity-50 cursor-not-allowed'}`}
          >
            <span className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#FFF1F4] text-[#FF3355] flex items-center justify-center flex-shrink-0">
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-[#14181F] flex items-center gap-1">
                {title}
                <ExternalLink className="w-3 h-3 text-[#FF3355]" />
              </span>
            </span>
            <span className="block text-[11px] text-[#5B6575] leading-relaxed mt-2">{note}</span>
          </a>
        ))}
      </div>
      {!routeReady && (
        <p className="text-[11px] text-[#FF3355] mt-2">Enter your starting city to enable these external search links.</p>
      )}
    </section>
  );
}

export default function MultiStepBookingModal({
  isOpen,
  onClose,
  item, // Can be an experience (event) or stay
  itemType = 'experience', // 'experience' | 'stay'
  onBookingSuccess
}) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 2: Date
  const [selectedDate, setSelectedDate] = useState(
    item?.date ? new Date(item.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  );
  const [checkOutDate, setCheckOutDate] = useState(
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Step 3: Guests
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [selectedRoomType, setSelectedRoomType] = useState(
    item?.roomTypes?.[0]?.title || 'Standard Room'
  );

  // Step 4: Options / Add-ons
  const availableAddOns = itemType === 'stay' ? [
    { id: 'breakfast', title: 'Buffet Breakfast & High Tea', price: 650, selected: true },
    { id: 'airport', title: 'Private Volvo / Station Cab Pickup', price: 1200, selected: false },
    { id: 'spa', title: 'Himalayan Ayurvedic Spa Session', price: 1800, selected: false }
  ] : [
    { id: 'gear', title: 'Alpine Trekking Pole & Gaiters Rental', price: 600, selected: true },
    { id: 'gopro', title: 'GoPro HD Expedition Video Reel Pack', price: 800, selected: false },
    { id: 'insurance', title: 'Adventure Travel Rescue Protection', price: 450, selected: true }
  ];

  const [selectedAddOns, setSelectedAddOns] = useState(
    availableAddOns.filter((a) => a.selected)
  );

  // Step 5: Customer Information
  const [customerInfo, setCustomerInfo] = useState({
    fullName: '',
    email: '',
    phone: '',
    specialRequests: ''
  });

  // Step 7: Payment (Razorpay real mode or clearly-labelled demo mode)
  // Step 8: Completed Booking Voucher
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(null); // {enabled, demo, keyId}
  const [paymentOrder, setPaymentOrder] = useState(null);
  const [paymentState, setPaymentState] = useState('idle'); // checking|ready|processing|paid|demo-done|error
  const [paymentError, setPaymentError] = useState('');

  // When a booking exists and we reach the payment step, ask the server
  // whether real Razorpay is connected or we are in demo mode.
  useEffect(() => {
    if (step !== 7 || !confirmedBooking || paymentConfig) return;
    let cancelled = false;
    (async () => {
      setPaymentState('checking');
      setPaymentError('');
      try {
        const config = await paymentsAPI.getConfig();
        if (cancelled) return;
        setPaymentConfig(config);
        setPaymentState('ready');
      } catch (err) {
        if (cancelled) return;
        setPaymentState('error');
        setPaymentError('Could not reach the payment server. Your booking is saved but NOT paid yet — please check your connection and tap Retry.');
      }
    })();
    return () => { cancelled = true; };
  }, [step, confirmedBooking, paymentConfig]);

  const loadRazorpayScript = () => new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  const finishPayment = (state, booking) => {
    setPaymentState(state);
    if (booking) setConfirmedBooking((b) => ({ ...b, ...booking }));
    setStep(8);
    if (onBookingSuccess) onBookingSuccess(booking || confirmedBooking);
  };

  const handlePayNow = async () => {
    if (!confirmedBooking?._id) return;
    setPaymentState('processing');
    setPaymentError('');
    try {
      const order = paymentOrder || await paymentsAPI.createOrder(confirmedBooking._id);
      setPaymentOrder(order);

      if (order.demo || paymentConfig?.demo || !paymentConfig?.enabled) {
        // Demo mode: record a demo payment. No real money moves.
        const res = await paymentsAPI.demoConfirm({
          bookingId: confirmedBooking._id,
          paymentId: order.paymentId,
          orderId: order.orderId
        });
        finishPayment('demo-done', res.booking);
        return;
      }

      // Real mode: Razorpay Checkout, then server-side signature verify.
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setPaymentState('error');
        setPaymentError('Razorpay Checkout could not be loaded. Your booking is saved but NOT paid yet.');
        return;
      }
      const rzp = new window.Razorpay({
        key: order.keyId || paymentConfig.keyId,
        amount: order.amountPaise,
        currency: order.currency || 'INR',
        order_id: order.orderId,
        name: 'TripShare India',
        description: item.title || item.name || 'TripShare booking',
        prefill: { name: customerInfo.fullName, email: customerInfo.email, contact: customerInfo.phone },
        theme: { color: '#FF3355' },
        handler: async (response) => {
          try {
            const res = await paymentsAPI.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: confirmedBooking._id
            });
            finishPayment('paid', res.booking);
          } catch (err) {
            setPaymentState('error');
            setPaymentError(err.message || 'Payment verification failed. If money was deducted, contact support with your booking reference — do not pay again.');
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentState('ready');
            setPaymentError('Payment window closed — no payment was completed. Your booking is saved and unpaid.');
          }
        }
      });
      rzp.on('payment.failed', () => {
        setPaymentState('error');
        setPaymentError('Razorpay reported the payment failed. No successful payment was recorded for this booking.');
      });
      rzp.open();
    } catch (err) {
      setPaymentState('error');
      setPaymentError(err.message || 'Payment could not be started. Your booking is saved but NOT paid yet.');
    }
  };

  if (!isOpen || !item) return null;

  // Pricing calculations
  const totalGuests = adults + children;
  const nights = itemType === 'stay' ? Math.max(1, Math.round((new Date(checkOutDate) - new Date(selectedDate)) / (1000 * 60 * 60 * 24))) : 1;
  const unitPrice = itemType === 'stay' ? (item.pricePerNight || 3000) : (item.price || 1500);
  const basePrice = itemType === 'stay' ? unitPrice * nights : unitPrice * adults;
  const addOnsTotal = selectedAddOns.reduce((sum, a) => sum + a.price, 0);
  const taxes = Math.round((basePrice + addOnsTotal) * 0.12); // 12% GST
  const serviceFee = Math.round((basePrice + addOnsTotal) * 0.05); // 5% platform fee
  const discount = step >= 6 ? 400 : 0; // TripShare welcome voucher discount
  const finalTotal = Math.max(0, basePrice + addOnsTotal + taxes + serviceFee - discount);

  const toggleAddOn = (addon) => {
    if (selectedAddOns.some((a) => a.id === addon.id)) {
      setSelectedAddOns(selectedAddOns.filter((a) => a.id !== addon.id));
    } else {
      setSelectedAddOns([...selectedAddOns, addon]);
    }
  };

  const handleNextStep = () => {
    setError('');
    if (step === 2 && !selectedDate) {
      setError('Please select a travel / check-in date.');
      return;
    }
    if (step === 5) {
      if (!customerInfo.fullName.trim() || !customerInfo.email.trim() || !customerInfo.phone.trim()) {
        setError('Please fill in all required customer details.');
        return;
      }
      if (!customerInfo.email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
    }
    setStep((prev) => prev + 1);
  };

  const handleConfirmAndPay = async () => {
    setLoading(true);
    setError('');
    try {
      const payload = {
        bookingType: itemType,
        eventId: itemType === 'experience' ? item._id : undefined,
        stayId: itemType === 'stay' ? item._id : undefined,
        stayRoomType: selectedRoomType,
        quantity: itemType === 'stay' ? 1 : adults,
        checkInDate: selectedDate,
        checkOutDate: itemType === 'stay' ? checkOutDate : undefined,
        guests: { adults, children },
        addOns: selectedAddOns,
        customerInfo,
        priceBreakdown: {
          basePrice,
          taxes,
          serviceFee,
          discount,
          addOnsTotal,
          totalAmount: finalTotal
        },
        totalAmount: finalTotal,
        paymentMethod: 'pending'
      };

      const res = await bookingsAPI.create(payload);
      if (res.success && res.booking) {
        setConfirmedBooking(res.booking);
        setStep(7); // Pay Now step (Razorpay real mode or demo mode)
      } else {
        setError(res.message || 'Booking could not be created. Please try again.');
      }
    } catch (err) {
      setError(
        item.isSample
          ? 'This is a sample listing shown for preview, so it cannot be booked or paid for. Please pick a live listing once the backend is running.'
          : (err.message || 'Booking could not be created — the server may be unreachable. No payment was taken.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-content max-w-2xl bg-[#0c111c] border border-white/15 p-6 sm:p-8 rounded-3xl shadow-2xl relative overflow-hidden">
        {/* Step Indicator Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-full bg-saffron-500/20 text-saffron-400 font-bold text-xs flex items-center justify-center border border-saffron-500/40">
              {step}/8
            </span>
            <div>
              <h2 className="text-lg font-display font-bold text-white">
                {step === 1 && 'Step 1: Booking Overview'}
                {step === 2 && 'Step 2: Choose Dates'}
                {step === 3 && 'Step 3: Travellers & Room'}
                {step === 4 && 'Step 4: Curated Add-ons'}
                {step === 5 && 'Step 5: Traveller Information'}
                {step === 6 && 'Step 6: Review Price'}
                {step === 7 && 'Step 7: Pay Now'}
                {step === 8 && (paymentState === 'demo-done' ? 'Step 8: Demo Payment Recorded' : 'Step 8: Booking Confirmed!')}
              </h2>
              <p className="text-xs text-white/50">{item.title || item.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Overview */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="ts-on-photo relative h-44 rounded-2xl overflow-hidden border border-white/10">
              <img loading="lazy" decoding="async"
                src={item.heroImage || item.image}
                alt={item.title || item.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
                <div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-saffron-500 text-white font-bold uppercase tracking-wider">
                    {itemType === 'stay' ? item.propertyType : item.category}
                  </span>
                  <h3 className="text-xl font-display font-bold text-white mt-1">{item.title || item.name}</h3>
                  <p className="text-xs text-white/70 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-saffron-400" />
                    {item.city || item.destination}, India
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-white/70 leading-relaxed">
              {item.description?.substring(0, 180)}...
            </p>

            <div className="grid grid-cols-2 gap-3 p-3 bg-white/5 rounded-xl border border-white/5 text-xs">
              <div>
                <span className="text-white/40 block text-[11px]">Price Starts At</span>
                <span className="text-base font-bold text-saffron-400">
                  {formatMoney(itemType === 'stay' ? item.pricePerNight : item.price)}
                </span>
                <span className="text-[10px] text-white/40">{itemType === 'stay' ? '/night' : '/traveller'}</span>
              </div>
              <div>
                <span className="text-white/40 block text-[11px]">Cancellation Policy</span>
                <span className="text-white/80 font-medium">
                  {item.cancellationPolicy || 'Free cancellation up to 48 hrs prior'}
                </span>
              </div>
            </div>

            <ExternalTransportBooking
              to={item.toCity || item.city || item.destination}
              defaultFrom={item.fromCity || user?.city || ''}
              defaultDate={selectedDate}
            />
          </div>
        )}

        {/* STEP 2: Date Selection */}
        {step === 2 && (
          <div className="space-y-4">
            <label className="block text-xs font-semibold text-white/80">
              {itemType === 'stay' ? 'Check-in Date' : 'Expedition / Experience Date'}
            </label>
            <input
              type="date"
              value={selectedDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input-field text-sm"
            />

            {itemType === 'stay' && (
              <>
                <label className="block text-xs font-semibold text-white/80 mt-3">Check-out Date</label>
                <input
                  type="date"
                  value={checkOutDate}
                  min={selectedDate}
                  onChange={(e) => setCheckOutDate(e.target.value)}
                  className="input-field text-sm"
                />
                <div className="p-3 bg-white/5 rounded-xl text-xs text-white/70 flex items-center justify-between">
                  <span>Stay Duration:</span>
                  <span className="font-bold text-azure-400">{nights} Night(s)</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* STEP 3: Guests / Rooms */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
              <div>
                <span className="text-sm font-semibold text-white block">Adults</span>
                <span className="text-xs text-white/50">Age 13+ years</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                >
                  -
                </button>
                <span className="font-bold text-sm w-4 text-center">{adults}</span>
                <button
                  type="button"
                  onClick={() => setAdults((prev) => Math.min(10, prev + 1))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5">
              <div>
                <span className="text-sm font-semibold text-white block">Children</span>
                <span className="text-xs text-white/50">Age 2 - 12 years</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                >
                  -
                </button>
                <span className="font-bold text-sm w-4 text-center">{children}</span>
                <button
                  type="button"
                  onClick={() => setChildren((prev) => Math.min(6, prev + 1))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                >
                  +
                </button>
              </div>
            </div>

            {itemType === 'stay' && item.roomTypes?.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-white/80 mb-2">Select Room Category</label>
                <div className="space-y-2">
                  {item.roomTypes.map((room) => (
                    <div
                      key={room.title}
                      onClick={() => setSelectedRoomType(room.title)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                        selectedRoomType === room.title
                          ? 'bg-saffron-500/10 border-saffron-500 text-white'
                          : 'bg-white/5 border-white/5 hover:border-white/20 text-white/70'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold block">{room.title}</span>
                        <span className="text-[11px] text-white/50">{room.bedType} • {room.size}</span>
                      </div>
                      <span className="text-xs font-bold text-saffron-400">
                        {formatMoney(room.pricePerNight)}/night
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Add-ons */}
        {step === 4 && (
          <div className="space-y-3">
            <p className="text-xs text-white/60 mb-2">
              Enhance your experience with handpicked travel add-ons curated for this trip:
            </p>
            {availableAddOns.map((addon) => {
              const isSelected = selectedAddOns.some((a) => a.id === addon.id);
              return (
                <div
                  key={addon.id}
                  onClick={() => toggleAddOn(addon)}
                  className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-saffron-500/15 border-saffron-500/60 text-white'
                      : 'bg-white/5 border-white/5 hover:border-white/15 text-white/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        isSelected ? 'bg-saffron-500 border-saffron-500 text-white' : 'border-white/20'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <span className="text-xs font-semibold block">{addon.title}</span>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-white">+{formatMoney(addon.price)}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 5: Customer Information */}
        {step === 5 && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1">Primary Guest Full Name *</label>
              <input
                type="text"
                placeholder="e.g. Rahul Sharma"
                value={customerInfo.fullName}
                onChange={(e) => setCustomerInfo({ ...customerInfo, fullName: e.target.value })}
                className="input-field text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-white/80 mb-1">Email Address *</label>
                <input
                  type="email"
                  placeholder="rahul@example.com"
                  value={customerInfo.email}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-white/80 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={customerInfo.phone}
                  onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/80 mb-1">Special Requests / Preferences</label>
              <textarea
                rows={2}
                placeholder="Vegetarian meals, upper deck tent, late check-in..."
                value={customerInfo.specialRequests}
                onChange={(e) => setCustomerInfo({ ...customerInfo, specialRequests: e.target.value })}
                className="input-field text-sm resize-none"
              />
            </div>
          </div>
        )}

        {/* STEP 6: Price Breakdown */}
        {step === 6 && (
          <div className="space-y-4">
            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between text-white/70">
                <span>
                  Base Rate ({itemType === 'stay' ? `${nights} Nights` : `${adults} Guests`})
                </span>
                <span className="font-semibold text-white">{formatMoney(basePrice)}</span>
              </div>
              {addOnsTotal > 0 && (
                <div className="flex items-center justify-between text-white/70">
                  <span>Selected Add-ons</span>
                  <span className="font-semibold text-white">+{formatMoney(addOnsTotal)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-white/70">
                <span>Taxes & GST (12%)</span>
                <span className="font-semibold text-white">+{formatMoney(taxes)}</span>
              </div>
              <div className="flex items-center justify-between text-white/70">
                <span>Platform Service & Safety Fee (5%)</span>
                <span className="font-semibold text-white">+{formatMoney(serviceFee)}</span>
              </div>
              {discount > 0 && (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>TripShare Community Welcome Discount</span>
                  <span className="font-semibold">-{formatMoney(discount)}</span>
                </div>
              )}
              <div className="border-t border-white/10 pt-2 flex items-center justify-between text-sm font-bold text-white">
                <span>Total Amount Payable</span>
                <span className="text-saffron-400 text-base">{formatMoney(finalTotal)}</span>
              </div>
            </div>

            {/* Payment notice */}
            <div className="p-3.5 bg-azure-500/10 border border-azure-500/30 rounded-2xl flex items-start gap-3 text-xs">
              <CreditCard className="w-5 h-5 text-azure-400 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-azure-400 block mb-0.5">Next: secure payment</span>
                <p className="text-white/70">
                  We first create your booking, then take you to payment. If Razorpay is connected you pay securely via Razorpay Checkout; if not, you will see a clearly labelled Demo Mode screen and no real money will be charged.
                  {item.isSample ? ' Note: this is a sample listing for preview and cannot be booked.' : ''}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: Pay Now — Razorpay (real) or Demo Mode */}
        {step === 7 && confirmedBooking && (
          <div className="space-y-4">
            <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-sm space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-white/60">Booking reference</span>
                <span className="font-mono font-bold text-saffron-400">{confirmedBooking.bookingReference || confirmedBooking._id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Amount payable</span>
                <span className="font-bold text-white">{formatMoney(confirmedBooking.totalAmount || finalTotal)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Payment status</span>
                <span className="font-semibold text-amber-400">Unpaid</span>
              </div>
            </div>

            {paymentState === 'checking' && (
              <p className="text-sm text-white/60 flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-saffron-500 border-t-transparent rounded-full animate-spin" />
                Checking payment options…
              </p>
            )}

            {paymentConfig && (paymentConfig.demo || !paymentConfig.enabled) && paymentState !== 'error' && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/40 rounded-2xl text-sm">
                <span className="font-bold text-amber-400 block mb-1">Demo Mode — Razorpay key not connected, no real money will be charged</span>
                <p className="text-white/70">
                  This records a demo payment against your booking so you can see the full flow.
                  It is not a real payment and does not confirm a paid booking.
                </p>
              </div>
            )}

            {paymentConfig?.enabled && !paymentConfig?.demo && paymentState !== 'error' && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-sm">
                <span className="font-bold text-emerald-400 block mb-1">Secure payment via Razorpay</span>
                <p className="text-white/70">Pay by UPI, card or netbanking in the Razorpay Checkout window. Your booking is marked paid only after server verification.</p>
              </div>
            )}

            {paymentError && (
              <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-sm text-rose-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{paymentError}</span>
              </div>
            )}

            <div className="flex items-center gap-3">
              {paymentState === 'error' && !paymentConfig ? (
                <button type="button" onClick={() => { setPaymentConfig(null); setPaymentState('idle'); }} className="flex-1 btn-saffron text-sm py-3 rounded-xl font-bold">
                  Retry payment check
                </button>
              ) : (
                <button
                  type="button"
                  disabled={paymentState === 'checking' || paymentState === 'processing' || !paymentConfig}
                  onClick={handlePayNow}
                  className="flex-1 btn-saffron text-sm py-3 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4" />
                  {paymentState === 'processing'
                    ? 'Processing…'
                    : paymentConfig && (paymentConfig.demo || !paymentConfig.enabled)
                      ? 'Confirm Demo Payment (no real money)'
                      : `Pay Now ${formatMoney(confirmedBooking.totalAmount || finalTotal)} with Razorpay`}
                </button>
              )}
              <button type="button" onClick={onClose} className="btn-outline text-sm py-3 px-4 rounded-xl font-semibold">
                Pay Later
              </button>
            </div>
          </div>
        )}

        {/* STEP 8: Booking Confirmed & Printable Voucher */}
        {step === 8 && confirmedBooking && (
          <div className="space-y-4 print:p-0">
            <div className="text-center py-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-2 border border-emerald-500/40 animate-bounce">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-display font-bold text-white">
                {paymentState === 'demo-done' ? 'Demo Payment Recorded (DEMO)' : 'Payment Successful — Booking Confirmed!'}
              </h3>
              <p className="text-xs text-white/60">
                {paymentState === 'demo-done'
                  ? 'DEMO MODE: no real money was charged and this is not a paid booking. Connect Razorpay keys to accept real payments.'
                  : `Your payment was verified. Booking details for ${confirmedBooking.customerInfo?.email || 'your email'} are below.`}
              </p>
            </div>

            {/* Voucher Card */}
            <div className="p-4 bg-[#080d16] border border-white/15 rounded-2xl space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div>
                  <span className="text-[10px] uppercase font-bold text-white/40 block">Booking Reference</span>
                  <span className="text-base font-mono font-bold text-saffron-400 tracking-wider">
                    {confirmedBooking.bookingReference}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-white/40 block">Status</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold uppercase text-[10px]">
                    {confirmedBooking.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-white/80">
                <div>
                  <span className="text-white/40 block text-[10px]">Item</span>
                  <span className="font-semibold text-white">{item.title || item.name}</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">Date</span>
                  <span className="font-semibold text-white">{formatDate(confirmedBooking.checkInDate)}</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">Lead Traveller</span>
                  <span className="font-semibold text-white">{confirmedBooking.customerInfo?.fullName}</span>
                </div>
                <div>
                  <span className="text-white/40 block text-[10px]">{paymentState === 'demo-done' ? 'Demo Amount (not charged)' : 'Total Paid'}</span>
                  <span className="font-bold text-emerald-400">{formatMoney(confirmedBooking.totalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Voucher Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={handlePrint}
                className="flex-1 btn-outline text-xs py-2.5 rounded-xl flex items-center justify-center gap-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save Voucher</span>
              </button>
              <button
                onClick={onClose}
                className="flex-1 btn-saffron text-xs py-2.5 rounded-xl flex items-center justify-center gap-2 font-semibold"
              >
                <span>View My Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <ExternalTransportBooking
              to={item.toCity || item.city || item.destination}
              defaultFrom={item.fromCity || user?.city || ''}
              defaultDate={selectedDate}
            />
          </div>
        )}

        {/* Step Navigation Controls */}
        {step < 7 && (
          <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => prev - 1)}
                className="btn-outline text-xs py-2 px-4 rounded-xl flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <div />
            )}

            {step < 6 ? (
              <button
                type="button"
                onClick={handleNextStep}
                className="btn-saffron text-xs py-2 px-5 rounded-xl flex items-center gap-1.5 font-semibold"
              >
                <span>Continue</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleConfirmAndPay}
                className="btn-saffron text-xs py-2.5 px-6 rounded-xl flex items-center gap-2 font-bold shadow-saffron"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Creating booking…</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-300" />
                    <span>Create Booking &amp; Pay {formatMoney(finalTotal)}</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

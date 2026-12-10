import { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  MapPin,
  PackageCheck,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import {
  formatINR,
  calculateCartTotals,
  generateOrderId,
} from '../utils/helpers';

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  upiId: '',
  cardName: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvv: '',
};

/**
 * Checkout modal styled with Stitch Warm Parchment + Lagoon Teal tokens.
 * Collects shipping details (auto-filled when signed in), payment method (UPI, Card, COD)
 * with validation, simulated payment animation, and Order Confirmation screen.
 */
export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  userProfile,
  onPlaceOrder,
  onTrackOrder,
}) {
  // Pre-fill shipping details from saved userProfile when mounted, while allowing manual edits
  const [form, setForm] = useState(() =>
    userProfile
      ? {
          ...INITIAL_FORM,
          fullName: userProfile.fullName || '',
          phone: userProfile.phone || '',
          email: userProfile.email || '',
          address: userProfile.address || '',
          city: userProfile.city || '',
          state: userProfile.state || '',
          pincode: userProfile.pincode || '',
        }
      : INITIAL_FORM
  );
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'cod'
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  // Allow Escape key to close when not mid-payment
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isProcessing, onClose]);

  if (!isOpen) return null;

  const totals = calculateCartTotals(cartItems);

  // Formats 16-digit card input with spaces every 4 digits
  const handleCardNumberChange = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    const formatted = digits.replace(/(.{4})/g, '$1 ').trim();
    updateField('cardNumber', formatted);
  };

  // Formats expiry date as MM/YY
  const handleExpiryChange = (value) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    const formatted =
      digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    updateField('cardExpiry', formatted);
  };

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Validates shipping fields and active payment method inputs
  const validateForm = () => {
    const newErrors = {};

    if (form.fullName.trim().length < 2) {
      newErrors.fullName = 'Please enter your full name.';
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      newErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = 'Enter a valid email address.';
    }
    if (form.address.trim().length < 5) {
      newErrors.address = 'Enter your house no., street, and locality.';
    }
    if (form.city.trim().length < 2) {
      newErrors.city = 'Enter your city.';
    }
    if (form.state.trim().length < 2) {
      newErrors.state = 'Enter your state.';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      newErrors.pincode = 'Enter a valid 6-digit PIN code.';
    }

    if (paymentMethod === 'upi') {
      if (!/^[\w.-]+@[\w.-]+$/.test(form.upiId.trim())) {
        newErrors.upiId = 'Enter a valid UPI ID (e.g., name@okicici).';
      }
    } else if (paymentMethod === 'card') {
      const rawCard = form.cardNumber.replace(/\s/g, '');
      if (!/^\d{16}$/.test(rawCard)) {
        newErrors.cardNumber = 'Enter a valid 16-digit card number.';
      }
      if (form.cardName.trim().length < 2) {
        newErrors.cardName = 'Enter the name printed on the card.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.cardExpiry.trim())) {
        newErrors.cardExpiry = 'Use MM/YY format.';
      }
      if (!/^\d{3,4}$/.test(form.cardCvv.trim())) {
        newErrors.cardCvv = 'Enter 3 or 4 digit CVV.';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Builds the order object, triggers brief processing animation, and saves via parent callback
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm() || isProcessing) return;

    setIsProcessing(true);

    // Snapshot order details before cart is cleared
    const nowIso = new Date().toISOString();
    const estimatedDate = new Date(
      Date.now() + 4 * 24 * 60 * 60 * 1000
    ).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const rawCardDigits = form.cardNumber.replace(/\s/g, '');
    const paymentLabel =
      paymentMethod === 'upi'
        ? `UPI (${form.upiId.trim()})`
        : paymentMethod === 'card'
          ? `Card •••• ${rawCardDigits.slice(-4)}`
          : 'Cash on Delivery';

    const newOrder = {
      id: generateOrderId(),
      createdAt: nowIso,
      estimatedDelivery: estimatedDate,
      currentStageIndex: 0, // Starts at "Order Placed"
      cancelled: false,
      stageTimestamps: {
        0: nowIso,
      },
      paymentMethod: paymentLabel,
      customer: {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      },
      items: cartItems.map((item) => ({
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        quantity: item.quantity,
        image: item.image,
      })),
      pricing: {
        ...totals,
      },
    };

    // Simulated payment gateway delay (1.4s)
    setTimeout(() => {
      onPlaceOrder(newOrder);
      setIsProcessing(false);
      setConfirmedOrder(newOrder);
      setForm(INITIAL_FORM);
    }, 1400);
  };

  const inputClass = (hasError) =>
    `w-full rounded-[8px] border bg-surface-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline transition focus:bg-surface-lowest focus:outline-none focus:ring-2 ${
      hasError
        ? 'border-error focus:ring-error/20'
        : 'border-outline-variant focus:border-primary focus:ring-primary/20'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/65 p-4 backdrop-blur-sm"
      onClick={() => {
        if (!isProcessing) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Checkout"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-lowest text-on-surface shadow-2xl custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-outline-variant bg-surface-lowest/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="font-display text-lg font-bold text-on-surface">
              {confirmedOrder ? 'Order Confirmed' : 'Secure Checkout'}
            </h2>
          </div>
          {!isProcessing && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="rounded-[8px] p-1.5 text-on-surface-variant hover:bg-surface-low hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* --- SCREEN 1: ORDER CONFIRMATION --- */}
        {confirmedOrder ? (
          <div className="p-6 sm:p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success-container text-success">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <span className="mt-4 inline-block rounded-[4px] bg-success-container px-3 py-1 font-mono text-xs font-bold text-success">
              PAYMENT SUCCESSFUL
            </span>

            <h3 className="font-display mt-3 text-2xl font-bold text-on-surface sm:text-3xl">
              Thank you, {confirmedOrder.customer.fullName.split(' ')[0]}!
            </h3>
            <p className="mt-2 text-sm text-on-surface-variant">
              Your order{' '}
              <strong className="font-mono text-on-surface">
                {confirmedOrder.id}
              </strong>{' '}
              has been placed and is being prepared.
            </p>

            {/* Confirmation Details Box */}
            <div className="mx-auto mt-6 max-w-lg rounded-[12px] border border-outline-variant bg-surface-low p-5 text-left text-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Order ID
                  </p>
                  <p className="font-mono font-bold text-on-surface">
                    {confirmedOrder.id}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Amount Paid
                  </p>
                  <p className="font-mono font-bold text-primary">
                    {formatINR(confirmedOrder.pricing.grandTotal)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Payment Mode
                  </p>
                  <p className="font-semibold text-on-surface">
                    {confirmedOrder.paymentMethod}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                    Estimated Delivery
                  </p>
                  <p className="font-semibold text-on-surface">
                    {confirmedOrder.estimatedDelivery}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-outline-variant pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-outline">
                  Delivering To
                </p>
                <p className="mt-0.5 text-xs font-medium text-on-surface">
                  {confirmedOrder.customer.address},{' '}
                  {confirmedOrder.customer.city},{' '}
                  {confirmedOrder.customer.state} -{' '}
                  {confirmedOrder.customer.pincode}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onTrackOrder}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
              >
                <PackageCheck className="h-4 w-4" />
                Track Delivery Status
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-outline-variant bg-surface-low px-6 py-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          /* --- SCREEN 2: SHIPPING & PAYMENT FORM --- */
          <form onSubmit={handleSubmit} noValidate className="p-6">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left Column: Shipping + Payment */}
              <div className="space-y-6 lg:col-span-7">
                {/* Section 1: Shipping Details */}
                <section>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <h3 className="font-display text-base font-bold text-on-surface">
                        1. Shipping &amp; Contact Details
                      </h3>
                    </div>
                    {userProfile && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-primary-container px-2.5 py-0.5 text-[11px] font-bold text-on-primary-container">
                        <UserCheck className="h-3 w-3" />
                        Pre-filled from profile
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        value={form.fullName}
                        onChange={(e) =>
                          updateField('fullName', e.target.value)
                        }
                        placeholder="e.g., Priya Nair"
                        className={inputClass(errors.fullName)}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-error">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                        Mobile Number *
                      </label>
                      <input
                        type="tel"
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) =>
                          updateField(
                            'phone',
                            e.target.value.replace(/\D/g, '')
                          )
                        }
                        placeholder="10-digit number"
                        className={inputClass(errors.phone)}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-error">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="priya@example.com"
                        className={inputClass(errors.email)}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-error">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                        Street Address / Flat / Landmark *
                      </label>
                      <input
                        type="text"
                        value={form.address}
                        onChange={(e) => updateField('address', e.target.value)}
                        placeholder="Flat 304, Palm Grove Residency, MG Road"
                        className={inputClass(errors.address)}
                      />
                      {errors.address && (
                        <p className="mt-1 text-xs text-error">
                          {errors.address}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                        City *
                      </label>
                      <input
                        type="text"
                        value={form.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        placeholder="Bengaluru"
                        className={inputClass(errors.city)}
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-error">
                          {errors.city}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          State *
                        </label>
                        <input
                          type="text"
                          value={form.state}
                          onChange={(e) => updateField('state', e.target.value)}
                          placeholder="Karnataka"
                          className={inputClass(errors.state)}
                        />
                        {errors.state && (
                          <p className="mt-1 text-xs text-error">
                            {errors.state}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          PIN Code *
                        </label>
                        <input
                          type="text"
                          maxLength={6}
                          value={form.pincode}
                          onChange={(e) =>
                            updateField(
                              'pincode',
                              e.target.value.replace(/\D/g, '')
                            )
                          }
                          placeholder="560001"
                          className={`${inputClass(errors.pincode)} font-mono`}
                        />
                        {errors.pincode && (
                          <p className="mt-1 text-xs text-error">
                            {errors.pincode}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Section 2: Interactive Payment Method Selector */}
                <section className="border-t border-outline-variant pt-5">
                  <h3 className="font-display mb-3 text-base font-bold text-on-surface">
                    2. Payment Method
                  </h3>

                  <div className="grid grid-cols-3 gap-2.5">
                    {[
                      { id: 'upi', label: 'UPI', icon: Smartphone },
                      { id: 'card', label: 'Card', icon: CreditCard },
                      { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(id);
                          setErrors({});
                        }}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-[8px] border p-3 text-center text-xs font-semibold transition ${
                          paymentMethod === id
                            ? 'border-primary bg-primary-container text-on-primary-container ring-1 ring-primary'
                            : 'border-outline-variant bg-surface-low/60 text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  {/* UPI Input Panel */}
                  {paymentMethod === 'upi' && (
                    <div className="mt-4 rounded-[12px] border border-outline-variant bg-surface-low/60 p-4">
                      <label className="mb-1.5 block text-xs font-semibold text-on-surface-variant">
                        Enter UPI ID *
                      </label>
                      <input
                        type="text"
                        value={form.upiId}
                        onChange={(e) => updateField('upiId', e.target.value)}
                        placeholder="yourname@okicici"
                        className={inputClass(errors.upiId)}
                      />
                      {errors.upiId && (
                        <p className="mt-1 text-xs text-error">
                          {errors.upiId}
                        </p>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium text-on-surface-variant">
                          Quick suffix:
                        </span>
                        {['@okicici', '@ybl', '@paytm'].map((suffix) => (
                          <button
                            key={suffix}
                            type="button"
                            onClick={() => {
                              const prefix =
                                form.upiId.split('@')[0] || 'shopease';
                              updateField('upiId', `${prefix}${suffix}`);
                            }}
                            className="rounded-[4px] border border-outline-variant bg-surface-lowest px-2.5 py-1 font-mono text-[11px] font-bold text-on-surface hover:border-primary hover:text-primary"
                          >
                            {suffix}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Credit/Debit Card Input Panel */}
                  {paymentMethod === 'card' && (
                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-[12px] border border-outline-variant bg-surface-low/60 p-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          Card Number *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={form.cardNumber}
                          onChange={(e) =>
                            handleCardNumberChange(e.target.value)
                          }
                          placeholder="4532 8910 2345 6789"
                          className={`${inputClass(errors.cardNumber)} font-mono`}
                        />
                        {errors.cardNumber && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardNumber}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          Cardholder Name *
                        </label>
                        <input
                          type="text"
                          value={form.cardName}
                          onChange={(e) =>
                            updateField('cardName', e.target.value)
                          }
                          placeholder="Name on card"
                          className={inputClass(errors.cardName)}
                        />
                        {errors.cardName && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          Expiry (MM/YY) *
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          value={form.cardExpiry}
                          onChange={(e) => handleExpiryChange(e.target.value)}
                          placeholder="08/29"
                          className={`${inputClass(errors.cardExpiry)} font-mono`}
                        />
                        {errors.cardExpiry && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardExpiry}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                          CVV *
                        </label>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={form.cardCvv}
                          onChange={(e) =>
                            updateField(
                              'cardCvv',
                              e.target.value.replace(/\D/g, '')
                            )
                          }
                          placeholder="•••"
                          className={`${inputClass(errors.cardCvv)} font-mono`}
                        />
                        {errors.cardCvv && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardCvv}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Cash on Delivery Info */}
                  {paymentMethod === 'cod' && (
                    <div className="mt-4 rounded-[12px] border border-outline-variant bg-primary-container/40 p-4 text-xs leading-relaxed text-on-surface">
                      <strong>Cash / Pay-on-Delivery:</strong> Pay{' '}
                      <strong className="font-mono">
                        {formatINR(totals.grandTotal)}
                      </strong>{' '}
                      via cash or UPI QR scanner when our delivery executive
                      hands over your parcel.
                    </div>
                  )}
                </section>
              </div>

              {/* Right Column: Order Summary & Submit CTA */}
              <div className="lg:col-span-5">
                <div className="sticky top-20 rounded-[12px] border border-outline-variant bg-surface-low p-5">
                  <h3 className="font-display text-base font-bold text-on-surface">
                    Order Summary ({cartItems.length}{' '}
                    {cartItems.length === 1 ? 'item' : 'items'})
                  </h3>

                  <div className="mt-4 max-h-52 space-y-2.5 overflow-y-auto pr-1 custom-scrollbar">
                    {cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-on-surface">
                            {item.name}
                          </p>
                          <p className="font-mono text-[11px] text-on-surface-variant">
                            Qty {item.quantity} × {formatINR(item.price)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono font-bold text-on-surface">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-2 border-t border-outline-variant pt-4 text-xs text-on-surface-variant">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono font-bold text-on-surface">
                        {formatINR(totals.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST (18%)</span>
                      <span className="font-mono font-bold text-on-surface">
                        {formatINR(totals.gst)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery</span>
                      <span className="font-mono font-bold text-on-surface">
                        {totals.shipping === 0 ? (
                          <span className="text-success">FREE</span>
                        ) : (
                          formatINR(totals.shipping)
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-outline-variant pt-3 text-sm">
                      <span className="font-display font-bold text-on-surface">
                        Total Payable
                      </span>
                      <span className="font-mono text-xl font-bold text-on-surface">
                        {formatINR(totals.grandTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-[8px] bg-primary px-5 py-3.5 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover disabled:cursor-wait disabled:opacity-85"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Processing Payment...
                      </>
                    ) : (
                      <>
                        Pay &amp; Place Order •{' '}
                        <span className="font-mono">
                          {formatINR(totals.grandTotal)}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <p className="mt-3 text-center text-[11px] text-outline">
                    256-bit simulated encrypted checkout • Safe demo transaction
                  </p>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

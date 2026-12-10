import { useState, useEffect, useRef } from 'react';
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
  FileText,
  Landmark,
} from 'lucide-react';
import {
  formatINR,
  calculateCartTotals,
  generateOrderId,
} from '../utils/helpers';
import {
  validateCustomerFields,
  validateUpiId,
  validateCardDetails,
  detectCardNetwork,
  formatCardNumberInput,
  formatCardExpiryInput,
  getInputClassName,
} from '../utils/validation';
import { createAddressEntry, getDefaultAddress } from '../utils/addresses';

const INITIAL_FORM = {
  fullName: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  deliveryNotes: '',
  upiId: '',
  cardName: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvv: '',
  netbankingBank: 'HDFC Bank',
};

const PAYMENT_ERROR_KEYS = [
  'upiId',
  'cardNumber',
  'cardName',
  'cardExpiry',
  'cardCvv',
  'netbankingBank',
];

const NETBANKING_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India',
  'Axis Bank',
  'Kotak Mahindra Bank',
];

/**
 * Checkout modal styled with Stitch Warm Parchment + Lagoon Teal tokens.
 * Supports saved address selection, saving new addresses, shared shipping & payment
 * validation (Luhn + future expiry + strict UPI), promo summaries, and confirmation invoice preview.
 */
export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  appliedPromo = '',
  userProfile,
  savedAddresses = [],
  existingOrders = [],
  onSaveAddress,
  onPlaceOrder,
  onTrackOrder,
  onViewInvoice,
}) {
  const defaultAddress = getDefaultAddress(savedAddresses);
  const initialSource = defaultAddress || userProfile;

  const [form, setForm] = useState(() =>
    initialSource
      ? {
          ...INITIAL_FORM,
          fullName: initialSource.fullName || '',
          phone: initialSource.phone || '',
          email: initialSource.email || '',
          address: initialSource.address || '',
          city: initialSource.city || '',
          state: initialSource.state || '',
          pincode: initialSource.pincode || '',
        }
      : INITIAL_FORM
  );
  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddress?.id || ''
  );
  const [saveToAddressBook, setSaveToAddressBook] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' | 'card' | 'netbanking' | 'cod'
  const [errors, setErrors] = useState({});
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const processingTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (processingTimerRef.current) {
        clearTimeout(processingTimerRef.current);
      }
    };
  }, []);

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

  const totals = calculateCartTotals(cartItems, appliedPromo);
  const cardNetwork = detectCardNetwork(form.cardNumber);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSelectSavedAddress = (addr) => {
    setSelectedAddressId(addr.id);
    setForm((prev) => ({
      ...prev,
      fullName: addr.fullName,
      phone: addr.phone,
      email: addr.email,
      address: addr.address,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of [
        'fullName',
        'phone',
        'email',
        'address',
        'city',
        'state',
        'pincode',
      ]) {
        delete next[key];
      }
      return next;
    });
  };

  const handleSwitchPaymentMethod = (nextMethod) => {
    setPaymentMethod(nextMethod);
    // Preserve shipping validation errors; only clear payment-specific errors
    setErrors((prev) => {
      const next = { ...prev };
      for (const key of PAYMENT_ERROR_KEYS) {
        delete next[key];
      }
      return next;
    });
  };

  const validateForm = () => {
    const newErrors = validateCustomerFields(form);

    if (paymentMethod === 'upi') {
      const upiError = validateUpiId(form.upiId);
      if (upiError) newErrors.upiId = upiError;
    } else if (paymentMethod === 'card') {
      Object.assign(newErrors, validateCardDetails(form));
    } else if (paymentMethod === 'netbanking' && !form.netbankingBank) {
      newErrors.netbankingBank = 'Select a bank to continue.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (cartItems.length === 0 || !validateForm() || isProcessing) return;

    setIsProcessing(true);

    if (saveToAddressBook && onSaveAddress) {
      onSaveAddress(
        createAddressEntry({
          label: 'Other',
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          isDefault: savedAddresses.length === 0,
        })
      );
    }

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
          ? `${cardNetwork || 'Card'} •••• ${rawCardDigits.slice(-4)}`
          : paymentMethod === 'netbanking'
            ? `NetBanking (${form.netbankingBank})`
            : 'Cash on Delivery';

    const newOrder = {
      id: generateOrderId(existingOrders),
      createdAt: nowIso,
      estimatedDelivery: estimatedDate,
      currentStageIndex: 0,
      cancelled: false,
      deliveryNotes: form.deliveryNotes.trim(),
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

    processingTimerRef.current = setTimeout(() => {
      onPlaceOrder(newOrder);
      setIsProcessing(false);
      setConfirmedOrder(newOrder);
      setForm(INITIAL_FORM);
    }, 1100);
  };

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
              {confirmedOrder.paymentMethod === 'Cash on Delivery'
                ? 'ORDER CONFIRMED (COD)'
                : 'PAYMENT SUCCESSFUL'}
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
                    Total Amount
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

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={onTrackOrder}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-primary px-6 py-3 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
              >
                <PackageCheck className="h-4 w-4" />
                Track Delivery Status
              </button>
              {onViewInvoice && (
                <button
                  type="button"
                  onClick={() => onViewInvoice(confirmedOrder)}
                  className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-outline-variant bg-surface-lowest px-5 py-3 text-sm font-semibold text-on-surface transition hover:bg-surface-low"
                >
                  <FileText className="h-4 w-4 text-primary" />
                  View Tax Invoice
                </button>
              )}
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
                    {initialSource && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] bg-primary-container px-2.5 py-0.5 text-[11px] font-bold text-on-primary-container">
                        <UserCheck className="h-3 w-3" />
                        Pre-filled
                      </span>
                    )}
                  </div>

                  {/* Saved Address Selector Pills */}
                  {savedAddresses.length > 0 && (
                    <div className="mb-4 space-y-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                        Saved Addresses
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {savedAddresses.map((addr) => {
                          const isSelected = selectedAddressId === addr.id;
                          return (
                            <button
                              key={addr.id}
                              type="button"
                              onClick={() => handleSelectSavedAddress(addr)}
                              className={`rounded-[10px] border p-3 text-left text-xs transition ${
                                isSelected
                                  ? 'border-primary bg-primary-container/50 ring-1 ring-primary'
                                  : 'border-outline-variant bg-surface-low/60 hover:border-primary/50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold uppercase text-primary">
                                  {addr.label}
                                </span>
                                {addr.isDefault && (
                                  <span className="rounded-[4px] bg-surface-lowest px-1.5 py-0.5 text-[10px] font-semibold text-on-surface-variant">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate font-bold text-on-surface">
                                {addr.fullName}
                              </p>
                              <p className="truncate text-on-surface-variant">
                                {addr.address}, {addr.city} - {addr.pincode}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-fullName"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        Full Name *
                      </label>
                      <input
                        id="checkout-fullName"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => {
                          setSelectedAddressId('');
                          updateField('fullName', e.target.value);
                        }}
                        aria-invalid={Boolean(errors.fullName)}
                        placeholder="e.g., Priya Nair"
                        className={getInputClassName(errors.fullName)}
                      />
                      {errors.fullName && (
                        <p className="mt-1 text-xs text-error">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-phone"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="checkout-phone"
                        type="tel"
                        maxLength={10}
                        value={form.phone}
                        onChange={(e) => {
                          setSelectedAddressId('');
                          updateField(
                            'phone',
                            e.target.value.replace(/\D/g, '')
                          );
                        }}
                        aria-invalid={Boolean(errors.phone)}
                        placeholder="10-digit number"
                        className={getInputClassName(errors.phone)}
                      />
                      {errors.phone && (
                        <p className="mt-1 text-xs text-error">{errors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-email"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        Email Address *
                      </label>
                      <input
                        id="checkout-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setSelectedAddressId('');
                          updateField('email', e.target.value);
                        }}
                        aria-invalid={Boolean(errors.email)}
                        placeholder="priya@example.com"
                        className={getInputClassName(errors.email)}
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-error">{errors.email}</p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-address"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        Street Address / Flat / Landmark *
                      </label>
                      <input
                        id="checkout-address"
                        type="text"
                        value={form.address}
                        onChange={(e) => {
                          setSelectedAddressId('');
                          updateField('address', e.target.value);
                        }}
                        aria-invalid={Boolean(errors.address)}
                        placeholder="Flat 304, Palm Grove Residency, MG Road"
                        className={getInputClassName(errors.address)}
                      />
                      {errors.address && (
                        <p className="mt-1 text-xs text-error">
                          {errors.address}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-city"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        City *
                      </label>
                      <input
                        id="checkout-city"
                        type="text"
                        value={form.city}
                        onChange={(e) => {
                          setSelectedAddressId('');
                          updateField('city', e.target.value);
                        }}
                        aria-invalid={Boolean(errors.city)}
                        placeholder="Bengaluru"
                        className={getInputClassName(errors.city)}
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs text-error">{errors.city}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="checkout-state"
                          className="mb-1 block text-xs font-semibold text-on-surface-variant"
                        >
                          State *
                        </label>
                        <input
                          id="checkout-state"
                          type="text"
                          value={form.state}
                          onChange={(e) => {
                            setSelectedAddressId('');
                            updateField('state', e.target.value);
                          }}
                          aria-invalid={Boolean(errors.state)}
                          placeholder="Karnataka"
                          className={getInputClassName(errors.state)}
                        />
                        {errors.state && (
                          <p className="mt-1 text-xs text-error">
                            {errors.state}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-pincode"
                          className="mb-1 block text-xs font-semibold text-on-surface-variant"
                        >
                          PIN Code *
                        </label>
                        <input
                          id="checkout-pincode"
                          type="text"
                          maxLength={6}
                          value={form.pincode}
                          onChange={(e) => {
                            setSelectedAddressId('');
                            updateField(
                              'pincode',
                              e.target.value.replace(/\D/g, '')
                            );
                          }}
                          aria-invalid={Boolean(errors.pincode)}
                          placeholder="560001"
                          className={`${getInputClassName(errors.pincode)} font-mono`}
                        />
                        {errors.pincode && (
                          <p className="mt-1 text-xs text-error">
                            {errors.pincode}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="checkout-notes"
                        className="mb-1 block text-xs font-semibold text-on-surface-variant"
                      >
                        Delivery Instructions (Optional)
                      </label>
                      <input
                        id="checkout-notes"
                        type="text"
                        maxLength={120}
                        value={form.deliveryNotes}
                        onChange={(e) =>
                          updateField('deliveryNotes', e.target.value)
                        }
                        placeholder="e.g., Leave with security guard / Call on arrival"
                        className={getInputClassName(false)}
                      />
                    </div>

                    {!selectedAddressId && onSaveAddress && (
                      <label className="sm:col-span-2 flex items-center gap-2 text-xs text-on-surface-variant">
                        <input
                          type="checkbox"
                          checked={saveToAddressBook}
                          onChange={(e) =>
                            setSaveToAddressBook(e.target.checked)
                          }
                          className="accent-primary"
                        />
                        Save this address to my Address Book for faster checkout
                      </label>
                    )}
                  </div>
                </section>

                {/* Section 2: Interactive Payment Method Selector */}
                <section className="border-t border-outline-variant pt-5">
                  <h3 className="font-display mb-3 text-base font-bold text-on-surface">
                    2. Payment Method
                  </h3>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {[
                      { id: 'upi', label: 'UPI', icon: Smartphone },
                      { id: 'card', label: 'Card', icon: CreditCard },
                      {
                        id: 'netbanking',
                        label: 'NetBanking',
                        icon: Landmark,
                      },
                      { id: 'cod', label: 'Cash on Delivery', icon: Banknote },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleSwitchPaymentMethod(id)}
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
                      <label
                        htmlFor="checkout-upi"
                        className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                      >
                        Enter UPI ID *
                      </label>
                      <input
                        id="checkout-upi"
                        type="text"
                        value={form.upiId}
                        onChange={(e) => updateField('upiId', e.target.value)}
                        aria-invalid={Boolean(errors.upiId)}
                        placeholder="yourname@okicici"
                        className={getInputClassName(errors.upiId)}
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
                      <div className="sm:col-span-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-on-surface-variant">
                          Enter 16-digit Visa, Mastercard, or RuPay card
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              cardNumber: '4532 8910 2345 6784',
                              cardName: prev.fullName || 'Rohan Verma',
                              cardExpiry: '08/29',
                              cardCvv: '412',
                            }));
                            setErrors((prev) => ({
                              ...prev,
                              cardNumber: '',
                              cardName: '',
                              cardExpiry: '',
                              cardCvv: '',
                            }));
                          }}
                          className="rounded-[4px] border border-outline-variant bg-surface-lowest px-2 py-0.5 font-mono text-[10px] font-bold text-primary hover:border-primary"
                        >
                          Use Demo Card
                        </button>
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-1 flex items-center justify-between">
                          <label
                            htmlFor="checkout-cardNumber"
                            className="text-xs font-semibold text-on-surface-variant"
                          >
                            Card Number *
                          </label>
                          {cardNetwork && (
                            <span className="rounded-[4px] bg-primary-container px-2 py-0.5 font-mono text-[10px] font-bold text-on-primary-container">
                              {cardNetwork}
                            </span>
                          )}
                        </div>
                        <input
                          id="checkout-cardNumber"
                          type="text"
                          inputMode="numeric"
                          value={form.cardNumber}
                          onChange={(e) =>
                            updateField(
                              'cardNumber',
                              formatCardNumberInput(e.target.value)
                            )
                          }
                          aria-invalid={Boolean(errors.cardNumber)}
                          placeholder="4532 8910 2345 6784"
                          className={`${getInputClassName(errors.cardNumber)} font-mono`}
                        />
                        {errors.cardNumber && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardNumber}
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label
                          htmlFor="checkout-cardName"
                          className="mb-1 block text-xs font-semibold text-on-surface-variant"
                        >
                          Cardholder Name *
                        </label>
                        <input
                          id="checkout-cardName"
                          type="text"
                          value={form.cardName}
                          onChange={(e) =>
                            updateField('cardName', e.target.value)
                          }
                          aria-invalid={Boolean(errors.cardName)}
                          placeholder="Name on card"
                          className={getInputClassName(errors.cardName)}
                        />
                        {errors.cardName && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardName}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-cardExpiry"
                          className="mb-1 block text-xs font-semibold text-on-surface-variant"
                        >
                          Expiry (MM/YY) *
                        </label>
                        <input
                          id="checkout-cardExpiry"
                          type="text"
                          inputMode="numeric"
                          maxLength={5}
                          value={form.cardExpiry}
                          onChange={(e) =>
                            updateField(
                              'cardExpiry',
                              formatCardExpiryInput(e.target.value)
                            )
                          }
                          aria-invalid={Boolean(errors.cardExpiry)}
                          placeholder="08/29"
                          className={`${getInputClassName(errors.cardExpiry)} font-mono`}
                        />
                        {errors.cardExpiry && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardExpiry}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="checkout-cardCvv"
                          className="mb-1 block text-xs font-semibold text-on-surface-variant"
                        >
                          CVV *
                        </label>
                        <input
                          id="checkout-cardCvv"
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
                          aria-invalid={Boolean(errors.cardCvv)}
                          placeholder="•••"
                          className={`${getInputClassName(errors.cardCvv)} font-mono`}
                        />
                        {errors.cardCvv && (
                          <p className="mt-1 text-xs text-error">
                            {errors.cardCvv}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* NetBanking Selector Panel */}
                  {paymentMethod === 'netbanking' && (
                    <div className="mt-4 rounded-[12px] border border-outline-variant bg-surface-low/60 p-4">
                      <label
                        htmlFor="checkout-bank"
                        className="mb-1.5 block text-xs font-semibold text-on-surface-variant"
                      >
                        Select Your Bank *
                      </label>
                      <select
                        id="checkout-bank"
                        value={form.netbankingBank}
                        onChange={(e) =>
                          updateField('netbankingBank', e.target.value)
                        }
                        className={getInputClassName(errors.netbankingBank)}
                      >
                        {NETBANKING_BANKS.map((bank) => (
                          <option key={bank} value={bank}>
                            {bank}
                          </option>
                        ))}
                      </select>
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
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-success">
                        <span>Promo ({totals.appliedPromo})</span>
                        <span className="font-mono font-bold">
                          -{formatINR(totals.discount)}
                        </span>
                      </div>
                    )}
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
                    disabled={isProcessing || cartItems.length === 0}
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

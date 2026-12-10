import { useState, useEffect } from 'react';
import { X, User, Sparkles, LogOut, CheckCircle2 } from 'lucide-react';
import { DEMO_USER_PROFILE } from '../utils/helpers';

const EMPTY_PROFILE = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
};

/**
 * Lightweight Sign In / User Profile modal styled with Stitch Warm Parchment tokens.
 * Supports 1-click "Fill Demo User" and persists saved details to auto-fill CheckoutModal.
 */
export default function ProfileModal({
  onClose,
  userProfile,
  onSaveProfile,
  onSignOut,
}) {
  const [form, setForm] = useState(() =>
    userProfile ? { ...EMPTY_PROFILE, ...userProfile } : EMPTY_PROFILE
  );
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Populates realistic Indian user details in one click for live demos
  const handleFillDemo = () => {
    setForm({ ...DEMO_USER_PROFILE });
    setErrors({});
  };

  const validate = () => {
    const nextErrors = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (form.address.trim().length < 5) {
      nextErrors.address = 'Enter your street address and landmark.';
    }
    if (form.city.trim().length < 2) {
      nextErrors.city = 'Enter your city.';
    }
    if (form.state.trim().length < 2) {
      nextErrors.state = 'Enter your state.';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit PIN code.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSaveProfile({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    });
    onClose();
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
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="User Profile"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-lowest p-6 text-on-surface shadow-2xl custom-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-primary-container text-on-primary-container">
              <User className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-on-surface">
                {userProfile ? 'Your ShopEase Profile' : 'Quick Sign In'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                Save details once to auto-fill checkout shipping forms.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="rounded-[8px] p-1.5 text-on-surface-variant hover:bg-surface-low hover:text-on-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 1-Click Demo Helper Banner */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-outline-variant bg-accent-container/60 px-4 py-3">
          <span className="text-xs font-medium text-on-accent-container">
            Presenting live? Auto-populate realistic profile fields:
          </span>
          <button
            type="button"
            onClick={handleFillDemo}
            className="inline-flex items-center gap-1.5 rounded-[8px] bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary shadow-xs transition hover:bg-primary-hover"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Fill Demo User
          </button>
        </div>

        {/* Profile Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
              Full Name *
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => updateField('fullName', e.target.value)}
              placeholder="e.g., Rohan Verma"
              className={inputClass(errors.fullName)}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-error">{errors.fullName}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
                Mobile Number *
              </label>
              <input
                type="tel"
                maxLength={10}
                value={form.phone}
                onChange={(e) =>
                  updateField('phone', e.target.value.replace(/\D/g, ''))
                }
                placeholder="10-digit mobile"
                className={inputClass(errors.phone)}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-error">{errors.phone}</p>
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
                placeholder="rohan@example.com"
                className={inputClass(errors.email)}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-error">{errors.email}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-on-surface-variant">
              Street Address / Flat / Landmark *
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              placeholder="Flat 402, Emerald Heights, MG Road"
              className={inputClass(errors.address)}
            />
            {errors.address && (
              <p className="mt-1 text-xs text-error">{errors.address}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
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
                <p className="mt-1 text-xs text-error">{errors.city}</p>
              )}
            </div>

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
                <p className="mt-1 text-xs text-error">{errors.state}</p>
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
                  updateField('pincode', e.target.value.replace(/\D/g, ''))
                }
                placeholder="560038"
                className={`${inputClass(errors.pincode)} font-mono`}
              />
              {errors.pincode && (
                <p className="mt-1 text-xs text-error">{errors.pincode}</p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-4">
            {userProfile ? (
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-error/40 bg-error-container/50 px-3.5 py-2 text-xs font-semibold text-error transition hover:bg-error-container"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            ) : (
              <span />
            )}

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
            >
              <CheckCircle2 className="h-4 w-4" />
              {userProfile ? 'Update Profile' : 'Save & Sign In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

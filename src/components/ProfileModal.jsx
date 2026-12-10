import { useState, useEffect } from 'react';
import {
  X,
  User,
  Sparkles,
  LogOut,
  CheckCircle2,
  MapPin,
  Plus,
  Trash2,
  Star,
} from 'lucide-react';
import { DEMO_USER_PROFILE } from '../utils/helpers';
import { validateCustomerFields, getInputClassName } from '../utils/validation';
import {
  ADDRESS_LABELS,
  createAddressEntry,
} from '../utils/addresses';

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
 * Sign In / User Profile & Saved Address Book modal styled with Stitch Warm Parchment tokens.
 * Supports 1-click "Fill Demo User", multiple labeled delivery addresses, and checkout auto-fill.
 */
export default function ProfileModal({
  onClose,
  userProfile,
  savedAddresses = [],
  onSaveProfile,
  onSignOut,
  onSaveAddress,
  onDeleteAddress,
  onSetDefaultAddress,
}) {
  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'addresses'
  const [form, setForm] = useState(() =>
    userProfile ? { ...EMPTY_PROFILE, ...userProfile } : EMPTY_PROFILE
  );
  const [errors, setErrors] = useState({});

  const [newAddressForm, setNewAddressForm] = useState({
    ...EMPTY_PROFILE,
    label: 'Work',
    isDefault: savedAddresses.length === 0,
  });
  const [addressErrors, setAddressErrors] = useState({});
  const [isAddingAddress, setIsAddingAddress] = useState(false);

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

  const updateAddressField = (name, value) => {
    setNewAddressForm((prev) => ({ ...prev, [name]: value }));
    if (addressErrors[name]) {
      setAddressErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFillDemo = () => {
    setForm({ ...DEMO_USER_PROFILE });
    setErrors({});
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validateCustomerFields(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const cleanedProfile = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    };

    onSaveProfile(cleanedProfile);
    onClose();
  };

  const handleAddAddressSubmit = (e) => {
    e.preventDefault();
    const nextErrors = validateCustomerFields(newAddressForm);
    setAddressErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (onSaveAddress) {
      onSaveAddress(createAddressEntry(newAddressForm));
    }
    setNewAddressForm({
      ...EMPTY_PROFILE,
      fullName: form.fullName || '',
      phone: form.phone || '',
      email: form.email || '',
      label: 'Work',
      isDefault: false,
    });
    setAddressErrors({});
    setIsAddingAddress(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-on-surface/65 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="User Profile"
    >
      <div
        className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[20px] border border-outline-variant bg-surface-lowest p-6 text-on-surface shadow-2xl custom-scrollbar"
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
                {userProfile ? 'Your ShopEase Account' : 'Quick Sign In'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                Manage your profile and saved delivery addresses.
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

        {/* Account Tabs */}
        <div className="mt-4 flex gap-2 border-b border-outline-variant pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'profile'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Profile Details
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('addresses')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'addresses'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-low text-on-surface-variant hover:bg-surface-container'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Address Book ({savedAddresses.length})
          </button>
        </div>

        {activeTab === 'profile' ? (
          <>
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

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="profile-fullName"
                  className="mb-1 block text-xs font-semibold text-on-surface-variant"
                >
                  Full Name *
                </label>
                <input
                  id="profile-fullName"
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  aria-invalid={Boolean(errors.fullName)}
                  placeholder="e.g., Rohan Verma"
                  className={getInputClassName(errors.fullName)}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-error">{errors.fullName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="mb-1 block text-xs font-semibold text-on-surface-variant"
                  >
                    Mobile Number *
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) =>
                      updateField('phone', e.target.value.replace(/\D/g, ''))
                    }
                    aria-invalid={Boolean(errors.phone)}
                    placeholder="10-digit mobile"
                    className={getInputClassName(errors.phone)}
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-error">{errors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-email"
                    className="mb-1 block text-xs font-semibold text-on-surface-variant"
                  >
                    Email Address *
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    placeholder="rohan@example.com"
                    className={getInputClassName(errors.email)}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-error">{errors.email}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-address"
                  className="mb-1 block text-xs font-semibold text-on-surface-variant"
                >
                  Street Address / Flat / Landmark *
                </label>
                <input
                  id="profile-address"
                  type="text"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  aria-invalid={Boolean(errors.address)}
                  placeholder="Flat 402, Emerald Heights, MG Road"
                  className={getInputClassName(errors.address)}
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-error">{errors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="profile-city"
                    className="mb-1 block text-xs font-semibold text-on-surface-variant"
                  >
                    City *
                  </label>
                  <input
                    id="profile-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    aria-invalid={Boolean(errors.city)}
                    placeholder="Bengaluru"
                    className={getInputClassName(errors.city)}
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-error">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-state"
                    className="mb-1 block text-xs font-semibold text-on-surface-variant"
                  >
                    State *
                  </label>
                  <input
                    id="profile-state"
                    type="text"
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    aria-invalid={Boolean(errors.state)}
                    placeholder="Karnataka"
                    className={getInputClassName(errors.state)}
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-error">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="profile-pincode"
                    className="mb-1 block text-xs font-semibold text-on-surface-variant"
                  >
                    PIN Code *
                  </label>
                  <input
                    id="profile-pincode"
                    type="text"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) =>
                      updateField('pincode', e.target.value.replace(/\D/g, ''))
                    }
                    aria-invalid={Boolean(errors.pincode)}
                    placeholder="560038"
                    className={`${getInputClassName(errors.pincode)} font-mono`}
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-xs text-error">{errors.pincode}</p>
                  )}
                </div>
              </div>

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
          </>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-on-surface-variant">
                Saved addresses appear for 1-click selection at checkout.
              </p>
              {!isAddingAddress && (
                <button
                  type="button"
                  onClick={() => {
                    setNewAddressForm((prev) => ({
                      ...prev,
                      fullName: userProfile?.fullName || prev.fullName,
                      phone: userProfile?.phone || prev.phone,
                      email: userProfile?.email || prev.email,
                    }));
                    setIsAddingAddress(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-[8px] bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:bg-primary-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Address
                </button>
              )}
            </div>

            {savedAddresses.length === 0 && !isAddingAddress && (
              <div className="rounded-[12px] border border-dashed border-outline-variant bg-surface-low/50 p-6 text-center text-xs text-on-surface-variant">
                No saved addresses yet. Add a Home or Work address to speed up
                future checkouts.
              </div>
            )}

            <div className="space-y-2.5">
              {savedAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="flex items-start justify-between gap-3 rounded-[10px] border border-outline-variant bg-surface-low/60 p-3.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-[4px] bg-primary-container px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-on-primary-container">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-success-container px-2 py-0.5 font-mono text-[10px] font-bold text-success">
                          <Star className="h-3 w-3 fill-current" />
                          Default
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 font-bold text-on-surface">
                      {addr.fullName} • +91 {addr.phone}
                    </p>
                    <p className="mt-0.5 text-on-surface-variant">
                      {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {!addr.isDefault && onSetDefaultAddress && (
                      <button
                        type="button"
                        onClick={() => onSetDefaultAddress(addr.id)}
                        className="rounded-[6px] border border-outline-variant bg-surface-lowest px-2.5 py-1 text-[11px] font-semibold text-on-surface hover:border-primary hover:text-primary"
                      >
                        Set Default
                      </button>
                    )}
                    {onDeleteAddress && (
                      <button
                        type="button"
                        onClick={() => onDeleteAddress(addr.id)}
                        aria-label={`Delete ${addr.label} address`}
                        className="rounded-[6px] p-1.5 text-outline hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {isAddingAddress && (
              <form
                onSubmit={handleAddAddressSubmit}
                noValidate
                className="space-y-3 rounded-[12px] border border-outline-variant bg-surface-low/80 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-on-surface">
                    New Delivery Address
                  </span>
                  <div className="flex gap-1.5">
                    {ADDRESS_LABELS.map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => updateAddressField('label', lbl)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          newAddressForm.label === lbl
                            ? 'bg-primary text-on-primary'
                            : 'border border-outline-variant bg-surface-lowest text-on-surface-variant'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <input
                      type="text"
                      value={newAddressForm.fullName}
                      onChange={(e) =>
                        updateAddressField('fullName', e.target.value)
                      }
                      placeholder="Full Name *"
                      className={getInputClassName(addressErrors.fullName)}
                    />
                    {addressErrors.fullName && (
                      <p className="mt-1 text-[11px] text-error">
                        {addressErrors.fullName}
                      </p>
                    )}
                  </div>
                  <div>
                    <input
                      type="tel"
                      maxLength={10}
                      value={newAddressForm.phone}
                      onChange={(e) =>
                        updateAddressField(
                          'phone',
                          e.target.value.replace(/\D/g, '')
                        )
                      }
                      placeholder="10-digit Mobile *"
                      className={getInputClassName(addressErrors.phone)}
                    />
                    {addressErrors.phone && (
                      <p className="mt-1 text-[11px] text-error">
                        {addressErrors.phone}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="email"
                      value={newAddressForm.email}
                      onChange={(e) =>
                        updateAddressField('email', e.target.value)
                      }
                      placeholder="Email Address *"
                      className={getInputClassName(addressErrors.email)}
                    />
                    {addressErrors.email && (
                      <p className="mt-1 text-[11px] text-error">
                        {addressErrors.email}
                      </p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      value={newAddressForm.address}
                      onChange={(e) =>
                        updateAddressField('address', e.target.value)
                      }
                      placeholder="Street Address / Flat / Landmark *"
                      className={getInputClassName(addressErrors.address)}
                    />
                    {addressErrors.address && (
                      <p className="mt-1 text-[11px] text-error">
                        {addressErrors.address}
                      </p>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      value={newAddressForm.city}
                      onChange={(e) =>
                        updateAddressField('city', e.target.value)
                      }
                      placeholder="City *"
                      className={getInputClassName(addressErrors.city)}
                    />
                    {addressErrors.city && (
                      <p className="mt-1 text-[11px] text-error">
                        {addressErrors.city}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <input
                        type="text"
                        value={newAddressForm.state}
                        onChange={(e) =>
                          updateAddressField('state', e.target.value)
                        }
                        placeholder="State *"
                        className={getInputClassName(addressErrors.state)}
                      />
                      {addressErrors.state && (
                        <p className="mt-1 text-[11px] text-error">
                          {addressErrors.state}
                        </p>
                      )}
                    </div>
                    <div>
                      <input
                        type="text"
                        maxLength={6}
                        value={newAddressForm.pincode}
                        onChange={(e) =>
                          updateAddressField(
                            'pincode',
                            e.target.value.replace(/\D/g, '')
                          )
                        }
                        placeholder="PIN *"
                        className={`${getInputClassName(addressErrors.pincode)} font-mono`}
                      />
                      {addressErrors.pincode && (
                        <p className="mt-1 text-[11px] text-error">
                          {addressErrors.pincode}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={newAddressForm.isDefault}
                    onChange={(e) =>
                      updateAddressField('isDefault', e.target.checked)
                    }
                    className="accent-primary"
                  />
                  Set as default delivery address
                </label>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingAddress(false);
                      setAddressErrors({});
                    }}
                    className="rounded-[8px] border border-outline-variant bg-surface-lowest px-3.5 py-2 text-xs font-semibold text-on-surface"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-[8px] bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

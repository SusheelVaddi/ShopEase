import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  Truck,
  Tag,
} from 'lucide-react';
import { getProductFallbackImage } from '../data/products';
import {
  formatINR,
  calculateCartTotals,
  evaluatePromoCode,
  FREE_SHIPPING_THRESHOLD,
} from '../utils/helpers';

/**
 * Slide-over shopping cart drawer matching the Stitch warm-parchment design:
 * header item count, dynamic Free Express Shipping progress bar, promo code support,
 * stock-validated quantity steppers, MRP savings, and sticky summary footer.
 */
export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  appliedPromo = '',
  onApplyPromo,
  onClearCart,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) {
  const [promoInput, setPromoInput] = useState(appliedPromo || '');
  const [promoError, setPromoError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  // Close drawer on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totals = calculateCartTotals(cartItems, appliedPromo);
  const totalItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const amountForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - totals.subtotal
  );
  const shippingProgress = Math.min(
    100,
    Math.round((totals.subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  const handlePromoSubmit = (e) => {
    e.preventDefault();
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      setPromoError('Enter a promo code to apply.');
      return;
    }
    const result = evaluatePromoCode(trimmed, totals.subtotal);
    if (!result.valid) {
      setPromoError(result.error);
      return;
    }
    setPromoError('');
    if (onApplyPromo) onApplyPromo(result.code);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-on-surface/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-outline-variant bg-surface-lowest text-on-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-primary" />
            <h2 className="font-display text-lg font-bold text-on-surface">
              Shopping Cart
            </h2>
            <span className="rounded-[4px] bg-primary-container px-2 py-0.5 font-mono text-xs font-bold text-on-primary-container">
              {totalItemCount}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {cartItems.length > 0 && onClearCart && (
              confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearCart();
                      setConfirmClear(false);
                    }}
                    className="rounded-[6px] bg-error px-2 py-1 text-[11px] font-bold text-white"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="rounded-[6px] border border-outline-variant px-2 py-1 text-[11px] font-semibold text-on-surface-variant"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="rounded-[6px] px-2 py-1 text-xs font-semibold text-outline transition hover:bg-error-container hover:text-error"
                >
                  Clear
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="rounded-[8px] p-1.5 text-on-surface-variant transition hover:bg-surface-low hover:text-on-surface"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Cart Body */}
        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[12px] bg-primary-container text-on-primary-container">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="font-display text-lg font-bold text-on-surface">
              Your cart is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-on-surface-variant">
              Explore our curated collection across 8 categories including Tech,
              Fashion, Gaming, and Collectibles.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
            >
              Browse Products
            </button>
          </div>
        ) : (
          <>
            {/* Dynamic Free Express Shipping Progress Bar */}
            <div className="border-b border-outline-variant bg-surface-low/80 px-5 py-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                {totals.shipping === 0 ? (
                  <span className="flex items-center gap-1.5 font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    You unlocked FREE Express Shipping!
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-on-surface-variant">
                    <Truck className="h-4 w-4 shrink-0 text-primary" />
                    <span>
                      Add{' '}
                      <strong className="font-mono text-on-surface">
                        {formatINR(amountForFreeShipping)}
                      </strong>{' '}
                      for <strong>FREE shipping</strong>
                    </span>
                  </span>
                )}
                <span className="font-mono text-[11px] font-bold text-primary">
                  {totals.shipping === 0 ? '100%' : `${shippingProgress}%`}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-300"
                  style={{
                    width: `${totals.shipping === 0 ? 100 : shippingProgress}%`,
                  }}
                />
              </div>
            </div>

            {/* Scrollable Line Items */}
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 custom-scrollbar">
              {cartItems.map((item) => {
                const atStockLimit = item.quantity >= item.stock;
                return (
                  <div
                    key={item.id}
                    className="flex gap-3.5 rounded-[8px] border border-outline-variant bg-surface-low/45 p-3"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductFallbackImage(
                          item.name,
                          item.category
                        );
                      }}
                      className="h-20 w-20 shrink-0 rounded-[8px] border border-outline-variant bg-surface-low object-cover"
                    />

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                            {item.category}
                          </p>
                          <h4 className="truncate text-sm font-semibold text-on-surface">
                            {item.name}
                          </h4>
                          <p className="font-mono text-[11px] text-outline">
                            {formatINR(item.price)} each
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded-[8px] p-1 text-outline transition hover:bg-error-container hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        {/* Quantity Stepper */}
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center rounded-[8px] border border-outline-variant bg-surface-lowest">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(item.id, item.quantity - 1)
                              }
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="p-1.5 text-on-surface-variant hover:text-on-surface"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-7 text-center font-mono text-xs font-bold text-on-surface">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(item.id, item.quantity + 1)
                              }
                              disabled={atStockLimit}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="p-1.5 text-on-surface-variant hover:text-on-surface disabled:opacity-40"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {atStockLimit && (
                            <span className="font-mono text-[10px] font-bold text-warning">
                              Max ({item.stock})
                            </span>
                          )}
                        </div>

                        <span className="font-mono text-sm font-bold text-on-surface">
                          {formatINR(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Promo Code Box */}
              <div className="rounded-[10px] border border-outline-variant bg-surface-low/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                    <Tag className="h-3.5 w-3.5 text-primary" />
                    Promo Code
                  </span>
                  <span className="font-mono text-[10px] text-outline">
                    WELCOME10 • SAVE200 • FREESHIP
                  </span>
                </div>

                {totals.appliedPromo ? (
                  <div className="mt-2 flex items-center justify-between rounded-[8px] border border-success/40 bg-success-container px-3 py-2 text-xs font-semibold text-success">
                    <span className="font-mono">
                      {totals.appliedPromo} applied
                      {totals.discount > 0
                        ? ` (-${formatINR(totals.discount)})`
                        : ' (Free Shipping)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (onApplyPromo) onApplyPromo('');
                        setPromoInput('');
                        setPromoError('');
                      }}
                      className="text-[11px] underline hover:opacity-80"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePromoSubmit} className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => {
                        setPromoInput(e.target.value.toUpperCase());
                        if (promoError) setPromoError('');
                      }}
                      placeholder="Enter code (e.g. WELCOME10)"
                      aria-label="Promo code"
                      className="min-w-0 flex-1 rounded-[8px] border border-outline-variant bg-surface-lowest px-3 py-1.5 font-mono text-xs uppercase text-on-surface placeholder:normal-case placeholder:text-outline focus:border-primary focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-[8px] bg-primary px-3.5 py-1.5 text-xs font-semibold text-on-primary transition hover:bg-primary-hover"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {promoError && (
                  <p className="mt-1.5 text-[11px] font-medium text-error">
                    {promoError}
                  </p>
                )}
              </div>
            </div>

            {/* Sticky Order Summary Footer */}
            <div className="border-t border-outline-variant bg-surface-low px-5 py-4">
              <div className="space-y-1.5 text-xs text-on-surface-variant">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold text-on-surface">
                    {formatINR(totals.subtotal)}
                  </span>
                </div>

                {totals.catalogSavings > 0 && (
                  <div className="flex justify-between text-success">
                    <span>MRP Savings</span>
                    <span className="font-mono font-bold">
                      -{formatINR(totals.catalogSavings)}
                    </span>
                  </div>
                )}

                {totals.discount > 0 && (
                  <div className="flex justify-between text-success">
                    <span>Promo ({totals.appliedPromo})</span>
                    <span className="font-mono font-bold">
                      -{formatINR(totals.discount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span>Estimated GST (18%)</span>
                  <span className="font-mono font-bold text-on-surface">
                    {formatINR(totals.gst)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono font-bold text-on-surface">
                    {totals.shipping === 0 ? (
                      <span className="text-success">FREE</span>
                    ) : (
                      formatINR(totals.shipping)
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-outline-variant pt-2.5 text-sm">
                  <span className="font-display font-bold text-on-surface">
                    Grand Total
                  </span>
                  <span className="font-mono text-lg font-bold text-on-surface">
                    {formatINR(totals.grandTotal)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onProceedToCheckout}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-[8px] bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover active:scale-[0.98]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

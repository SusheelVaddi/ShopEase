import { useEffect } from 'react';
import { X, Heart, ShoppingCart, Trash2, Sparkles } from 'lucide-react';
import { getProductFallbackImage } from '../data/products';
import { formatINR } from '../utils/helpers';

/**
 * Slide-over Wishlist drawer displaying saved favorite products in the Stitch
 * warm-parchment + Terracotta palette. Supports removing items or 1-click "Move to Cart".
 */
export default function WishlistDrawer({
  isOpen,
  onClose,
  wishlistProducts,
  cartItems = [],
  getAvailableStock,
  onRemoveFromWishlist,
  onMoveToCart,
}) {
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-on-surface/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Wishlist"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-outline-variant bg-surface-lowest text-on-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Heart className="h-5 w-5 fill-secondary text-secondary" />
            <h2 className="font-display text-lg font-bold text-on-surface">
              Saved Wishlist
            </h2>
            <span className="rounded-[4px] bg-secondary px-2 py-0.5 font-mono text-xs font-bold text-on-secondary">
              {wishlistProducts.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="rounded-[8px] p-1.5 text-on-surface-variant transition hover:bg-surface-low hover:text-on-surface"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Empty Wishlist State */}
        {wishlistProducts.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[12px] bg-accent-container text-on-accent-container">
              <Heart className="h-8 w-8" />
            </div>
            <h3 className="font-display text-lg font-bold text-on-surface">
              Your wishlist is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-on-surface-variant">
              Tap the heart icon on any product card or product detail view to
              save favorites here.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex items-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm transition hover:bg-primary-hover"
            >
              <Sparkles className="h-4 w-4" />
              Explore Store
            </button>
          </div>
        ) : (
          <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 custom-scrollbar">
            {wishlistProducts.map((product) => {
              const availableStock =
                typeof getAvailableStock === 'function'
                  ? getAvailableStock(product)
                  : product.stock;
              const inCartQty =
                cartItems.find((item) => item.id === product.id)?.quantity || 0;
              const isOutOfStock = availableStock <= 0;
              const isAtCartLimit =
                !isOutOfStock && inCartQty >= availableStock;

              return (
                <div
                  key={product.id}
                  className="flex gap-3.5 rounded-[8px] border border-outline-variant bg-surface-low/45 p-3"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getProductFallbackImage(
                        product.name,
                        product.category
                      );
                    }}
                    className="h-20 w-20 shrink-0 rounded-[8px] border border-outline-variant bg-surface-low object-cover"
                  />

                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                          {product.category}
                        </p>
                        <h4 className="truncate text-sm font-semibold text-on-surface">
                          {product.name}
                        </h4>
                        <p className="mt-0.5 font-mono text-sm font-bold text-on-surface">
                          {formatINR(product.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveFromWishlist(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="rounded-[8px] p-1 text-outline transition hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-bold ${
                          isOutOfStock
                            ? 'text-error'
                            : availableStock <= 5
                              ? 'text-warning'
                              : 'text-on-surface-variant'
                        }`}
                      >
                        {isOutOfStock
                          ? 'Out of Stock'
                          : availableStock <= 5
                            ? `Only ${availableStock} left`
                            : 'In Stock'}
                      </span>

                      <button
                        type="button"
                        disabled={isOutOfStock || isAtCartLimit}
                        onClick={() => onMoveToCart(product)}
                        className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition ${
                          isOutOfStock || isAtCartLimit
                            ? 'cursor-not-allowed bg-surface-container text-outline'
                            : 'bg-primary text-on-primary hover:bg-primary-hover'
                        }`}
                      >
                        <ShoppingCart className="h-3.5 w-3.5" />
                        {isOutOfStock
                          ? 'Unavailable'
                          : isAtCartLimit
                            ? 'Max in Cart'
                            : 'Move to Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}

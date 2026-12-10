import { useState } from 'react';
import { Star, ShoppingCart, Check, Heart } from 'lucide-react';
import { getProductFallbackImage } from '../data/products';
import { formatINR } from '../utils/helpers';

/**
 * Product card following the Stitch Warm Parchment + Lagoon Teal card anatomy:
 * square image well, top-left -X% discount badge, top-right wishlist heart,
 * uppercase category eyebrow, 2-line Montserrat title, amber star rating,
 * Space Mono price block, and full-width Lagoon Teal Add to Cart button.
 */
export default function ProductCard({
  product,
  availableStock = product.stock,
  cartQuantity = 0,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onQuickView,
}) {
  // Brief confirmation feedback state when user clicks "Add to Cart"
  const [justAdded, setJustAdded] = useState(false);

  const discountPercent = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100
      )
    : 0;

  const isOutOfStock = availableStock <= 0;
  const isLowStock = !isOutOfStock && availableStock <= 5;
  const isAtCartLimit = !isOutOfStock && cartQuantity >= availableStock;

  const handleAdd = (e) => {
    e.stopPropagation();
    const added = onAddToCart(product, 1);
    if (added !== false) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
    }
  };

  const handleWishlistClick = (e) => {
    e.stopPropagation();
    onToggleWishlist(product.id);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-[8px] border border-outline-variant bg-surface-lowest transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg hover:shadow-on-surface/5">
      {/* Square Image Well */}
      <div
        onClick={() => onQuickView(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickView(product);
          }
        }}
        className="relative aspect-square w-full overflow-hidden bg-surface-low focus:outline-none"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = getProductFallbackImage(
              product.name,
              product.category
            );
          }}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            isOutOfStock ? 'opacity-60 grayscale' : ''
          }`}
        />

        {/* Top-Left -X% Discount Badge */}
        {discountPercent > 0 && (
          <span className="absolute left-2.5 top-2.5 rounded-[4px] bg-error px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-xs">
            -{discountPercent}%
          </span>
        )}

        {/* Top-Right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleWishlistClick}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-xs backdrop-blur-sm transition active:scale-90 ${
            isWishlisted
              ? 'border-secondary bg-secondary text-on-secondary'
              : 'border-outline-variant bg-surface-lowest/90 text-on-surface-variant hover:border-secondary hover:text-secondary'
          }`}
        >
          <Heart
            className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
          />
        </button>
      </div>

      {/* Product Body */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
            {product.category}
          </span>
          {isOutOfStock ? (
            <span className="shrink-0 rounded-[4px] bg-error-container px-1.5 py-0.5 font-mono text-[10px] font-bold text-error">
              Out of Stock
            </span>
          ) : isLowStock ? (
            <span className="shrink-0 rounded-[4px] bg-warning-container px-1.5 py-0.5 font-mono text-[10px] font-bold text-warning">
              {availableStock} left
            </span>
          ) : null}
        </div>

        <h3 className="mt-1.5 min-h-[2.5rem] font-sans text-sm font-semibold leading-snug text-on-surface">
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="line-clamp-2 text-left transition-colors hover:text-primary focus:outline-none focus-visible:underline"
          >
            {product.name}
          </button>
        </h3>

        {/* Amber Star Rating */}
        <div className="mt-2 flex items-center gap-1.5">
          <div className="flex items-center gap-1 text-accent">
            <Star className="h-3.5 w-3.5 fill-accent" />
            <span className="font-mono text-xs font-bold text-on-surface">
              {product.rating.toFixed(1)}
            </span>
          </div>
          <span className="font-mono text-[11px] text-outline">
            ({product.reviews})
          </span>
        </div>

        {/* Space Mono Price Block */}
        <div className="mt-3 flex flex-wrap items-baseline gap-2">
          <span className="font-mono text-base font-bold text-on-surface sm:text-lg">
            {formatINR(product.price)}
          </span>
          {product.originalPrice && (
            <span className="font-mono text-xs text-outline line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>

        {/* Full-Width Lagoon Teal Add to Cart Button */}
        <button
          type="button"
          disabled={isOutOfStock || isAtCartLimit}
          onClick={handleAdd}
          className={`mt-3.5 flex w-full items-center justify-center gap-2 rounded-[8px] px-3.5 py-2.5 text-xs font-semibold transition active:scale-[0.98] ${
            isOutOfStock || isAtCartLimit
              ? 'cursor-not-allowed bg-surface-container text-outline'
              : justAdded
                ? 'bg-success text-white'
                : 'bg-primary text-on-primary hover:bg-primary-hover'
          }`}
        >
          {isOutOfStock ? (
            'Out of Stock'
          ) : isAtCartLimit ? (
            `Max in Cart (${cartQuantity})`
          ) : justAdded ? (
            <>
              <Check className="h-4 w-4" />
              Added to Cart
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" />
              Add to Cart
            </>
          )}
        </button>
      </div>
    </article>
  );
}

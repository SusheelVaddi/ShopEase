import { Sparkles, Star, ShoppingCart } from 'lucide-react';
import { getProductFallbackImage } from '../data/products';
import { formatINR } from '../utils/pricing';
import { getDiscountPercent } from '../utils/search';

/**
 * Reusable product recommendation shelf used on the storefront ("Recommended for You")
 * and inside ProductQuickViewModal ("Similar Products").
 */
export default function ProductRecommendations({
  title,
  subtitle,
  products,
  onSelectProduct,
  onAddToCart,
  compact = false,
}) {
  if (!Array.isArray(products) || products.length === 0) return null;

  return (
    <section
      aria-label={title}
      className={compact ? 'mt-8 border-t border-outline-variant pt-6' : 'mt-12'}
    >
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            Curated Picks
          </span>
          <h2
            className={`font-display font-bold text-on-surface ${
              compact ? 'mt-0.5 text-base' : 'mt-1 text-lg sm:text-xl'
            }`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-on-surface-variant">{subtitle}</p>
          )}
        </div>
      </div>

      <div
        className={`grid gap-3.5 ${
          compact
            ? 'grid-cols-2 sm:grid-cols-4'
            : 'grid-cols-2 md:grid-cols-4 sm:gap-5'
        }`}
      >
        {products.map((item) => {
          const discount = getDiscountPercent(item);
          return (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-[10px] border border-outline-variant bg-surface-lowest transition hover:border-primary/60 hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => onSelectProduct(item)}
                className="relative aspect-square w-full overflow-hidden bg-surface-low text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getProductFallbackImage(
                      item.name,
                      item.category
                    );
                  }}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {discount > 0 && (
                  <span className="absolute left-2 top-2 rounded-[4px] bg-error px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    -{discount}%
                  </span>
                )}
              </button>

              <div className="flex flex-1 flex-col p-3">
                <span className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">
                  {item.category}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectProduct(item)}
                  className="mt-1 text-left font-sans text-xs font-semibold leading-snug text-on-surface hover:text-primary line-clamp-2 min-h-[2.1rem]"
                >
                  {item.name}
                </button>

                <div className="mt-1.5 flex items-center gap-1">
                  <Star className="h-3 w-3 fill-accent text-accent" />
                  <span className="font-mono text-[11px] font-bold text-on-surface">
                    {item.rating.toFixed(1)}
                  </span>
                  <span className="font-mono text-[10px] text-outline">
                    ({item.reviews})
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
                  <span className="font-mono text-sm font-bold text-on-surface">
                    {formatINR(item.price)}
                  </span>
                  {onAddToCart && (
                    <button
                      type="button"
                      onClick={() => onAddToCart(item, 1)}
                      aria-label={`Add ${item.name} to cart`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-primary text-on-primary transition hover:bg-primary-hover"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

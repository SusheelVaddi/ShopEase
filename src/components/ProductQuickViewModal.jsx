import { useState, useEffect } from 'react';
import {
  X,
  ArrowLeft,
  Star,
  ShoppingCart,
  CheckCircle2,
  ShieldCheck,
  Truck,
  RotateCcw,
  Plus,
  Minus,
  Heart,
  ChevronRight,
} from 'lucide-react';
import { PRODUCTS, getProductFallbackImage } from '../data/products';
import { formatINR } from '../utils/helpers';
import { getRecommendedProducts } from '../utils/search';
import ProductRecommendations from './ProductRecommendations';

/**
 * Product Details / Quick-View modal adapting the Stitch desktop 12-column gallery
 * and mobile fixed-bottom action bar layouts while reading directly from live product fields.
 */
export default function ProductQuickViewModal({
  product,
  availableStock,
  cartQuantity = 0,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
  onSelectProduct,
}) {
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [activeTab, setActiveTab] = useState('description'); // 'description' | 'specs' | 'reviews'

  // Close modal on Escape key press for accessibility
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const liveStock =
    typeof availableStock === 'number' ? availableStock : product.stock;
  const maxAddable = Math.max(0, liveStock - cartQuantity);
  const isOutOfStock = liveStock <= 0;
  const isAtCartLimit = !isOutOfStock && maxAddable <= 0;
  const effectiveQty = maxAddable > 0 ? Math.min(quantity, maxAddable) : 0;

  const galleryImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image];
  const activeImage = galleryImages[selectedImageIdx] || product.image;

  const discountPercent = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100
      )
    : 0;

  const handleAddAndClose = () => {
    if (effectiveQty <= 0) return;
    onAddToCart(product, effectiveQty);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-on-surface/65 backdrop-blur-sm md:items-center md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quickview-title"
    >
      <div
        className="relative flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden bg-surface-lowest text-on-surface shadow-2xl md:max-h-[90vh] md:rounded-[20px] md:border md:border-outline-variant"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sticky Back Header */}
        <div className="flex items-center justify-between border-b border-outline-variant bg-surface-lowest px-4 py-3 md:hidden">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
          <span className="truncate px-3 font-sans text-xs font-semibold text-on-surface-variant">
            {product.category}
          </span>
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={
              isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'
            }
            className={`rounded-full p-1.5 ${
              isWishlisted ? 'text-secondary' : 'text-on-surface-variant'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isWishlisted ? 'fill-secondary' : ''}`}
            />
          </button>
        </div>

        {/* Desktop Breadcrumb Header */}
        <div className="hidden items-center justify-between border-b border-outline-variant bg-surface-low/60 px-6 py-3.5 md:flex">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant"
          >
            <button
              type="button"
              onClick={onClose}
              className="hover:text-primary"
            >
              Store
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-outline" />
            <span className="text-primary font-semibold">
              {product.category}
            </span>
            <ChevronRight className="h-3.5 w-3.5 text-outline" />
            <span className="max-w-xs truncate font-semibold text-on-surface">
              {product.name}
            </span>
          </nav>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-outline-variant bg-surface-lowest text-on-surface-variant transition hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-24 custom-scrollbar sm:p-6 md:p-8">
          {/* 12-Column Showcase */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
            {/* Left (7 cols): Vertical Thumbnails + 20px Rounded Square Hero Gallery */}
            <div className="flex flex-col-reverse gap-3 sm:flex-row md:col-span-7">
              {/* Thumbnail Column / Row */}
              <div className="flex shrink-0 flex-row gap-2.5 overflow-x-auto sm:flex-col">
                {galleryImages.map((imgSrc, idx) => (
                  <button
                    key={`${product.id}-thumb-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border-2 bg-surface-low transition ${
                      selectedImageIdx === idx
                        ? 'border-primary'
                        : 'border-outline-variant opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductFallbackImage(
                          product.name,
                          product.category
                        );
                      }}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>

              {/* Hero Frame */}
              <div className="relative aspect-square flex-1 overflow-hidden rounded-[20px] border border-outline-variant bg-surface-low">
                <img
                  src={activeImage}
                  alt={product.name}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = getProductFallbackImage(
                      product.name,
                      product.category
                    );
                  }}
                  className="h-full w-full object-cover"
                />
                {discountPercent > 0 && (
                  <span className="absolute left-4 top-4 rounded-[4px] bg-error px-2.5 py-1 font-mono text-xs font-bold text-white shadow-xs">
                    -{discountPercent}% OFF
                  </span>
                )}
                {product.badge && (
                  <span className="absolute bottom-4 left-4 rounded-[4px] bg-surface-lowest/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-on-surface backdrop-blur-sm">
                    {product.badge}
                  </span>
                )}
              </div>
            </div>

            {/* Right (5 cols): Details, Pricing, Quantity & Actions */}
            <div className="flex flex-col md:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-primary">
                  {product.category}
                </span>
                <span
                  className={`rounded-[4px] px-2 py-0.5 font-mono text-[11px] font-bold ${
                    isOutOfStock
                      ? 'bg-error-container text-error'
                      : liveStock <= 5
                        ? 'bg-warning-container text-warning'
                        : 'bg-success-container text-success'
                  }`}
                >
                  {isOutOfStock
                    ? 'Out of Stock'
                    : liveStock <= 5
                      ? `Only ${liveStock} left`
                      : `In Stock (${liveStock})`}
                </span>
              </div>

              <h2
                id="quickview-title"
                className="font-display mt-2 text-2xl font-bold leading-tight text-on-surface sm:text-3xl"
              >
                {product.name}
              </h2>

              {/* Live Rating & Review Count */}
              <div className="mt-3 flex items-center gap-2.5">
                <div className="inline-flex items-center gap-1 rounded-[4px] bg-accent-container px-2 py-0.5 text-on-accent-container">
                  <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                  <span className="font-mono text-xs font-bold">
                    {product.rating.toFixed(1)}
                  </span>
                </div>
                <span className="font-mono text-xs text-on-surface-variant">
                  {product.reviews} verified ratings
                </span>
              </div>

              {/* Space Mono Price Block */}
              <div className="mt-5 rounded-[12px] border border-outline-variant bg-surface-low p-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-2xl font-bold text-on-surface sm:text-3xl">
                    {formatINR(product.price)}
                  </span>
                  {product.originalPrice && (
                    <span className="font-mono text-sm text-outline line-through">
                      {formatINR(product.originalPrice)}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="rounded-[4px] bg-error-container px-2 py-0.5 font-mono text-xs font-bold text-error">
                      Save {discountPercent}%
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-on-surface-variant">
                  Inclusive of warranty • 18% GST calculated at checkout
                </p>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">
                {product.shortDescription}
              </p>

              {/* Quantity Stepper + Desktop Actions */}
              <div className="mt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                      Quantity
                    </span>
                    {cartQuantity > 0 && (
                      <p className="font-mono text-[11px] text-primary">
                        {cartQuantity} already in cart
                      </p>
                    )}
                  </div>
                  <div className="inline-flex items-center rounded-[8px] border border-outline-variant bg-surface-low p-1">
                    <button
                      type="button"
                      disabled={effectiveQty <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-8 w-8 items-center justify-center rounded-[6px] text-on-surface transition hover:bg-surface-lowest disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-bold text-on-surface">
                      {effectiveQty}
                    </span>
                    <button
                      type="button"
                      disabled={effectiveQty >= maxAddable}
                      onClick={() =>
                        setQuantity((q) => Math.min(maxAddable, q + 1))
                      }
                      aria-label="Increase quantity"
                      className="flex h-8 w-8 items-center justify-center rounded-[6px] text-on-surface transition hover:bg-surface-lowest disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Desktop Primary Add to Cart + Outlined Wishlist */}
                <div className="hidden gap-2.5 md:flex">
                  <button
                    type="button"
                    disabled={isOutOfStock || isAtCartLimit}
                    onClick={handleAddAndClose}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] px-5 py-3 text-sm font-semibold shadow-sm transition active:scale-[0.98] ${
                      isOutOfStock || isAtCartLimit
                        ? 'cursor-not-allowed bg-surface-container text-outline'
                        : 'bg-primary text-on-primary hover:bg-primary-hover'
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    {isOutOfStock ? (
                      'Out of Stock'
                    ) : isAtCartLimit ? (
                      `Max Stock in Cart (${cartQuantity})`
                    ) : (
                      <>
                        Add to Cart •{' '}
                        <span className="font-mono">
                          {formatINR(product.price * effectiveQty)}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label={
                      isWishlisted
                        ? 'Remove from wishlist'
                        : 'Save to wishlist'
                    }
                    className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border px-4 py-3 text-xs font-semibold transition ${
                      isWishlisted
                        ? 'border-secondary bg-secondary text-on-secondary'
                        : 'border-outline-variant bg-surface-lowest text-on-surface hover:border-secondary hover:text-secondary'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
                    />
                    <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
                  </button>
                </div>
              </div>

              {/* Shipping / Warranty / Returns Strip */}
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-[12px] border border-outline-variant bg-surface-low/60 p-3 text-center text-[11px] text-on-surface-variant">
                <div className="flex flex-col items-center gap-1">
                  <Truck className="h-4 w-4 text-primary" />
                  <span className="font-medium">Free ₹999+</span>
                </div>
                <div className="flex flex-col items-center gap-1 border-x border-outline-variant px-1">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="font-medium">Brand Warranty</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <RotateCcw className="h-4 w-4 text-primary" />
                  <span className="font-medium">7-Day Returns</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabbed Details Section (Populated Dynamically from Product Fields) */}
          <div className="mt-8 border-t border-outline-variant pt-6">
            <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
              {[
                { id: 'description', label: 'Description' },
                { id: 'specs', label: 'Specifications' },
                { id: 'reviews', label: `Customer Ratings (${product.reviews})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-[8px] px-4 py-2 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="pt-4">
              {activeTab === 'description' && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-on-surface-variant">
                    {product.description}
                  </p>
                  {product.highlights && (
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {product.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 rounded-[8px] border border-outline-variant bg-surface-low/50 p-3 text-xs text-on-surface"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === 'specs' && (
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  <div className="flex justify-between rounded-[8px] border border-outline-variant bg-surface-low/50 px-3.5 py-2.5">
                    <span className="font-semibold text-on-surface-variant">
                      Category
                    </span>
                    <span className="font-semibold text-on-surface">
                      {product.category}
                    </span>
                  </div>
                  <div className="flex justify-between rounded-[8px] border border-outline-variant bg-surface-low/50 px-3.5 py-2.5">
                    <span className="font-semibold text-on-surface-variant">
                      SKU ID
                    </span>
                    <span className="font-mono font-bold text-on-surface">
                      {product.id.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between rounded-[8px] border border-outline-variant bg-surface-low/50 px-3.5 py-2.5">
                    <span className="font-semibold text-on-surface-variant">
                      Stock Available
                    </span>
                    <span className="font-mono font-bold text-on-surface">
                      {liveStock} units
                    </span>
                  </div>
                  <div className="flex justify-between rounded-[8px] border border-outline-variant bg-surface-low/50 px-3.5 py-2.5">
                    <span className="font-semibold text-on-surface-variant">
                      Tags
                    </span>
                    <span className="truncate pl-4 text-right font-medium text-on-surface">
                      {(product.tags || []).slice(0, 4).join(', ')}
                    </span>
                  </div>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-outline-variant bg-surface-low/60 p-5 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-3xl font-bold text-on-surface">
                        {product.rating.toFixed(1)}
                      </span>
                      <div className="flex items-center gap-0.5 text-accent">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= Math.round(product.rating)
                                ? 'fill-accent'
                                : 'opacity-30'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      Based on{' '}
                      <strong className="font-mono text-on-surface">
                        {product.reviews}
                      </strong>{' '}
                      verified buyer ratings in {product.category}.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 self-start rounded-[4px] bg-success-container px-3 py-1.5 text-xs font-bold text-success sm:self-auto">
                    <CheckCircle2 className="h-4 w-4" />
                    Verified Quality
                  </span>
                </div>
              )}
            </div>
          </div>

          <ProductRecommendations
            compact
            title="Similar Products"
            subtitle={`More popular picks matching ${product.category}`}
            products={getRecommendedProducts(PRODUCTS, {
              anchorProduct: product,
              limit: 4,
            })}
            onSelectProduct={(nextProduct) => {
              if (onSelectProduct) onSelectProduct(nextProduct);
            }}
          />
        </div>

        {/* Mobile Fixed Bottom Action Bar */}
        <div className="flex items-center justify-between gap-3 border-t border-outline-variant bg-surface-lowest px-4 py-3 md:hidden">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
              Total ({effectiveQty} {effectiveQty === 1 ? 'unit' : 'units'})
            </p>
            <p className="font-mono text-lg font-bold text-on-surface">
              {formatINR(product.price * effectiveQty)}
            </p>
          </div>
          <button
            type="button"
            disabled={isOutOfStock || isAtCartLimit}
            onClick={handleAddAndClose}
            className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] px-4 py-3 text-sm font-semibold shadow-sm active:scale-[0.98] ${
              isOutOfStock || isAtCartLimit
                ? 'cursor-not-allowed bg-surface-container text-outline'
                : 'bg-primary text-on-primary'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            {isOutOfStock
              ? 'Out of Stock'
              : isAtCartLimit
                ? 'Max in Cart'
                : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  Package,
  X,
  Heart,
  User,
  Sun,
  Moon,
  Truck,
} from 'lucide-react';

const QUICK_SEARCH_TERMS = ['Headphones', 'F1', 'Keyboard', 'Coffee', 'Backpack', 'Yoga'];

/**
 * Computes 1–2 uppercase initials from a user's full name for the profile avatar pill.
 */
function getInitials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function SearchField({
  value,
  onChange,
  onCommitSearch,
  recentSearches,
  ariaLabel,
  inputClassName,
}) {
  const [isFocused, setIsFocused] = useState(false);

  const suggestions =
    Array.isArray(recentSearches) && recentSearches.length > 0
      ? recentSearches
      : QUICK_SEARCH_TERMS;

  const showSuggestions = isFocused && !value.trim() && suggestions.length > 0;

  return (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
      <input
        type="text"
        value={value}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setTimeout(() => setIsFocused(false), 150)}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && value.trim() && onCommitSearch) {
            onCommitSearch(value.trim());
            setIsFocused(false);
          }
        }}
        placeholder="Search headphones, F1 toys, bags, books..."
        aria-label={ariaLabel}
        className={inputClassName}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-outline transition hover:bg-surface-container hover:text-on-surface"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {showSuggestions && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-[12px] border border-outline-variant bg-surface-lowest p-3 shadow-lg">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.08em] text-outline">
            {recentSearches?.length > 0 ? 'Recent Searches' : 'Popular Searches'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((term) => (
              <button
                key={term}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(term);
                  if (onCommitSearch) onCommitSearch(term);
                  setIsFocused(false);
                }}
                className="rounded-full border border-outline-variant bg-surface-low px-2.5 py-1 text-xs font-medium text-on-surface transition hover:border-primary hover:bg-primary-container hover:text-on-primary-container"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Global sticky navigation bar matching the Stitch Warm Parchment + Lagoon Teal design.
 * Includes pill-shaped fuzzy search with quick suggestions, dark mode toggle, Orders,
 * Wishlist badge, Cart badge, User Profile initials pill, and a secondary category strip.
 */
export default function Navbar({
  activeView,
  onViewChange,
  searchQuery,
  onSearchChange,
  onCommitSearch,
  recentSearches,
  categories,
  selectedCategory,
  onSelectCategory,
  cartCount,
  wishlistCount,
  ordersCount,
  userProfile,
  isDark,
  onToggleTheme,
  onOpenProfile,
  onOpenWishlist,
  onOpenCart,
}) {
  const firstName = userProfile?.fullName?.trim().split(' ')[0];
  const initials = getInitials(userProfile?.fullName);

  const handleCategoryClick = (category) => {
    onSelectCategory(category);
    if (activeView !== 'store') {
      onViewChange('store');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-lowest/95 backdrop-blur-md">
      {/* Main Top Bar */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand Logo */}
          <button
            type="button"
            onClick={() => onViewChange('store')}
            className="flex shrink-0 items-center gap-2.5 rounded-[8px] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-primary text-on-primary shadow-xs">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-on-surface">
                Shop<span className="text-primary">Ease</span>
              </span>
              <span className="hidden sm:block text-[10px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                Curated Storefront
              </span>
            </div>
          </button>

          {/* Center: Pill-Shaped Fuzzy Search Bar (Desktop) */}
          {activeView === 'store' && (
            <div className="hidden lg:flex flex-1 max-w-lg mx-3">
              <SearchField
                value={searchQuery}
                onChange={onSearchChange}
                onCommitSearch={onCommitSearch}
                recentSearches={recentSearches}
                ariaLabel="Search products"
                inputClassName="w-full rounded-full border border-outline-variant bg-surface-low py-2 pl-10 pr-10 text-sm text-on-surface placeholder:text-outline transition focus:border-primary focus:bg-surface-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          {/* Right: Action Cluster */}
          <nav className="flex items-center gap-1.5 sm:gap-2" aria-label="Primary actions">
            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Light mode' : 'Dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-outline-variant bg-surface-lowest text-on-surface-variant transition hover:bg-surface-low hover:text-on-surface"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-accent" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Orders Button */}
            <button
              type="button"
              onClick={() => onViewChange(activeView === 'orders' ? 'store' : 'orders')}
              aria-label="My Orders"
              aria-current={activeView === 'orders' ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-2 text-xs font-semibold transition sm:px-3 ${
                activeView === 'orders'
                  ? 'border-primary bg-primary-container text-on-primary-container'
                  : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-low'
              }`}
            >
              <Package className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Orders</span>
              {ordersCount > 0 && (
                <span className="rounded-[4px] bg-surface-container px-1.5 py-0.5 font-mono text-[11px] font-bold text-on-surface">
                  {ordersCount}
                </span>
              )}
            </button>

            {/* Wishlist Icon */}
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label={`Open wishlist with ${wishlistCount} items`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-outline-variant bg-surface-lowest text-on-surface-variant transition hover:border-secondary hover:bg-surface-low hover:text-secondary"
            >
              <Heart
                className={`h-4 w-4 ${
                  wishlistCount > 0 ? 'fill-secondary text-secondary' : ''
                }`}
              />
              {wishlistCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 font-mono text-[10px] font-bold text-on-secondary shadow-xs">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart Icon */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open cart with ${cartCount} items`}
              className="relative inline-flex items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-lowest px-2.5 py-2 text-xs font-semibold text-on-surface transition hover:border-primary hover:bg-surface-low sm:px-3"
            >
              <ShoppingCart className="h-4 w-4 text-primary" />
              <span className="hidden md:inline">Cart</span>
              <span
                data-testid="cart-badge"
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-bold text-on-primary"
              >
                {cartCount}
              </span>
            </button>

            {/* User Profile Pill */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={firstName ? `Profile for ${firstName}` : 'Sign In'}
              className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-2.5 text-xs font-semibold transition sm:pr-3 ${
                firstName
                  ? 'border-primary/40 bg-primary-container/60 text-on-primary-container hover:bg-primary-container'
                  : 'border-outline-variant bg-surface-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                  firstName
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-lowest text-on-surface-variant'
                }`}
              >
                {initials || <User className="h-3.5 w-3.5" />}
              </span>
              <span className="hidden sm:inline max-w-20 truncate">
                {firstName || 'Sign In'}
              </span>
            </button>
          </nav>
        </div>

        {/* Mobile Pill Search Bar */}
        {activeView === 'store' && (
          <div className="pb-3 lg:hidden">
            <SearchField
              value={searchQuery}
              onChange={onSearchChange}
              onCommitSearch={onCommitSearch}
              recentSearches={recentSearches}
              ariaLabel="Search products on mobile"
              inputClassName="w-full rounded-full border border-outline-variant bg-surface-low py-2 pl-10 pr-9 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:bg-surface-lowest focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        )}
      </div>

      {/* Slim Secondary Category Strip */}
      {activeView === 'store' && categories?.length > 0 && (
        <div className="border-t border-outline-variant/70 bg-surface-lowest/90">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:h-11 lg:px-8 lg:py-0">
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto">
              {categories.map((category) => {
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleCategoryClick(category)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-primary text-on-primary shadow-2xs'
                        : 'text-on-surface-variant hover:bg-surface-low hover:text-on-surface'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="hidden xl:flex shrink-0 items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 font-mono text-[11px] font-bold text-on-primary-container">
              <Truck className="h-3.5 w-3.5" />
              <span>FREE DELIVERY ₹999+</span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

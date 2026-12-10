import { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  ArrowUpDown,
  Truck,
  ShieldCheck,
  SearchX,
  CheckCircle2,
  SlidersHorizontal,
  Star,
  ShoppingCart,
  ArrowRight,
  FileText,
  X,
  Percent,
} from 'lucide-react';
import {
  PRODUCTS,
  CATEGORIES,
  getProductFallbackImage,
} from './data/products';
import {
  PRICE_RANGES,
  RATING_FILTERS,
  SORT_OPTIONS,
  createSampleOrder,
  filterAndSortProducts,
  getRecommendedProducts,
  sanitizeCartItems,
  formatINR,
} from './utils/helpers';
import {
  upsertAddress,
  removeAddressById,
  setDefaultAddress,
} from './utils/addresses';
import { advanceOrderStageById, cancelOrderById } from './utils/orders';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductQuickViewModal from './components/ProductQuickViewModal';
import ProductRecommendations from './components/ProductRecommendations';
import CartDrawer from './components/CartDrawer';
import WishlistDrawer from './components/WishlistDrawer';
import CheckoutModal from './components/CheckoutModal';
import ProfileModal from './components/ProfileModal';
import OrderTracker from './components/OrderTracker';
import InvoiceModal from './components/InvoiceModal';

// localStorage keys for persisting user state across page refreshes
const STORAGE_KEYS = {
  CART: 'shopease_cart_v1',
  ORDERS: 'shopease_orders_v1',
  WISHLIST: 'shopease_wishlist_v1',
  USER: 'shopease_user_v1',
  THEME: 'shopease_theme_v1',
  RECENT_PRODUCTS: 'shopease_recent_products_v1',
  RECENT_SEARCHES: 'shopease_recent_searches_v1',
  STOCK_ADJUSTMENTS: 'shopease_stock_adj_v1',
  PROMO_CODE: 'shopease_promo_v1',
  ADDRESSES: 'shopease_addresses_v1',
};

/**
 * Safely reads and parses JSON from localStorage with a fallback value.
 */
function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Active page view: 'store' (browse products) or 'orders' (delivery tracking)
  const [activeView, setActiveView] = useState('store');

  // Storefront search, category filter, price/rating/deals filters, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [priceRangeId, setPriceRangeId] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [onlyDeals, setOnlyDeals] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState('featured');

  // Persistent theme mode ('light' or 'dark')
  const [isDark, setIsDark] = useState(
    () => loadFromStorage(STORAGE_KEYS.THEME, 'light') === 'dark'
  );

  // Persistent inventory adjustments (units sold minus cancelled orders)
  const [stockAdjustments, setStockAdjustments] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.STOCK_ADJUSTMENTS, {});
    return saved && typeof saved === 'object' && !Array.isArray(saved)
      ? saved
      : {};
  });

  const getAvailableStock = (product) => {
    if (!product) return 0;
    const deducted = Number(stockAdjustments[product.id]) || 0;
    return Math.max(0, product.stock - deducted);
  };

  // Persistent shopping cart (sanitized against live catalog & stock), promo, wishlist, profile
  const [cartItems, setCartItems] = useState(() =>
    sanitizeCartItems(
      loadFromStorage(STORAGE_KEYS.CART, []),
      PRODUCTS,
      (product) =>
        Math.max(
          0,
          product.stock -
            (Number(loadFromStorage(STORAGE_KEYS.STOCK_ADJUSTMENTS, {})[product.id]) || 0)
        )
    )
  );
  const [appliedPromo, setAppliedPromo] = useState(() =>
    loadFromStorage(STORAGE_KEYS.PROMO_CODE, '')
  );
  const [wishlistIds, setWishlistIds] = useState(() =>
    loadFromStorage(STORAGE_KEYS.WISHLIST, [])
  );
  const [userProfile, setUserProfile] = useState(() =>
    loadFromStorage(STORAGE_KEYS.USER, null)
  );
  const [savedAddresses, setSavedAddresses] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.ADDRESSES, []);
    return Array.isArray(saved) ? saved : [];
  });
  const [confirmationInvoiceOrder, setConfirmationInvoiceOrder] = useState(null);
  const [recentProductIds, setRecentProductIds] = useState(() =>
    loadFromStorage(STORAGE_KEYS.RECENT_PRODUCTS, [])
  );
  const [recentSearches, setRecentSearches] = useState(() =>
    loadFromStorage(STORAGE_KEYS.RECENT_SEARCHES, [])
  );

  // Persistent order history; pre-loads 1 sample order on first visit so My Orders isn't empty
  const [orders, setOrders] = useState(() => {
    const saved = loadFromStorage(STORAGE_KEYS.ORDERS, null);
    return Array.isArray(saved) && saved.length > 0
      ? saved
      : [createSampleOrder()];
  });

  // Modal & drawer visibility state
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Lightweight toast notification message
  const [toastMessage, setToastMessage] = useState('');

  // Sync Tailwind .dark class on <html> and persist theme preference
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(
        STORAGE_KEYS.THEME,
        JSON.stringify(isDark ? 'dark' : 'light')
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  // Sync cart, wishlist, user profile, orders, and discovery history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userProfile));
    } catch {
      // Ignore storage quota errors
    }
  }, [userProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.RECENT_PRODUCTS,
        JSON.stringify(recentProductIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [recentProductIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.RECENT_SEARCHES,
        JSON.stringify(recentSearches)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [recentSearches]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.STOCK_ADJUSTMENTS,
        JSON.stringify(stockAdjustments)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [stockAdjustments]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.PROMO_CODE,
        JSON.stringify(appliedPromo)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [appliedPromo]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.ADDRESSES,
        JSON.stringify(savedAddresses)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [savedAddresses]);

  // Auto-dismiss toast notifications after 2.4 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 2400);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  // Resolve full product objects for the Wishlist drawer
  const wishlistProducts = useMemo(
    () => PRODUCTS.filter((product) => wishlistIds.includes(product.id)),
    [wishlistIds]
  );

  // Dynamically compute a top-rated discounted product for the Hero Spotlight card
  const spotlightProduct = useMemo(() => {
    return [...PRODUCTS].sort((a, b) => {
      const aDisc = a.originalPrice
        ? (a.originalPrice - a.price) / a.originalPrice
        : 0;
      const bDisc = b.originalPrice
        ? (b.originalPrice - b.price) / b.originalPrice
        : 0;
      return b.rating * 10 + bDisc * 10 - (a.rating * 10 + aDisc * 10);
    })[0];
  }, []);

  // Build Category Story cards dynamically from the live catalog
  const categoryStories = useMemo(() => {
    return CATEGORIES.filter((cat) => cat !== 'All').map((category) => {
      const items = PRODUCTS.filter((p) => p.category === category);
      return {
        category,
        count: items.length,
        previewProduct: items[0],
      };
    });
  }, []);

  // Filter products by category, price range, rating, deals, stock & keyword search
  const { filteredProducts, hasOnlyFuzzyMatches } = useMemo(
    () =>
      filterAndSortProducts(PRODUCTS, {
        searchQuery,
        selectedCategory,
        priceRangeId,
        minRating,
        onlyDeals,
        onlyInStock,
        sortBy,
        getStock: (product) =>
          Math.max(0, product.stock - (Number(stockAdjustments[product.id]) || 0)),
      }),
    [
      searchQuery,
      selectedCategory,
      priceRangeId,
      minRating,
      onlyDeals,
      onlyInStock,
      sortBy,
      stockAdjustments,
    ]
  );

  // Personalized storefront recommendations seeded by cart, wishlist, and recently viewed items
  const recommendedProducts = useMemo(() => {
    const seedIds = Array.from(
      new Set([
        ...cartItems.map((i) => i.id),
        ...wishlistIds,
        ...recentProductIds,
      ])
    );
    const seedProducts = PRODUCTS.filter((p) => seedIds.includes(p.id));
    return getRecommendedProducts(PRODUCTS, {
      seedProducts,
      excludeIds: cartItems.map((i) => i.id),
      limit: 4,
    });
  }, [cartItems, wishlistIds, recentProductIds]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
  };

  const handleCommitSearch = (term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setRecentSearches((prev) => [
      clean,
      ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 6));
  };

  const handleOpenQuickView = (product) => {
    setQuickViewProduct(product);
    if (product?.id) {
      setRecentProductIds((prev) =>
        [product.id, ...prev.filter((id) => id !== product.id)].slice(0, 8)
      );
    }
  };

  // Total item quantity shown on the Navbar cart badge
  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  // Adds or removes a product ID from the persistent wishlist
  const handleToggleWishlist = (productId) => {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      setToastMessage(exists ? 'Removed from wishlist' : 'Saved to wishlist');
      return exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
    });
  };

  // Adds a product to cart or increments its quantity (capped at live available stock)
  const handleAddToCart = (product, qty = 1, customMessage = '') => {
    const liveStock = getAvailableStock(product);
    if (liveStock <= 0) {
      setToastMessage(`"${product.name}" is currently out of stock`);
      return false;
    }

    const existing = cartItems.find((item) => item.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    const remaining = liveStock - currentQty;

    if (remaining <= 0) {
      setToastMessage(
        `Maximum available stock (${liveStock}) already in cart`
      );
      return false;
    }

    const qtyToAdd = Math.min(remaining, Math.max(1, Math.floor(qty)));

    setCartItems((prev) => {
      const match = prev.find((item) => item.id === product.id);
      if (match) {
        return prev.map((item) =>
          item.id === product.id
            ? {
                ...item,
                stock: liveStock,
                quantity: Math.min(liveStock, item.quantity + qtyToAdd),
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          stock: liveStock,
          quantity: qtyToAdd,
        },
      ];
    });

    if (qty > remaining) {
      setToastMessage(
        `Added ${qtyToAdd} more of "${product.name}" (max stock ${liveStock})`
      );
    } else {
      setToastMessage(customMessage || `Added "${product.name}" to cart`);
    }
    return true;
  };

  // Moves a saved item from the wishlist into the shopping cart
  const handleMoveToCart = (product) => {
    const added = handleAddToCart(
      product,
      1,
      `Moved "${product.name}" to cart`
    );
    if (added) {
      setWishlistIds((prev) => prev.filter((id) => id !== product.id));
    }
  };

  // Updates cart item quantity; removes item if quantity drops to 0 or below
  const handleUpdateQuantity = (productId, nextQuantity) => {
    if (nextQuantity <= 0) {
      handleRemoveItem(productId);
      return;
    }
    const catalogProduct = PRODUCTS.find((p) => p.id === productId);
    const liveStock = catalogProduct
      ? getAvailableStock(catalogProduct)
      : nextQuantity;

    if (liveStock <= 0) {
      handleRemoveItem(productId);
      setToastMessage('Item removed because it is out of stock');
      return;
    }

    const clamped = Math.min(liveStock, Math.floor(nextQuantity));
    if (nextQuantity > liveStock) {
      setToastMessage(`Maximum available stock is ${liveStock}`);
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId
          ? { ...item, stock: liveStock, quantity: clamped }
          : item
      )
    );
  };

  // Removes an item completely from the cart
  const handleRemoveItem = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  // Clears all items and resets applied promo code
  const handleClearCart = () => {
    setCartItems([]);
    setAppliedPromo('');
    setToastMessage('Cart cleared');
  };

  // Saves a newly placed order, deducts inventory, and clears cart & promo
  const handlePlaceOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);
    setStockAdjustments((prev) => {
      const next = { ...prev };
      for (const item of newOrder.items || []) {
        next[item.id] = (Number(next[item.id]) || 0) + item.quantity;
      }
      return next;
    });
    setCartItems([]);
    setAppliedPromo('');
  };

  // Advances an order's delivery stage by 1 step for live demo presentations
  const handleAdvanceOrderStage = (orderId) => {
    const result = advanceOrderStageById(orders, orderId);
    if (!result.updated) return;
    setOrders(result.orders);
    setToastMessage('Delivery status updated!');
  };

  // Cancels an order with a reason if still in Placed/Packed stage and restores stock
  const handleCancelOrder = (orderId, reason) => {
    const result = cancelOrderById(orders, orderId, reason);
    if (!result.cancelledOrder) return;
    setOrders(result.orders);
    setStockAdjustments((prev) => {
      const next = { ...prev };
      for (const item of result.cancelledOrder.items || []) {
        next[item.id] = Math.max(0, (Number(next[item.id]) || 0) - item.quantity);
      }
      return next;
    });
    setToastMessage(`Order ${orderId} cancelled`);
  };

  // Re-adds items from a previous order into the cart respecting live stock
  const handleReorder = (order) => {
    let addedCount = 0;
    for (const orderItem of order.items || []) {
      const product = PRODUCTS.find((p) => p.id === orderItem.id);
      if (!product) continue;
      const liveStock = getAvailableStock(product);
      if (liveStock <= 0) continue;
      const inCart =
        cartItems.find((item) => item.id === product.id)?.quantity || 0;
      const remaining = liveStock - inCart;
      if (remaining <= 0) continue;
      handleAddToCart(product, Math.min(remaining, orderItem.quantity));
      addedCount += 1;
    }
    if (addedCount > 0) {
      setIsCartOpen(true);
      setToastMessage(`Added ${addedCount} item(s) from ${order.id} to cart`);
    } else {
      setToastMessage('Items from this order are currently unavailable or maxed in cart');
    }
  };

  // Resets all storefront filters at once
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setPriceRangeId('all');
    setMinRating(0);
    setOnlyDeals(false);
    setOnlyInStock(false);
    setSortBy('featured');
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'All' ||
    priceRangeId !== 'all' ||
    minRating > 0 ||
    onlyDeals ||
    onlyInStock;

  const spotlightDiscount = spotlightProduct?.originalPrice
    ? Math.round(
        ((spotlightProduct.originalPrice - spotlightProduct.price) /
          spotlightProduct.originalPrice) *
          100
      )
    : 0;

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface transition-colors">
      {/* Top Sticky Navigation & Secondary Category Strip */}
      <Navbar
        activeView={activeView}
        onViewChange={setActiveView}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onCommitSearch={handleCommitSearch}
        recentSearches={recentSearches}
        categories={CATEGORIES}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        cartCount={totalCartCount}
        wishlistCount={wishlistProducts.length}
        ordersCount={orders.length}
        userProfile={userProfile}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activeView === 'orders' ? (
          <OrderTracker
            orders={orders}
            onAdvanceStage={handleAdvanceOrderStage}
            onCancelOrder={handleCancelOrder}
            onReorder={handleReorder}
            onBackToStore={() => setActiveView('store')}
          />
        ) : (
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            {/* Editorial 12-Column Hero Banner */}
            <section className="rounded-[20px] border border-outline-variant bg-surface-low p-5 shadow-xs sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
                {/* Left (7 cols): Editorial Copy & CTAs */}
                <div className="lg:col-span-7">
                  <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-accent-container px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-on-accent-container">
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    Curated Collection • 8 Categories
                  </span>

                  <h1 className="font-display mt-3.5 text-3xl font-bold leading-[1.12] tracking-tight text-on-surface sm:text-4xl lg:text-[2.75rem]">
                    Thoughtful Goods for{' '}
                    <span className="text-primary">Everyday Living</span>
                  </h1>

                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-on-surface-variant sm:text-base">
                    Explore {PRODUCTS.length} handpicked products across Tech,
                    Fashion, Home &amp; Living, Collectibles, Fitness, Gaming,
                    and Stationery — complete with INR pricing, typo-tolerant
                    search, and live delivery tracking.
                  </p>

                  {/* Primary & Secondary CTAs */}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href="#catalog"
                      className="inline-flex items-center gap-2 rounded-[8px] bg-primary px-5 py-3 text-sm font-semibold text-on-primary shadow-xs transition hover:bg-primary-hover"
                    >
                      Shop Collection
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setActiveView('orders')}
                      className="inline-flex items-center gap-2 rounded-[8px] border border-outline-variant bg-surface-lowest px-5 py-3 text-sm font-semibold text-on-surface transition hover:bg-surface-container"
                    >
                      Track My Orders
                    </button>
                  </div>

                  {/* Compact Trust Strip */}
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-outline-variant pt-4 text-xs font-medium text-on-surface-variant">
                    <span className="inline-flex items-center gap-1.5">
                      <Truck className="h-4 w-4 text-primary" />
                      Free delivery ₹999+
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      UPI, Cards &amp; COD
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-primary" />
                      Instant GST Invoices
                    </span>
                  </div>
                </div>

                {/* Right (5 cols): Dynamic Product Spotlight Card */}
                {spotlightProduct && (
                  <div className="lg:col-span-5">
                    <div className="rounded-[12px] border border-outline-variant bg-surface-lowest p-4 shadow-sm">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
                          Editor&apos;s Spotlight
                        </span>
                        {spotlightDiscount > 0 && (
                          <span className="rounded-[4px] bg-error px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                            -{spotlightDiscount}% OFF
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-4 sm:flex-row lg:flex-col xl:flex-row">
                        <div
                          onClick={() => handleOpenQuickView(spotlightProduct)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleOpenQuickView(spotlightProduct);
                            }
                          }}
                          className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[8px] border border-outline-variant bg-surface-low sm:w-36 lg:w-full xl:w-36"
                        >
                          <img
                            src={spotlightProduct.image}
                            alt={spotlightProduct.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getProductFallbackImage(
                                spotlightProduct.name,
                                spotlightProduct.category
                              );
                            }}
                            className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                          />
                        </div>

                        <div className="flex flex-1 flex-col justify-between min-w-0">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                              {spotlightProduct.category}
                            </span>
                            <h2 className="font-display mt-1 text-base font-bold leading-snug text-on-surface">
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenQuickView(spotlightProduct)
                                }
                                className="line-clamp-2 text-left hover:text-primary focus:outline-none focus-visible:underline"
                              >
                                {spotlightProduct.name}
                              </button>
                            </h2>
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <Star className="h-3.5 w-3.5 fill-accent text-accent" />
                              <span className="font-mono text-xs font-bold text-on-surface">
                                {spotlightProduct.rating.toFixed(1)}
                              </span>
                              <span className="font-mono text-[11px] text-outline">
                                ({spotlightProduct.reviews})
                              </span>
                            </div>
                          </div>

                          <div className="mt-3">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono text-lg font-bold text-on-surface">
                                {formatINR(spotlightProduct.price)}
                              </span>
                              {spotlightProduct.originalPrice && (
                                <span className="font-mono text-xs text-outline line-through">
                                  {formatINR(spotlightProduct.originalPrice)}
                                </span>
                              )}
                            </div>

                            <div className="mt-3 flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleAddToCart(spotlightProduct, 1)
                                }
                                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition hover:bg-primary-hover"
                              >
                                <ShoppingCart className="h-3.5 w-3.5" />
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenQuickView(spotlightProduct)
                                }
                                className="rounded-[8px] border border-outline-variant bg-surface-low px-3 py-2 text-xs font-semibold text-on-surface transition hover:bg-surface-container"
                              >
                                Details
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Category Stories Strip */}
            <section className="mt-8" aria-label="Browse by Category">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-on-surface sm:text-lg">
                  Shop by Category
                </h2>
                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('All')}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    View All Categories
                  </button>
                )}
              </div>

              <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-8 lg:overflow-visible">
                {categoryStories.map(({ category, count, previewProduct }) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() =>
                        setSelectedCategory(isActive ? 'All' : category)
                      }
                      className={`group flex w-28 shrink-0 flex-col items-center rounded-[12px] border p-3 text-center transition lg:w-auto ${
                        isActive
                          ? 'border-primary bg-primary-container/55 shadow-xs'
                          : 'border-outline-variant bg-surface-lowest hover:border-primary/50 hover:bg-surface-low/70'
                      }`}
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-full border border-outline-variant bg-surface-low p-0.5">
                        <img
                          src={previewProduct?.image}
                          alt={category}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getProductFallbackImage(
                              category,
                              category
                            );
                          }}
                          className="h-full w-full rounded-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span className="mt-2.5 line-clamp-2 text-[11px] font-semibold leading-tight text-on-surface">
                        {category}
                      </span>
                      <span className="mt-1 font-mono text-[10px] font-bold text-primary">
                        {count} items
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Parchment Filter & Sort Bar */}
            <section
              id="catalog"
              aria-label="Catalog filters and sorting"
              className="mt-6 space-y-3 rounded-[12px] border border-outline-variant bg-surface-low/80 px-4 py-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-on-surface-variant">
                    Showing{' '}
                    <strong className="text-on-surface">
                      {filteredProducts.length}
                    </strong>{' '}
                    {filteredProducts.length === 1 ? 'product' : 'products'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Deals Filter Toggle */}
                  <button
                    type="button"
                    aria-pressed={onlyDeals}
                    onClick={() => setOnlyDeals((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-xs font-semibold transition ${
                      onlyDeals
                        ? 'border-error bg-error-container text-error'
                        : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    <Percent className="h-3.5 w-3.5" />
                    25%+ Off Deals
                  </button>

                  {/* In-Stock Toggle */}
                  <button
                    type="button"
                    aria-pressed={onlyInStock}
                    onClick={() => setOnlyInStock((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-xs font-semibold transition ${
                      onlyInStock
                        ? 'border-primary bg-primary-container text-on-primary-container'
                        : 'border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    In Stock Only
                  </button>

                  {/* Rating Filter */}
                  <div className="relative flex items-center">
                    <Star className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-accent" />
                    <select
                      value={String(minRating)}
                      onChange={(e) => setMinRating(Number(e.target.value))}
                      aria-label="Filter products by minimum rating"
                      className="rounded-[8px] border border-outline-variant bg-surface-lowest py-2 pl-8 pr-7 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {RATING_FILTERS.map((ratingOpt) => (
                        <option key={ratingOpt.id} value={ratingOpt.min}>
                          {ratingOpt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price Range Filter */}
                  <div className="relative flex items-center">
                    <SlidersHorizontal className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-outline" />
                    <select
                      value={priceRangeId}
                      onChange={(e) => setPriceRangeId(e.target.value)}
                      aria-label="Filter products by price range"
                      className="rounded-[8px] border border-outline-variant bg-surface-lowest py-2 pl-8 pr-7 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {PRICE_RANGES.map((range) => (
                        <option key={range.id} value={range.id}>
                          {range.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sort Control */}
                  <div className="relative flex items-center">
                    <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-outline" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      aria-label="Sort products"
                      className="rounded-[8px] border border-outline-variant bg-surface-lowest py-2 pl-8 pr-7 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {SORT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Active Filter Pills */}
              {hasActiveFilters && (
                <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant/60 pt-2.5">
                  <span className="text-[11px] font-semibold text-on-surface-variant">
                    Active:
                  </span>
                  {selectedCategory !== 'All' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('All')}
                      className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container hover:opacity-85"
                    >
                      {selectedCategory}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {priceRangeId !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setPriceRangeId('all')}
                      className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container hover:opacity-85"
                    >
                      {PRICE_RANGES.find((r) => r.id === priceRangeId)?.label}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {minRating > 0 && (
                    <button
                      type="button"
                      onClick={() => setMinRating(0)}
                      className="inline-flex items-center gap-1 rounded-full bg-accent-container px-2.5 py-0.5 text-[11px] font-semibold text-on-accent-container hover:opacity-85"
                    >
                      {minRating}★ &amp; above
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {onlyDeals && (
                    <button
                      type="button"
                      onClick={() => setOnlyDeals(false)}
                      className="inline-flex items-center gap-1 rounded-full bg-error-container px-2.5 py-0.5 text-[11px] font-semibold text-error hover:opacity-85"
                    >
                      25%+ Off
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {onlyInStock && (
                    <button
                      type="button"
                      onClick={() => setOnlyInStock(false)}
                      className="inline-flex items-center gap-1 rounded-full bg-success-container px-2.5 py-0.5 text-[11px] font-semibold text-success hover:opacity-85"
                    >
                      In Stock
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-semibold text-on-surface hover:opacity-85"
                    >
                      &ldquo;{searchQuery.trim()}&rdquo;
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="ml-auto text-[11px] font-bold text-primary hover:underline"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </section>

            {/* Subtle typo-correction notice when results were only matched via fuzzy search */}
            {hasOnlyFuzzyMatches && (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-warning-container px-3.5 py-2 text-xs font-semibold text-warning">
                Showing results including close matches for &ldquo;
                <strong className="font-mono">{searchQuery.trim()}</strong>
                &rdquo;
              </p>
            )}

            {/* Product Grid or Empty Search State */}
            {filteredProducts.length === 0 ? (
              <div className="my-14 flex flex-col items-center justify-center rounded-[20px] border border-dashed border-outline-variant bg-surface-lowest px-6 py-14 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-[12px] bg-surface-low text-on-surface-variant">
                  <SearchX className="h-7 w-7" />
                </div>
                <h2 className="font-display mt-4 text-lg font-bold text-on-surface">
                  No matching products found
                </h2>
                <p className="mt-1 text-sm text-on-surface-variant">
                  Try adjusting your search, price range, or switching back to
                  all categories.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {selectedCategory !== 'All' && searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('All')}
                      className="rounded-[8px] bg-primary px-5 py-2.5 text-xs font-semibold text-on-primary hover:bg-primary-hover"
                    >
                      Search in All Categories
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-[8px] border border-outline-variant bg-surface-low px-5 py-2.5 text-xs font-semibold text-on-surface hover:bg-surface-container"
                  >
                    Reset Filters
                  </button>
                </div>
              </div>
            ) : (
              <section className="mt-6 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    availableStock={getAvailableStock(product)}
                    cartQuantity={
                      cartItems.find((item) => item.id === product.id)
                        ?.quantity || 0
                    }
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onQuickView={handleOpenQuickView}
                  />
                ))}
              </section>
            )}

            {/* Personalized Storefront Recommendations */}
            <ProductRecommendations
              title={
                cartItems.length > 0 ||
                wishlistIds.length > 0 ||
                recentProductIds.length > 0
                  ? 'Recommended for You'
                  : 'Customer Favorites'
              }
              subtitle="Tailored picks based on your browsing, wishlist, and bag"
              products={recommendedProducts}
              onSelectProduct={handleOpenQuickView}
              onAddToCart={handleAddToCart}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-outline-variant bg-surface-lowest py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-on-surface-variant sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong className="font-display text-on-surface">ShopEase</strong> —
            Warm Parchment Editorial Storefront
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('store')}
              className="font-semibold hover:text-primary"
            >
              Browse Products
            </button>
            <button
              type="button"
              onClick={() => setActiveView('orders')}
              className="font-semibold hover:text-primary"
            >
              Track Orders
            </button>
            <span className="rounded-[4px] bg-primary-container px-2 py-0.5 font-mono text-[11px] font-bold text-on-primary-container">
              FREE DELIVERY ₹999+
            </span>
          </div>
        </div>
      </footer>

      {/* Product Details / Quick-View Modal (key resets quantity & tab state per product) */}
      <ProductQuickViewModal
        key={quickViewProduct?.id || 'quickview-closed'}
        product={quickViewProduct}
        availableStock={
          quickViewProduct ? getAvailableStock(quickViewProduct) : 0
        }
        cartQuantity={
          quickViewProduct
            ? cartItems.find((item) => item.id === quickViewProduct.id)
                ?.quantity || 0
            : 0
        }
        isWishlisted={
          quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false
        }
        onToggleWishlist={handleToggleWishlist}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        onSelectProduct={handleOpenQuickView}
      />

      {/* Slide-Over Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        wishlistProducts={wishlistProducts}
        cartItems={cartItems}
        getAvailableStock={getAvailableStock}
        onRemoveFromWishlist={handleToggleWishlist}
        onMoveToCart={handleMoveToCart}
      />

      {/* Slide-Over Shopping Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        appliedPromo={appliedPromo}
        onApplyPromo={(code) => {
          setAppliedPromo(code);
          if (code) {
            setToastMessage(`Promo code ${code} applied!`);
          }
        }}
        onClearCart={handleClearCart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      {/* User Profile / Mock Sign-In Modal */}
      {isProfileOpen && (
        <ProfileModal
          onClose={() => setIsProfileOpen(false)}
          userProfile={userProfile}
          savedAddresses={savedAddresses}
          onSaveProfile={(profile) => {
            setUserProfile(profile);
            setToastMessage(
              `Signed in as ${profile.fullName.split(' ')[0]}`
            );
          }}
          onSignOut={() => {
            setUserProfile(null);
            setToastMessage('Signed out of ShopEase profile');
          }}
          onSaveAddress={(entry) => {
            setSavedAddresses((prev) => upsertAddress(prev, entry));
            setToastMessage(`Saved "${entry.label}" address`);
          }}
          onDeleteAddress={(id) => {
            setSavedAddresses((prev) => removeAddressById(prev, id));
            setToastMessage('Address removed');
          }}
          onSetDefaultAddress={(id) => {
            setSavedAddresses((prev) => setDefaultAddress(prev, id));
            setToastMessage('Default address updated');
          }}
        />
      )}

      {/* Checkout & Simulated Payment Modal (mounted only when open to pre-fill & reset cleanly) */}
      {isCheckoutOpen && (
        <CheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cartItems={cartItems}
          appliedPromo={appliedPromo}
          userProfile={userProfile}
          savedAddresses={savedAddresses}
          existingOrders={orders}
          onSaveAddress={(entry) =>
            setSavedAddresses((prev) => upsertAddress(prev, entry))
          }
          onPlaceOrder={handlePlaceOrder}
          onTrackOrder={() => {
            setIsCheckoutOpen(false);
            setActiveView('orders');
          }}
          onViewInvoice={(order) => {
            setIsCheckoutOpen(false);
            setConfirmationInvoiceOrder(order);
          }}
        />
      )}

      {/* Printable Tax Invoice Modal triggered from Checkout Confirmation */}
      <InvoiceModal
        order={confirmationInvoiceOrder}
        onClose={() => setConfirmationInvoiceOrder(null)}
      />

      {/* Toast Notification Pill */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-[8px] border border-outline-variant bg-on-surface px-4 py-3 text-xs font-semibold text-surface-lowest shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

// Shared constants, order helpers, and backward-compatible re-exports

export {
  GST_RATE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  PROMO_CODES,
  formatINR,
  evaluatePromoCode,
  calculateCartTotals,
} from './pricing.js';

export {
  PRICE_RANGES,
  RATING_FILTERS,
  SORT_OPTIONS,
  getDiscountPercent,
  levenshteinDistance,
  evaluateProductSearch,
  matchesProductSearch,
  filterAndSortProducts,
  getRecommendedProducts,
} from './search.js';

// Delivery stages in sequential order for the OrderTracker stepper
export const ORDER_STAGES = [
  'Order Placed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Need to change delivery address or payment',
  'Delivery estimate is too slow',
  'Other',
];

// Demo profile used by the 1-click "Fill Demo User" helper
export const DEMO_USER_PROFILE = {
  fullName: 'Rohan Verma',
  email: 'rohan.verma@example.com',
  phone: '9876543210',
  address: 'Flat 402, Emerald Heights, 100 Feet Road, Indiranagar',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560038',
};

/**
 * Formats an ISO timestamp into a concise, readable Indian date/time string.
 */
export function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generates a unique order ID like #ORD-2026-4829, checking against existing orders.
 */
export function generateOrderId(existingOrders = []) {
  const year = new Date().getFullYear();
  const existingIds = new Set(existingOrders.map((o) => o?.id));
  for (let attempt = 0; attempt < 25; attempt++) {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const candidate = `#ORD-${year}-${randomDigits}`;
    if (!existingIds.has(candidate)) {
      return candidate;
    }
  }
  return `#ORD-${year}-${Date.now().toString().slice(-6)}`;
}

/**
 * Sanitizes stored cart items against the live product catalog, removing unknown items
 * or zero-stock items and clamping quantities to available stock.
 */
export function sanitizeCartItems(storedItems, catalog, getStock) {
  if (!Array.isArray(storedItems) || !Array.isArray(catalog)) return [];

  const catalogById = new Map(catalog.map((p) => [p.id, p]));
  const merged = new Map();

  for (const rawItem of storedItems) {
    if (!rawItem?.id) continue;
    const product = catalogById.get(rawItem.id);
    if (!product) continue;

    const availableStock =
      typeof getStock === 'function' ? getStock(product) : product.stock;
    if (availableStock <= 0) continue;

    const rawQty = Math.floor(Number(rawItem.quantity));
    if (!Number.isFinite(rawQty) || rawQty <= 0) continue;

    const existingQty = merged.get(product.id)?.quantity || 0;
    const clampedQty = Math.min(availableStock, existingQty + rawQty);

    merged.set(product.id, {
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.image,
      stock: availableStock,
      quantity: clampedQty,
    });
  }

  return Array.from(merged.values());
}

/**
 * Returns a pre-loaded sample order so the "My Orders" page has rich tracking data on first load.
 */
export function createSampleOrder() {
  const now = Date.now();
  const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();
  const oneDayAgo = new Date(now - 1 * 24 * 60 * 60 * 1000).toISOString();
  const sixHoursAgo = new Date(now - 6 * 60 * 60 * 1000).toISOString();
  const estimatedDate = new Date(
    now + 2 * 24 * 60 * 60 * 1000
  ).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return {
    id: '#ORD-2026-1042',
    createdAt: twoDaysAgo,
    estimatedDelivery: estimatedDate,
    currentStageIndex: 2,
    cancelled: false,
    stageTimestamps: {
      0: twoDaysAgo,
      1: oneDayAgo,
      2: sixHoursAgo,
    },
    paymentMethod: 'UPI (aarav@okicici)',
    customer: {
      fullName: 'Aarav Sharma',
      phone: '9876543210',
      email: 'aarav.sharma@example.com',
      address: '42, MG Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    },
    items: [
      {
        id: 'elec-01',
        name: 'SoundCore Pro ANC Headphones',
        category: 'Electronics',
        price: 8999,
        quantity: 1,
        image:
          'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
      },
      {
        id: 'home-02',
        name: 'BrewCraft Pour-Over Coffee Set',
        category: 'Home & Living',
        price: 1499,
        quantity: 1,
        image:
          'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
      },
    ],
    pricing: {
      subtotal: 10498,
      discount: 0,
      gst: 1890,
      shipping: 0,
      grandTotal: 12388,
    },
  };
}

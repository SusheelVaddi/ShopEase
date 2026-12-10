// Shared constants, currency formatters, cart math, and initial sample order data

// Delivery stages in sequential order for the OrderTracker stepper
export const ORDER_STAGES = [
  'Order Placed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export const GST_RATE = 0.18; // 18% GST
export const FREE_SHIPPING_THRESHOLD = 999; // Free delivery on orders ₹999+
export const STANDARD_SHIPPING_FEE = 79;

// Price range filter presets for the storefront
export const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-1000', label: 'Under ₹1,000', min: 0, max: 999 },
  { id: '1000-3000', label: '₹1,000 – ₹3,000', min: 1000, max: 3000 },
  { id: '3000-7000', label: '₹3,000 – ₹7,000', min: 3001, max: 7000 },
  { id: 'above-7000', label: 'Above ₹7,000', min: 7001, max: Infinity },
];

// Demo profile used by the 1-click "Fill Demo User" hackathon helper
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
 * Formats a number into Indian Rupee currency format (e.g., ₹4,999).
 */
export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

/**
 * Computes itemized cart pricing: subtotal, 18% GST, shipping, and grand total.
 * Keeps discount: 0 for backward compatibility with previously saved orders.
 */
export function calculateCartTotals(cartItems) {
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const gst = Math.round(subtotal * GST_RATE);

  // Free shipping when cart is empty or subtotal meets ₹999 threshold
  const shipping =
    cartItems.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;

  const grandTotal = subtotal + gst + shipping;

  return {
    subtotal,
    discount: 0,
    gst,
    shipping,
    grandTotal,
  };
}

/**
 * Formats an ISO timestamp into a concise, readable Indian date/time string.
 */
export function formatTimestamp(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generates a unique order ID like #ORD-2026-4829.
 */
export function generateOrderId() {
  const year = new Date().getFullYear();
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `#ORD-${year}-${randomDigits}`;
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
    currentStageIndex: 2, // Currently at "Shipped" so user can demo advancing to Out for Delivery & Delivered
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
        price: 4999,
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
      subtotal: 6498,
      discount: 0,
      gst: 1170,
      shipping: 0,
      grandTotal: 7668,
    },
  };
}

/**
 * Computes the Levenshtein edit distance between two lowercase strings.
 * Used for typo-tolerant product search (e.g., "bad" -> "bag", "hedphones" -> "headphones").
 */
export function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, idx) => idx);
  let curr = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1, // deletion
        curr[j - 1] + 1, // insertion
        prev[j - 1] + cost // substitution
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[b.length];
}

/**
 * Generates simple singular/plural variants for a lowercase search token.
 */
function getWordVariants(word) {
  const variants = new Set([word]);
  if (word.endsWith('ies') && word.length > 4) {
    variants.add(`${word.slice(0, -3)}y`);
  }
  if (word.endsWith('es') && word.length > 3) {
    variants.add(word.slice(0, -2));
  }
  if (word.endsWith('s') && word.length > 2) {
    variants.add(word.slice(0, -1));
  } else if (word.length > 2) {
    variants.add(`${word}s`);
  }
  return Array.from(variants);
}

/**
 * Extracts normalized lowercase alphanumeric word tokens from a string or array.
 */
function extractSearchWords(input) {
  const text = Array.isArray(input) ? input.join(' ') : String(input || '');
  return text.toLowerCase().match(/[a-z0-9]+/g) || [];
}

/**
 * Evaluates whether a product matches a search query with substring, singular/plural,
 * and Levenshtein fuzzy typo tolerance, returning match status, relevance score, and fuzzy flag.
 */
export function evaluateProductSearch(product, query) {
  const tokens = String(query || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) {
    return { matched: true, score: 0, usedFuzzy: false };
  }

  const nameLower = product.name.toLowerCase();
  const primaryText = [
    product.category,
    ...(product.tags || []),
    ...(product.keywords || []),
  ]
    .join(' ')
    .toLowerCase();
  const secondaryText = [
    product.shortDescription,
    product.description,
    ...(product.highlights || []),
  ]
    .join(' ')
    .toLowerCase();

  const fullText = `${nameLower} ${primaryText} ${secondaryText}`;

  const priorityWords = Array.from(
    new Set([
      ...extractSearchWords(product.name),
      ...extractSearchWords(product.category),
      ...extractSearchWords(product.tags),
      ...extractSearchWords(product.keywords),
    ])
  );
  const allWords = Array.from(
    new Set([...priorityWords, ...extractSearchWords(secondaryText)])
  );

  let totalScore = 0;
  let usedFuzzy = false;

  for (const token of tokens) {
    // 1. Substring match across name, primary metadata, or description
    if (nameLower.includes(token)) {
      totalScore += 12;
      continue;
    }
    if (primaryText.includes(token)) {
      totalScore += 8;
      continue;
    }
    if (secondaryText.includes(token)) {
      totalScore += 4;
      continue;
    }

    // 2. Singular/plural variant match (e.g. "bags" <-> "bag")
    const variants = getWordVariants(token);
    const variantHit = variants.find(
      (v) => v !== token && fullText.includes(v)
    );
    if (variantHit) {
      totalScore += nameLower.includes(variantHit) ? 10 : 6;
      continue;
    }

    // 3. Typo-tolerant Levenshtein fuzzy match for words >= 3 chars
    if (token.length < 3) {
      return { matched: false, score: 0, usedFuzzy: false };
    }

    const maxDist = token.length <= 5 ? 1 : 2;
    let bestFuzzyScore = 0;

    for (const word of allWords) {
      if (Math.abs(word.length - token.length) > maxDist) continue;
      const dist = levenshteinDistance(token, word);
      if (dist <= maxDist) {
        const isPriority = priorityWords.includes(word);
        const candidateScore = (isPriority ? 3 : 1) + (maxDist - dist);
        if (candidateScore > bestFuzzyScore) {
          bestFuzzyScore = candidateScore;
        }
      }
    }

    if (bestFuzzyScore === 0) {
      return { matched: false, score: 0, usedFuzzy: false };
    }

    usedFuzzy = true;
    totalScore += bestFuzzyScore;
  }

  return { matched: true, score: totalScore, usedFuzzy };
}

/**
 * Boolean helper that checks whether a product matches a search query
 * via substring, singular/plural, or typo-tolerant fuzzy matching.
 */
export function matchesProductSearch(product, query) {
  return evaluateProductSearch(product, query).matched;
}

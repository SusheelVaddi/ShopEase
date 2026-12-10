// Product search, filtering, sorting, and recommendation utilities

export const PRICE_RANGES = [
  { id: 'all', label: 'All Prices', min: 0, max: Infinity },
  { id: 'under-1000', label: 'Under ₹1,000', min: 0, max: 999 },
  { id: '1000-3000', label: '₹1,000 – ₹3,000', min: 1000, max: 3000 },
  { id: '3000-7000', label: '₹3,000 – ₹7,000', min: 3001, max: 7000 },
  { id: 'above-7000', label: 'Above ₹7,000', min: 7001, max: Infinity },
];

export const RATING_FILTERS = [
  { id: 'all', label: 'All Ratings', min: 0 },
  { id: '4.5', label: '4.5★ & above', min: 4.5 },
  { id: '4.7', label: '4.7★ & above', min: 4.7 },
  { id: '4.8', label: '4.8★ & above', min: 4.8 },
];

export const SORT_OPTIONS = [
  { id: 'featured', label: 'Sort: Featured' },
  { id: 'rating-desc', label: 'Top Rated' },
  { id: 'reviews-desc', label: 'Most Popular' },
  { id: 'discount-desc', label: 'Biggest Discount' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc', label: 'Price: High to Low' },
];

/**
 * Computes discount percentage for a product (0 if no originalPrice or no discount).
 */
export function getDiscountPercent(product) {
  if (!product?.originalPrice || product.originalPrice <= product.price) {
    return 0;
  }
  return Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );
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
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    [prev, curr] = [curr, prev];
  }

  return prev[b.length];
}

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

function extractSearchWords(input) {
  const text = Array.isArray(input) ? input.join(' ') : String(input || '');
  return text.toLowerCase().match(/[a-z0-9]+/g) || [];
}

/**
 * Evaluates whether a product matches a search query with substring, singular/plural,
 * badge/tag matching, and Levenshtein fuzzy typo tolerance.
 */
export function evaluateProductSearch(product, query) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    return { matched: true, score: 0, usedFuzzy: false };
  }

  const nameLower = product.name.toLowerCase();
  const primaryText = [
    product.category,
    product.badge || '',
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
      ...extractSearchWords(product.badge),
      ...extractSearchWords(product.tags),
      ...extractSearchWords(product.keywords),
    ])
  );
  const allWords = Array.from(
    new Set([...priorityWords, ...extractSearchWords(secondaryText)])
  );

  let totalScore = nameLower.includes(normalizedQuery) ? 15 : 0;
  let usedFuzzy = false;

  for (const token of tokens) {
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

    const variants = getWordVariants(token);
    const variantHit = variants.find(
      (v) => v !== token && fullText.includes(v)
    );
    if (variantHit) {
      totalScore += nameLower.includes(variantHit) ? 10 : 6;
      continue;
    }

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

export function matchesProductSearch(product, query) {
  return evaluateProductSearch(product, query).matched;
}

/**
 * Filters and sorts catalog products based on category, price range, rating,
 * deals/in-stock toggles, search query, and sort option.
 */
export function filterAndSortProducts(
  products,
  {
    searchQuery = '',
    selectedCategory = 'All',
    priceRangeId = 'all',
    minRating = 0,
    onlyDeals = false,
    onlyInStock = false,
    sortBy = 'featured',
    getStock,
  } = {}
) {
  const trimmedQuery = searchQuery.trim();
  const activePriceRange =
    PRICE_RANGES.find((range) => range.id === priceRangeId) || PRICE_RANGES[0];

  const matchedEntries = [];

  for (const product of products) {
    if (selectedCategory !== 'All' && product.category !== selectedCategory) {
      continue;
    }

    if (
      product.price < activePriceRange.min ||
      product.price > activePriceRange.max
    ) {
      continue;
    }

    if (minRating > 0 && product.rating < minRating) {
      continue;
    }

    if (onlyDeals && getDiscountPercent(product) < 25) {
      continue;
    }

    const availableStock =
      typeof getStock === 'function' ? getStock(product) : product.stock;
    if (onlyInStock && availableStock <= 0) {
      continue;
    }

    const searchEval = evaluateProductSearch(product, trimmedQuery);
    if (searchEval.matched) {
      matchedEntries.push({
        product,
        score: searchEval.score,
        usedFuzzy: searchEval.usedFuzzy,
      });
    }
  }

  switch (sortBy) {
    case 'price-asc':
      matchedEntries.sort((a, b) => a.product.price - b.product.price);
      break;
    case 'price-desc':
      matchedEntries.sort((a, b) => b.product.price - a.product.price);
      break;
    case 'rating-desc':
      matchedEntries.sort(
        (a, b) =>
          b.product.rating - a.product.rating ||
          b.product.reviews - a.product.reviews
      );
      break;
    case 'reviews-desc':
      matchedEntries.sort(
        (a, b) =>
          b.product.reviews - a.product.reviews ||
          b.product.rating - a.product.rating
      );
      break;
    case 'discount-desc':
      matchedEntries.sort(
        (a, b) =>
          getDiscountPercent(b.product) - getDiscountPercent(a.product) ||
          b.product.rating - a.product.rating
      );
      break;
    default:
      if (trimmedQuery) {
        matchedEntries.sort((a, b) => b.score - a.score);
      }
      break;
  }

  const hasOnlyFuzzyMatches =
    Boolean(trimmedQuery) &&
    matchedEntries.length > 0 &&
    matchedEntries.every((entry) => entry.usedFuzzy);

  return {
    filteredProducts: matchedEntries.map((entry) => entry.product),
    hasOnlyFuzzyMatches,
  };
}

/**
 * Recommends related or personalized products based on a target product
 * or user activity (cart, wishlist, and recently viewed items).
 */
export function getRecommendedProducts(
  catalog,
  { anchorProduct = null, seedProducts = [], excludeIds = [], limit = 4 } = {}
) {
  const excluded = new Set(excludeIds);
  if (anchorProduct) excluded.add(anchorProduct.id);

  const anchors = anchorProduct ? [anchorProduct] : seedProducts;
  const preferredCategories = new Set(anchors.map((p) => p.category));
  const preferredTags = new Set(
    anchors.flatMap((p) => [...(p.tags || []), ...(p.keywords || [])])
  );

  const candidates = catalog
    .filter((item) => !excluded.has(item.id) && item.stock > 0)
    .map((item) => {
      let score = item.rating * 2 + getDiscountPercent(item) * 0.1;

      if (preferredCategories.has(item.category)) {
        score += 12;
      }

      const itemTags = [...(item.tags || []), ...(item.keywords || [])];
      let sharedTags = 0;
      for (const tag of itemTags) {
        if (preferredTags.has(tag)) sharedTags += 1;
      }
      score += Math.min(sharedTags, 6) * 2.5;

      if (anchorProduct) {
        const priceRatio =
          Math.min(item.price, anchorProduct.price) /
          Math.max(item.price, anchorProduct.price);
        score += priceRatio * 4;
      }

      return { item, score };
    })
    .sort((a, b) => b.score - a.score);

  return candidates.slice(0, limit).map((entry) => entry.item);
}

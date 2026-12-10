import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/data/products.js';
import {
  evaluateProductSearch,
  filterAndSortProducts,
  getDiscountPercent,
  getRecommendedProducts,
  levenshteinDistance,
} from '../src/utils/search.js';

test('levenshteinDistance computes accurate edit distances', () => {
  assert.equal(levenshteinDistance('bag', 'bag'), 0);
  assert.equal(levenshteinDistance('bad', 'bag'), 1);
  assert.equal(levenshteinDistance('hedphones', 'headphones'), 1);
});

test('evaluateProductSearch supports exact, plural, badge, and fuzzy matches', () => {
  const headphones = PRODUCTS.find((p) => p.id === 'elec-01');
  const exact = evaluateProductSearch(headphones, 'SoundCore');
  assert.equal(exact.matched, true);
  assert.equal(exact.usedFuzzy, false);

  const fuzzy = evaluateProductSearch(headphones, 'hedphones');
  assert.equal(fuzzy.matched, true);
  assert.equal(fuzzy.usedFuzzy, true);

  const badgeMatch = evaluateProductSearch(headphones, 'Bestseller');
  assert.equal(badgeMatch.matched, true);
});

test('filterAndSortProducts supports category, rating, deals, and sorting', () => {
  const { filteredProducts } = filterAndSortProducts(PRODUCTS, {
    selectedCategory: 'Electronics',
    minRating: 4.8,
    sortBy: 'price-asc',
  });
  assert.ok(filteredProducts.length > 0);
  for (let i = 0; i < filteredProducts.length; i++) {
    assert.equal(filteredProducts[i].category, 'Electronics');
    assert.ok(filteredProducts[i].rating >= 4.8);
    if (i > 0) {
      assert.ok(filteredProducts[i].price >= filteredProducts[i - 1].price);
    }
  }

  const deals = filterAndSortProducts(PRODUCTS, {
    onlyDeals: true,
    sortBy: 'discount-desc',
  }).filteredProducts;
  assert.ok(deals.every((p) => getDiscountPercent(p) >= 25));
  for (let i = 1; i < deals.length; i++) {
    assert.ok(getDiscountPercent(deals[i]) <= getDiscountPercent(deals[i - 1]));
  }
});

test('getRecommendedProducts excludes anchor and prioritizes same category/tags', () => {
  const headphones = PRODUCTS.find((p) => p.id === 'elec-01');
  const recs = getRecommendedProducts(PRODUCTS, {
    anchorProduct: headphones,
    limit: 4,
  });
  assert.equal(recs.length, 4);
  assert.ok(recs.every((p) => p.id !== headphones.id));
  assert.ok(recs.some((p) => p.category === 'Electronics'));
});

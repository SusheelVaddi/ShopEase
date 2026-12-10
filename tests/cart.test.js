import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../src/data/products.js';
import { sanitizeCartItems } from '../src/utils/helpers.js';

test('sanitizeCartItems removes unknown products, zero-stock items, and invalid quantities', () => {
  const sample = PRODUCTS[0];
  const lowStockItem = PRODUCTS.find((p) => p.stock <= 4);

  const stored = [
    { id: 'non-existent', quantity: 2, price: 1 },
    { id: sample.id, quantity: -3, price: 999999 },
    { id: sample.id, quantity: 0 },
    { id: lowStockItem.id, quantity: 999, price: 1 },
  ];

  const cleaned = sanitizeCartItems(stored, PRODUCTS);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].id, lowStockItem.id);
  assert.equal(cleaned[0].quantity, lowStockItem.stock);
  assert.equal(cleaned[0].price, lowStockItem.price);
});

test('sanitizeCartItems merges duplicate product entries and respects live stock callback', () => {
  const target = PRODUCTS[1];
  const stored = [
    { id: target.id, quantity: 2 },
    { id: target.id, quantity: 3 },
  ];

  const cleaned = sanitizeCartItems(stored, PRODUCTS, (product) =>
    product.id === target.id ? 4 : product.stock
  );

  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].quantity, 4);
  assert.equal(cleaned[0].stock, 4);

  const outOfStockCleaned = sanitizeCartItems(stored, PRODUCTS, () => 0);
  assert.equal(outOfStockCleaned.length, 0);
});

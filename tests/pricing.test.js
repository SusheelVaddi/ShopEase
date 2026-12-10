import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  evaluatePromoCode,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
} from '../src/utils/pricing.js';

test('calculateCartTotals handles empty cart and invalid items safely', () => {
  const empty = calculateCartTotals([]);
  assert.equal(empty.subtotal, 0);
  assert.equal(empty.gst, 0);
  assert.equal(empty.shipping, 0);
  assert.equal(empty.grandTotal, 0);

  const sanitized = calculateCartTotals([
    { price: -50, quantity: 2 },
    { price: 500, quantity: 0 },
    { price: Number.NaN, quantity: 1 },
    { price: 499, quantity: 1 },
  ]);
  assert.equal(sanitized.subtotal, 499);
  assert.equal(sanitized.shipping, STANDARD_SHIPPING_FEE);
  assert.equal(sanitized.gst, Math.round(499 * 0.18));
  assert.equal(sanitized.grandTotal, 499 + sanitized.gst + STANDARD_SHIPPING_FEE);
});

test('calculateCartTotals applies free shipping at threshold and tracks catalog savings', () => {
  const items = [
    { price: FREE_SHIPPING_THRESHOLD, originalPrice: 1499, quantity: 1 },
  ];
  const totals = calculateCartTotals(items);
  assert.equal(totals.shipping, 0);
  assert.equal(totals.catalogSavings, 500);
  assert.equal(totals.gst, Math.round(FREE_SHIPPING_THRESHOLD * 0.18));
});

test('evaluatePromoCode and calculateCartTotals handle WELCOME10, SAVE200, and FREESHIP', () => {
  const welcome = evaluatePromoCode('welcome10', 2000);
  assert.equal(welcome.valid, true);
  assert.equal(welcome.discount, 200);

  const cappedWelcome = evaluatePromoCode('WELCOME10', 20000);
  assert.equal(cappedWelcome.valid, true);
  assert.equal(cappedWelcome.discount, 1000);

  const tooLow = evaluatePromoCode('SAVE200', 1000);
  assert.equal(tooLow.valid, false);
  assert.match(tooLow.error, /499/);

  const freeShipTotals = calculateCartTotals([{ price: 500, quantity: 1 }], 'FREESHIP');
  assert.equal(freeShipTotals.shipping, 0);
  assert.equal(freeShipTotals.appliedPromo, 'FREESHIP');

  const discountedTotals = calculateCartTotals([{ price: 2000, quantity: 1 }], 'SAVE200');
  assert.equal(discountedTotals.discount, 200);
  assert.equal(discountedTotals.taxableSubtotal, 1800);
  assert.equal(discountedTotals.gst, 324);
  assert.equal(discountedTotals.grandTotal, 2124);
});

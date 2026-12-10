import test from 'node:test';
import assert from 'node:assert/strict';
import { createSampleOrder, generateOrderId } from '../src/utils/helpers.js';
import {
  getOrderStatusBucket,
  filterOrders,
  advanceOrderStageById,
  cancelOrderById,
  buildInvoiceHtml,
} from '../src/utils/orders.js';

test('generateOrderId avoids collisions with existing order IDs', () => {
  const sample = createSampleOrder();
  const nextId = generateOrderId([sample]);
  assert.notEqual(nextId, sample.id);
  assert.match(nextId, /^#ORD-\d{4}-\d{4,6}$/);
});

test('advanceOrderStageById advances active order and stops at Delivered or Cancelled', () => {
  const sample = createSampleOrder();
  let res = advanceOrderStageById([sample], sample.id, '2026-12-10T10:00:00Z');
  assert.equal(res.updated, true);
  assert.equal(res.orders[0].currentStageIndex, 3);

  res = advanceOrderStageById(res.orders, sample.id, '2026-12-10T11:00:00Z');
  assert.equal(res.updated, true);
  assert.equal(res.orders[0].currentStageIndex, 4);
  assert.equal(getOrderStatusBucket(res.orders[0]), 'delivered');

  const afterDelivered = advanceOrderStageById(res.orders, sample.id);
  assert.equal(afterDelivered.updated, false);
});

test('cancelOrderById only cancels orders in stage 0 or 1 and records reason', () => {
  const earlyOrder = { ...createSampleOrder(), id: '#ORD-2026-2001', currentStageIndex: 1 };
  const shippedOrder = { ...createSampleOrder(), id: '#ORD-2026-2002', currentStageIndex: 2 };

  const blocked = cancelOrderById([shippedOrder], shippedOrder.id, 'Too late');
  assert.equal(blocked.cancelledOrder, null);

  const cancelled = cancelOrderById(
    [earlyOrder],
    earlyOrder.id,
    'Ordered by mistake',
    '2026-12-10T12:00:00Z'
  );
  assert.ok(cancelled.cancelledOrder);
  assert.equal(cancelled.cancelledOrder.cancelled, true);
  assert.equal(cancelled.cancelledOrder.cancellationReason, 'Ordered by mistake');
  assert.equal(getOrderStatusBucket(cancelled.cancelledOrder), 'cancelled');
});

test('filterOrders filters by status tab and search query, and buildInvoiceHtml escapes HTML', () => {
  const active = { ...createSampleOrder(), id: '#ORD-2026-3001', currentStageIndex: 1 };
  const delivered = { ...createSampleOrder(), id: '#ORD-2026-3002', currentStageIndex: 4 };
  const list = [active, delivered];

  assert.equal(filterOrders(list, { status: 'delivered' }).length, 1);
  assert.equal(filterOrders(list, { query: '3001' }).length, 1);
  assert.equal(filterOrders(list, { query: 'BrewCraft' }).length, 2);

  const html = buildInvoiceHtml({
    ...active,
    pricing: { ...active.pricing, discount: 200 },
    customer: { ...active.customer, fullName: '<script>Aarav</script>' },
  });
  assert.ok(html.includes('&lt;script&gt;Aarav&lt;/script&gt;'));
  assert.ok(html.includes('CGST (9%)'));
  assert.ok(html.includes('Promo Discount'));
});

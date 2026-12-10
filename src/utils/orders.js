// Order lifecycle, filtering, cancellation, and invoice export utilities

import { ORDER_STAGES } from './helpers.js';
import { formatINR } from './pricing.js';

/**
 * Returns the normalized status bucket for an order: 'cancelled' | 'delivered' | 'active'.
 */
export function getOrderStatusBucket(order) {
  if (order?.cancelled) return 'cancelled';
  const stageIdx = Number(order?.currentStageIndex) || 0;
  if (stageIdx >= ORDER_STAGES.length - 1) return 'delivered';
  return 'active';
}

/**
 * Filters orders by status tab ('all' | 'active' | 'delivered' | 'cancelled') and search text.
 */
export function filterOrders(orders, { status = 'all', query = '' } = {}) {
  const safeOrders = Array.isArray(orders) ? orders : [];
  const q = String(query || '').trim().toLowerCase();

  return safeOrders.filter((order) => {
    const bucket = getOrderStatusBucket(order);
    if (status !== 'all' && bucket !== status) return false;

    if (!q) return true;
    const idMatch = String(order.id || '').toLowerCase().includes(q);
    const itemMatch = (order.items || []).some((item) =>
      String(item.name || '').toLowerCase().includes(q)
    );
    const customerMatch = String(order.customer?.fullName || '')
      .toLowerCase()
      .includes(q);
    return idMatch || itemMatch || customerMatch;
  });
}

/**
 * Advances an order's stage by 1 step if not cancelled or already delivered.
 * Returns { orders, updated }.
 */
export function advanceOrderStageById(orders, orderId, timestampIso = new Date().toISOString()) {
  let updated = false;
  const maxIndex = ORDER_STAGES.length - 1;

  const nextOrders = (Array.isArray(orders) ? orders : []).map((order) => {
    if (order.id !== orderId || order.cancelled) return order;
    const currentIdx = Math.max(0, Number(order.currentStageIndex) || 0);
    if (currentIdx >= maxIndex) return order;

    const nextIndex = currentIdx + 1;
    updated = true;
    return {
      ...order,
      currentStageIndex: nextIndex,
      stageTimestamps: {
        ...(order.stageTimestamps || {}),
        [nextIndex]: timestampIso,
      },
    };
  });

  return { orders: nextOrders, updated };
}

/**
 * Cancels an eligible order (Order Placed or Packed) with a cancellation reason.
 * Returns { orders, cancelledOrder }.
 */
export function cancelOrderById(
  orders,
  orderId,
  reason = 'Ordered by mistake',
  timestampIso = new Date().toISOString()
) {
  let cancelledOrder = null;

  const nextOrders = (Array.isArray(orders) ? orders : []).map((order) => {
    const currentIdx = Math.max(0, Number(order.currentStageIndex) || 0);
    if (order.id !== orderId || order.cancelled || currentIdx > 1) {
      return order;
    }
    const updatedOrder = {
      ...order,
      cancelled: true,
      cancelledAt: timestampIso,
      cancellationReason: String(reason || '').trim() || 'Ordered by mistake',
    };
    cancelledOrder = updatedOrder;
    return updatedOrder;
  });

  return { orders: nextOrders, cancelledOrder };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a self-contained printable HTML document for an order tax invoice.
 */
export function buildInvoiceHtml(order) {
  const stageIdx = Math.min(
    Math.max(0, Number(order?.currentStageIndex) || 0),
    ORDER_STAGES.length - 1
  );
  const statusText = order?.cancelled ? 'Cancelled' : ORDER_STAGES[stageIdx];
  const cgst = Math.round((Number(order?.pricing?.gst) || 0) / 2);
  const sgst = (Number(order?.pricing?.gst) || 0) - cgst;

  const rows = (order?.items || [])
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(item.name)}</strong><br/><small>${escapeHtml(item.category)}</small></td>
        <td style="text-align:right">${item.quantity}</td>
        <td style="text-align:right">${escapeHtml(formatINR(item.price))}</td>
        <td style="text-align:right"><strong>${escapeHtml(formatINR(item.price * item.quantity))}</strong></td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>ShopEase Invoice ${escapeHtml(order?.id)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #172A33; background: #FBF4E6; padding: 32px; }
    .card { max-width: 780px; margin: 0 auto; background: #fff; border: 1px solid #D9C7A8; border-radius: 14px; padding: 28px; }
    .row { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th, td { border-bottom: 1px solid #E7D7BA; padding: 10px 6px; text-align: left; }
    th { font-size: 11px; text-transform: uppercase; color: #667A82; }
    .totals { max-width: 280px; margin-left: auto; margin-top: 20px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .grand { border-top: 2px solid #D9C7A8; margin-top: 8px; padding-top: 8px; font-weight: 700; font-size: 16px; color: #0B6E75; }
  </style>
</head>
<body>
  <div class="card">
    <div class="row">
      <div>
        <h1 style="margin:0;font-size:20px;">ShopEase Retail Pvt. Ltd.</h1>
        <p style="margin:4px 0;font-size:12px;color:#42565E;">GSTIN: 29AABCS1429B1Z5 • Bengaluru, Karnataka</p>
      </div>
      <div style="text-align:right">
        <strong>TAX INVOICE</strong><br/>
        <span>${escapeHtml(order?.id)}</span><br/>
        <small>Status: ${escapeHtml(statusText)}</small>
      </div>
    </div>
    <hr style="border:none;border-top:1px solid #D9C7A8;margin:16px 0;" />
    <div class="row" style="font-size:12px;">
      <div>
        <strong>Billed &amp; Shipped To:</strong><br/>
        ${escapeHtml(order?.customer?.fullName)}<br/>
        ${escapeHtml(order?.customer?.address)}, ${escapeHtml(order?.customer?.city)}, ${escapeHtml(order?.customer?.state)} - ${escapeHtml(order?.customer?.pincode)}<br/>
        +91 ${escapeHtml(order?.customer?.phone)} • ${escapeHtml(order?.customer?.email)}
      </div>
      <div style="text-align:right">
        <strong>Payment:</strong> ${escapeHtml(order?.paymentMethod)}<br/>
        ${order?.cancelled && order?.cancellationReason ? `<strong>Reason:</strong> ${escapeHtml(order.cancellationReason)}` : `<strong>Est. Delivery:</strong> ${escapeHtml(order?.estimatedDelivery)}`}
      </div>
    </div>
    <table>
      <thead><tr><th>#</th><th>Item</th><th style="text-align:right">Qty</th><th style="text-align:right">Rate</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div><span>Subtotal</span><span>${escapeHtml(formatINR(order?.pricing?.subtotal))}</span></div>
      ${Number(order?.pricing?.discount) > 0 ? `<div><span>Promo Discount</span><span>-${escapeHtml(formatINR(order.pricing.discount))}</span></div>` : ''}
      <div><span>CGST (9%)</span><span>${escapeHtml(formatINR(cgst))}</span></div>
      <div><span>SGST (9%)</span><span>${escapeHtml(formatINR(sgst))}</span></div>
      <div><span>Shipping</span><span>${order?.pricing?.shipping === 0 ? 'FREE' : escapeHtml(formatINR(order?.pricing?.shipping))}</span></div>
      <div class="grand"><span>Grand Total</span><span>${escapeHtml(formatINR(order?.pricing?.grandTotal))}</span></div>
    </div>
  </div>
</body>
</html>`;
}

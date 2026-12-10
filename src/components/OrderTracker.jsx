import { useState, useMemo } from 'react';
import {
  Package,
  Box,
  Truck,
  MapPin,
  CheckCircle2,
  FastForward,
  Calendar,
  CreditCard,
  ShoppingBag,
  XCircle,
  FileText,
  Search,
  RotateCcw,
} from 'lucide-react';
import { getProductFallbackImage } from '../data/products';
import {
  ORDER_STAGES,
  CANCELLATION_REASONS,
  formatINR,
  formatTimestamp,
} from '../utils/helpers';
import { filterOrders, getOrderStatusBucket } from '../utils/orders';
import InvoiceModal from './InvoiceModal';

const STAGE_ICONS = [Package, Box, Truck, MapPin, CheckCircle2];

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

/**
 * "My Orders" delivery tracking dashboard styled with Stitch Warm Parchment tokens.
 * Supports status filtering, order search, 5-stage progress stepper, confirmed cancellation
 * with reason selection, 1-click reorder, printable/downloadable tax invoices, and live simulation.
 */
export default function OrderTracker({
  orders,
  onAdvanceStage,
  onCancelOrder,
  onReorder,
  onBackToStore,
}) {
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState(CANCELLATION_REASONS[0]);

  const counts = useMemo(() => {
    const map = { all: orders.length, active: 0, delivered: 0, cancelled: 0 };
    for (const order of orders) {
      map[getOrderStatusBucket(order)] += 1;
    }
    return map;
  }, [orders]);

  const visibleOrders = useMemo(
    () => filterOrders(orders, { status: statusFilter, query: orderSearch }),
    [orders, statusFilter, orderSearch]
  );

  if (orders.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[12px] bg-primary-container text-on-primary-container">
          <Package className="h-8 w-8" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-on-surface">
          No orders yet
        </h2>
        <p className="mt-2 text-sm text-on-surface-variant">
          Place an order from the store to track real-time delivery stages here.
        </p>
        <button
          type="button"
          onClick={onBackToStore}
          className="mt-6 inline-flex items-center gap-2 rounded-[8px] bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-sm hover:bg-primary-hover"
        >
          <ShoppingBag className="h-4 w-4" />
          Browse Store
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-primary-container px-3 py-1 font-mono text-xs font-bold text-on-primary-container">
            <Truck className="h-3.5 w-3.5" />
            LIVE DELIVERY TRACKER
          </span>
          <h1 className="font-display mt-2 text-2xl font-bold text-on-surface sm:text-3xl">
            My Orders{' '}
            <span className="font-mono text-xl text-primary">
              ({orders.length})
            </span>
          </h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            Filter orders, reorder favorites, download GST invoices, cancel
            early-stage orders, or simulate live delivery milestones.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToStore}
          className="self-start rounded-[8px] border border-outline-variant bg-surface-lowest px-4 py-2 text-xs font-semibold text-on-surface transition hover:bg-surface-low sm:self-auto"
        >
          ← Back to Store
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="mb-6 flex flex-col justify-between gap-3 rounded-[12px] border border-outline-variant bg-surface-low/80 p-3 sm:flex-row sm:items-center">
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                    isActive
                      ? 'bg-on-primary/20 text-on-primary'
                      : 'bg-surface-low text-on-surface'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-outline" />
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="Search by Order ID or item..."
            aria-label="Search orders"
            className="w-full rounded-[8px] border border-outline-variant bg-surface-lowest py-1.5 pl-8 pr-3 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Empty Filter State */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-outline-variant bg-surface-lowest p-10 text-center">
          <p className="font-display text-base font-bold text-on-surface">
            No matching orders found
          </p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Try switching the status tab or clearing your order search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setOrderSearch('');
            }}
            className="mt-4 rounded-[8px] bg-primary px-4 py-2 text-xs font-semibold text-on-primary"
          >
            Show All Orders
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {visibleOrders.map((order) => {
            const safeStageIdx = Math.min(
              Math.max(0, Number(order.currentStageIndex) || 0),
              ORDER_STAGES.length - 1
            );
            const isCancelled = Boolean(order.cancelled);
            const isDelivered =
              !isCancelled && safeStageIdx >= ORDER_STAGES.length - 1;
            const canCancel = !isCancelled && safeStageIdx <= 1;
            const isConfirmingCancel = cancellingOrderId === order.id;
            const currentStageLabel = isCancelled
              ? 'Cancelled'
              : ORDER_STAGES[safeStageIdx];

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[12px] border border-outline-variant bg-surface-lowest shadow-xs"
              >
                {/* Top Meta Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant bg-surface-low/75 px-5 py-4 sm:px-6">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-outline">
                        Order ID
                      </p>
                      <p className="font-mono text-sm font-bold text-on-surface">
                        {order.id}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-outline">
                        Placed On
                      </p>
                      <p className="font-mono text-xs font-bold text-on-surface-variant">
                        {formatTimestamp(order.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-outline">
                        Total Amount
                      </p>
                      <p className="font-mono text-sm font-bold text-on-surface">
                        {formatINR(order.pricing.grandTotal)}
                      </p>
                    </div>
                  </div>

                  {/* Status Badge & Action Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 font-mono text-xs font-bold ${
                        isCancelled
                          ? 'bg-error-container text-error'
                          : isDelivered
                            ? 'bg-success-container text-success'
                            : 'bg-warning-container text-warning'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isCancelled
                            ? 'bg-error'
                            : isDelivered
                              ? 'bg-success'
                              : 'animate-pulse bg-warning'
                        }`}
                      />
                      {currentStageLabel}
                    </span>

                    {onReorder && (
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-surface-container"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-primary" />
                        Reorder
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-surface-container"
                    >
                      <FileText className="h-3.5 w-3.5 text-primary" />
                      Invoice
                    </button>

                    {canCancel && !isConfirmingCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancellingOrderId(order.id);
                          setCancelReason(CANCELLATION_REASONS[0]);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-error/40 bg-error-container/70 px-3 py-1.5 text-xs font-bold text-error transition hover:bg-error-container"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Order
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onAdvanceStage(order.id)}
                      disabled={isDelivered || isCancelled}
                      className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-xs font-semibold transition ${
                        isDelivered || isCancelled
                          ? 'cursor-not-allowed bg-surface-container text-outline'
                          : 'bg-primary text-on-primary shadow-xs hover:bg-primary-hover active:scale-[0.98]'
                      }`}
                    >
                      <FastForward className="h-3.5 w-3.5" />
                      {isCancelled
                        ? 'Cancelled'
                        : isDelivered
                          ? 'Delivered'
                          : 'Simulate Next Stage'}
                    </button>
                  </div>
                </div>

                {/* Inline Cancellation Confirmation Panel */}
                {isConfirmingCancel && (
                  <div className="border-b border-error/30 bg-error-container/35 px-5 py-4 sm:px-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex-1">
                        <p className="text-xs font-bold text-error">
                          Confirm cancellation for {order.id}
                        </p>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          Select a reason below. Stock will be released and any
                          prepaid amount refunded within 3–5 business days.
                        </p>
                        <select
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          aria-label="Cancellation reason"
                          className="mt-2 w-full max-w-sm rounded-[8px] border border-outline-variant bg-surface-lowest px-3 py-1.5 text-xs text-on-surface focus:border-primary focus:outline-none"
                        >
                          {CANCELLATION_REASONS.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => setCancellingOrderId(null)}
                          className="rounded-[8px] border border-outline-variant bg-surface-lowest px-3.5 py-2 text-xs font-semibold text-on-surface"
                        >
                          Keep Order
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onCancelOrder(order.id, cancelReason);
                            setCancellingOrderId(null);
                          }}
                          className="rounded-[8px] bg-error px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90"
                        >
                          Confirm Cancellation
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Delivery Progress Stepper (or Cancelled Banner) */}
                <div className="px-5 py-6 sm:px-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-on-surface-variant">
                      <Calendar className="h-4 w-4 text-primary" />
                      {isCancelled ? (
                        <span className="text-error">
                          Order cancelled on {formatTimestamp(order.cancelledAt)}
                        </span>
                      ) : isDelivered ? (
                        <span className="text-success">
                          Delivered on{' '}
                          {formatTimestamp(
                            order.stageTimestamps?.[ORDER_STAGES.length - 1]
                          )}
                        </span>
                      ) : (
                        <span>
                          Estimated Delivery:{' '}
                          <strong className="text-on-surface">
                            {order.estimatedDelivery}
                          </strong>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-on-surface-variant">
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>{order.paymentMethod}</span>
                    </div>
                  </div>

                  {isCancelled ? (
                    <div className="flex items-center gap-3 rounded-[12px] border border-error/30 bg-error-container/50 p-4 text-xs text-error">
                      <XCircle className="h-5 w-5 shrink-0" />
                      <div>
                        <p className="font-bold">
                          This order has been cancelled.
                        </p>
                        <p className="mt-0.5 opacity-90">
                          Reached &ldquo;{ORDER_STAGES[safeStageIdx]}&rdquo;
                          before cancellation.
                          {order.cancellationReason
                            ? ` Reason: ${order.cancellationReason}.`
                            : ''}{' '}
                          Any prepaid amount is refunded within 3–5 business
                          days.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Desktop Horizontal Stepper */}
                      <div className="hidden md:block">
                        <div className="relative flex items-start justify-between">
                          <div
                            className="absolute left-[10%] right-[10%] top-5 h-1 overflow-hidden rounded-full bg-surface-container"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full rounded-full bg-primary transition-all duration-500"
                              style={{
                                width: `${
                                  (safeStageIdx / (ORDER_STAGES.length - 1)) *
                                  100
                                }%`,
                              }}
                            />
                          </div>

                          {ORDER_STAGES.map((stage, idx) => {
                            const Icon = STAGE_ICONS[idx];
                            const isCompleted = idx <= safeStageIdx;
                            const isCurrent = idx === safeStageIdx;
                            const timestamp = order.stageTimestamps?.[idx];

                            return (
                              <div
                                key={stage}
                                className="relative z-10 flex w-1/5 flex-col items-center text-center"
                              >
                                <div
                                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300 ${
                                    isCompleted
                                      ? 'border-primary bg-primary text-on-primary shadow-sm'
                                      : 'border-outline-variant bg-surface-lowest text-outline'
                                  } ${
                                    isCurrent && !isDelivered
                                      ? 'ring-4 ring-primary-container'
                                      : ''
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </div>
                                <p
                                  className={`mt-2.5 text-xs font-bold ${
                                    isCompleted
                                      ? 'text-on-surface'
                                      : 'text-outline'
                                  }`}
                                >
                                  {stage}
                                </p>
                                <p className="mt-0.5 font-mono text-[10px] text-on-surface-variant">
                                  {timestamp
                                    ? formatTimestamp(timestamp)
                                    : 'Pending'}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Mobile Vertical Stepper */}
                      <div className="space-y-4 md:hidden">
                        {ORDER_STAGES.map((stage, idx) => {
                          const Icon = STAGE_ICONS[idx];
                          const isCompleted = idx <= safeStageIdx;
                          const isCurrent = idx === safeStageIdx;
                          const timestamp = order.stageTimestamps?.[idx];

                          return (
                            <div key={stage} className="flex items-start gap-3">
                              <div className="relative flex flex-col items-center">
                                <div
                                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                                    isCompleted
                                      ? 'border-primary bg-primary text-on-primary'
                                      : 'border-outline-variant bg-surface-lowest text-outline'
                                  } ${
                                    isCurrent && !isDelivered
                                      ? 'ring-4 ring-primary-container'
                                      : ''
                                  }`}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                {idx < ORDER_STAGES.length - 1 && (
                                  <div
                                    className={`mt-1 h-6 w-0.5 ${
                                      idx < safeStageIdx
                                        ? 'bg-primary'
                                        : 'bg-surface-container'
                                    }`}
                                  />
                                )}
                              </div>
                              <div className="pt-1">
                                <p
                                  className={`text-xs font-bold ${
                                    isCompleted
                                      ? 'text-on-surface'
                                      : 'text-outline'
                                  }`}
                                >
                                  {stage}
                                </p>
                                <p className="font-mono text-[10px] text-on-surface-variant">
                                  {timestamp
                                    ? formatTimestamp(timestamp)
                                    : 'Pending'}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>

                {/* Order Items & Shipping Summary Footer */}
                <div className="border-t border-outline-variant bg-surface-low/40 px-5 py-4 sm:px-6">
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <div className="space-y-2.5 lg:col-span-2">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-outline">
                        Items in Order
                      </p>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 rounded-[8px] border border-outline-variant bg-surface-lowest p-2.5"
                          >
                            <img
                              src={item.image}
                              alt={item.name}
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getProductFallbackImage(
                                  item.name,
                                  item.category
                                );
                              }}
                              className="h-12 w-12 shrink-0 rounded-[8px] border border-outline-variant bg-surface-low object-cover"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-on-surface">
                                {item.name}
                              </p>
                              <p className="font-mono text-[11px] text-on-surface-variant">
                                Qty {item.quantity} •{' '}
                                {formatINR(item.price * item.quantity)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[8px] border border-outline-variant bg-surface-lowest p-3.5 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-outline">
                        Shipping Address
                      </p>
                      <p className="mt-1.5 font-bold text-on-surface">
                        {order.customer.fullName}
                      </p>
                      <p className="mt-0.5 text-on-surface-variant">
                        {order.customer.address}, {order.customer.city},{' '}
                        {order.customer.state} - {order.customer.pincode}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-outline">
                        Phone: +91 {order.customer.phone}
                      </p>
                      {order.deliveryNotes && (
                        <p className="mt-1.5 rounded-[4px] bg-surface-low px-2 py-1 text-[11px] text-on-surface-variant">
                          Note: {order.deliveryNotes}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Printable Tax Invoice Modal */}
      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </section>
  );
}

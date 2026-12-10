import { useEffect } from 'react';
import { X, Printer, ShoppingBag, Download } from 'lucide-react';
import { formatINR, formatTimestamp, ORDER_STAGES } from '../utils/helpers';
import { buildInvoiceHtml } from '../utils/orders';

/**
 * Formatted Tax Invoice modal styled in crisp Warm Parchment / White paper tones
 * with CGST/SGST breakdown, promo discount line, HTML download, and A4 print support.
 */
export default function InvoiceModal({ order, onClose }) {
  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const safeStageIdx = Math.min(
    Math.max(0, Number(order.currentStageIndex) || 0),
    ORDER_STAGES.length - 1
  );
  const statusText = order.cancelled ? 'Cancelled' : ORDER_STAGES[safeStageIdx];
  const totalGst = Number(order.pricing?.gst) || 0;
  const cgst = Math.round(totalGst / 2);
  const sgst = totalGst - cgst;
  const discount = Number(order.pricing?.discount) || 0;

  const handleDownloadHtml = () => {
    const html = buildInvoiceHtml(order);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ShopEase-Invoice-${order.id.replace('#', '')}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#172A33]/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Tax Invoice for ${order.id}`}
    >
      <div
        id="printable-invoice"
        className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[20px] border border-[#D9C7A8] bg-[#FBF4E6] p-6 text-[#172A33] shadow-2xl custom-scrollbar sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar (hidden during print) */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#D9C7A8] pb-4">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#42565E]">
            Tax Invoice Preview
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#D9C7A8] bg-[#EFE2CA] px-3.5 py-2 text-xs font-semibold text-[#172A33] transition hover:bg-[#E7D7BA]"
            >
              <Download className="h-4 w-4 text-[#0B6E75]" />
              Download Receipt
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#0B6E75] px-4 py-2 text-xs font-semibold text-[#FBF4E6] shadow-xs transition hover:bg-[#075257]"
            >
              <Printer className="h-4 w-4" />
              Print / Save as PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="rounded-[8px] border border-[#D9C7A8] bg-[#EFE2CA] p-2 text-[#42565E] hover:text-[#172A33]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Invoice Brand Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#D9C7A8] pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0B6E75] text-[#FBF4E6]">
                <ShoppingBag className="h-4 w-4" />
              </span>
              <span className="font-display text-xl font-bold text-[#172A33]">
                Shop<span className="text-[#0B6E75]">Ease</span> Retail Pvt.
                Ltd.
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#42565E]">
              MG Road, Indiranagar, Bengaluru, Karnataka - 560038
            </p>
            <p className="font-mono text-[11px] text-[#42565E]">
              GSTIN: 29AABCS1429B1Z5 • support@shopease.in
            </p>
          </div>

          <div className="sm:text-right">
            <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[#172A33]">
              Tax Invoice
            </h2>
            <p className="mt-1 font-mono text-sm font-bold text-[#172A33]">
              {order.id}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#42565E]">
              Date: {formatTimestamp(order.createdAt)}
            </p>
            <span
              className={`mt-2 inline-block rounded-[4px] px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                order.cancelled
                  ? 'bg-[#FAD5D0] text-[#BA1A1A]'
                  : 'bg-[#D3F3DC] text-[#15803D]'
              }`}
            >
              Status: {statusText}
            </span>
          </div>
        </div>

        {/* Customer & Payment Metadata */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-[12px] border border-[#D9C7A8] bg-[#EFE2CA]/70 p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#667A82]">
              Billed &amp; Shipped To
            </p>
            <p className="mt-1 text-sm font-bold text-[#172A33]">
              {order.customer.fullName}
            </p>
            <p className="mt-0.5 text-[#42565E]">{order.customer.address}</p>
            <p className="text-[#42565E]">
              {order.customer.city}, {order.customer.state} -{' '}
              {order.customer.pincode}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#42565E]">
              +91 {order.customer.phone} • {order.customer.email}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#667A82]">
              Payment &amp; Delivery
            </p>
            <p className="mt-1 font-semibold text-[#172A33]">
              {order.paymentMethod}
            </p>
            <p className="mt-1 text-[#42565E]">
              {order.cancelled
                ? `Cancelled on ${formatTimestamp(order.cancelledAt)}`
                : `Estimated Delivery: ${order.estimatedDelivery}`}
            </p>
            {order.cancelled && order.cancellationReason && (
              <p className="mt-1 text-[11px] font-semibold text-[#BA1A1A]">
                Reason: {order.cancellationReason}
              </p>
            )}
            {order.deliveryNotes && (
              <p className="mt-1 text-[11px] text-[#42565E]">
                Note: {order.deliveryNotes}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Line-Item Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-[#D9C7A8] text-[10px] font-bold uppercase tracking-[0.08em] text-[#667A82]">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">Product Description</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Price</th>
                <th className="py-2.5 pl-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9C7A8]/60">
              {order.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-3 pr-3 font-mono text-[#667A82]">
                    {idx + 1}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#172A33]">{item.name}</p>
                    <p className="text-[11px] text-[#42565E]">
                      {item.category}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-bold text-[#42565E]">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[#42565E]">
                    {formatINR(item.price)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono font-bold text-[#172A33]">
                    {formatINR(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Invoice Totals Summary */}
        <div className="mt-6 flex justify-end border-t border-[#D9C7A8] pt-4">
          <div className="w-full max-w-xs space-y-2 text-xs">
            <div className="flex justify-between text-[#42565E]">
              <span>Subtotal</span>
              <span className="font-mono font-bold text-[#172A33]">
                {formatINR(order.pricing.subtotal)}
              </span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>
                  Promo Discount
                  {order.pricing.appliedPromo
                    ? ` (${order.pricing.appliedPromo})`
                    : ''}
                </span>
                <span className="font-mono font-bold">
                  -{formatINR(discount)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-[#42565E]">
              <span>CGST (9%)</span>
              <span className="font-mono font-bold text-[#172A33]">
                {formatINR(cgst)}
              </span>
            </div>

            <div className="flex justify-between text-[#42565E]">
              <span>SGST (9%)</span>
              <span className="font-mono font-bold text-[#172A33]">
                {formatINR(sgst)}
              </span>
            </div>

            <div className="flex justify-between text-[#42565E]">
              <span>Shipping Charges</span>
              <span className="font-mono font-bold text-[#172A33]">
                {order.pricing.shipping === 0
                  ? 'FREE'
                  : formatINR(order.pricing.shipping)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t-2 border-[#D9C7A8] pt-2.5 text-sm">
              <span className="font-display font-bold text-[#172A33]">
                Grand Total
              </span>
              <span className="font-mono text-lg font-bold text-[#0B6E75]">
                {formatINR(order.pricing.grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <p className="mt-8 border-t border-[#D9C7A8]/70 pt-4 text-center text-[11px] text-[#667A82]">
          This is a computer-generated invoice issued by ShopEase for your
          order records. Thank you for shopping with us!
        </p>
      </div>
    </div>
  );
}

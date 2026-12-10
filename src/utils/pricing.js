// Pricing, currency formatting, GST, shipping, and promo code utilities

export const GST_RATE = 0.18; // 18% GST
export const FREE_SHIPPING_THRESHOLD = 999; // Free delivery on orders ₹999+
export const STANDARD_SHIPPING_FEE = 79;

export const PROMO_CODES = {
  WELCOME10: {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    maxDiscount: 1000,
    minSubtotal: 499,
    description: '10% off up to ₹1,000 on orders ₹499+',
  },
  SAVE200: {
    code: 'SAVE200',
    type: 'flat',
    value: 200,
    minSubtotal: 1499,
    description: 'Flat ₹200 off on orders ₹1,499+',
  },
  FREESHIP: {
    code: 'FREESHIP',
    type: 'shipping',
    value: 0,
    minSubtotal: 1,
    description: 'Free Express Shipping on any order',
  },
};

/**
 * Formats a number into Indian Rupee currency format (e.g., ₹4,999).
 */
export function formatINR(amount) {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(safeAmount));
}

/**
 * Validates a promo code against the current cart subtotal and computes discount details.
 */
export function evaluatePromoCode(rawCode, subtotal) {
  const normalized = String(rawCode || '')
    .trim()
    .toUpperCase();

  if (!normalized) {
    return { valid: false, code: '', discount: 0, waivesShipping: false, error: '' };
  }

  const promo = PROMO_CODES[normalized];
  if (!promo) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      waivesShipping: false,
      error: 'Invalid promo code. Try WELCOME10, SAVE200, or FREESHIP.',
    };
  }

  if (subtotal < promo.minSubtotal) {
    return {
      valid: false,
      code: promo.code,
      discount: 0,
      waivesShipping: false,
      error: `Add ${formatINR(promo.minSubtotal - subtotal)} more to use ${promo.code}.`,
    };
  }

  if (promo.type === 'shipping') {
    return {
      valid: true,
      code: promo.code,
      discount: 0,
      waivesShipping: true,
      description: promo.description,
      error: '',
    };
  }

  const rawDiscount =
    promo.type === 'percent'
      ? Math.round((subtotal * promo.value) / 100)
      : promo.value;
  const boundedDiscount = promo.maxDiscount
    ? Math.min(rawDiscount, promo.maxDiscount)
    : rawDiscount;

  return {
    valid: true,
    code: promo.code,
    discount: Math.min(subtotal, boundedDiscount),
    waivesShipping: false,
    description: promo.description,
    error: '',
  };
}

/**
 * Computes itemized cart pricing: MRP, catalog savings, subtotal, promo discount,
 * 18% GST on taxable subtotal, shipping, and grand total.
 */
export function calculateCartTotals(cartItems, promoCode = '') {
  const safeItems = Array.isArray(cartItems) ? cartItems : [];

  let subtotal = 0;
  let totalMrp = 0;

  for (const item of safeItems) {
    const unitPrice = Number(item?.price);
    const qty = Math.floor(Number(item?.quantity));
    if (!Number.isFinite(unitPrice) || unitPrice < 0) continue;
    if (!Number.isFinite(qty) || qty <= 0) continue;

    const unitMrp = Number(item?.originalPrice);
    const effectiveMrp =
      Number.isFinite(unitMrp) && unitMrp > unitPrice ? unitMrp : unitPrice;

    subtotal += unitPrice * qty;
    totalMrp += effectiveMrp * qty;
  }

  const promoResult = evaluatePromoCode(promoCode, subtotal);
  const discount = promoResult.valid ? promoResult.discount : 0;
  const taxableSubtotal = Math.max(0, subtotal - discount);
  const gst = Math.round(taxableSubtotal * GST_RATE);

  const shipping =
    subtotal === 0 ||
    subtotal >= FREE_SHIPPING_THRESHOLD ||
    promoResult.waivesShipping
      ? 0
      : STANDARD_SHIPPING_FEE;

  const grandTotal = taxableSubtotal + gst + shipping;
  const catalogSavings = Math.max(0, totalMrp - subtotal);

  return {
    subtotal,
    totalMrp,
    catalogSavings,
    discount,
    appliedPromo: promoResult.valid ? promoResult.code : '',
    taxableSubtotal,
    gst,
    shipping,
    grandTotal,
  };
}

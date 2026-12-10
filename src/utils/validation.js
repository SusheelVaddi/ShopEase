// Shared validation and input formatting utilities for checkout and profile forms

/**
 * Validates customer contact and shipping address fields.
 */
export function validateCustomerFields(form) {
  const errors = {};

  if (!form.fullName || form.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!/^[6-9]\d{9}$/.test(String(form.phone || '').trim())) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(form.email || '').trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!form.address || form.address.trim().length < 5) {
    errors.address = 'Enter your house no., street, and locality.';
  }
  if (!form.city || form.city.trim().length < 2) {
    errors.city = 'Enter your city.';
  }
  if (!form.state || form.state.trim().length < 2) {
    errors.state = 'Enter your state.';
  }
  if (!/^\d{6}$/.test(String(form.pincode || '').trim())) {
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  }

  return errors;
}

/**
 * Validates a UPI ID (VPA format like username@bank).
 */
export function validateUpiId(upiId) {
  const trimmed = String(upiId || '').trim();
  if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}(\.[a-zA-Z0-9]{2,})?$/.test(trimmed)) {
    return 'Enter a valid UPI ID (e.g., name@okicici).';
  }
  return '';
}

/**
 * Performs Luhn checksum validation on a numeric card string.
 */
export function passesLuhnCheck(cardDigits) {
  const digits = String(cardDigits || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Detects major card network label from card number prefix.
 */
export function detectCardNetwork(cardNumber) {
  const digits = String(cardNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^(60|6521|6522|81|82|508)/.test(digits)) return 'RuPay';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

/**
 * Checks whether MM/YY expiry is valid and not in the past.
 */
export function isCardExpiryValid(expiry, referenceDate = new Date()) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(expiry || '').trim());
  if (!match) return false;

  const expMonth = Number(match[1]);
  const expYear = 2000 + Number(match[2]);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  if (expYear < currentYear) return false;
  if (expYear === currentYear && expMonth < currentMonth) return false;
  return true;
}

/**
 * Validates card payment fields (16-digit Luhn-checked card number, holder name, future expiry, CVV).
 */
export function validateCardDetails(form, referenceDate = new Date()) {
  const errors = {};
  const rawCard = String(form.cardNumber || '').replace(/\s/g, '');

  if (!/^\d{16}$/.test(rawCard) || !passesLuhnCheck(rawCard)) {
    errors.cardNumber = 'Enter a valid 16-digit card number.';
  }
  if (!form.cardName || form.cardName.trim().length < 2) {
    errors.cardName = 'Enter the name printed on the card.';
  }
  if (!isCardExpiryValid(form.cardExpiry, referenceDate)) {
    errors.cardExpiry = 'Enter a valid future MM/YY expiry date.';
  }
  if (!/^\d{3,4}$/.test(String(form.cardCvv || '').trim())) {
    errors.cardCvv = 'Enter 3 or 4 digit CVV.';
  }

  return errors;
}

export function formatCardNumberInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

export function formatCardExpiryInput(value) {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

export function getInputClassName(hasError) {
  return `w-full rounded-[8px] border bg-surface-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline transition focus:bg-surface-lowest focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-error focus:ring-error/20'
      : 'border-outline-variant focus:border-primary focus:ring-primary/20'
  }`;
}

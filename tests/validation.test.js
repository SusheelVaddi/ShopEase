import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateCustomerFields,
  validateUpiId,
  validateCardDetails,
  passesLuhnCheck,
  isCardExpiryValid,
  detectCardNetwork,
} from '../src/utils/validation.js';

test('validateCustomerFields validates Indian phone, email, and PIN code', () => {
  const valid = validateCustomerFields({
    fullName: 'Rohan Verma',
    phone: '9876543210',
    email: 'rohan@example.com',
    address: 'Flat 402, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
  });
  assert.deepEqual(valid, {});

  const invalid = validateCustomerFields({
    fullName: 'R',
    phone: '1234567890',
    email: 'bad-email',
    address: '123',
    city: '',
    state: 'K',
    pincode: '5600',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.phone);
  assert.ok(invalid.email);
  assert.ok(invalid.address);
  assert.ok(invalid.city);
  assert.ok(invalid.state);
  assert.ok(invalid.pincode);
});

test('validateUpiId validates strict VPA format', () => {
  assert.equal(validateUpiId('rohan.verma@okicici'), '');
  assert.notEqual(validateUpiId('a@b'), '');
  assert.notEqual(validateUpiId('missing-at'), '');
});

test('passesLuhnCheck, detectCardNetwork, and isCardExpiryValid validate cards accurately', () => {
  assert.equal(passesLuhnCheck('4532891023456784'), true);
  assert.equal(passesLuhnCheck('4532891023456789'), false);
  assert.equal(detectCardNetwork('4532891023456784'), 'Visa');
  assert.equal(detectCardNetwork('5412751234123456'), 'Mastercard');

  const refDate = new Date('2026-06-15T00:00:00Z');
  assert.equal(isCardExpiryValid('06/26', refDate), true);
  assert.equal(isCardExpiryValid('05/26', refDate), false);
  assert.equal(isCardExpiryValid('12/25', refDate), false);
  assert.equal(isCardExpiryValid('13/28', refDate), false);

  const cardErrors = validateCardDetails(
    {
      cardNumber: '4532 8910 2345 6784',
      cardName: 'Rohan Verma',
      cardExpiry: '08/29',
      cardCvv: '123',
    },
    refDate
  );
  assert.deepEqual(cardErrors, {});
});

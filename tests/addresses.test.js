import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAddressEntry,
  upsertAddress,
  removeAddressById,
  setDefaultAddress,
  getDefaultAddress,
} from '../src/utils/addresses.js';

test('upsertAddress adds addresses and preserves single default', () => {
  const first = createAddressEntry(
    {
      label: 'Home',
      fullName: 'Rohan Verma',
      phone: '9876543210',
      email: 'rohan@example.com',
      address: 'Flat 402, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    },
    'addr-1'
  );
  let list = upsertAddress([], first);
  assert.equal(list.length, 1);
  assert.equal(list[0].isDefault, true);

  const second = createAddressEntry(
    {
      label: 'Work',
      fullName: 'Rohan Verma',
      phone: '9876543210',
      email: 'rohan@example.com',
      address: 'WeWork Galaxy, Residency Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560025',
      isDefault: true,
    },
    'addr-2'
  );
  list = upsertAddress(list, second);
  assert.equal(list.length, 2);
  assert.equal(getDefaultAddress(list)?.id, 'addr-2');
  assert.equal(list.filter((a) => a.isDefault).length, 1);

  list = setDefaultAddress(list, 'addr-1');
  assert.equal(getDefaultAddress(list)?.id, 'addr-1');

  list = removeAddressById(list, 'addr-1');
  assert.equal(list.length, 1);
  assert.equal(list[0].isDefault, true);
});

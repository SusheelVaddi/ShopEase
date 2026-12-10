// Address book management utilities for saved delivery destinations

export const ADDRESS_LABELS = ['Home', 'Work', 'Other'];

/**
 * Generates a unique address ID.
 */
export function createAddressId() {
  return `addr-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

/**
 * Normalizes and constructs a saved address entry.
 */
export function createAddressEntry(fields, id = createAddressId()) {
  return {
    id,
    label: ADDRESS_LABELS.includes(fields.label) ? fields.label : 'Home',
    fullName: String(fields.fullName || '').trim(),
    phone: String(fields.phone || '').trim(),
    email: String(fields.email || '').trim(),
    address: String(fields.address || '').trim(),
    city: String(fields.city || '').trim(),
    state: String(fields.state || '').trim(),
    pincode: String(fields.pincode || '').trim(),
    isDefault: Boolean(fields.isDefault),
  };
}

/**
 * Inserts or updates an address in the address book and maintains a single default address.
 */
export function upsertAddress(addresses, entry) {
  const list = Array.isArray(addresses) ? addresses : [];
  const exists = list.some((item) => item.id === entry.id);
  const shouldBeDefault = entry.isDefault || list.length === 0;

  const updated = exists
    ? list.map((item) => (item.id === entry.id ? { ...entry, isDefault: shouldBeDefault } : item))
    : [...list, { ...entry, isDefault: shouldBeDefault }];

  if (shouldBeDefault) {
    return updated.map((item) => ({
      ...item,
      isDefault: item.id === entry.id,
    }));
  }

  return updated;
}

/**
 * Deletes an address and promotes the first remaining address to default if needed.
 */
export function removeAddressById(addresses, targetId) {
  const list = Array.isArray(addresses) ? addresses : [];
  const filtered = list.filter((item) => item.id !== targetId);
  if (filtered.length > 0 && !filtered.some((item) => item.isDefault)) {
    filtered[0] = { ...filtered[0], isDefault: true };
  }
  return filtered;
}

/**
 * Marks a specific address ID as the default delivery address.
 */
export function setDefaultAddress(addresses, targetId) {
  const list = Array.isArray(addresses) ? addresses : [];
  return list.map((item) => ({
    ...item,
    isDefault: item.id === targetId,
  }));
}

/**
 * Returns the default address or first saved address if none is flagged default.
 */
export function getDefaultAddress(addresses) {
  if (!Array.isArray(addresses) || addresses.length === 0) return null;
  return addresses.find((item) => item.isDefault) || addresses[0];
}

/**
 * Integer-paise monetary helpers for INR (1 INR = 100 paise).
 * Avoids floating-point arithmetic errors across all financial operations.
 */

const rupeesToPaise = (amount) => {
  if (typeof amount === 'number') {
    if (!Number.isFinite(amount)) {
      throw new Error('Invalid monetary amount');
    }
    return Math.round(amount * 100);
  }
  if (typeof amount === 'string') {
    const trimmed = amount.trim();
    if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) {
      throw new Error('Invalid monetary string format');
    }
    const negative = trimmed.startsWith('-');
    const normalized = negative ? trimmed.slice(1) : trimmed;
    const [whole, frac = ''] = normalized.split('.');
    const paise = parseInt(whole, 10) * 100 + parseInt(frac.padEnd(2, '0'), 10);
    return negative ? -paise : paise;
  }
  throw new Error('Unsupported monetary value type');
};

const paiseToRupees = (paise) => {
  if (!Number.isInteger(paise)) {
    throw new Error('Paise must be an integer');
  }
  return paise / 100;
};

const formatINR = (paise) => {
  if (!Number.isInteger(paise)) {
    throw new Error('Paise must be an integer');
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
};

module.exports = {
  rupeesToPaise,
  paiseToRupees,
  formatINR,
};

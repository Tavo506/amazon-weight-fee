// Shipping fee rules. The minimum weight applies once to the whole order, never to each item.

export const DEFAULT_SETTINGS = { ratePerKg: 7280, minimumKg: 0.095 };

export function orderTotals(items, { ratePerKg, minimumKg } = DEFAULT_SETTINGS) {
  const grams = items.reduce((sum, item) => sum + item.grams * item.quantity, 0);
  if (grams <= 0) return { grams: 0, billableGrams: 0, fee: 0, minimumApplied: false };
  const minimumGrams = minimumKg * 1000;
  const billableGrams = Math.max(grams, minimumGrams);
  return {
    grams,
    billableGrams,
    fee: (billableGrams * ratePerKg) / 1000,
    minimumApplied: grams < minimumGrams,
  };
}

/**
 * One unit's part of an order's fee, in proportion to its weight.
 * When the minimum applies, the products share it, so together they always add up to the order's fee.
 */
export const unitFee = (item, totals) => (totals.fee * item.grams) / totals.grams;

const locale = (lang) => (lang === 'es' ? 'es-CR' : 'en-US');

export const formatColones = (amount, lang) =>
  `₡${Math.round(amount).toLocaleString(locale(lang))}`;

export const formatKg = (grams, lang) =>
  `${(grams / 1000).toLocaleString(locale(lang), { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`;

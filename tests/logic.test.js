import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findWeights, parseNumber, parseTypedWeight, pickCandidates } from '../extension/lib/weight.js';
import { orderTotals, unitFee, formatColones } from '../extension/lib/fee.js';
import { MESSAGE_KEYS } from '../extension/lib/i18n.js';

const grams = (text, options) => findWeights(text, options).map((w) => Number(w.grams.toFixed(2)));
const settings = { ratePerKg: 7280, minimumKg: 0.095 };

test('reads the example weight and its fee', () => {
  assert.deepEqual(grams('11.52 ounces'), [326.59]);
  const totals = orderTotals([{ grams: 326.5865064, quantity: 1 }], settings);
  assert.equal(formatColones(totals.fee, 'en'), '₡2,378');
});

test('reads every unit, in English and Spanish', () => {
  assert.deepEqual(grams('5 x 3 x 2 inches; 11.52 Ounces'), [326.59]);
  assert.deepEqual(grams('2 pounds'), [907.18]);
  assert.deepEqual(grams('1 lb 4 oz'), [566.99]);
  assert.deepEqual(grams('250 g'), [250]);
  assert.deepEqual(grams('1.5 Kilograms'), [1500]);
  assert.deepEqual(grams('11,52 onzas', { decimalComma: true }), [326.59]);
  assert.deepEqual(grams('300 gramos'), [300]);
});

test('ignores volume and unrelated text', () => {
  assert.deepEqual(grams('12 fl oz bottle'), []);
  assert.deepEqual(grams('12 fluid ounces'), []);
  assert.deepEqual(grams('12 onzas líquidas'), []);
  assert.deepEqual(grams('5GHz, 128 GB, model B07G'), []);
});

test('understands both number formats', () => {
  assert.equal(parseNumber('1,200', { decimalComma: false }), 1200);
  assert.equal(parseNumber('1.200', { decimalComma: true }), 1200);
  assert.equal(parseNumber('1,200.5'), 1200.5);
  assert.equal(parseNumber('1.200,5'), 1200.5);
  assert.equal(parseNumber('0,326'), 0.326);
  assert.equal(parseTypedWeight('1,200', 'kg'), 1200);
  assert.equal(parseTypedWeight('1,200', 'g'), 1200);
  assert.equal(parseTypedWeight('11.52', 'oz').toFixed(2), '326.59');
  assert.equal(parseTypedWeight('2 kg', 'oz'), 2000);
  assert.equal(parseTypedWeight('abc', 'oz'), null);
  assert.equal(parseTypedWeight('-5', 'g'), null);
});

test('prefers the packaged weight over the item weight', () => {
  const [first, second] = pickCandidates({
    rows: [
      { label: 'Item Weight', value: '10 ounces' },
      { label: 'Package Dimensions', value: '5 x 4 x 2 inches; 11.52 Ounces' },
    ],
  });
  assert.equal(first.kind, 'packageDimensions');
  assert.equal(first.packaged, true);
  assert.equal(second.kind, 'item');
  assert.equal(second.packaged, false);
});

test('skips capacity limits and falls back to the description', () => {
  const candidates = pickCandidates({
    rows: [{ label: 'Maximum Weight Recommendation', value: '250 pounds' }],
    texts: ['Holds a maximum weight of 40 lb. Light design, weighs only 11.52 oz.'],
  });
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].kind, 'description');
  assert.equal(candidates[0].grams.toFixed(2), '326.59');
});

test('puts the text selected by the user first', () => {
  const [first] = pickCandidates({
    rows: [{ label: 'Item Weight', value: '10 ounces' }],
    selection: '11.52 ounces',
  });
  assert.equal(first.kind, 'selection');
});

test('applies the minimum once to the whole order', () => {
  const light = orderTotals([{ grams: 10, quantity: 3 }], settings);
  assert.equal(light.billableGrams, 95);
  assert.equal(light.fee.toFixed(2), '691.60');
  assert.equal(light.minimumApplied, true);

  const several = orderTotals([{ grams: 40, quantity: 2 }, { grams: 30, quantity: 1 }], settings);
  assert.equal(several.billableGrams, 110);
  assert.equal(several.minimumApplied, false);

  assert.equal(orderTotals([], settings).fee, 0);
});

test('splits the order fee between products by weight', () => {
  const heavy = [{ grams: 200, quantity: 2 }, { grams: 100, quantity: 1 }];
  assert.equal(unitFee(heavy[0], orderTotals(heavy, settings)).toFixed(2), '1456.00');

  // Below the minimum, the products share it.
  const light = [{ grams: 10, quantity: 3 }, { grams: 20, quantity: 1 }];
  const totals = orderTotals(light, settings);
  const sum = light.reduce((total, item) => total + unitFee(item, totals) * item.quantity, 0);
  assert.equal(sum.toFixed(2), totals.fee.toFixed(2));
});

test('both languages have the same messages', () => {
  assert.deepEqual(MESSAGE_KEYS.es, MESSAGE_KEYS.en);
});

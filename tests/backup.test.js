import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBackup, parseBackup, mergeBackup } from '../extension/lib/backup.js';

const settings = { ratePerKg: 7280, minimumKg: 0.095, lang: 'es' };
const item = (id) => ({ id, title: 'Bottle', url: null, kind: 'typed', grams: 326.5, quantity: 1 });
const order = (id, date, items = [item(`${id}-item`)]) => ({
  id,
  name: '',
  date,
  ratePerKg: 7280,
  minimumKg: 0.095,
  items,
});
const data = { settings, items: [item('a')], history: [order('o1', '2026-11-01T00:00:00Z')] };

test('a backup can be read back', () => {
  assert.deepEqual(parseBackup(createBackup(data)), data);
});

test('rejects other files and damaged backups', () => {
  assert.throws(() => parseBackup('not json'));
  assert.throws(() => parseBackup('{}'));
  assert.throws(() => parseBackup('null'));
  assert.throws(() => parseBackup(createBackup({ ...data, items: [{ ...item('a'), grams: -1 }] })));
  assert.throws(() => parseBackup(createBackup({ ...data, history: [{ id: 'o' }] })));
  assert.throws(() => parseBackup(createBackup({ ...data, settings: { ...settings, ratePerKg: '7280' } })));
});

test('restores everything into an empty extension', () => {
  const empty = { settings, items: [], history: [] };
  assert.deepEqual(mergeBackup(empty, data), data);
});

test('keeps what is already saved and adds only what is missing', () => {
  const current = { settings, items: [item('new')], history: [order('o2', '2026-11-20T00:00:00Z')] };
  const merged = mergeBackup(current, data);
  assert.deepEqual(merged.items, current.items);
  assert.deepEqual(merged.history.map((o) => o.id), ['o2', 'o1']);
  assert.equal(mergeBackup(merged, data).history.length, 2);
});

test('does not bring back products already saved to the history', () => {
  const current = { settings, items: [], history: [order('o3', '2026-11-25T00:00:00Z', [item('a')])] };
  assert.deepEqual(mergeBackup(current, data).items, []);
});

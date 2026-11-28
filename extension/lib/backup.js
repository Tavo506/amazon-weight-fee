// Backup file format. Pure functions, so they can be tested with Node.

const APP = 'amazon-weight-fee';
const FORMAT = 1;

const isText = (value) => typeof value === 'string';
const isPositive = (value) => Number.isFinite(value) && value > 0;

const isItem = (item) =>
  isText(item?.id) &&
  isText(item.title) &&
  isText(item.kind) &&
  (item.url === null || isText(item.url)) &&
  isPositive(item.grams) &&
  Number.isInteger(item.quantity) &&
  item.quantity >= 1;

const isPrice = (value) =>
  isPositive(value?.ratePerKg) && Number.isFinite(value.minimumKg) && value.minimumKg >= 0;

const isItemList = (items) => Array.isArray(items) && items.every(isItem);

const isOrder = (order) =>
  isText(order?.id) && isText(order.name) && !Number.isNaN(Date.parse(order.date)) && isPrice(order) && isItemList(order.items);

export const createBackup = ({ settings, items, history }, now = new Date()) =>
  JSON.stringify({ app: APP, format: FORMAT, exportedAt: now.toISOString(), settings, items, history }, null, 2);

/** Returns the saved data, or throws if the file is not a complete and valid backup. */
export function parseBackup(text) {
  const data = JSON.parse(text);
  const valid =
    data?.app === APP &&
    data.format === FORMAT &&
    isPrice(data.settings) &&
    ['en', 'es'].includes(data.settings.lang) &&
    isItemList(data.items) &&
    Array.isArray(data.history) &&
    data.history.every(isOrder);
  if (!valid) throw new Error('Not a valid backup file');
  const { settings, items, history } = data;
  return { settings, items, history };
}

/**
 * Adds a backup to what is already saved, without deleting anything.
 * Orders already in the history are kept as they are. The current list is only restored when it is empty,
 * and never with products that were saved to the history after the backup was made.
 */
export function mergeBackup(current, backup) {
  const known = new Set(current.history.map((order) => order.id));
  const history = [...current.history, ...backup.history.filter((order) => !known.has(order.id))].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date),
  );
  const ordered = new Set(history.flatMap((order) => order.items.map((item) => item.id)));
  const items = current.items.length > 0 ? current.items : backup.items.filter((item) => !ordered.has(item.id));
  return { settings: backup.settings, items, history };
}

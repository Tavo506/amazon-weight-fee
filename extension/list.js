import { parseTypedWeight } from './lib/weight.js';
import { orderTotals, unitFee, formatColones, formatKg } from './lib/fee.js';
import { load, update, onChange } from './lib/store.js';
import { translator, translatePage } from './lib/i18n.js';
import { createBackup, parseBackup, mergeBackup } from './lib/backup.js';

const $ = (id) => document.getElementById(id);

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

// Product names come from web pages: they are only ever set as text, and only https links are followed.
const productName = (item) =>
  item.url?.startsWith('https://')
    ? el('a', { href: item.url, target: '_blank', rel: 'noreferrer', textContent: item.title })
    : el('span', { textContent: item.title });

let settings;

async function render() {
  const [loadedSettings, items, history] = await Promise.all([load('settings'), load('items'), load('history')]);
  settings = loadedSettings;
  const { lang } = settings;
  const t = translator(lang);
  translatePage(lang);
  $('lang').value = lang;
  // Don't overwrite a field while it is being edited.
  if (document.activeElement !== $('rate')) $('rate').value = settings.ratePerKg;
  if (document.activeElement !== $('min-kg')) $('min-kg').value = settings.minimumKg;

  $('items').replaceChildren(...items.map((item) => itemRow(item, t, lang)));
  $('empty').hidden = items.length > 0;
  $('order-actions').hidden = items.length === 0;

  const totals = orderTotals(items, settings);
  $('total-weight').textContent = formatKg(totals.grams, lang);
  $('billable').textContent = formatKg(totals.billableGrams, lang);
  $('total').textContent = formatColones(totals.fee, lang);
  $('minimum-note').hidden = !totals.minimumApplied;

  $('no-history').hidden = history.length > 0;
  const open = new Set([...document.querySelectorAll('details[open]')].map((node) => node.dataset.id));
  $('history').replaceChildren(...history.map((order) => historyEntry(order, t, lang, open.has(order.id))));
}

function itemRow(item, t, lang) {
  const quantity = el('input', { type: 'number', min: 1, step: 1, value: item.quantity });
  quantity.setAttribute('aria-label', t('quantity'));
  quantity.addEventListener('change', async () => {
    const value = Number(quantity.value);
    if (Number.isInteger(value) && value >= 1) {
      await update('items', (items) => items.map((i) => (i.id === item.id ? { ...i, quantity: value } : i)));
    }
    render();
  });

  const remove = el('button', { type: 'button', textContent: t('remove') });
  remove.addEventListener('click', async () => {
    await update('items', (items) => items.filter((i) => i.id !== item.id));
    render();
  });

  return el(
    'li',
    {},
    el('div', {}, productName(item), el('small', { textContent: `${t(`kind_${item.kind}`)} · ${formatKg(item.grams, lang)}` })),
    quantity,
    el('span', { textContent: formatKg(item.grams * item.quantity, lang) }),
    remove,
  );
}

// Weight and price cover the whole quantity; the price of one unit is added when there are several.
function historyItem(item, totals, t, lang) {
  const each = unitFee(item, totals);
  const unit = item.quantity > 1 ? ` (${formatColones(each, lang)} ${t('each')})` : '';
  return el(
    'li',
    {},
    `${item.quantity} × `,
    productName(item),
    ` · ${formatKg(item.grams * item.quantity, lang)} · `,
    el('strong', { textContent: formatColones(each * item.quantity, lang) }),
    unit,
  );
}

function historyEntry(order, t, lang, isOpen) {
  // Saved orders keep the price they were calculated with.
  const totals = orderTotals(order.items, order);
  const date = new Date(order.date).toLocaleDateString(lang === 'es' ? 'es-CR' : 'en-US', { dateStyle: 'medium' });
  const remove = el('button', { type: 'button', textContent: t('delete') });
  remove.addEventListener('click', async () => {
    if (!confirm(t('confirmDelete'))) return;
    await update('history', (history) => history.filter((o) => o.id !== order.id));
    render();
  });

  const details = el(
    'details',
    { open: isOpen },
    el('summary', {
      textContent: `${order.name || date} · ${formatKg(totals.grams, lang)} · ${formatColones(totals.fee, lang)}`,
    }),
    el('small', { textContent: date }),
    el('ul', {}, ...order.items.map((item) => historyItem(item, totals, t, lang))),
    remove,
  );
  details.dataset.id = order.id;
  return details;
}

$('lang').addEventListener('change', async (event) => {
  await update('settings', (old) => ({ ...old, lang: event.target.value }));
  render();
});

$('add').addEventListener('submit', async (event) => {
  event.preventDefault();
  const t = translator(settings.lang);
  const grams = parseTypedWeight($('weight').value, $('unit').value);
  const quantity = Number($('quantity').value);
  if (!grams || !Number.isInteger(quantity) || quantity < 1) {
    $('message').textContent = t('invalid');
    return;
  }
  const title = $('title').value.trim() || t('kind_typed');
  await update('items', (items) => [
    ...items,
    { id: crypto.randomUUID(), title, url: null, kind: 'typed', grams, quantity },
  ]);
  event.target.reset();
  $('message').textContent = t('added');
  render();
});

$('save-order').addEventListener('click', async () => {
  const items = await load('items');
  if (items.length === 0) return;
  await update('history', (history) => [
    {
      id: crypto.randomUUID(),
      name: $('order-name').value.trim(),
      date: new Date().toISOString(),
      ratePerKg: settings.ratePerKg,
      minimumKg: settings.minimumKg,
      items,
    },
    ...history,
  ]);
  await update('items', () => []);
  $('order-name').value = '';
  render();
});

$('clear').addEventListener('click', async () => {
  if (!confirm(translator(settings.lang)('confirmClear'))) return;
  await update('items', () => []);
  render();
});

$('settings').addEventListener('submit', (event) => event.preventDefault());
$('settings').addEventListener('change', async () => {
  const ratePerKg = Number($('rate').value);
  const minimumKg = Number($('min-kg').value);
  if (!(ratePerKg > 0) || !(minimumKg >= 0) || $('min-kg').value === '') return;
  await update('settings', (old) => ({ ...old, ratePerKg, minimumKg }));
  $('settings-message').textContent = translator(settings.lang)('saved');
  render();
});

const loadAll = async () => ({
  settings: await load('settings'),
  items: await load('items'),
  history: await load('history'),
});

$('export').addEventListener('click', async () => {
  const url = URL.createObjectURL(new Blob([createBackup(await loadAll())], { type: 'application/json' }));
  const date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  el('a', { href: url, download: `weight-fee-backup-${date}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $('backup-message').textContent = translator(settings.lang)('exported');
});

$('import').addEventListener('click', () => $('import-file').click());

$('import-file').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  event.target.value = ''; // so choosing the same file again still triggers a change
  if (!file) return;

  let backup;
  try {
    backup = parseBackup(await file.text());
  } catch (error) {
    console.warn(error);
    $('backup-message').textContent = translator(settings.lang)('importError');
    return;
  }
  if (!confirm(translator(settings.lang)('confirmImport'))) return;

  const merged = mergeBackup(await loadAll(), backup);
  for (const key of ['settings', 'items', 'history']) {
    await update(key, () => merged[key]);
  }
  await render();
  $('backup-message').textContent = translator(settings.lang)('imported');
});

onChange(render);
render();

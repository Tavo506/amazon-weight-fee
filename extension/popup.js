import { pickCandidates, parseTypedWeight, usesDecimalComma } from './lib/weight.js';
import { orderTotals, formatColones, formatKg } from './lib/fee.js';
import { readProductPage } from './lib/page-reader.js';
import { load, update } from './lib/store.js';
import { translator, translatePage } from './lib/i18n.js';

const $ = (id) => document.getElementById(id);

let settings = await load('settings');
let page = null;
let candidates = [];
let chosen = null; // the candidate in use, or null when the weight was typed
let status = 'reading';

const currentGrams = () => chosen?.grams ?? parseTypedWeight($('weight').value, $('unit').value);

async function render() {
  const t = translator(settings.lang);
  translatePage(settings.lang);
  $('lang').value = settings.lang;
  $('status').textContent = status ? t(status) : '';
  $('warning').hidden = !chosen || chosen.packaged;
  renderCandidates(t);

  const grams = currentGrams();
  const quantity = Number($('quantity').value);
  const totals = orderTotals(grams && quantity >= 1 ? [{ grams, quantity }] : [], settings);
  $('fee').textContent = totals.fee ? formatColones(totals.fee, settings.lang) : '—';
  $('kg').textContent = totals.grams ? formatKg(totals.grams, settings.lang) : '';
  $('minimum').hidden = !totals.minimumApplied;

  const list = orderTotals(await load('items'), settings);
  $('list-total').textContent = `${formatKg(list.grams, settings.lang)} · ${formatColones(list.fee, settings.lang)}`;
}

function renderCandidates(t) {
  const box = $('candidates');
  box.hidden = candidates.length === 0;
  // The options are rebuilt below, so remember whether the keyboard was on one of them.
  const hadFocus = box.contains(document.activeElement);
  box.querySelectorAll('label').forEach((node) => node.remove());
  for (const candidate of candidates) {
    const radio = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'candidate',
      checked: candidate === chosen,
    });
    radio.addEventListener('change', () => choose(candidate));
    const heading = document.createElement('strong');
    heading.textContent = `${t(`kind_${candidate.kind}`)}: ${formatKg(candidate.grams, settings.lang)}`;
    const evidence = document.createElement('small');
    evidence.textContent = candidate.evidence;
    const text = document.createElement('span');
    text.append(heading, evidence);
    const label = document.createElement('label');
    label.append(radio, text);
    box.append(label);
  }
  if (hadFocus) box.querySelector('input:checked')?.focus();
}

function choose(candidate) {
  chosen = candidate;
  // Show it in the unit people compare against: grams, without rounding away precision.
  $('weight').value = String(Number(candidate.grams.toFixed(2)));
  $('unit').value = 'g';
  render();
}

async function readCurrentTab() {
  if (!globalThis.chrome?.tabs) return 'notAmazon';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!/^https:\/\/([\w-]+\.)*amazon\.(com|ca|es|de|fr|it|nl|se|pl|in|ae|sa|eg|co\.uk|co\.jp|co\.za|com\.\w{2})\//.test(tab?.url ?? '')) {
    return 'notAmazon';
  }
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readProductPage });
    page = result;
  } catch (error) {
    console.error(error);
    return 'readError';
  }
  $('title').value = page.title;
  candidates = pickCandidates(page, { decimalComma: usesDecimalComma(page.lang) });
  if (candidates.length === 0) return 'notFound';
  choose(candidates[0]);
  return null;
}

// A plain link can't open an extension page from a private window; the options API can.
$('open-list').addEventListener('click', (event) => {
  if (!globalThis.chrome?.runtime?.openOptionsPage) return;
  event.preventDefault();
  chrome.runtime.openOptionsPage();
});

$('lang').addEventListener('change', async (event) => {
  settings = await update('settings', (old) => ({ ...old, lang: event.target.value }));
  render();
});

for (const id of ['weight', 'unit']) {
  $(id).addEventListener('input', () => {
    chosen = null;
    render();
  });
}
$('quantity').addEventListener('input', render);

$('entry').addEventListener('submit', async (event) => {
  event.preventDefault();
  const t = translator(settings.lang);
  const grams = currentGrams();
  const quantity = Number($('quantity').value);
  if (!grams || !Number.isInteger(quantity) || quantity < 1) {
    $('message').textContent = t('invalid');
    return;
  }
  await update('items', (items) => [
    ...items,
    {
      id: crypto.randomUUID(),
      title: $('title').value.trim() || t('kind_typed'),
      url: page?.url ?? null,
      kind: chosen?.kind ?? 'typed',
      grams,
      quantity,
    },
  ]);
  $('message').textContent = t('added');
  render();
});

await render();
status = await readCurrentTab();
render();

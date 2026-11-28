// Runs inside the product page through chrome.scripting.executeScript.
// The function is serialized, so it must not use anything declared outside of it.
export function readProductPage() {
  const clean = (node) => {
    if (!node) return '';
    const copy = node.cloneNode(true);
    copy.querySelectorAll('script, style, noscript').forEach((child) => child.remove());
    return copy.textContent.replace(/[‎‏]/g, '').replace(/\s+/g, ' ').trim();
  };
  const cleanLabel = (node) => clean(node).replace(/\s*:\s*$/, '');
  // Comparison and recommendation blocks list the weights of other products.
  const otherProducts = '[id*="comparison" i], [id*="compare" i], [class*="comparison" i], [id*="sims" i], [id*="sponsored" i]';
  const relevant = /weight|peso|dimensions|dimensiones/i;

  const rows = [];
  const addRow = (label, value) => {
    if (label && value && label.length < 80 && value.length < 200 && relevant.test(label)) {
      rows.push({ label, value });
    }
  };

  for (const tr of document.querySelectorAll('tr')) {
    if (tr.cells.length !== 2 || tr.closest(otherProducts)) continue;
    addRow(cleanLabel(tr.cells[0]), clean(tr.cells[1]));
  }
  for (const label of document.querySelectorAll('[id*="detailBullets" i] li .a-text-bold')) {
    addRow(cleanLabel(label).replace(/\s*:$/, ''), clean(label.nextElementSibling));
  }

  const texts = [...document.querySelectorAll('#feature-bullets, #featurebullets_feature_div, #productDescription, #aplus')]
    .map(clean)
    .filter(Boolean);

  const asin =
    location.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/)?.[1] ??
    document.querySelector('input#ASIN')?.value ??
    null;

  return {
    title: clean(document.querySelector('#productTitle')) || document.title,
    url: asin ? `${location.origin}/dp/${asin}` : location.origin + location.pathname,
    lang: document.documentElement.lang || '',
    selection: String(window.getSelection() ?? ''),
    rows,
    texts,
  };
}

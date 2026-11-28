// Weight parsing. Pure functions, no DOM or extension APIs, so they can be tested with Node.

const GRAMS_PER_UNIT = { oz: 28.349523125, lb: 453.59237, g: 1, kg: 1000 };

export const toGrams = (value, unit) => value * GRAMS_PER_UNIT[unit];

const NUMBER = String.raw`(?:\d+(?:[.,]\d+)*|\.\d+)`;
const UNIT = String.raw`(kilogramos?|kilograms?|kilos?|kgs?|gramos?|grams?|gr|g|onzas?|ounces?|oz|libras?|pounds?|lbs?)`;
// Fluid ounces measure volume, not weight.
const NOT_FLUID = String.raw`(?!\.?\s*(?:fl\b|fluid|l[ií]q))`;
const WEIGHT_PATTERN = String.raw`(?<![\w.,])(${NUMBER})\s*-?\s*${UNIT}(?![a-záéíóúñ0-9])${NOT_FLUID}`;

const unitKey = (word) => {
  const w = word.toLowerCase();
  if (w.startsWith('k')) return 'kg';
  if (w.startsWith('g')) return 'g';
  if (w.startsWith('o')) return 'oz';
  return 'lb';
};

/**
 * Reads "1,200.5", "1.200,5" or "326,6".
 * `decimalComma` is true or false when the page language is known, and undefined for typed input.
 */
export function parseNumber(text, { decimalComma, unit } = {}) {
  const raw = text.trim();
  const lastComma = raw.lastIndexOf(',');
  const lastDot = raw.lastIndexOf('.');
  let decimal;
  if (lastComma >= 0 && lastDot >= 0) {
    decimal = lastComma > lastDot ? ',' : '.';
  } else {
    const separator = lastComma >= 0 ? ',' : '.';
    const looksGrouped = new RegExp(`^[1-9]\\d{0,2}(\\${separator}\\d{3})+$`).test(raw);
    let isGrouping = false;
    if (looksGrouped) {
      if (decimalComma === undefined) isGrouping = separator === ',' && unit === 'g';
      else isGrouping = separator === (decimalComma ? '.' : ',');
    }
    decimal = isGrouping ? null : separator;
  }
  const cleaned = [...raw]
    .map((char) => (char === decimal ? '.' : char === ',' || char === '.' ? '' : char))
    .join('');
  return /^\d*\.?\d+$/.test(cleaned) ? Number(cleaned) : NaN;
}

/** Every weight written in a text, in order. "1 lb 4 oz" counts as one weight. */
export function findWeights(text, options = {}) {
  const found = [];
  for (const match of text.matchAll(new RegExp(WEIGHT_PATTERN, 'gi'))) {
    const unit = unitKey(match[2]);
    const value = parseNumber(match[1], { ...options, unit });
    if (!(value > 0)) continue;
    const end = match.index + match[0].length;
    const previous = found.at(-1);
    const gap = previous ? text.slice(previous.end, match.index) : null;
    if (previous?.unit === 'lb' && unit === 'oz' && /^\.?\s*(?:,|and|y)?\s*$/i.test(gap)) {
      previous.grams += toGrams(value, unit);
      previous.text = text.slice(previous.start, end);
      previous.end = end;
      continue;
    }
    found.push({ grams: toGrams(value, unit), unit, text: match[0], start: match.index, end });
  }
  return found.map(({ grams, unit, text: matched, start, end }) => ({ grams, unit, text: matched, start, end }));
}

// Weights that describe what a product can hold, not what it weighs.
const NOT_PRODUCT_WEIGHT = /max|m[aá]xim|capacity|capacidad|limit|l[ií]mite|recommend|recomend|support|soporta|minimum|m[ií]nimo/i;

// Ordered from most to least useful for shipping.
const ROW_KINDS = [
  { kind: 'shipping', packaged: true, label: /shipping weight|peso de env[ií]o/i },
  { kind: 'package', packaged: true, label: /(package|parcel) weight|peso del (paquete|empaque)/i },
  { kind: 'packageDimensions', packaged: true, label: /(package|parcel) dimensions|dimensiones del (paquete|empaque)/i },
  { kind: 'item', packaged: false, label: /weight|\bpeso\b/i },
  { kind: 'itemDimensions', packaged: false, label: /dimensions|dimensiones/i },
];

const DESCRIPTION_PATTERN = /(?:weight|weighs|\bpeso\b|\bpesa\b)[^\d]{0,25}/gi;

/**
 * Turns what was read from a page into weight candidates, best first.
 * `rows` are the label/value pairs of the product details, `texts` the free description.
 */
export function pickCandidates({ rows = [], texts = [], selection = '' }, options = {}) {
  const candidates = [];
  const add = (kind, packaged, weight, evidence) => {
    if (candidates.some((c) => Math.abs(c.grams - weight.grams) < 0.5)) return;
    candidates.push({ kind, packaged, grams: weight.grams, evidence });
  };

  const [selected] = findWeights(selection, options);
  if (selected) add('selection', true, selected, selection.trim().slice(0, 120));

  for (const { kind, packaged, label } of ROW_KINDS) {
    for (const row of rows) {
      if (NOT_PRODUCT_WEIGHT.test(row.label) || !label.test(row.label)) continue;
      const [weight] = findWeights(row.value, options);
      if (weight) add(kind, packaged, weight, `${row.label}: ${row.value}`);
    }
  }

  for (const text of texts) {
    for (const match of text.matchAll(DESCRIPTION_PATTERN)) {
      const before = text.slice(Math.max(0, match.index - 25), match.index);
      if (NOT_PRODUCT_WEIGHT.test(before + match[0])) continue;
      const after = text.slice(match.index + match[0].length, match.index + match[0].length + 30);
      const [weight] = findWeights(after, options);
      if (weight && weight.start === 0) {
        add('description', false, weight, (match[0] + after.slice(0, weight.end)).trim());
      }
    }
  }
  return candidates;
}

/** What the user typed: "11.52 oz", or a bare number using the unit chosen next to it. */
export function parseTypedWeight(text, fallbackUnit) {
  const [weight] = findWeights(text);
  if (weight) return weight.grams;
  const value = parseNumber(text, { unit: fallbackUnit });
  return value > 0 ? toGrams(value, fallbackUnit) : null;
}

/** Languages whose Amazon pages write 1.200,5 instead of 1,200.5. */
export const usesDecimalComma = (lang = '') => /^(es-es|de|fr|it|pt|nl|sv|pl|tr)/i.test(lang);

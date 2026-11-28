// Saved data. Uses extension storage, or localStorage when the pages are opened outside the extension.
import { DEFAULT_SETTINGS } from './fee.js';

const extensionStorage = globalThis.chrome?.storage?.local;

const defaults = () => ({
  settings: { ...DEFAULT_SETTINGS, lang: navigator.language.startsWith('es') ? 'es' : 'en' },
  items: [],
  history: [],
});

export async function load(key) {
  if (extensionStorage) {
    const stored = await extensionStorage.get(key);
    return stored[key] ?? defaults()[key];
  }
  const stored = localStorage.getItem(key);
  return stored ? JSON.parse(stored) : defaults()[key];
}

/** Reads the latest value before changing it, so the popup and the list tab don't overwrite each other. */
export async function update(key, change) {
  const next = change(await load(key));
  if (extensionStorage) await extensionStorage.set({ [key]: next });
  else localStorage.setItem(key, JSON.stringify(next));
  return next;
}

export function onChange(listener) {
  globalThis.chrome?.storage?.onChanged.addListener(listener);
}

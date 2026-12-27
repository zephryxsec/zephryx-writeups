'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';

/**
 * The four things a reader can change. Each one is an attribute on <html>, so CSS
 * reads it directly, and a key in localStorage. layout.tsx puts the stored values
 * back before the first paint; keep the names there and here the same.
 *
 * `theme` uses the key the sibling sites use.
 */
const PREFS = {
  theme: { key: 'zephryx-theme', start: 'dark' },
  ink: { key: 'zephryx-ink', start: 'plain' },
  size: { key: 'zephryx-size', start: '1' },
  keys: { key: 'zephryx-keys', start: 'on' },
} as const;

type Pref = keyof typeof PREFS;

const read = (pref: Pref): string => document.documentElement.dataset[pref] ?? PREFS[pref].start;

export function setPref(pref: Pref, value: string) {
  document.documentElement.dataset[pref] = value;
  try {
    localStorage.setItem(PREFS[pref].key, value);
  } catch {
    // Storage is blocked. The choice holds for this page and is not remembered.
  }
}

function subscribe(run: () => void): () => void {
  const watch = new MutationObserver(run);
  watch.observe(document.documentElement, {
    attributes: true,
    attributeFilter: Object.keys(PREFS).map((p) => `data-${p}`),
  });
  return () => watch.disconnect();
}

/** The current value. During the build and hydration it is the starting one. */
export const usePref = (pref: Pref): string =>
  useSyncExternalStore(
    subscribe,
    () => read(pref),
    () => PREFS[pref].start,
  );

const INKS = ['plain', 'amber', 'green'];
const SIZES = 4;

/** Where reader.css hides the keys list, nobody could look the keys up or turn them off. */
const listHidden = () => {
  const list = document.querySelector('.kb');
  return !list || getComputedStyle(list).display === 'none';
};

export const flipTheme = () => setPref('theme', read('theme') === 'light' ? 'dark' : 'light');
export const nextInk = () => setPref('ink', INKS[(INKS.indexOf(read('ink')) + 1) % INKS.length]);
export const changeSize = (by: 1 | -1) =>
  setPref('size', String(Math.min(SIZES - 1, Math.max(0, Number(read('size')) + by))));

/**
 * One-letter shortcuts for as long as the component is on the page. They stay out
 * of the way while someone types, holds Ctrl, Alt or Cmd, or has a dialog open,
 * and "Turn the keys off" stops them, as does a screen too small for the keys list.
 * Escape always works.
 */
export function useKeys(keys: Record<string, () => void>) {
  const live = useRef(keys);
  useEffect(() => {
    live.current = keys;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const run = live.current[key];
      if (!run || document.querySelector('dialog[open]')) return;
      if (key === 'Escape') return run();
      const el = e.target as HTMLElement | null;
      if (el?.isContentEditable || /^(input|textarea|select)$/i.test(el?.tagName ?? '')) return;
      if (read('keys') === 'off' || (e.repeat && key !== 'j' && key !== 'k') || listHidden()) return;
      e.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

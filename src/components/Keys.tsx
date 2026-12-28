'use client';

import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { flipTheme, nextInk, setPref, useKeys, usePref } from '@/lib/prefs';
import Icon from './Icon';

/** `run` is left out for a key that needs explaining but not a button. */
export type KeyRow = { k: string; label: string; run?: () => void; on?: boolean };

const SHOW = 'zephryx:keys';

const SEARCH = '/search/';

/** Opens the search, or goes to its box when it is open already. */
export function useSearch(): () => void {
  const pathname = usePathname();
  const router = useRouter();
  return useCallback(() => {
    const box = pathname.startsWith('/search') && document.querySelector<HTMLElement>('main input[type="search"]');
    if (box) box.focus();
    else router.push(SEARCH);
  }, [pathname, router]);
}

const themeLabel = (theme: string) => (theme === 'light' ? 'Dark theme' : 'Light theme');

/** The rows every page has, after the ones of its own. */
function useCommonRows(): KeyRow[] {
  const search = useSearch();
  const theme = usePref('theme');
  const ink = usePref('ink');
  return [
    { k: '/', label: 'Search', run: search },
    { k: 'p', label: `Text colour: ${ink}`, run: nextInk },
    { k: 't', label: themeLabel(theme), run: flipTheme },
  ];
}

/**
 * The keyboard button in the bar and the list it opens. The list is how people find
 * the keys, and every row in it can be clicked too. Hidden on phones, which have no
 * keys. The keys can be turned off here, for anyone whose software types letters.
 */
export function KeyList({ rows = [] }: { rows?: KeyRow[] }) {
  const all = [...rows, ...useCommonRows()];
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const on = usePref('keys') === 'on';
  const pathname = usePathname();

  const close = useCallback(() => {
    if (list.current?.contains(document.activeElement)) button.current?.focus();
    setOpen(false);
  }, []);
  // The home bar is still in the page under a reading page, only not shown.
  const shown = () => Boolean(button.current?.offsetParent);

  useKeys({
    '?': () => shown() && (open ? close() : setOpen(true)),
    Escape: close,
  });

  useEffect(() => {
    const show = () => shown() && setOpen(true);
    window.addEventListener(SHOW, show);
    return () => window.removeEventListener(SHOW, show);
  }, []);

  // The site bar stays when the page changes, so its list has to be shut here.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    // Contents opens in the same corner, so only one of the two is open.
    for (const other of document.querySelectorAll('.rd-toc[open]')) other.removeAttribute('open');
    const otherOpened = (e: Event) => {
      if ((e.target as Element).matches('.rd-toc[open]')) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('toggle', otherOpened, true);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('toggle', otherOpened, true);
    };
  }, [open]);

  return (
    <div ref={box} className="kb kb-only">
      <button
        ref={button}
        type="button"
        className="cb"
        aria-expanded={open}
        aria-label="Keyboard keys"
        data-tip="All keys"
        data-key="?"
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Icon name="keys" />
      </button>
      {open ? (
        <div ref={list} className="kb-list" role="group" aria-label="Keyboard keys" tabIndex={-1}>
          <ul>
            {all.map(({ k, label, run, on: pressed }) => (
              <li key={k}>
                {run ? (
                  <button type="button" onClick={run} aria-pressed={pressed}>
                    <kbd>{k}</kbd>
                    {label}
                  </button>
                ) : (
                  <span>
                    <kbd>{k}</kbd>
                    {label}
                  </span>
                )}
              </li>
            ))}
            <li>
              <button type="button" onClick={close}>
                <kbd>?</kbd>
                Close this list
              </button>
            </li>
          </ul>
          <button type="button" className="kb-off" onClick={() => setPref('keys', on ? 'off' : 'on')}>
            {on ? 'Turn the keys off' : 'The keys are off. Turn them on'}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** One line at the top of a page that says which keys matter there. */
export function KeyHint({ children }: { children: ReactNode }) {
  return (
    <p className="kb-hint kb-only">
      {children}{' '}
      <button type="button" onClick={() => window.dispatchEvent(new Event(SHOW))}>
        See all keys
      </button>
    </p>
  );
}

export function ThemeButton() {
  const label = themeLabel(usePref('theme'));
  return (
    <button
      type="button"
      className="cb js-only"
      aria-label={`Switch to ${label.toLowerCase()}`}
      data-tip={label}
      data-key="t"
      onClick={flipTheme}
    >
      <Icon name="theme" />
    </button>
  );
}

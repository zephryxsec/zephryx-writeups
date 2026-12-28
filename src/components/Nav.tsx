'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { flipTheme, nextInk, useKeys } from '@/lib/prefs';
import { NAV, SITE } from '@/lib/site';
import Icon from './Icon';
import { KeyList, ThemeButton, useSearch } from './Keys';

/**
 * On the home page the number opens that writeup. In a writeup it picks that answer
 * to its question, and only while the question is on the screen.
 */
const openNumber = (n: number) => () => {
  const inView = (el: Element) => {
    const { top, bottom } = el.getBoundingClientRect();
    return top > 0 && bottom < window.innerHeight;
  };
  const all = [...document.querySelectorAll<HTMLElement>(`[data-n="${n}"]`)];
  all.find((el) => el.tagName !== 'SUMMARY' || inView(el))?.click();
};
const NUMBERS = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, openNumber(n)]));

/**
 * The bar on every page, and the keys that work everywhere. A reading page brings
 * its own bar (`Reader`), and reader.css hides this one there, but its keys stay.
 */
export default function Nav() {
  const pathname = usePathname();
  const search = useSearch();

  useKeys({ ...NUMBERS, p: nextInk, t: flipTheme, '/': search });

  // Ctrl or Cmd+K opens the search too, also when the one-letter keys are off.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      search();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [search]);

  return (
    <>
      <a
        href="#main"
        className="skip"
        // On a reading page the text starts below that page's own bar. Moving the focus
        // instead of following the link keeps `#main` out of the history.
        onClick={(e) => {
          e.preventDefault();
          (document.getElementById('text') ?? document.getElementById('main'))?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="bar">
        <Link href="/" className="bar-home" aria-label={`${SITE.domain}, home`}>
          {SITE.domain}
        </Link>
        <nav aria-label="Main">
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname.startsWith(href) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="bar-icons">
          <Link href="/search/" className="cb bar-find" aria-label="Search">
            <Icon name="search" />
            <span>Search</span>
            <kbd className="kb-only">/</kbd>
          </Link>
          <KeyList rows={pathname === '/' ? [{ k: '1-5', label: 'Open a writeup' }] : []} />
          <ThemeButton />
        </div>
      </header>
    </>
  );
}

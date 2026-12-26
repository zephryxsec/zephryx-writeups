'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { NAV, SITE } from '@/lib/site';
import ThemeToggle from './ThemeToggle';

const SEARCH_HREF = '/search/';

/** Marks a link that leaves for another site. Drawn, so it looks the same in every font. */
const Away = ({ className = '' }: { className?: string }) => (
  <svg
    viewBox="0 0 10 10"
    aria-hidden="true"
    className={`shrink-0 fill-none stroke-red-blood stroke-[1.5] ${className}`}
  >
    <path d="M1.5 8.5l7-7M3 1.5h5.5V7" />
  </svg>
);

/** Renders `Link` for an internal route, or a new-tab anchor for `external` — see NAV in site.ts. */
function NavLink({
  item,
  active,
  className,
  tabIndex,
  children,
}: {
  item: { href: string; external: boolean; label: string };
  active: boolean;
  className: string;
  tabIndex?: number;
  children?: ReactNode;
}) {
  if (item.external) {
    return (
      <a
        href={item.href}
        target="_blank"
        rel="noopener noreferrer external"
        className={className}
        tabIndex={tabIndex}
      >
        {item.label}
        {children}
        <span className="sr-only"> — leaves writeups.zephryx.in, opens in a new tab</span>
      </a>
    );
  }
  return (
    <Link href={item.href} aria-current={active ? 'page' : undefined} className={className} tabIndex={tabIndex}>
      {item.label}
    </Link>
  );
}

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the drawer on route change, on Escape, and when the screen grows into
  // the desktop bar (a turned tablet). There the button is hidden, so an open
  // drawer would leave the page locked with no way to unlock it by touch.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    const onGrow = () => desktop.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onGrow);
    return () => {
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onGrow);
    };
  }, [open]);

  // Lock page scroll behind the drawer while it's open so it reads as a
  // modal, not a dropdown — otherwise the page scrolls underneath it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // `/` and Ctrl or Cmd+K open the search from anywhere, unless the reader is
  // typing in a box already.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.isContentEditable || /^(input|textarea|select)$/i.test(el?.tagName ?? '')) return;
      const slash = e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey;
      const cmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
      if ((!slash && !cmdK) || pathname.startsWith('/search')) return;
      e.preventDefault();
      router.push(SEARCH_HREF);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pathname, router]);

  const isActive = (item: { href: string; external: boolean }) =>
    !item.external &&
    (item.href === '/' ? pathname === '/' : pathname.startsWith(item.href.replace(/\/$/, '')));

  return (
    <>
      {/* backdrop — closes the drawer on outside click, blocks the page behind it */}
      {open ? (
        <div
          className="fixed inset-x-0 bottom-0 top-16 z-40 bg-void/70 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      ) : null}
      {/* `site-bar__in` takes the page gutter from globals.css. */}
      <header
        // Tabbing past the last link would land on the page hidden behind the drawer.
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
          scrolled || open ? 'border-line bg-void' : 'border-transparent'
        }`}
      >
        <div className="site-bar__in flex h-16 items-center gap-4 lg:gap-6">
          <Link
            href="/"
            className="mr-auto py-2 font-mono text-[clamp(14px,4.2vw,17px)] font-bold tracking-tight text-ink"
            aria-label={`${SITE.domain}, home`}
          >
            {SITE.domain}
          </Link>

          {/* desktop nav — home is the wordmark, the rest lives in the footer */}
          <nav className="hidden items-center gap-[clamp(14px,1.8vw,26px)] lg:flex" aria-label="Primary">
            {NAV.filter((item) => item.primary).map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(item)}
                className={`group inline-flex items-center gap-1.5 py-2 font-mono text-[15px] font-medium transition-colors hover:text-ink ${
                  isActive(item)
                    ? 'text-ink underline decoration-red-blood decoration-2 underline-offset-8'
                    : 'text-ink-dim'
                }`}
              >
                <Away className="size-[9px] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href={SEARCH_HREF}
              aria-label="Search writeups and rules"
              title="Search (press /)"
              aria-current={pathname.startsWith('/search') ? 'page' : undefined}
              className="flex h-11 w-11 items-center justify-center border border-line text-ink-dim transition-colors hover:text-ink aria-[current=page]:border-ink-faint aria-[current=page]:text-ink"
            >
              <svg viewBox="0 0 24 24" className="size-[18px] fill-none stroke-current stroke-2" aria-hidden>
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5 21 21" strokeLinecap="round" />
              </svg>
            </Link>
            <ThemeToggle />

            {/* mobile toggle */}
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 border border-line lg:hidden"
            >
              <span
                className={`h-px w-4 bg-ink transition-all duration-300 ${open ? 'translate-y-[3.5px] rotate-45' : ''}`}
              />
              <span
                className={`h-px w-4 bg-ink transition-all duration-300 ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* mobile drawer */}
        <div
          id="mobile-nav"
          className={`overflow-hidden bg-void transition-[max-height,opacity] duration-300 lg:hidden ${
            open ? 'max-h-[32rem] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          {/* Scrolls on its own: on a phone held sideways the list is taller than the
              screen, and the page behind it is locked. */}
          <nav
            className="flex max-h-[calc(100dvh-4rem)] flex-col overflow-y-auto overscroll-contain border-t border-line px-5 py-2 sm:px-8"
            aria-label="Mobile"
            aria-hidden={!open}
            // The route does not change when the tapped link is the page already open.
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setOpen(false);
            }}
          >
            {NAV.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={isActive(item)}
                tabIndex={open ? undefined : -1}
                className={`flex items-center justify-between border-b border-line py-3.5 font-mono text-[16px] last:border-0 ${
                  isActive(item) ? 'text-red-blood' : 'text-ink'
                }`}
              >
                <Away className="size-3" />
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}

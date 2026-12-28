'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { changeSize, useKeys } from '@/lib/prefs';
import { SITE } from '@/lib/site';
import { type Place, readPlaces, savePlace } from '@/lib/reading';
import type { ReaderPart, TocEntry } from '@/lib/toc';
import Icon from './Icon';
import { KeyHint, KeyList, ThemeButton } from './Keys';

/** The next Tab goes on from this heading, not from where the reader was before. */
function land(heading: HTMLElement) {
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/**
 * The reading page around a writeup or a rule: a bar that stays on screen with one
 * piece of the progress line for each section, the contents on the left, and the text.
 * Without JavaScript the text and both contents lists still work; the rest of the bar
 * is hidden.
 *
 * With `slug` it remembers where the reader stopped and offers to go on from there.
 */
export default function Reader({
  title,
  minutes,
  toc,
  parts,
  slug,
  asks,
  children,
}: {
  title: string;
  minutes: number;
  toc: TocEntry[];
  parts: ReaderPart[];
  slug?: string;
  /** Whether the text asks a question, which the number keys can answer. */
  asks?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const bar = useRef<HTMLElement>(null);
  const text = useRef<HTMLElement>(null);
  const contents = useRef<HTMLDetailsElement>(null);
  const rail = useRef<HTMLElement>(null);
  const [at, setAt] = useState(-1);
  const [left, setLeft] = useState(minutes);
  const [focus, setFocus] = useState(false);
  const [stop, setStop] = useState<Place | null>(null);
  const saved = useRef('');

  /** Where the reader is: the progress line, the section name, the saved place, the lit paragraph. */
  const update = useCallback(() => {
    const el = text.current;
    const body = el?.querySelector('[data-body]');
    if (!el || !body || !bar.current) return;
    const vh = window.innerHeight;
    const line = vh * 0.45;
    const { top, bottom } = body.getBoundingClientRect();
    const tops = parts.map(({ id }) => (id ? (document.getElementById(id)?.getBoundingClientRect().top ?? bottom) : top));
    const ended = bottom <= vh;
    const now = ended ? parts.length - 1 : tops.filter((y) => y < line).length - 1;
    const share = ended ? 1 : now < 0 ? 0 : Math.min(1, (line - tops[now]) / Math.max(1, (tops[now + 1] ?? bottom) - tops[now]));
    const all = parts.reduce((sum, part) => sum + part.words, 0);
    const read = (parts.slice(0, Math.max(0, now)).reduce((sum, part) => sum + part.words, 0) + (parts[now]?.words ?? 0) * share) / all;
    const minutesLeft = Math.ceil(minutes * (1 - read));
    bar.current.style.setProperty('--part', `${(share * 100).toFixed(1)}%`);
    setLeft(minutesLeft);
    setAt(now);

    // A reader who is asked where to go on has not moved yet, so the old place stays.
    const id = parts[now]?.id;
    if (slug && (ended || (id && now >= parts.findIndex((part) => part.id === stop?.id)))) {
      const place = ended || !id ? null : { id, name: parts[now].name, left: minutesLeft, done: Math.round(read * 100) };
      const key = JSON.stringify(place);
      if (key !== saved.current) savePlace(slug, place);
      saved.current = key;
    }

    let near: Element | null = null;
    if (focus) {
      const eye = vh * 0.42;
      let least = Infinity;
      for (const block of el.querySelectorAll('.prose > *')) {
        const box = block.getBoundingClientRect();
        const far = Math.max(box.top - eye, eye - box.bottom, 0);
        if (far < least) [near, least] = [block, far];
      }
    }
    for (const block of el.querySelectorAll('[data-lit]')) if (block !== near) block.removeAttribute('data-lit');
    near?.setAttribute('data-lit', '');
  }, [focus, minutes, parts, slug, stop]);

  useEffect(() => {
    if (!slug || window.location.hash || window.scrollY > 100) return;
    const place = readPlaces()[slug];
    if (place && document.getElementById(place.id)) setStop(place);
  }, [slug]);

  useEffect(() => {
    let frame = 0;
    const soon = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };
    update();
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', soon);
      window.removeEventListener('resize', soon);
    };
  }, [update]);

  const jump = (by: 1 | -1) => {
    const edge = (bar.current?.getBoundingClientRect().bottom ?? 0) + 28;
    const y = (el: Element) => el.getBoundingClientRect().top;
    const heads = [...(text.current?.querySelectorAll<HTMLElement>('.prose > h2') ?? [])];
    const to = by > 0 ? heads.find((h) => y(h) > edge + 12) : heads.filter((h) => y(h) < edge - 12).pop();
    if (!to) return void (by < 0 && window.scrollTo({ top: 0, behavior: 'instant' }));
    window.scrollBy({ top: y(to) - edge, behavior: 'instant' });
    land(to);
  };

  /**
   * Links to a section go through the router. It ignores history entries it did not
   * make, so after a plain `#` link, Back from the next page would change the address
   * and leave the wrong text on screen.
   */
  const toSection = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const to = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!to) return;
    e.preventDefault();
    router.push(link.hash);
    land(to);
  };

  const shut = () => {
    const list = contents.current;
    if (!list?.open) return;
    if (list.contains(document.activeElement)) list.querySelector('summary')?.focus();
    list.open = false;
  };
  const flipContents = () => {
    const list = contents.current;
    // On a wide screen the contents are always there, on the left.
    if (rail.current?.offsetParent) return (rail.current.querySelector<HTMLElement>('[aria-current]') ?? rail.current.querySelector('a'))?.focus();
    if (!list) return;
    if (list.open) return shut();
    list.open = true;
    (list.querySelector<HTMLElement>('[aria-current]') ?? list.querySelector('a'))?.focus();
  };
  useEffect(() => {
    const away = (e: PointerEvent) => {
      const list = contents.current;
      if (list?.open && !list.contains(e.target as Node)) list.open = false;
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);

  const resume = () => {
    const to = stop && document.getElementById(stop.id);
    if (!to) return;
    setStop(null);
    // Once the strip is gone, so the heading lands where it should.
    requestAnimationFrame(() => {
      router.push(`#${stop.id}`);
      land(to);
    });
  };
  const restart = () => {
    if (slug) savePlace(slug, null);
    setStop(null);
  };

  const flipFocus = () => setFocus((on) => !on);
  const bigger = () => changeSize(1);
  const smaller = () => changeSize(-1);
  const next = () => jump(1);
  const back = () => jump(-1);

  useKeys({
    j: next,
    k: back,
    c: flipContents,
    f: flipFocus,
    '+': bigger,
    '=': bigger,
    '-': smaller,
    Escape: shut,
  });

  return (
    <div className="rd" data-focus={focus || undefined} onClick={toSection}>
      <header ref={bar} className="rd-bar">
        <div>
          <Link href="/" className="bar-home" aria-label={`${SITE.domain}, home`}>
            <Icon name="back" />
            <span>{SITE.short}</span>
          </Link>
          <p className="rd-now">{parts[at]?.id ? parts[at].name : title}</p>
          <p className="rd-left js-only">{left ? `${left} min left` : 'The end'}</p>
          <div className="bar-icons">
            {toc.length > 1 ? (
              <details ref={contents} className="rd-toc">
                <summary className="cb cb--word">Contents</summary>
                <nav aria-label="Contents">
                  <ol>
                    {toc.map(({ id, text: full, name, depth }) => (
                      <li key={id}>
                        <a
                          href={`#${id}`}
                          className={depth === 3 ? 'is-sub' : undefined}
                          aria-current={id === parts[at]?.id ? 'location' : undefined}
                          onClick={shut}
                        >
                          {name ?? full}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              </details>
            ) : null}
            <button
              type="button"
              className="cb js-only"
              aria-pressed={focus}
              aria-label="Focus on one paragraph"
              data-tip="Focus on one paragraph"
              data-key="f"
              onClick={flipFocus}
            >
              <Icon name="focus" />
            </button>
            <button type="button" className="cb js-only" aria-label="Smaller text" data-tip="Smaller text" data-key="-" onClick={smaller}>
              <span className="text-[15px]">A</span>
            </button>
            <button type="button" className="cb js-only" aria-label="Bigger text" data-tip="Bigger text" data-key="+" onClick={bigger}>
              <span className="text-[22px]">A</span>
            </button>
            <KeyList
              rows={[
                { k: 'j', label: 'Next section', run: next },
                { k: 'k', label: 'Previous section', run: back },
                { k: 'c', label: 'Contents', run: flipContents },
                { k: 'f', label: 'Focus on one paragraph', run: flipFocus, on: focus },
                ...(asks ? [{ k: '1-3', label: 'Answer the question' }] : []),
                { k: '+', label: 'Bigger text', run: bigger },
                { k: '-', label: 'Smaller text', run: smaller },
              ]}
            />
            <ThemeButton />
          </div>
        </div>
        <div className="rd-line" aria-hidden="true">
          {parts.map(({ id, words }, i) => (
            <i key={id ?? 'start'} style={{ flexGrow: words }} data-state={i < at ? 'done' : i === at ? 'now' : undefined} />
          ))}
        </div>
      </header>

      {stop ? (
        <div className="rd-back" role="region" aria-label="Where you stopped">
          <p>Welcome back. You stopped at “{stop.name}”.</p>
          <div>
            <button type="button" className="pg-btn" onClick={resume}>
              Continue there
            </button>
            <button type="button" className="pg-btn pg-btn--line" onClick={restart}>
              Start again
            </button>
          </div>
        </div>
      ) : null}

      <div className="rd-page">
        {parts.length > 1 ? (
          <nav ref={rail} className="rd-rail" aria-label="Contents">
            <ol>
              {parts.map(({ id, name }, i) => (
                <li key={id ?? 'start'}>
                  <a href={`#${id ?? 'text'}`} data-done={i < at || undefined} aria-current={i === at ? 'location' : undefined}>
                    {name}
                  </a>
                </li>
              ))}
            </ol>
            <KeyHint>
              <kbd>j</kbd> next part, <kbd>k</kbd> back.
            </KeyHint>
          </nav>
        ) : null}
        <article ref={text} id="text" tabIndex={-1}>
          {children}
        </article>
      </div>
    </div>
  );
}

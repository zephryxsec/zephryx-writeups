'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type MouseEvent, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { changeSize, useKeys } from '@/lib/prefs';
import { SITE } from '@/lib/site';
import type { TocEntry } from '@/lib/toc';
import Icon from './Icon';
import { KeyList, ThemeButton } from './Keys';

/** One block on the rail stands for about this many words. */
const WORDS_PER_BLOCK = 50;
const MOST_BLOCKS = 24;

/** The next Tab goes on from this heading, not from where the reader was before. */
function land(heading: HTMLElement) {
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/**
 * The reading page around a writeup or a rule: a bar that stays on screen, a rail
 * with one row of blocks per section, and the text. Without JavaScript the text, the
 * rail and the Contents list all still work; the rest of the bar is hidden.
 */
export default function Reader({
  title,
  minutes,
  toc,
  words,
  children,
}: {
  title: string;
  minutes: number;
  toc: TocEntry[];
  /** Words in each h2 section, in the order of `toc`. */
  words: number[];
  children: ReactNode;
}) {
  const router = useRouter();
  const bar = useRef<HTMLElement>(null);
  const text = useRef<HTMLElement>(null);
  const contents = useRef<HTMLDetailsElement>(null);
  const [at, setAt] = useState(-1);
  const [left, setLeft] = useState(minutes);
  const [focus, setFocus] = useState(false);
  const sections = toc.filter((entry) => entry.depth === 2);

  /** Where the reader is: the progress line, the section name, the lit paragraph. */
  const update = useCallback(() => {
    const el = text.current;
    if (!el || !bar.current) return;
    const vh = window.innerHeight;
    const { top, height } = el.getBoundingClientRect();
    const done = Math.min(1, Math.max(0, -top / Math.max(1, height - vh)));
    bar.current.style.setProperty('--done', done.toFixed(4));
    setLeft(Math.ceil(minutes * (1 - done)));
    setAt([...el.querySelectorAll('.prose > h2')].filter((h) => h.getBoundingClientRect().top < vh * 0.4).length - 1);

    let near: Element | null = null;
    if (focus) {
      const line = vh * 0.42;
      let least = Infinity;
      for (const block of el.querySelectorAll('.prose > *')) {
        const box = block.getBoundingClientRect();
        const far = Math.max(box.top - line, line - box.bottom, 0);
        if (far < least) [near, least] = [block, far];
      }
    }
    for (const block of el.querySelectorAll('[data-lit]')) if (block !== near) block.removeAttribute('data-lit');
    near?.setAttribute('data-lit', '');
  }, [focus, minutes]);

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
            <span>{SITE.domain}</span>
          </Link>
          <p className="rd-now">
            <b>{at < 0 ? title : sections[at]?.text}</b>
            <span>{left ? `${left} min left` : 'The end'}</span>
          </p>
          <div className="bar-icons">
            {sections.length > 1 ? (
              <details ref={contents} className="rd-toc">
                <summary className="cb cb--word" data-tip="Contents" data-key="c">
                  Contents
                </summary>
                <nav aria-label="Contents">
                  <ol>
                    {toc.map(({ id, text: name, depth, n }) => (
                      <li key={id}>
                        <a
                          href={`#${id}`}
                          className={depth === 3 ? 'is-sub' : undefined}
                          aria-current={id === sections[at]?.id ? 'location' : undefined}
                          onClick={shut}
                        >
                          {n ? <span>{n}</span> : null}
                          {name}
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
                { k: '+', label: 'Bigger text', run: bigger },
                { k: '-', label: 'Smaller text', run: smaller },
              ]}
            />
            <ThemeButton />
          </div>
        </div>
      </header>

      <div className="rd-page">
        {/* The same links as the Contents list, so only that one is read out. */}
        <div className="rd-rail" aria-hidden="true">
          <ol>
            {sections.map(({ id, text: name }, i) => (
              <li key={id}>
                <a href={`#${id}`} tabIndex={-1} data-at={i === at || undefined}>
                  <i style={{ width: 8 * Math.min(MOST_BLOCKS, Math.max(1, Math.round(words[i] / WORDS_PER_BLOCK))) }} />
                  <span>{name}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <article ref={text} id="text" tabIndex={-1}>
          {children}
        </article>
      </div>
    </div>
  );
}

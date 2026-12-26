'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { TocEntry } from '@/lib/toc';

/** Distance from the viewport top at which a heading counts as "current". */
const ACTIVE_LINE = 120;

/**
 * Tracks which section the reader is in by measuring heading positions on
 * scroll. A rAF-gated scroll listener beats an IntersectionObserver here: the
 * observer's notion of "visible" gets ambiguous with several short sections on
 * screen at once, whereas the last heading above the line is unambiguous.
 */
function useActiveHeading(toc: TocEntry[]): string {
  const ids = useMemo(() => toc.map((t) => t.id), [toc]);
  const [active, setActive] = useState(ids[0] ?? '');

  useEffect(() => {
    if (!ids.length) return;
    let frame = 0;

    const compute = () => {
      frame = 0;
      let current = ids[0];

      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top > ACTIVE_LINE) break;
        current = id;
      }

      // At the very bottom the final heading may never cross the line — a short
      // last section would otherwise leave the previous entry highlighted.
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        current = ids[ids.length - 1];
      }

      setActive(current);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);

  return active;
}

/**
 * In-page navigation for a writeup or a rule: a column that stays on screen
 * beside the article on wide screens, and a closed list above it on narrow ones.
 */
export default function ContentToc({ toc }: { toc: TocEntry[] }) {
  const active = useActiveHeading(toc);
  const fold = useRef<HTMLDetailsElement>(null);

  // The empty column keeps the article in its place.
  if (toc.length < 2) return <div />;

  const links = toc.map((entry) => (
    <a
      key={entry.id}
      href={`#${entry.id}`}
      aria-current={entry.id === active ? 'location' : undefined}
      className={entry.depth === 3 ? 'is-sub' : undefined}
      onClick={() => fold.current?.removeAttribute('open')}
    >
      {entry.text}
    </a>
  ));

  return (
    <div>
      <nav aria-label="On this page" className="wr-toc">
        <h2>On this page</h2>
        {links}
      </nav>
      <details ref={fold} className="wr-toc--fold">
        <summary>On this page, {toc.length} sections</summary>
        <nav aria-label="On this page">{links}</nav>
      </details>
    </div>
  );
}

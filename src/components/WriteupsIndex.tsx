'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import CrossContentHint from './CrossContentHint';
import { formatDate } from '@/lib/format';
import { partitionByKind, search, type SearchDoc } from '@/lib/searchTypes';
import { useFullText } from '@/lib/useFullText';
import type { WriteupMeta } from '@/lib/writeups';

const CATEGORIES = ['All', 'CTF', 'Research', 'Detection', 'Tradecraft'] as const;

/**
 * Client-side filtering only. The list is a compile-time array of first-party
 * metadata; matching happens in memory and every match renders as a plain text
 * node, so there is no injection surface here.
 *
 * Scoped view of the site-wide search rather than a private substring filter:
 * this box ranks writeups with the shared matcher, so a query behaves exactly
 * as it would on /search, and `index` also carries the other shelves so the
 * hint below can report the rules and sheets the same query hits.
 */
export default function WriteupsIndex({
  writeups,
  index,
}: {
  writeups: WriteupMeta[];
  index: SearchDoc[];
}) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');

  const { docs } = useFullText(index, query.trim().length > 0);
  const { own, elsewhere } = useMemo(() => partitionByKind(docs, 'writeup'), [docs]);

  const filtered = useMemo(() => {
    const bySlug = new Map(writeups.map((w) => [w.slug, w]));
    return search(own, query)
      .map((hit) => bySlug.get(hit.doc.slug))
      .filter((w): w is WriteupMeta => w !== undefined)
      .filter((w) => category === 'All' || w.category === category);
  }, [writeups, own, category, query]);

  return (
    <section aria-label="Writeups">
      <div className="wr-tools">
        <div className="wr-tabs" role="tablist" aria-label="Filter by category">
          {CATEGORIES.map((f) => (
            <button key={f} type="button" role="tab" aria-selected={f === category} onClick={() => setCategory(f)}>
              {f}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 64))}
          maxLength={64}
          placeholder="Search writeups"
          aria-label="Search writeups"
          spellCheck={false}
          autoComplete="off"
          className="wr-find"
        />
      </div>

      <p className="wr-count" role="status">
        <strong>
          {filtered.length} {filtered.length === 1 ? 'writeup' : 'writeups'}
          {category !== 'All' ? ` in ${category}` : ''}
        </strong>
        {query ? ` for “${query}”` : ''}. <CrossContentHint query={query} docs={elsewhere} kind="writeup" />
      </p>

      {filtered.length > 0 ? (
        <ul className="wr-items">
          {filtered.map((w) => (
            <li key={w.slug}>
              <p className="wr-meta">
                <b>{w.category}</b>
                {w.difficulty}, {w.readingMinutes} min
                <br />
                {formatDate(w.date)}
              </p>
              <div>
                <h2>
                  <Link href={`/writeups/${w.slug}/`}>{w.title}</Link>
                </h2>
                <p>{w.excerpt}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="wr-none">
          <h2>Nothing matches</h2>
          <p>Try a shorter word, or clear the filter.</p>
          <button
            type="button"
            className="pg-btn"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
          >
            Show all
          </button>
        </div>
      )}
    </section>
  );
}

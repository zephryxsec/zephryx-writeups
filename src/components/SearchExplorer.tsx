'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import SearchResults from './SearchResults';
import { useFullText } from '@/lib/useFullText';
import {
  KIND_LABEL,
  QUERY_LIMIT,
  SEARCH_KINDS,
  countByKind,
  parseTerms,
  search,
  type SearchDoc,
  type SearchKind,
} from '@/lib/searchTypes';

type Filter = 'all' | SearchKind;

/**
 * The one search box on the site. Everything below runs in the browser
 * against the pre-built index handed down as props plus the static article text
 * (/search-text.json) — no backend, and identical ranking to the hint shown on
 * each section index.
 *
 * The query lives in the URL (?q=), which makes a result set linkable and lets
 * the section indexes and the nav hand a query over instead of
 * making the visitor retype it. It is read from location rather than
 * useSearchParams because the site is a static export: reading it on mount
 * avoids forcing this whole page behind a Suspense bailout.
 *
 * As with the section filters, the corpus is first-party build-time metadata and
 * every match renders as a React text node, so there is no injection surface.
 */
export default function SearchExplorer({
  docs: index,
  suggestions,
}: {
  docs: SearchDoc[];
  suggestions: string[];
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const { docs, status } = useFullText(index, true);

  // Seed from ?q= on arrival, then take the caret without yanking the page down.
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('q') ?? '';
    if (initial) setQuery(initial.slice(0, QUERY_LIMIT));
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Mirror the query back into the URL, debounced — browsers throttle
  // replaceState, and a keystroke-per-call would trip that limit while typing.
  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(window.location.href);
      const trimmed = query.trim();
      if (trimmed) url.searchParams.set('q', trimmed);
      else url.searchParams.delete('q');
      if (url.href !== window.location.href) window.history.replaceState(null, '', url);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const hits = useMemo(() => search(docs, query), [docs, query]);
  const counts = useMemo(() => countByKind(hits), [hits]);
  const terms = useMemo(() => parseTerms(query.trim()), [query]);

  const visible = useMemo(
    () => (filter === 'all' ? hits : hits.filter((hit) => hit.doc.kind === filter)),
    [hits, filter],
  );

  const apply = useCallback((term: string) => {
    setQuery(term);
    setFilter('all');
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const searching = query.trim().length > 0;

  const tabs: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'Everything', count: hits.length },
    ...SEARCH_KINDS.map((kind) => ({
      key: kind as Filter,
      label: kind === 'writeup' ? 'Writeups' : 'Rules',
      count: counts[kind],
    })),
  ];

  return (
    <section aria-label="Search">
      <div className="wr-tools">
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, QUERY_LIMIT))}
          maxLength={QUERY_LIMIT}
          placeholder="kerberos, T1558.003, hydra"
          aria-label="Search writeups and rules"
          spellCheck={false}
          autoComplete="off"
          className="wr-find wr-find--big"
        />
        <div className="wr-tabs" role="tablist" aria-label="Filter results by type">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={tab.key === filter}
              onClick={() => setFilter(tab.key)}
              disabled={tab.count === 0 && tab.key !== 'all'}
            >
              {tab.label} {tab.count}
            </button>
          ))}
        </div>
      </div>

      {suggestions.length > 0 ? (
        <div className="wr-terms">
          <span>{searching ? 'Try also' : 'Found in both writeups and rules'}</span>
          {suggestions.map((term) => (
            <button key={term} type="button" onClick={() => apply(term)}>
              {term}
            </button>
          ))}
        </div>
      ) : null}

      <p className="wr-count" role="status">
        <strong>
          {visible.length} {visible.length === 1 ? 'result' : 'results'}
        </strong>
        {searching ? ` for “${query.trim()}”` : ''}
        {filter !== 'all' ? ` in ${KIND_LABEL[filter].many}` : ''}
        {status === 'failed' ? '. The article text did not load, so only titles, tags and summaries were searched.' : ''}
      </p>

      {visible.length > 0 ? (
        <SearchResults hits={visible} terms={terms} />
      ) : (
        <div className="wr-none">
          <h2>{status === 'idle' || status === 'loading' ? 'Searching the articles' : 'Nothing matches'}</h2>
          <p>
            {hits.length > 0
              ? `Nothing in ${KIND_LABEL[filter as SearchKind].many}, but ${hits.length} ${
                  hits.length === 1 ? 'result' : 'results'
                } elsewhere.`
              : 'Try a shorter word, a technique id like T1110, or a tool name.'}
          </p>
          <button
            type="button"
            className="pg-btn"
            onClick={() => {
              setFilter('all');
              if (hits.length === 0) setQuery('');
              inputRef.current?.focus({ preventScroll: true });
            }}
          >
            {hits.length > 0 ? 'Show all results' : 'Clear the search'}
          </button>
        </div>
      )}
    </section>
  );
}

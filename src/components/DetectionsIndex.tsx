'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import CrossContentHint from './CrossContentHint';
import { formatDate } from '@/lib/format';
import type { DetectionMeta } from '@/lib/detections';
import { partitionByKind, search, type SearchDoc } from '@/lib/searchTypes';
import { useFullText } from '@/lib/useFullText';
import { SEVERITY_STYLE, STATUS_STYLE } from '@/lib/severity';

const FILTERS = ['All', 'critical', 'high', 'medium'] as const;

/**
 * Client-side filtering only. The list is a compile-time array of first-party
 * metadata; matching happens in memory and every match renders as a plain text
 * node, so there is no injection surface here.
 *
 * Scoped view of the site-wide search rather than a private substring filter:
 * this box ranks rules with the shared matcher, and `index` also carries the
 * other shelves so the hint below can name the attacks the same query hits —
 * the half of the loop a rules-only filter can never show.
 */
export default function DetectionsIndex({
  detections,
  index,
}: {
  detections: DetectionMeta[];
  index: SearchDoc[];
}) {
  const [severity, setSeverity] = useState<(typeof FILTERS)[number]>('All');
  const [query, setQuery] = useState('');

  const { docs } = useFullText(index, query.trim().length > 0);
  const { own, elsewhere } = useMemo(() => partitionByKind(docs, 'detection'), [docs]);

  const filtered = useMemo(() => {
    const bySlug = new Map(detections.map((d) => [d.slug, d]));
    return search(own, query)
      .map((hit) => bySlug.get(hit.doc.slug))
      .filter((d): d is DetectionMeta => d !== undefined)
      .filter((d) => severity === 'All' || d.severity === severity);
  }, [detections, own, severity, query]);

  return (
    <section aria-label="Detection rules">
      <div className="wr-tools">
        <div className="wr-tabs" role="tablist" aria-label="Filter by severity">
          {FILTERS.map((f) => (
            <button key={f} type="button" role="tab" aria-selected={f === severity} onClick={() => setSeverity(f)}>
              {f}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 64))}
          maxLength={64}
          placeholder="Search rules or T-ids"
          aria-label="Search rules or T-ids"
          spellCheck={false}
          autoComplete="off"
          className="wr-find"
        />
      </div>

      <p className="wr-count" role="status">
        <strong>
          {filtered.length} {filtered.length === 1 ? 'rule' : 'rules'}
          {severity !== 'All' ? ` at ${severity}` : ''}
        </strong>
        {query ? ` for “${query}”` : ''}. <CrossContentHint query={query} docs={elsewhere} kind="detection" />
      </p>

      {filtered.length > 0 ? (
        <ul className="wr-items">
          {filtered.map((d) => (
            <li key={d.slug}>
              <div className="wr-meta">
                <b>{d.ruleId}</b>
                {formatDate(d.date)}
                <span className="mt-2 flex flex-wrap gap-2">
                  <span className={SEVERITY_STYLE[d.severity]}>{d.severity}</span>
                  <span className={STATUS_STYLE[d.status]}>{d.status}</span>
                </span>
              </div>
              <div>
                <h2>
                  <Link href={`/detections/${d.slug}/`}>{d.title}</Link>
                </h2>
                <p>{d.excerpt}</p>
                <p className="wr-meta">
                  {d.techniques.join(', ')}
                  {d.techniques.length ? '. ' : ''}
                  {d.logsource}
                </p>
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
              setSeverity('All');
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

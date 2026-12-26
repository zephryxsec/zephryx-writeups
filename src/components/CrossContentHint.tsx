'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import {
  KIND_LABEL,
  countByKind,
  describeCounts,
  search,
  type SearchDoc,
  type SearchKind,
} from '@/lib/searchTypes';

/**
 * The bridge out of a section's own filter box.
 *
 * Each index page still filters its own shelf — that is what you want when you
 * are already on it — but the same query is run here against everything *else*
 * using the shared matcher, so a visitor looking for "kerberos" in writeups is told
 * that two detection rules match it too, and can carry the query straight over
 * to /search without retyping it.
 *
 * `docs` must exclude the host page's own kind; the page passes
 * getSearchIndexExcluding(kind).
 */
export default function CrossContentHint({
  query,
  docs,
  kind,
}: {
  query: string;
  docs: SearchDoc[];
  kind: SearchKind;
}) {
  const trimmed = query.trim();

  const hits = useMemo(() => (trimmed ? search(docs, trimmed) : []), [docs, trimmed]);
  const elsewhere = useMemo(() => describeCounts(countByKind(hits)), [hits]);

  const href = trimmed ? `/search/?q=${encodeURIComponent(trimmed)}` : '/search/';
  const here = KIND_LABEL[kind].many;

  return hits.length > 0 ? (
    <>
      Also in <Link href={href}>{elsewhere.join(', ')}</Link>
    </>
  ) : (
    <>
      {trimmed ? `Nothing outside ${here}. ` : `This box only searches ${here}. `}
      <Link href={href}>Search everything</Link>
    </>
  );
}

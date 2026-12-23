'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SearchDoc } from './searchTypes';

export type FullTextStatus = 'idle' | 'loading' | 'ready' | 'failed';

/**
 * Adds article text to a search index, fetched once `active` turns true.
 * Until it arrives, or if it never does, the index still works on titles,
 * tags and summaries.
 */
export function useFullText(docs: SearchDoc[], active: boolean) {
  const [text, setText] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<FullTextStatus>('idle');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await fetch('/search-text.json');
      if (!res.ok) throw new Error(String(res.status));
      setText((await res.json()) as Record<string, string>);
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }, []);

  useEffect(() => {
    if (active && status === 'idle') void load();
  }, [active, status, load]);

  const full = useMemo(
    () => (text ? docs.map((doc) => ({ ...doc, body: text[doc.id] })) : docs),
    [docs, text],
  );

  return { docs: full, status };
}

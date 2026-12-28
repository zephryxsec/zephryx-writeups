'use client';

import { useEffect, useState } from 'react';
import { copyText } from '@/lib/browser';

const RESET_MS = 2200;

type Result = 'idle' | 'copied' | 'failed';

const LABEL: Record<Result, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: 'Failed',
};

/**
 * Copy control for a single value shown on the page — an address, a
 * fingerprint, an identifier. Pairs with the value rather than replacing it,
 * because the point is to take what you can already read.
 *
 * `js-only` hides it without JavaScript, where it could do nothing. It is in the
 * page from the start, so the text around it does not move when React loads.
 */
export default function CopyValue({ value, label, text }: { value: string; label?: string; text?: string }) {
  const [result, setResult] = useState<Result>('idle');

  useEffect(() => {
    if (result === 'idle') return;
    const id = window.setTimeout(() => setResult('idle'), RESET_MS);
    return () => window.clearTimeout(id);
  }, [result]);

  return (
    <>
      <button
        type="button"
        onClick={() => void copyText(value).then((ok) => setResult(ok ? 'copied' : 'failed'))}
        aria-label={`Copy ${label ?? value}`}
        className="copy js-only"
        data-state={result === 'copied' ? 'done' : result === 'failed' ? 'error' : undefined}
      >
        {(result === 'idle' && text) || LABEL[result]}
      </button>
      <span role="status" className="sr-only">
        {result === 'copied'
          ? `Copied ${label ?? value} to the clipboard`
          : result === 'failed'
            ? 'Copy failed — select the text manually'
            : ''}
      </span>
    </>
  );
}

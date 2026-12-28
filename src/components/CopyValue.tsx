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

/** Copies and says how it went, then goes back to where it started. */
function useCopy(value: string, name: string) {
  const [result, setResult] = useState<Result>('idle');

  useEffect(() => {
    if (result === 'idle') return;
    const id = window.setTimeout(() => setResult('idle'), RESET_MS);
    return () => window.clearTimeout(id);
  }, [result]);

  return {
    result,
    copy: () => void copyText(value).then((ok) => setResult(ok ? 'copied' : 'failed')),
    state: result === 'copied' ? 'done' : result === 'failed' ? 'error' : undefined,
    status: (
      <span role="status" className="sr-only">
        {result === 'copied' ? `Copied ${name} to the clipboard` : result === 'failed' ? 'Copy failed — select the text manually' : ''}
      </span>
    ),
  };
}

/**
 * Copy control for a single value shown on the page — an address, a
 * fingerprint, an identifier. Pairs with the value rather than replacing it,
 * because the point is to take what you can already read.
 *
 * `js-only` hides it without JavaScript, where it could do nothing. It is in the
 * page from the start, so the text around it does not move when React loads.
 */
export default function CopyValue({ value, label, text }: { value: string; label?: string; text?: string }) {
  const { result, copy, state, status } = useCopy(value, label ?? value);
  return (
    <>
      <button type="button" onClick={copy} aria-label={`Copy ${label ?? value}`} className="copy js-only" data-state={state}>
        {(result === 'idle' && text) || LABEL[result]}
      </button>
      {status}
    </>
  );
}

/** A whole row that copies: what it is on the left, the value on the right. */
export function CopyRow({ value, label, show }: { value: string; label: string; show: string }) {
  const { result, copy, state, status } = useCopy(value, 'it');
  return (
    <>
      <button type="button" onClick={copy} className="js-only" data-state={state}>
        <span>{label}</span>
        <span>{result === 'idle' ? show : LABEL[result]}</span>
      </button>
      {status}
    </>
  );
}

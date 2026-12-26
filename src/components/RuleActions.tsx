'use client';

import { useEffect, useState } from 'react';
import { copyText, downloadText } from '@/lib/browser';
import type { CodeBlock } from '@/lib/codeblock';

const RESET_MS = 2200;

type Result = 'idle' | 'copied' | 'failed';

const COPY_LABEL: Record<Result, string> = {
  idle: 'Copy the rule',
  copied: 'Copied',
  failed: 'Copy failed',
};

/**
 * Header-level handoff for the rule itself — the thing most readers came for —
 * so taking it never depends on scrolling to the right block. Every block on
 * the page still carries its own controls; this one just leads with the rule.
 *
 * Rendered only after mount: without JavaScript neither action can work, and a
 * fixed-height shell keeps the header from shifting when they appear.
 */
export default function RuleActions({
  block,
  blockCount,
}: {
  block: CodeBlock;
  blockCount: number;
}) {
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState<Result>('idle');

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (result === 'idle') return;
    const id = window.setTimeout(() => setResult('idle'), RESET_MS);
    return () => window.clearTimeout(id);
  }, [result]);

  return (
    <div className="mt-7 min-h-[50px]">
      {ready ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => downloadText(block.filename, block.code)}
            className="pg-btn"
          >
            Download {block.filename}
          </button>

          <button
            type="button"
            onClick={() => void copyText(block.code).then((ok) => setResult(ok ? 'copied' : 'failed'))}
            className="pg-btn pg-btn--line"
          >
            {COPY_LABEL[result]}
          </button>

          {blockCount > 1 ? (
            <span className="font-mono text-[15px] text-ink-dim">
              +{blockCount - 1} more block{blockCount > 2 ? 's' : ''} below
            </span>
          ) : null}

          <span role="status" className="sr-only">
            {result === 'copied'
              ? `Copied ${block.filename} to the clipboard`
              : result === 'failed'
                ? 'Copy failed — select the rule text manually'
                : ''}
          </span>
        </div>
      ) : null}
    </div>
  );
}

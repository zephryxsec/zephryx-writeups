'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { CoverageState, CoverageSummary, TechniqueCoverage } from '@/lib/attack';

/**
 * Coverage semantics, deliberately chosen so the colours argue the site's
 * thesis rather than just decorating it:
 *
 *   closed  — emulated AND detected. The loop closed. This is the goal state.
 *   open    — emulated, no rule published yet. An honest gap, and the most
 *             useful cell on the board.
 *   guarded — a rule exists with no published offensive work behind it.
 *   none    — neither run nor detected. Shown on purpose; a board with no grey is a lie.
 */
const STATES: ReadonlyArray<[state: CoverageState, label: string]> = [
  ['both', 'Attack and rule'],
  ['emulated', 'Attack, no rule yet'],
  ['detected', 'Rule only'],
  ['none', 'Neither yet'],
];
const LABEL = Object.fromEntries(STATES) as Record<CoverageState, string>;

const FILTERS = [
  { id: 'all', label: 'Everything' },
  { id: 'covered', label: 'Only what I touched' },
  { id: 'gaps', label: 'Gaps' },
] as const;

type FilterId = (typeof FILTERS)[number]['id'];

export default function AttackMatrix({ coverage }: { coverage: CoverageSummary }) {
  const [selected, setSelected] = useState<TechniqueCoverage | null>(null);
  const [filter, setFilter] = useState<FilterId>('all');
  const drawerRef = useRef<HTMLDivElement>(null);

  // The board sits well above the fold on most viewports, so a selection
  // that only updates state leaves the drawer rendering off-screen with no
  // cue anything happened. Bring it into view and hand it focus instead.
  useEffect(() => {
    if (!selected || !drawerRef.current) return;
    drawerRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    drawerRef.current.focus();
  }, [selected]);

  const columns = useMemo(() => {
    if (filter === 'all') return coverage.columns;
    return coverage.columns.map((col) => ({
      ...col,
      techniques: col.techniques.filter((t) =>
        filter === 'covered' ? t.state !== 'none' : t.state === 'emulated' || t.state === 'none',
      ),
    }));
  }, [coverage.columns, filter]);

  return (
    <>
      <div className="wr-tools">
        <ul className="wr-key">
          {STATES.map(([state, label]) => (
            <li key={state} data-state={state}>
              <i />
              {label}
            </li>
          ))}
        </ul>
        <div className="wr-tabs" role="tablist" aria-label="Filter the board">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={f.id === filter} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <p className="wr-count">Scroll the board sideways. Pick a technique to see the attack and the rule.</p>

      {/* The board scrolls sideways, never the page. */}
      <div className="wr-board" role="region" aria-label="ATT&amp;CK board" tabIndex={0}>
        <div>
          {columns.map((col) => (
            <div key={col.id} className="wr-col">
              <header>
                {col.short}
                <span>{col.id}</span>
              </header>
              {col.techniques.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="wr-cell"
                  data-state={t.state}
                  aria-pressed={selected?.id === t.id}
                  onClick={() => setSelected(selected?.id === t.id ? null : t)}
                >
                  {t.name}
                  <span>
                    {t.id}
                    <span className="sr-only">, {LABEL[t.state]}</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div ref={drawerRef} tabIndex={-1} aria-live="polite" className="outline-none">
        {selected ? (
          <div className="wr-pick">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <h2>
                {selected.id} {selected.name}
              </h2>
              <button type="button" onClick={() => setSelected(null)} className="pg-btn pg-btn--line">
                Close
              </button>
            </div>
            <p className="wr-key mt-3" data-state={selected.state}>
              <span>
                <i />
                {LABEL[selected.state]}
              </span>
            </p>
            <div className="pg-two">
              <div>
                <h3>The attack</h3>
                <ul>
                  {selected.writeups.length ? (
                    selected.writeups.map((w) => (
                      <li key={w.slug}>
                        <Link href={`/writeups/${w.slug}/`}>{w.title}</Link>
                      </li>
                    ))
                  ) : (
                    <li>No writeup for this one yet.</li>
                  )}
                </ul>
              </div>
              <div>
                <h3>The rule</h3>
                <ul>
                  {selected.detections.length ? (
                    selected.detections.map((d) => (
                      <li key={d.slug}>
                        <Link href={`/detections/${d.slug}/`}>
                          {d.ruleId} {d.title}
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li>No rule for this one yet.</li>
                  )}
                </ul>
              </div>
            </div>
            <p className="mt-6">
              <a
                href={`https://attack.mitre.org/techniques/${selected.id.replace('.', '/')}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="pg-in"
              >
                {selected.id} on attack.mitre.org
              </a>
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}

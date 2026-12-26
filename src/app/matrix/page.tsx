import type { Metadata } from 'next';
import Link from 'next/link';
import PageSignal from '@/components/PageSignal';
import AttackMatrix from '@/components/AttackMatrix';
import { getCoverage } from '@/lib/attack';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'ATT&CK board',
  description:
    "Which ATT&CK techniques I've actually run and published an attack for, which of those I went back and wrote a detection for, and where I still owe myself the work.",
  path: '/matrix/',
});

export default function MatrixPage() {
  const coverage = getCoverage();
  const gaps = coverage.emulated - coverage.both;
  const FIGURES: ReadonlyArray<[number, string]> = [
    [coverage.emulated, 'attacks run'],
    [coverage.both, 'of those with a rule'],
    [coverage.detected, 'techniques with a rule'],
    [coverage.total, 'tracked'],
  ];

  return (
    <>
      <section className="pg-hero">
        <PageSignal text="ATT&CK" caption="On air in bits: ATT&amp;CK" />
        <h1>What I&apos;ve run, and what I can catch</h1>
        <p className="pg-lede">
          My own scorecard, made public. MITRE ATT&amp;CK is a big list of attacker techniques. This marks the ones I
          have attacked with, and the ones I wrote a rule for.
        </p>
        <dl className="wr-figs">
          {FIGURES.map(([value, label]) => (
            <div key={label}>
              <dt>{value}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <AttackMatrix coverage={coverage} />

      <section className="pg-row">
        <header>
          <h2>What this board isn&apos;t claiming</h2>
          <p>It tracks what I have run and written up myself. It says nothing about anyone&apos;s defences.</p>
        </header>
        <ul className="pg-list pg-list--num">
          <li>
            <b>1</b>
            <div>
              <h3>This is a slice, not the whole matrix</h3>
              <p>
                ATT&amp;CK Enterprise has hundreds of techniques. I&apos;m tracking {coverage.total} here: what I actually
                run into, plus a few neighbours I left visible on purpose so the gaps mean something. If this board were
                all green, that&apos;d be a sign I curated it, not that I&apos;m done.
              </p>
            </div>
          </li>
          <li>
            <b>2</b>
            <div>
              <h3>I can&apos;t just colour a cell green</h3>
              <p>
                Every cell is worked out from the technique ids on the writeups and rules I publish. I built it that way
                on purpose, so I can&apos;t fudge one out of laziness. If I use a technique I forgot to register, the
                site fails to build.
              </p>
            </div>
          </li>
          <li>
            <b>3</b>
            <div>
              <h3>A green cell isn&apos;t a promise</h3>
              <p>
                Green means there is a published attack and a published rule for the technique. It doesn&apos;t mean
                nobody gets past it. Each rule&apos;s page says how it was tested and where it is weak, and a patient
                attacker will find that spot.
              </p>
            </div>
          </li>
        </ul>
      </section>

      <section className="pg-end">
        <h2>
          {gaps > 0
            ? `${gaps} ${gaps === 1 ? 'attack' : 'attacks'} I still owe a rule for`
            : "Everything I've run has a rule behind it right now"}
        </h2>
        <p>
          {gaps > 0
            ? "I've published these without going back to write the detection. The number is my to-do pile, in public."
            : 'Which means I need to go and find something new to break.'}
        </p>
        <div className="pg-actions">
          <Link href="/detections/" className="pg-btn">
            See the rules
          </Link>
          <Link href="/writeups/" className="pg-btn">
            Read the writeups
          </Link>
        </div>
      </section>
    </>
  );
}

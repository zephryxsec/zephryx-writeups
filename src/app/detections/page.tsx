import type { Metadata } from 'next';
import Link from 'next/link';
import PageSignal from '@/components/PageSignal';
import DetectionsIndex from '@/components/DetectionsIndex';
import { getAllDetections } from '@/lib/detections';
import { getCoverage } from '@/lib/attack';
import { getSearchIndex } from '@/lib/search';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Detections',
  description:
    "Detection rules I wrote after finding my own way past something. Sigma and KQL, with the tuning notes and known blind spots left in, not polished out.",
  path: '/detections/',
});

export default function DetectionsPage() {
  const detections = getAllDetections();
  const coverage = getCoverage();
  const FIGURES: ReadonlyArray<[string, string]> = [
    [String(detections.length), 'rules'],
    [String(coverage.detected), 'techniques covered'],
    [`${detections.filter((d) => d.writeup).length} of ${detections.length}`, 'answer a writeup'],
  ];

  return (
    <>
      <section className="pg-hero">
        <PageSignal text="DETECTIONS" caption="On air in bits: DETECTIONS" />
        <h1>Detections</h1>
        <p className="pg-lede">
          I got tired of finding a way past something in the lab and never writing the rule that would&apos;ve caught it.
          Sigma because it travels between tools, KQL because that&apos;s what I run day to day. The notes say where each
          rule still misses.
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

      <DetectionsIndex detections={detections} index={getSearchIndex()} />

      <section className="pg-row">
        <header>
          <h2>Before you deploy one</h2>
        </header>
        <div>
          <p>
            I wrote these against the telemetry I happen to have access to. Your Sysmon schema, EDR vendor or SIEM&apos;s
            field names probably don&apos;t match mine exactly, and every threshold in here is tuned to a noise floor
            from logs that aren&apos;t yours.
          </p>
          <p>
            Run them in audit mode first. And look hard at the exclusion lists before you trust them. That&apos;s usually
            the first place someone who knows what they&apos;re doing will hide.
          </p>
        </div>
      </section>

      <section className="pg-end">
        <h2>Which attacks still have no rule?</h2>
        <p>The board shows every technique I have run, and what is missing.</p>
        <div className="pg-actions">
          <Link href="/matrix/" className="pg-btn">
            Open the ATT&amp;CK board
          </Link>
        </div>
      </section>
    </>
  );
}

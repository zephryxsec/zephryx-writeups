import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllDetectionSlugs, getDetection, primaryBlock } from '@/lib/detections';
import { formatDate } from '@/lib/format';
import { getWriteup } from '@/lib/writeups';
import { attackUrl, techniqueName } from '@/lib/attack';
import { SEVERITY_STYLE, STATUS_STYLE } from '@/lib/severity';
import { bodyParts, readerParts } from '@/lib/toc';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/metadata';
import CopyValue from '@/components/CopyValue';
import ProseBody from '@/components/ProseBody';
import Reader from '@/components/Reader';
import RuleActions from '@/components/RuleActions';

type Params = { slug: string };

/** Statically enumerate every rule for the export build. */
export function generateStaticParams(): Params[] {
  return getAllDetectionSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const d = getDetection(slug);
  if (!d) return { title: 'Not found' };
  return buildMetadata({
    title: d.seoTitle ?? d.title,
    description: d.excerpt,
    path: `/detections/${d.slug}/`,
    type: 'article',
    publishedTime: d.date,
    tags: [...d.techniques, ...d.tags],
  });
}

export default async function DetectionPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const d = getDetection(slug);
  if (!d) notFound();

  const source = d.writeup ? getWriteup(d.writeup) : null;
  const rule = primaryBlock(d.codeBlocks);

  return (
    <Reader title={d.seoTitle ?? d.title} minutes={d.readingMinutes} toc={d.toc} parts={readerParts(d.html, d.toc)}>
      <header className="rd-head">
        <h1>{d.title}</h1>
        <p className="rd-by">
          <span>
            {d.ruleId} <CopyValue value={d.ruleId} label="rule id" />
          </span>
          <span className="rd-tags">
            <span className={SEVERITY_STYLE[d.severity]}>{d.severity}</span>
            <span className={STATUS_STYLE[d.status]}>{d.status}</span>
          </span>
          <time dateTime={d.date}>{formatDate(d.date)}</time>
          <span>{d.readingMinutes} min</span>
        </p>
        {d.excerpt ? <p className="rd-lede">{d.excerpt}</p> : null}
        {/* Take the rule with you: the point of publishing it. */}
        {rule ? <RuleActions block={rule} blockCount={d.codeBlocks.length} /> : null}
        <dl className="rd-facts">
          <div>
            <dt>Log source</dt>
            <dd>{d.logsource}</dd>
          </div>
          <div>
            <dt>Platform</dt>
            <dd>{d.platform}</dd>
          </div>
          {d.techniques.length ? (
            <div>
              <dt>ATT&amp;CK</dt>
              {d.techniques.map((t) => (
                <dd key={t}>
                  <a href={attackUrl(t)} target="_blank" rel="noopener noreferrer">
                    {t} {techniqueName(t)}
                  </a>
                </dd>
              ))}
            </div>
          ) : null}
          {source ? (
            <div>
              <dt>Written after</dt>
              <dd>
                <Link href={`/writeups/${source.slug}/${d.section ? `#${d.section}` : ''}`}>{source.title}</Link>
              </dd>
            </div>
          ) : null}
        </dl>
      </header>

      <ProseBody parts={bodyParts(d.html)} />

      <footer className="rd-end">
        {source ? (
          <div className="rd-next">
            <p>The writeup behind this rule</p>
            <h2>{source.question}</h2>
            <p>
              {source.seoTitle ?? source.title}, {source.difficulty.toLowerCase()}
            </p>
            <Link href={`/writeups/${source.slug}/`} className="pg-btn">
              Read it, {source.readingMinutes} min
            </Link>
          </div>
        ) : null}
        <div className="rd-rows">
          <Link href="/detections/">
            <span>All rules</span>
          </Link>
          <Link href="/matrix/">
            <span>The ATT&amp;CK board</span>
          </Link>
          {/* Contact lives on zephryx.in. This site collects nothing. */}
          <a href={`${SITE.parentUrl}/handshake/`}>
            <span>Found a way past this rule?</span>
            <span>Write to me</span>
          </a>
        </div>
      </footer>
    </Reader>
  );
}

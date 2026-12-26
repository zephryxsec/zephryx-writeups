import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllDetectionSlugs, getDetection, primaryBlock } from '@/lib/detections';
import { formatDate } from '@/lib/format';
import { getWriteup } from '@/lib/writeups';
import { attackUrl, techniqueName } from '@/lib/attack';
import { SEVERITY_STYLE, STATUS_STYLE } from '@/lib/severity';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/metadata';
import CopyValue from '@/components/CopyValue';
import PageSignal from '@/components/PageSignal';
import ContentToc from '@/components/ContentToc';
import ProseBody from '@/components/ProseBody';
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
    <article className="wr-art">
      <header className="pg-hero">
        <PageSignal text={d.ruleId} caption={`On air in bits: ${d.ruleId}`} />
        <p>
          <Link href="/detections/" className="pg-in">
            All rules
          </Link>
        </p>
        <h1>{d.title}</h1>
        {d.excerpt ? <p className="pg-lede">{d.excerpt}</p> : null}
        {/* Take the rule with you: the point of publishing it. */}
        {rule ? <RuleActions block={rule} blockCount={d.codeBlocks.length} /> : null}
      </header>

      <dl className="wr-facts">
        <div>
          <dt>Rule</dt>
          <dd>
            {d.ruleId} <CopyValue value={d.ruleId} label="rule id" />
          </dd>
          <dd className="mt-2 flex flex-wrap gap-2">
            <span className={SEVERITY_STYLE[d.severity]}>{d.severity}</span>
            <span className={STATUS_STYLE[d.status]}>{d.status}</span>
          </dd>
        </div>
        <div>
          <dt>Log source</dt>
          <dd>{d.logsource}</dd>
          <dd>{d.platform}</dd>
        </div>
        {d.techniques.length ? (
          <div>
            <dt>ATT&amp;CK techniques</dt>
            <dd>
              {d.techniques.map((t) => (
                <span key={t} className="block">
                  <a href={attackUrl(t)} target="_blank" rel="noopener noreferrer">
                    {t} {techniqueName(t)}
                  </a>
                </span>
              ))}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>Published</dt>
          <dd>
            {formatDate(d.date)}, {d.readingMinutes} min read
          </dd>
        </div>
        {source ? (
          <div>
            <dt>Written after</dt>
            <dd>
              <Link href={`/writeups/${source.slug}/`}>{source.title}</Link>
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="wr-body">
        <ContentToc toc={d.toc} />
        <ProseBody html={d.html} />
      </div>

      <section className="pg-end">
        <h2>Found a way past it?</h2>
        <p>Every rule here has a blind spot. Tell me where this one breaks.</p>
        <div className="pg-actions">
          {/* Contact lives on zephryx.in. This site collects nothing. */}
          <a href={`${SITE.parentUrl}/handshake/`} target="_blank" rel="noopener noreferrer external" className="pg-btn">
            Write to me
            <span className="sr-only"> — on zephryx.in, opens in a new tab</span>
          </a>
          <Link href="/matrix/" className="pg-btn">
            See the ATT&amp;CK board
          </Link>
        </div>
      </section>
    </article>
  );
}

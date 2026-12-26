import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllSlugs, getWriteup, formatDate } from '@/lib/writeups';
import { getDetectionsForWriteup } from '@/lib/detections';
import { attackUrl, techniqueName } from '@/lib/attack';
import { SEVERITY_STYLE } from '@/lib/severity';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/metadata';
import PageSignal from '@/components/PageSignal';
import ContentToc from '@/components/ContentToc';
import ProseBody from '@/components/ProseBody';

type Params = { slug: string };

/** Statically enumerate every writeup for the export build. */
export function generateStaticParams(): Params[] {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const w = getWriteup(slug);
  if (!w) return { title: 'Not found' };
  return buildMetadata({
    title: w.seoTitle ?? w.title,
    description: w.excerpt,
    path: `/writeups/${w.slug}/`,
    type: 'article',
    publishedTime: w.date,
    tags: w.tags,
  });
}

export default async function WriteupPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const w = getWriteup(slug);
  if (!w) notFound();

  const detections = getDetectionsForWriteup(w.slug);

  /**
   * TechArticle structured data — gives Google enough to show this as an
   * article result (byline, published date) rather than a bare link. Built
   * from the writeup's own frontmatter, which is first-party content same as
   * the markdown body, but `<`-escaped anyway since a title or excerpt
   * containing a literal "</script" would otherwise break out of the tag.
   */
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: w.title,
    description: w.excerpt,
    image: `${SITE.url}/opengraph-image`,
    datePublished: w.date,
    dateModified: w.date,
    author: { '@type': 'Person', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Person', name: SITE.name, url: SITE.url },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE.url}/writeups/${w.slug}/` },
    keywords: w.tags.join(', '),
  };

  return (
    <article className="wr-art">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd).replace(/</g, '\\u003c') }}
      />

      <header className="pg-hero">
        <PageSignal text={w.slug} caption={`On air in bits: ${w.slug}`} />
        <p>
          <Link href="/writeups/" className="pg-in">
            All writeups
          </Link>
        </p>
        <h1>{w.title}</h1>
        {w.excerpt ? <p className="pg-lede">{w.excerpt}</p> : null}
      </header>

      <dl className="wr-facts">
        <div>
          <dt>Type</dt>
          <dd>
            {w.category}, {w.difficulty.toLowerCase()}
          </dd>
        </div>
        <div>
          <dt>Published</dt>
          <dd>
            {formatDate(w.date)}, {w.readingMinutes} min read
          </dd>
        </div>
        {w.techniques.length ? (
          <div>
            <dt>ATT&amp;CK techniques</dt>
            <dd>
              {w.techniques.map((t) => (
                <span key={t} className="block">
                  <a href={attackUrl(t)} target="_blank" rel="noopener noreferrer">
                    {t} {techniqueName(t)}
                  </a>
                </span>
              ))}
            </dd>
          </div>
        ) : null}
        {w.tags.length ? (
          <div>
            <dt>Tags</dt>
            <dd>{w.tags.join(', ')}</dd>
          </div>
        ) : null}
      </dl>

      <div className="wr-body">
        <ContentToc toc={w.toc} />
        <ProseBody html={w.html} />
      </div>

      {detections.length ? (
        <section className="pg-row border-t border-line">
          <header>
            <h2>The rule that answers this</h2>
            <p>Everything above is the attack. This is what I wrote afterwards, so the same path sets off an alert next time.</p>
          </header>
          <ul className="wr-items">
            {detections.map((d) => (
              <li key={d.slug}>
                <div>
                  <h3>
                    <Link href={`/detections/${d.slug}/`}>{d.title}</Link>
                  </h3>
                  <p className="wr-meta">
                    <span className={SEVERITY_STYLE[d.severity]}>{d.severity}</span> {d.ruleId}, {d.logsource}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="pg-end">
        <h2>Found this useful, or found a mistake?</h2>
        <p>Trade notes, tell me what I got wrong, or just say hello.</p>
        <div className="pg-actions">
          {/* Contact lives on zephryx.in. This site collects nothing. */}
          <a href={`${SITE.parentUrl}/handshake/`} target="_blank" rel="noopener noreferrer external" className="pg-btn">
            Write to me
            <span className="sr-only"> — on zephryx.in, opens in a new tab</span>
          </a>
          <Link href="/writeups/" className="pg-btn">
            More writeups
          </Link>
        </div>
      </section>
    </article>
  );
}

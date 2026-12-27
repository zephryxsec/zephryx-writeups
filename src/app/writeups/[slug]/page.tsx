import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllSlugs, getAllWriteups, getWriteup, formatDate } from '@/lib/writeups';
import { getRulesForWriteup } from '@/lib/detections';
import { attackUrl, techniqueName } from '@/lib/attack';
import { SEVERITY_STYLE } from '@/lib/severity';
import { bodyParts, sectionWords } from '@/lib/toc';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/metadata';
import CopyValue from '@/components/CopyValue';
import { KeyHint } from '@/components/Keys';
import ProseBody from '@/components/ProseBody';
import Reader from '@/components/Reader';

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

  const rules = getRulesForWriteup(w.slug, w.toc);
  const beside = Object.fromEntries(
    rules.flatMap((r) =>
      r.section
        ? [
            [
              r.section,
              <aside key={r.slug} className="rd-card" aria-label={`Rule ${r.ruleId}`}>
                <b>{r.ruleId}</b>
                <Link href={`/detections/${r.slug}/`}>{r.title}</Link>
                {r.code ? <CopyValue value={r.code} label={`rule ${r.ruleId}`} text="Copy rule" /> : null}
              </aside>,
            ],
          ]
        : [],
    ),
  );

  // The next older one, and after the oldest the newest again.
  const all = getAllWriteups();
  const next = all[(all.findIndex((x) => x.slug === w.slug) + 1) % all.length];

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
    <Reader title={w.seoTitle ?? w.title} minutes={w.readingMinutes} toc={w.toc} words={sectionWords(w.html)}>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd).replace(/</g, '\\u003c') }}
      />

      <header className="rd-head">
        <h1>{w.title}</h1>
        <p className="rd-by">
          <span>
            {w.category}, {w.difficulty.toLowerCase()}
          </span>
          <span>By {SITE.parentName}</span>
          <time dateTime={w.date}>{formatDate(w.date)}</time>
          <span>{w.readingMinutes} min</span>
        </p>
        <KeyHint>
          Press <kbd>j</kbd> for the next section, <kbd>k</kbd> to go back, <kbd>c</kbd> for contents.
        </KeyHint>
      </header>

      <ProseBody parts={bodyParts(w.html, new Set(Object.keys(beside)))} beside={beside} />

      <footer className="rd-end">
        <p className="rd-eof" aria-hidden="true">
          --[ EOF
        </p>
        <dl className="rd-facts">
          {rules.length ? (
            <div>
              <dt>{rules.length === 1 ? 'The rule for this' : 'The rules for this'}</dt>
              {rules.map((r) => (
                <dd key={r.slug}>
                  <Link href={`/detections/${r.slug}/`}>{r.title}</Link>
                  <span className="rd-tags">
                    {r.ruleId} <span className={SEVERITY_STYLE[r.severity]}>{r.severity}</span>
                  </span>
                </dd>
              ))}
            </div>
          ) : null}
          {w.techniques.length ? (
            <div>
              <dt>ATT&amp;CK</dt>
              {w.techniques.map((t) => (
                <dd key={t}>
                  <a href={attackUrl(t)} target="_blank" rel="noopener noreferrer">
                    {t} {techniqueName(t)}
                  </a>
                </dd>
              ))}
            </div>
          ) : null}
          {w.tags.length ? (
            <div>
              <dt>Tags</dt>
              <dd>{w.tags.join(', ')}</dd>
            </div>
          ) : null}
          <div>
            <dt>Found a mistake?</dt>
            {/* Contact lives on zephryx.in. This site collects nothing. */}
            <dd>
              <a href={`${SITE.parentUrl}/handshake/`}>Write to me</a> and tell me what I got wrong.
            </dd>
          </div>
        </dl>
        {next.slug !== w.slug ? (
          <Link href={`/writeups/${next.slug}/`} className="rd-next">
            <span>Next, {next.readingMinutes} min</span>
            <b>{next.title}</b>
          </Link>
        ) : null}
      </footer>
    </Reader>
  );
}

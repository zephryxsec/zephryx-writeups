import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getAllSlugs, getNext, getWriteup, formatDate } from '@/lib/writeups';
import { getRulesForWriteup } from '@/lib/detections';
import { attackUrl, techniqueName } from '@/lib/attack';
import { bodyParts, readerParts } from '@/lib/toc';
import { SITE } from '@/lib/site';
import { buildMetadata } from '@/lib/metadata';
import CopyValue, { CopyRow } from '@/components/CopyValue';
import ProseBody from '@/components/ProseBody';
import Reader from '@/components/Reader';
import WordBoxes from '@/components/WordBoxes';

type Params = { slug: string };

/** The part of a rule that does the counting, as it stands in the file. Not every rule has one. */
function counting(code: string | null): string[] {
  const block = code?.match(/^correlation:\n((?:[ \t].*\n)+)/m)?.[1];
  return block ? block.trimEnd().split('\n').map((line) => line.replace(/^ {2}/, '')) : [];
}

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
                <div>
                  <p className="rd-card-name">
                    The{' '}
                    <button type="button" className="term" popoverTarget="word-sigma">
                      Sigma
                    </button>{' '}
                    rule I wrote after this
                  </p>
                  <p>{r.title}</p>
                </div>
                {counting(r.code).length ? (
                  <pre tabIndex={0}>
                    {counting(r.code).map((line, i) => (
                      <span key={i} data-hot={/^\s*(?:gte|gt):/.test(line) || undefined}>
                        {`${line}\n`}
                      </span>
                    ))}
                  </pre>
                ) : null}
                <div className="rd-card-do">
                  {r.code ? <CopyValue value={r.code} label={`rule ${r.ruleId}`} text="Copy rule" /> : null}
                  <Link href={`/detections/${r.slug}/`}>Open rule</Link>
                </div>
              </aside>,
            ],
          ]
        : [],
    ),
  );

  const words = Object.keys(beside).length ? [...new Set([...w.words, 'sigma'])] : w.words;
  const upNext = getNext(w.slug);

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
    dateModified: w.corrected ?? w.date,
    author: { '@type': 'Person', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Person', name: SITE.name, url: SITE.url },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE.url}/writeups/${w.slug}/` },
    keywords: w.tags.join(', '),
  };

  return (
    <Reader
      title={w.seoTitle ?? w.title}
      minutes={w.readingMinutes}
      toc={w.toc}
      parts={readerParts(w.html, w.toc)}
      slug={w.slug}
      asks={w.html.includes('<section class="call"')}
    >
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd).replace(/</g, '\\u003c') }}
      />

      <header className="rd-head">
        <h1>{w.title}</h1>
        <p className="rd-by">
          <span>
            By {SITE.parentName}, <time dateTime={w.date}>{formatDate(w.date)}</time>
          </span>
          <span>
            {w.topics.join(', ')}, {w.difficulty.toLowerCase()}, {w.readingMinutes} min read
          </span>
          {w.corrected ? (
            <span>
              Corrected <time dateTime={w.corrected}>{formatDate(w.corrected)}</time>
            </span>
          ) : null}
        </p>
        {w.short.length ? (
          <section className="rd-short" aria-labelledby="rd-short">
            <h2 id="rd-short">In short</h2>
            {w.short.map(({ name, text }) => (
              <div key={name}>
                <h3>{name}</h3>
                <p>{text}</p>
              </div>
            ))}
          </section>
        ) : null}
        {w.words.length ? <p className="rd-hint">Tap a dotted word to see what it means.</p> : null}
      </header>

      <ProseBody parts={bodyParts(w.html, new Set(Object.keys(beside)))} beside={beside} />
      <WordBoxes words={words} />

      <footer className="rd-end">
        {upNext ? (
          <div className="rd-next">
            <p>{upNext.topic ? `Next writeup, also ${upNext.topic}` : 'Next writeup'}</p>
            <h2>{upNext.next.question}</h2>
            <p>
              {upNext.next.seoTitle ?? upNext.next.title}, {upNext.next.difficulty.toLowerCase()}
            </p>
            <Link href={`/writeups/${upNext.next.slug}/`} className="pg-btn">
              Read it, {upNext.next.readingMinutes} min
            </Link>
          </div>
        ) : null}
        <div className="rd-rows">
          {rules.map((r) => (
            <Link key={r.slug} href={`/detections/${r.slug}/`}>
              <span>{r.title}</span>
              <span className="is-code">{r.ruleId}</span>
            </Link>
          ))}
          {w.techniques.map((t) => (
            <a key={t} href={attackUrl(t)} target="_blank" rel="noopener noreferrer">
              <span>{techniqueName(t)}</span>
              <span className="is-code">{t}</span>
            </a>
          ))}
          <CopyRow label="Copy the link" value={`${SITE.url}/writeups/${w.slug}/`} show={SITE.domain} />
          <CopyRow label="Read it in your terminal" value={`curl ${SITE.url}/${w.id}.txt`} show={`curl …/${w.id}.txt`} />
          {/* Contact lives on zephryx.in. This site collects nothing. */}
          <a href={`${SITE.parentUrl}/handshake/`}>
            <span>Found a mistake?</span>
            <span>Write to me</span>
          </a>
        </div>
      </footer>
    </Reader>
  );
}

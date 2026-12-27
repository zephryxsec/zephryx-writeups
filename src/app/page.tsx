import Link from 'next/link';
import { KeyHint } from '@/components/Keys';
import { getAllDetections } from '@/lib/detections';
import { SITE } from '@/lib/site';
import { formatDate, getAllWriteups, getWriteup, type WriteupMeta } from '@/lib/writeups';

/** How many the home page shows. The keys 1 to 5 in Nav open them. */
const SHOWN = 5;

const count = (n: number, one: string) => (n ? [`${n} ${one}${n === 1 ? '' : 's'}`] : []);

/** `*...*` in the frontmatter is the part in the red block. */
function Opening({ of }: { of: WriteupMeta }) {
  return of.opening.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part));
}

/**
 * The landing page is the shelf itself: each writeup's own opening line, the newest
 * one in big type beside a piece of its evidence. All of it comes from the writeups,
 * so publishing a file is the only step, and every number is counted.
 */
export default function HomePage() {
  const writeups = getAllWriteups();
  const detections = getAllDetections();
  const [top, ...rest] = writeups.slice(0, SHOWN);
  const inside = (w: WriteupMeta) =>
    [...count(w.screenshots, 'screenshot'), ...count(detections.filter((d) => d.writeup === w.slug).length, 'rule')].join(', ');
  const sections = getWriteup(top.slug)?.toc.filter((entry) => entry.depth === 2) ?? [];

  return (
    <div className="wr-home">
      <div className="wr-intro">
        <h1>
          Cybersecurity writeups <span>by {SITE.parentName}, a SOC analyst by job and a pentester by passion.</span>
        </h1>
        <KeyHint>
          Press <kbd>1</kbd> to <kbd>{Math.min(SHOWN, writeups.length)}</kbd> to open a writeup.
        </KeyHint>
      </div>

      <article>
        {/* The title below links to the same page, so Tab skips this one. */}
        <p className="wr-big">
          <Link href={`/writeups/${top.slug}/`} data-n="1" tabIndex={-1}>
            <Opening of={top} />
          </Link>
        </p>
        <div className="wr-top">
          <div>
            <h2>
              <b aria-hidden="true">1</b>
              <Link href={`/writeups/${top.slug}/`}>{top.title}</Link>
            </h2>
            <p>{top.excerpt}</p>
            <p className="wr-facts">
              {top.category}, {formatDate(top.date)}. {inside(top)}
            </p>
            <Link href={`/writeups/${top.slug}/`} className="pg-btn">
              Start reading, {top.readingMinutes} min
            </Link>
          </div>
          {top.evidence ? (
            <figure className="wr-log">
              <figcaption>{top.evidence.caption}</figcaption>
              <table>
                <thead className="sr-only">
                  <tr>
                    {top.evidence.columns.map((c) => (
                      <th key={c} scope="col">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {top.evidence.rows.map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
          ) : (
            <figure className="wr-log">
              <figcaption>Inside this one</figcaption>
              <ol>
                {sections.map(({ id, text }) => (
                  <li key={id}>
                    <Link href={`/writeups/${top.slug}/#${id}`}>{text}</Link>
                  </li>
                ))}
              </ol>
            </figure>
          )}
        </div>
      </article>

      <div className="wr-rest">
        {rest.map((w, i) => (
          <article key={w.slug}>
            <p className="wr-line">
              <Opening of={w} />
            </p>
            <h2>
              <b aria-hidden="true">{i + 2}</b>
              <Link href={`/writeups/${w.slug}/`} data-n={i + 2}>
                {w.title}
              </Link>
            </h2>
            <p className="wr-facts">
              {w.category}, {formatDate(w.date)}, {w.readingMinutes} min. {inside(w)}
            </p>
          </article>
        ))}
      </div>

      {writeups.length > SHOWN ? (
        <p className="wr-all">
          <Link href="/writeups/" className="pg-in">
            All {writeups.length} writeups
          </Link>
        </p>
      ) : null}
    </div>
  );
}

import Link from 'next/link';
import CopyValue from '@/components/CopyValue';
import { getAllWriteups, getLatestWriteups, getWriteup, formatDate } from '@/lib/writeups';
import { getAllDetections, getDetection, primaryBlock } from '@/lib/detections';
import { getCoverage, techniqueName } from '@/lib/attack';
import { SITE } from '@/lib/site';

/** The rule shown at the top. It needs a writeup, because the point is the pair. */
const SHOWN = 'asrep-roasting-no-preauth';

/**
 * The landing page is a table of contents, not a pitch. Every figure is counted
 * from the collection it links to, so the page can't claim a number the rest of
 * the site can't show.
 */
export default function HomePage() {
  const writeups = getAllWriteups();
  const detections = getAllDetections();
  const coverage = getCoverage();
  const answered = detections.flatMap((d) => {
    const source = d.writeup ? getWriteup(d.writeup) : null;
    return source ? [{ rule: d, source }] : [];
  });

  const shown = getDetection(SHOWN);
  const source = shown?.writeup ? getWriteup(shown.writeup) : null;
  const rule = shown && primaryBlock(shown.codeBlocks);
  // Only the `detection:` part of the YAML, up to the next top-level key.
  const match = rule?.code.match(/^detection:\n(?:[ \t]+.*\n?)+/m)?.[0].trimEnd();
  if (!shown || !source || !rule || !match) throw new Error(`the home page needs the rule ${SHOWN} and its writeup`);

  return (
    <>
      <section className="pg-open">
        <div>
          <h1>The attacks, and what would have caught them</h1>
          <p className="pg-lede">
            I&apos;m {SITE.parentName}, a SOC analyst by job and a pentester by passion. I write up what I break and
            investigate, dead ends included, then write the rule that catches it.
          </p>
          <div className="pg-actions">
            <Link href="/writeups/" className="pg-btn">
              Read the writeups
            </Link>
            <Link href="/detections/" className="pg-in">
              Take a rule
            </Link>
          </div>
        </div>

        <div>
          <ol className="wr-pair">
            <li>
              <h2>The attack</h2>
              <p className="wr-big">
                {techniqueName(shown.techniques[0])}, {shown.techniques[0]}
              </p>
              <p>
                From{' '}
                <Link href={`/writeups/${source.slug}/`} className="pg-in">
                  {source.title}
                </Link>
              </p>
            </li>
            <li>
              <h2>Where it shows up</h2>
              <p className="wr-big">{shown.logsource}</p>
            </li>
            <li>
              <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
                <h2>The part of the rule that catches it</h2>
                <CopyValue value={match} label="this part of the rule" />
              </div>
              <pre className="pg-out">{match}</pre>
              <p>
                <Link href={`/detections/${shown.slug}/`} className="pg-in">
                  The whole rule, and why it fires
                </Link>
              </p>
            </li>
          </ol>
        </div>
      </section>

      <ul className="wr-shelves">
        <li>
          <Link href="/writeups/">
            <b>{writeups.length}</b>
            <h2>Writeups</h2>
            <p>CTF boxes, bug bounty and real SOC investigations. The wrong turns are usually the part worth reading.</p>
          </Link>
        </li>
        <li>
          <Link href="/detections/">
            <b>{detections.length}</b>
            <h2>Detection rules</h2>
            <p>Sigma, with KQL beside it, plus how each rule was tuned and where it will still miss.</p>
          </Link>
        </li>
        <li>
          <Link href="/matrix/">
            <b>
              {coverage.both}
              <small> of {coverage.emulated}</small>
            </b>
            <h2>Attacks with a rule</h2>
            <p>The ATT&amp;CK board shows every technique I have run, and which ones still have no rule.</p>
          </Link>
        </li>
      </ul>

      <section className="pg-row">
        <header>
          <h2>Latest writeups</h2>
          <p>
            <Link href="/writeups/" className="pg-in">
              All writeups
            </Link>
          </p>
        </header>
        <ul className="wr-items">
          {getLatestWriteups(3).map((w) => (
            <li key={w.slug}>
              <div>
                <h3>
                  <Link href={`/writeups/${w.slug}/`}>{w.title}</Link>
                </h3>
                <p>{w.excerpt}</p>
                <p className="wr-meta">
                  {w.category}, {w.difficulty.toLowerCase()}, {w.readingMinutes} min, {formatDate(w.date)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {answered.length ? (
        <section className="pg-row">
          <header>
            <h2>Attack, then rule</h2>
            <p>Each of these rules exists because a writeup made me go and write it.</p>
          </header>
          <table className="wr-loop">
            <thead>
              <tr>
                <th scope="col">What I did or found</th>
                <th scope="col">The rule I wrote for it</th>
              </tr>
            </thead>
            <tbody>
              {writeups.map((w) => {
                const rules = answered.filter((a) => a.source.slug === w.slug);
                return rules.length ? (
                  <tr key={w.slug}>
                    <th scope="row">
                      <Link href={`/writeups/${w.slug}/`}>{w.title}</Link>
                    </th>
                    <td>
                      <ul className="space-y-4">
                        {rules.map(({ rule }) => (
                          <li key={rule.slug}>
                            <Link href={`/detections/${rule.slug}/`}>{rule.title}</Link>
                            <span>
                              {rule.ruleId}, {rule.techniques.join(', ')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ) : null;
              })}
            </tbody>
          </table>
        </section>
      ) : null}

      <section className="pg-end">
        <h2>Looking for the person behind this?</h2>
        <p>My tools, my background and the way to write to me are on the main site.</p>
        <div className="pg-actions">
          <a href={SITE.parentUrl} target="_blank" rel="noopener noreferrer external" className="pg-btn">
            Open zephryx.in
          </a>
        </div>
      </section>
    </>
  );
}

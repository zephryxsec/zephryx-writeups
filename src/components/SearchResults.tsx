'use client';

import Link from 'next/link';
import { formatDate } from '@/lib/format';
import { segment, type SearchHit } from '@/lib/searchTypes';

/** Renders matched runs as <mark>. Segments are text nodes — never markup. */
function Marked({ text, terms }: { text: string; terms: readonly string[] }) {
  return (
    <>
      {segment(text, terms).map((part, i) =>
        part.hit ? (
          <mark key={i} className="bg-red-ash text-ink">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * One row per hit, in one ranked list whatever its kind, so a writeup and the
 * rule that answers it sit next to each other.
 */
function Hit({ hit, terms }: { hit: SearchHit; terms: readonly string[] }) {
  const { doc, snippet } = hit;
  const chips = [...doc.techniques, ...doc.tags].slice(0, 4).join(', ');

  return (
    <li>
      <p className="wr-meta">
        <b>{doc.kind === 'writeup' ? 'Writeup' : 'Rule'}</b>
        {doc.label}, {doc.meta}
        <br />
        {formatDate(doc.date)}
      </p>
      <div>
        <h3>
          <Link href={doc.href}>
            <Marked text={doc.title} terms={terms} />
          </Link>
        </h3>
        <p>
          <Marked text={doc.excerpt} terms={terms} />
        </p>
        {/* The match is only in the article, so show the passage that explains it. */}
        {snippet ? (
          <p className="wr-snip">
            <Marked text={snippet} terms={terms} />
          </p>
        ) : null}
        {chips ? (
          <p className="wr-meta">
            <Marked text={chips} terms={terms} />
          </p>
        ) : null}
        {doc.loop.length > 0 ? (
          <ul>
            {doc.loop.map((link) => (
              <li key={link.href}>
                {doc.kind === 'writeup' ? 'Caught by ' : 'Answers '}
                <Link href={link.href}>{link.title}</Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

export default function SearchResults({ hits, terms }: { hits: readonly SearchHit[]; terms: readonly string[] }) {
  return (
    <>
      {/* Each title is an h3; without an h2 above them the page jumps h1 to h3. */}
      <h2 className="sr-only">Results</h2>
      <ul className="wr-items">
        {hits.map((hit) => (
          <Hit key={hit.doc.id} hit={hit} terms={terms} />
        ))}
      </ul>
    </>
  );
}

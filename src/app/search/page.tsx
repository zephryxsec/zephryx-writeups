import type { Metadata } from 'next';
import PageSignal from '@/components/PageSignal';
import SearchExplorer from '@/components/SearchExplorer';
import { getCrossCuttingTerms, getIndexSummary, getSearchIndex } from '@/lib/search';
import { KIND_LABEL } from '@/lib/searchTypes';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Search',
  description:
    'One search across the full text of every writeup and detection rule on the site — the attack and the rule that catches it come back together.',
  path: '/search/',
});

export default function SearchPage() {
  const summary = getIndexSummary();

  return (
    <>
      <section className="pg-hero">
        <PageSignal text="SEARCH" caption="On air in bits: SEARCH" />
        <h1>Search</h1>
        <p className="pg-lede">
          One box for the full text of{' '}
          {summary
            .map(({ kind, count }) => `${count} ${count === 1 ? KIND_LABEL[kind].one : KIND_LABEL[kind].many}`)
            .join(' and ')}
          . Search &ldquo;password spray&rdquo; once and you get the attack and the rule that catches it.
        </p>
      </section>
      <SearchExplorer docs={getSearchIndex()} suggestions={getCrossCuttingTerms()} />
    </>
  );
}

import type { Metadata } from 'next';
import PageSignal from '@/components/PageSignal';
import WriteupsIndex from '@/components/WriteupsIndex';
import { getAllWriteups } from '@/lib/writeups';
import { getSearchIndex } from '@/lib/search';
import { buildMetadata } from '@/lib/metadata';

export const metadata: Metadata = buildMetadata({
  title: 'Writeups',
  description:
    "CTF boxes, bug bounty and real SOC investigations written up with the boring parts still in, and whatever detection work came out of them afterward.",
  path: '/writeups/',
});

export default function WriteupsPage() {
  return (
    <>
      <section className="pg-hero">
        <PageSignal text="WRITEUPS" caption="On air in bits: WRITEUPS" />
        <h1>Writeups</h1>
        <p className="pg-lede">
          The ones I bothered to finish: attack chains, CTF boxes, real investigations, the odd bug bounty. The dead ends
          are in there too, not just the clean version that makes it look like I knew where I was going.
        </p>
      </section>
      <WriteupsIndex writeups={getAllWriteups()} index={getSearchIndex()} />
    </>
  );
}

import Art from '@/components/Art';
import CopyValue from '@/components/CopyValue';
import OpenCase from '@/components/OpenCase';
import RuleLab, { type LabRule } from '@/components/RuleLab';
import WriteupList from '@/components/WriteupList';
import { getAllDetections, getDetection } from '@/lib/detections';
import { SITE } from '@/lib/site';
import { formatDate, getAllWriteups, TOPICS, type WriteupMeta } from '@/lib/writeups';

/** The writeup behind the open case, and the rule to play against. */
const CASE = 'fortigate-password-spray-investigation';
const RULE = 'kerberoasting-bulk-rc4-tickets';

const NUMBERS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** The numbers the lab uses, out of the rule file itself. */
function labRule(slug: string): LabRule {
  const code = getDetection(slug)?.codeBlocks[0]?.code ?? '';
  const find = (pattern: RegExp) => {
    const value = code.match(pattern)?.[1];
    if (!value) throw new Error(`The home page cannot find ${pattern} in the rule "${slug}".`);
    return value;
  };
  // One ticket only alerts by itself when the counting rule says so.
  find(/generate: (true)/);
  return {
    href: `/detections/${slug}/`,
    event: find(/EventID: (\d+)/),
    encryption: find(/TicketEncryptionType:\s+- '(0x17)'/),
    status: find(/Status: '(0x0)'/),
    field: find(/field: (\w+)/),
    gte: Number(find(/gte: (\d+)/)),
    minutes: Number(find(/timespan: (\d+)m/)),
    one: find(/^level: (\w+)$/m),
    many: find(/gte: \d+\nlevel: (\w+)$/m),
  };
}

/** The landing page: one open case to decide, every writeup by its question, and one rule to beat. */
export default function HomePage() {
  const writeups = getAllWriteups();
  const detections = getAllDetections();
  const open = writeups.find((w) => w.slug === CASE);
  if (!open) throw new Error(`The home page needs the writeup "${CASE}".`);

  const inside = (w: WriteupMeta) => {
    const rules = detections.filter((d) => d.writeup === w.slug).length;
    if (rules) return `${rules} rule${rules === 1 ? '' : 's'} to copy`;
    return w.screenshots ? `${w.screenshots} screenshots` : '';
  };
  const text = `curl ${SITE.url}/${open.id}.txt`;

  return (
    <>
      <header className="hm-open">
        <h1>Cybersecurity writeups you investigate yourself</h1>
        <p>
          By {SITE.parentName}, a SOC analyst by job and a pentester by passion.{' '}
          <span className="hm-wide">You see the evidence first and make the call. Then you read what really happened.</span>
        </p>
      </header>

      <OpenCase href={`/writeups/${open.slug}/`} minutes={open.readingMinutes} />

      <WriteupList
        title={
          <>
            {NUMBERS[writeups.length] ?? writeups.length} writeups<span className="hm-wide">, one question each</span>
          </>
        }
        topics={TOPICS.filter((topic) => writeups.some((w) => w.topics.includes(topic)))}
        rows={writeups.map((w) => ({
          slug: w.slug,
          title: w.seoTitle ?? w.title,
          question: w.question,
          topics: w.topics,
          level: `${w.difficulty}, ${w.readingMinutes} min`,
          date: w.corrected ? `Corrected ${formatDate(w.corrected)}` : formatDate(w.date),
          inside: inside(w),
          art: <Art id={w.id} />,
        }))}
      />

      <RuleLab rule={labRule(RULE)} />

      <section className="hm-text">
        <div>
          <h2>Rather read in your terminal?</h2>
          <p>Every writeup also comes as plain text.</p>
        </div>
        <div>
          <code>{text}</code>
          <CopyValue value={text} label="the command" />
        </div>
      </section>
    </>
  );
}

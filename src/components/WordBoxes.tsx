import { WORDS } from '@/lib/words';

/**
 * The meanings of the dotted words in a text, one box each. The browser opens and
 * shuts them (`popover`), so they need no script: a tap outside or Escape closes one.
 */
export default function WordBoxes({ words }: { words: string[] }) {
  return words.map((key) => {
    const { name, says, more } = WORDS[key];
    return (
      <div key={key} id={`word-${key}`} popover="auto" className="word">
        <p>{name}</p>
        <p>{says}</p>
        <div>
          {more ? <a href={more}>Academy glossary</a> : null}
          <button type="button" popoverTarget={`word-${key}`} popoverTargetAction="hide">
            Close
          </button>
        </div>
      </div>
    );
  });
}

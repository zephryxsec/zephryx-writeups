import type { RendererObject } from 'marked';

/** One entry in a document's in-page navigation. */
export type TocEntry = {
  /** Anchor id, matching the `id` attribute on the rendered heading. */
  id: string;
  /** Heading text with inline markup stripped. */
  text: string;
  depth: 2 | 3;
  /** The number the site prints before it, unless the document numbers itself. */
  n?: number;
};

/** "Step 2: ..." A document that counts like this gets no second set of numbers. */
const OWN_NUMBERS = /^## (?:Finding|Step|Stage) \d+: /m;

/**
 * The printed mark before a section title: `--[ 3 - `. It is only looks, so screen
 * readers skip it and lib/search.ts takes it out of the search text.
 */
const mark = (text: string) => `<span class="hm" aria-hidden="true">${text}</span>`;

/**
 * Per-document slug generator. Ids are derived from the heading text so they
 * stay stable (and shareable) across rebuilds; repeats get a numeric suffix so
 * two headings with the same wording never collide.
 */
function createSlugger(): (text: string) => string {
  const seen = new Map<string, number>();

  return (text) => {
    const base =
      text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-+|-+$/g, '') || 'section';

    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };
}

/** Reduce rendered inline HTML (code spans, emphasis, links) back to plain text. */
function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) =>
      e === 'amp' ? '&' : e === 'lt' ? '<' : e === 'gt' ? '>' : e === 'quot' ? '"' : "'",
    )
    .trim();
}

/**
 * Heading renderer that anchors every h2/h3 and appends each one to `toc` in
 * document order, so the in-page nav and shared #links have something to aim
 * at. Deeper and shallower levels render untouched — h1 belongs to the page
 * header, and h4+ is too fine-grained to navigate by.
 *
 * The returned function is document-scoped (it closes over a fresh slugger and
 * the given `toc`), so build one per rendered document, from its `source`.
 */
export function anchoredHeadings(toc: TocEntry[], source: string): NonNullable<RendererObject['heading']> {
  const slugify = createSlugger();
  const numbered = !OWN_NUMBERS.test(source);
  let count = 0;

  return function heading({ tokens, depth }) {
    const inner = this.parser.parseInline(tokens);
    if (depth !== 2 && depth !== 3) return `<h${depth}>${inner}</h${depth}>`;

    const text = plainText(inner);
    const id = slugify(text);
    const n = depth === 2 && numbered ? ++count : undefined;
    toc.push({ id, text, depth, n });

    return (
      `<h${depth} id="${id}">` +
      (depth === 3 ? '' : mark('--[ ') + (n ? `<span class="hn" aria-hidden="true">${n}</span>${mark(' - ')}` : '')) +
      inner +
      `<a class="heading-anchor" href="#${id}" aria-label="Link to this section">#</a>` +
      `</h${depth}>`
    );
  };
}

/** A piece of the rendered body that starts at a heading. The text before the first one has no id. */
export type BodyPart = { id: string | null; html: string };

/**
 * Cuts the rendered body before every h2, and before each h3 named in `also`, so
 * something can sit beside that part.
 */
export function bodyParts(html: string, also: ReadonlySet<string> = new Set()): BodyPart[] {
  if (/<(?:li|blockquote)>\s*<h[23] /.test(html)) throw new Error('A section heading cannot be inside a list or a quote.');
  return html
    .split(/(?=<h[23] id=")/)
    .reduce<BodyPart[]>((parts, piece) => {
      const [, level, id] = piece.match(/^<h([23]) id="([^"]+)"/) ?? [];
      const last = parts[parts.length - 1];
      if (last && level === '3' && !also.has(id)) last.html += piece;
      else parts.push({ id: id ?? null, html: piece });
      return parts;
    }, [])
    .filter((part) => part.html.trim());
}

/** Words in each h2 section, for the rail on the reading page. */
export function sectionWords(html: string): number[] {
  return bodyParts(html)
    .filter((part) => part.html.startsWith('<h2'))
    .map((part) => part.html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length);
}

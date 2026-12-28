import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { assertSafeUrl } from './safeUrl';
import { scrollableTables } from './tables';
import { anchoredHeadings, type TocEntry } from './toc';
import { codeBlockActions, type CodeBlock } from './codeblock';
import { localImageSize } from './imageSize';
import { blocks, withoutBlocks } from './blocks';
import { WORDS } from './words';

// Re-exported so server components can keep importing it from here, while client
// components import the pure helper directly from '@/lib/format'.
export { formatDate } from './format';
export type { TocEntry } from './toc';

const CONTENT_DIR = path.join(process.cwd(), 'content', 'writeups');

/** The buttons above the list on the home page, in this order. */
export const TOPICS = ['SOC', 'Active Directory', 'Web', 'CTF'] as const;
export type Topic = (typeof TOPICS)[number];

export type Writeup = {
  slug: string;
  title: string;
  /** Short <title>/OG title (aim for <= 42 chars); the page heading keeps `title`. */
  seoTitle?: string;
  date: string;
  category: 'CTF' | 'Research' | 'Detection' | 'Tradecraft';
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Insane';
  /** ATT&CK technique IDs emulated in this writeup — drives the coverage matrix. */
  techniques: string[];
  tags: string[];
  excerpt: string;
  /** Short name: the address of the plain text version, `/<id>.txt`, and its drawing in Art.tsx. */
  id: string;
  topics: Topic[];
  /** What the writeup answers, in one line. The home page and the link to the next one show it. */
  question: string;
  /** The answer in short, at the top: a heading and a line or two for each. */
  short: { name: string; text: string }[];
  /** The day a mistake in the text was corrected. */
  corrected?: string;
  /** Counted from the text. */
  screenshots: number;
  readingMinutes: number;
  /** Rendered HTML. Authored locally; raw HTML in source is discarded. */
  html: string;
  /** Section headings of the rendered body, in document order. */
  toc: TocEntry[];
  /** The words in it that can be tapped, by their key in lib/words.ts. */
  words: string[];
  /** The Markdown, for the plain text version. */
  source: string;
};

export type WriteupMeta = Omit<Writeup, 'html' | 'toc' | 'words' | 'source'>;

/**
 * Markdown renderer with raw HTML disabled. Content is first-party, but a
 * markdown pipeline that cannot emit author-controlled HTML removes an entire
 * class of stored-XSS mistakes from the blog surface.
 */
const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) =>
    c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '"' ? '&quot;' : '&#39;',
  );

/**
 * Renders one document. The instance is per-call because the heading and code
 * renderers carry document-scoped state (the slugger, the collected table of
 * contents, the block numbering), which a shared instance could leak between
 * files.
 */
function render(content: string, slug: string): { html: string; toc: TocEntry[]; words: string[] } {
  const toc: TocEntry[] = [];
  const words = new Set<string>();
  const codeBlocks: CodeBlock[] = [];

  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    extensions: [blocks],
    // Reject script-capable URLs at build time rather than render them.
    walkTokens(token) {
      if (token.type === 'link' && token.href.startsWith('word:')) return;
      if (token.type === 'link' || token.type === 'image') assertSafeUrl(token.href, `content/writeups/${slug}.md`);
    },
  });
  marked.use({
    renderer: {
      html: () => '',
      // Wrap images in a figure + caption (alt text doubles as the caption) —
      // evidence screenshots read better captioned than bare. Intrinsic
      // dimensions are stamped on so a lazy image reserves its box up front,
      // which keeps anchored sections from sliding out from under a jump.
      image({ href, text }) {
        const safeText = escapeHtml(text ?? '');
        const caption = safeText ? `<figcaption>${safeText}</figcaption>` : '';
        const size = localImageSize(href);
        const dims = size ? ` width="${size.width}" height="${size.height}"` : '';
        const src = escapeHtml(href);
        // A plain link to the image file, so it still opens without JavaScript;
        // ProseBody upgrades it to the in-page viewer.
        return (
          `<figure><a class="zoom" href="${src}" data-zoom aria-label="Tap to enlarge${safeText ? `: ${safeText}` : ''}">` +
          `<img src="${src}" alt="${safeText}"${dims} loading="lazy" />` +
          `<span class="zoom__hint" aria-hidden="true">Tap to enlarge</span></a>${caption}</figure>`
        );
      },
      // `[SIEM](word:siem)` opens its meaning, which WordBoxes puts on the page.
      link({ href, tokens }) {
        if (!href.startsWith('word:')) return false;
        const key = href.slice(5);
        if (!WORDS[key]) throw new Error(`Writeup "${slug}": there is no word "${key}" in src/lib/words.ts.`);
        words.add(key);
        return `<button type="button" class="term" popovertarget="word-${key}">${this.parser.parseInline(tokens)}</button>`;
      },
      heading: anchoredHeadings(toc),
      // Commands and payloads here are meant to be lifted, so every block gets
      // a copy control. Most of them are pasted output rather than files
      // though, so a download is only offered where the fence names one.
      code: codeBlockActions(codeBlocks, { base: slug, download: 'named' }),
    },
  });

  const html = scrollableTables(marked.parse(content) as string);
  if (html.includes(':::')) throw new Error(`Writeup "${slug}" has a ::: block that does not open and close on its own lines.`);
  return { html, toc, words: [...words] };
}

/** What the home page needs. Without it a writeup would have no row there. */
function readRow(data: Record<string, unknown>, slug: string): Pick<Writeup, 'id' | 'topics' | 'question'> {
  const id = String(data.id ?? '');
  if (!slugPattern.test(id)) throw new Error(`Writeup "${slug}" needs an \`id\`: a short name in lowercase-kebab-case.`);
  const topics = TOPICS.filter((topic) => Array.isArray(data.topics) && data.topics.includes(topic));
  if (!topics.length || topics.length !== (data.topics as unknown[]).length) {
    throw new Error(`Writeup "${slug}" needs \`topics\`, from: ${TOPICS.join(', ')}.`);
  }
  const question = String(data.question ?? '').trim();
  if (!question || question.length > 100) throw new Error(`Writeup "${slug}" needs a \`question\` of 100 characters at most.`);
  return { id, topics, question };
}

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** ATT&CK technique or sub-technique, e.g. T1558 or T1558.003. */
const techniquePattern = /^T\d{4}(?:\.\d{3})?$/;

function readAll(): Writeup[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];

  return fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.md$/, '');
      if (!slugPattern.test(slug)) {
        throw new Error(`Invalid writeup slug "${slug}" — use lowercase-kebab-case.`);
      }

      const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8');
      const { data, content } = matter(raw);

      const techniques = (Array.isArray(data.techniques) ? data.techniques.map(String) : []).filter(
        (t) => {
          if (techniquePattern.test(t)) return true;
          // Fail the build rather than silently dropping coverage from the matrix.
          throw new Error(`Writeup "${slug}" declares malformed technique id "${t}".`);
        },
      );

      const length = withoutBlocks(content).trim().split(/\s+/).length;
      const { html, toc, words } = render(content, slug);

      return {
        slug,
        title: String(data.title ?? slug),
        seoTitle: data.seoTitle ? String(data.seoTitle) : undefined,
        date: String(data.date ?? '1970-01-01'),
        category: (data.category ?? 'Research') as Writeup['category'],
        difficulty: (data.difficulty ?? 'Medium') as Writeup['difficulty'],
        techniques,
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        excerpt: String(data.excerpt ?? ''),
        ...readRow(data, slug),
        short: Object.entries(data.short ?? {}).map(([name, text]) => ({ name, text: String(text) })),
        corrected: data.corrected ? String(data.corrected) : undefined,
        screenshots: html.split('<a class="zoom"').length - 1,
        readingMinutes: Math.max(1, Math.round(length / 220)),
        html,
        toc,
        words,
        source: content,
      };
    })
    // Newest first, and the home page shows them in this order. Same-day posts fall
    // back to slug so the order is the same in every build.
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
}

const strip = ({ html: _html, toc: _toc, words: _words, source: _source, ...meta }: Writeup): WriteupMeta => meta;

export function getAllWriteups(): WriteupMeta[] {
  return readAll().map(strip);
}

export function getWriteup(slug: string): Writeup | null {
  return readAll().find((w) => w.slug === slug) ?? null;
}

export function getAllSlugs(): string[] {
  return readAll().map((w) => w.slug);
}

export function getAllTags(): string[] {
  return [...new Set(readAll().flatMap((w) => w.tags))].sort();
}

/** The next one to read: the next older with a topic of this one, else the next older, and after the oldest the newest again. */
export function getNext(slug: string): { next: WriteupMeta; topic: Topic | null } | null {
  const all = getAllWriteups();
  const at = all.findIndex((w) => w.slug === slug);
  const others = [...all.slice(at + 1), ...all.slice(0, at)];
  const same = others.find((w) => w.topics.some((topic) => all[at].topics.includes(topic)));
  if (same) return { next: same, topic: same.topics.find((topic) => all[at].topics.includes(topic)) ?? null };
  return others[0] ? { next: others[0], topic: null } : null;
}

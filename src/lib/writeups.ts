import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { assertSafeUrl } from './safeUrl';
import { scrollableTables } from './tables';
import { anchoredHeadings, type TocEntry } from './toc';
import { codeBlockActions, type CodeBlock } from './codeblock';
import { localImageSize } from './imageSize';

// Re-exported so server components can keep importing it from here, while client
// components import the pure helper directly from '@/lib/format'.
export { formatDate } from './format';
export type { TocEntry } from './toc';

const CONTENT_DIR = path.join(process.cwd(), 'content', 'writeups');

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
  /**
   * The line the home page shows in big type, taken word for word from the text.
   * `*...*` marks the part that goes in the red block.
   */
  opening: string;
  /** A few real rows from the writeup's own evidence, for the top of the home page. */
  evidence?: { caption: string; columns: string[]; rows: string[][] };
  /** Counted from the text. */
  screenshots: number;
  readingMinutes: number;
  /** Rendered HTML. Authored locally; raw HTML in source is discarded. */
  html: string;
  /** Section headings of the rendered body, in document order. */
  toc: TocEntry[];
};

export type WriteupMeta = Omit<Writeup, 'html' | 'toc'>;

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
function render(content: string, slug: string): { html: string; toc: TocEntry[] } {
  const toc: TocEntry[] = [];
  const codeBlocks: CodeBlock[] = [];

  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    // Reject script-capable URLs at build time rather than render them.
    walkTokens(token) {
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
      heading: anchoredHeadings(toc, content),
      // Commands and payloads here are meant to be lifted, so every block gets
      // a copy control. Most of them are pasted output rather than files
      // though, so a download is only offered where the fence names one.
      code: codeBlockActions(codeBlocks, { base: slug, download: 'named' }),
    },
  });

  return { html: scrollableTables(marked.parse(content) as string), toc };
}

/** Only the words, so line breaks and markup do not matter. */
const wordsOf = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).join(' ');

/** The home page sets this line in big type, so it has to be there, be short, and be a real quote. */
function readOpening(value: unknown, content: string, slug: string): string {
  const opening = String(value ?? '').trim();
  if (!opening || opening.length > 200) {
    throw new Error(`Writeup "${slug}" needs an \`opening\`: a line or two from its text (200 characters at most) for the home page.`);
  }
  if (wordsOf(content).includes(wordsOf(opening))) return opening;
  throw new Error(`Writeup "${slug}": its \`opening\` is not in its text, word for word.`);
}

function readEvidence(value: unknown, slug: string): Writeup['evidence'] {
  if (!value) return undefined;
  const { caption, columns, rows } = value as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const evidence = { caption: String(caption ?? ''), columns: list(columns), rows: (Array.isArray(rows) ? rows : []).map(list) };
  const wide = evidence.columns.length;
  if (evidence.caption && wide && evidence.rows.length && evidence.rows.every((r) => r.length === wide)) return evidence;
  throw new Error(`Writeup "${slug}": \`evidence\` needs a caption, columns, and rows as wide as the columns.`);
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

      const words = content.trim().split(/\s+/).length;
      const { html, toc } = render(content, slug);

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
        opening: readOpening(data.opening, content, slug),
        evidence: readEvidence(data.evidence, slug),
        screenshots: html.split('<a class="zoom"').length - 1,
        readingMinutes: Math.max(1, Math.round(words / 220)),
        html,
        toc,
      };
    })
    // Newest first, and the home page shows them in this order. Same-day posts fall
    // back to slug so the order is the same in every build.
    .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
}

const strip = ({ html: _html, toc: _toc, ...meta }: Writeup): WriteupMeta => meta;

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

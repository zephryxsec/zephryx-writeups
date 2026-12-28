import { blocksAsText } from './blocks';
import { formatDate } from './format';
import { SITE } from './site';
import type { Writeup } from './writeups';

const full = (href: string) => (href.startsWith('/') ? SITE.url + href : href);

/** Markdown marks that only make sense once rendered. Fenced blocks stay exactly as they are. */
const prose = (source: string): string =>
  source
    .replace(/!\[((?:[^[\]]|\[[^[\]]*\])*)\]\(([^)]+)\)/g, (_, alt: string, src: string) => `[Picture: ${alt}]\n${full(src)}`)
    .replace(/\[([^\]]+)\]\(word:[^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, name: string, href: string) => `${name} (${full(href)})`)
    .replace(/^(#{2,3} .*?)\s*\{[^{}]+\}$/gm, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1');

/** Breaks a line at 78 characters, with the lines after the first one moved in. */
function wrap(text: string, indent: string): string {
  let line = '';
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    if (line && line.length + word.length > 77) {
      lines.push(line);
      line = indent + word;
    } else line = line ? `${line} ${word}` : word;
  }
  return [...lines, line].join('\n');
}

/** One writeup as plain text, for `curl`. */
export function plainText(w: Writeup): string {
  const body = blocksAsText(w.source.trim())
    .split(/(^```[\s\S]*?^```$)/m)
    .map((piece) => (piece.startsWith('```') ? piece : prose(piece)))
    .join('');
  const short = w.short.map(({ name, text }) => `  ${name}\n  ${wrap(text, '  ')}\n`).join('\n');
  return [
    w.title,
    `By ${SITE.parentName}, ${formatDate(w.date)}. ${w.topics.join(', ')}, ${w.difficulty.toLowerCase()}, ${w.readingMinutes} min read.`,
    `${SITE.url}/writeups/${w.slug}/`,
    '',
    ...(short ? ['In short', '', short] : []),
    body.replace(/\n{3,}/g, '\n\n'),
    '',
  ].join('\n');
}

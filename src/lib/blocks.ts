import type { TokenizerAndRendererExtension } from 'marked';

/**
 * The three blocks a writeup can hold besides Markdown. Each one opens with `:::`
 * and its name, and closes with `:::`.
 *
 *     :::call Where do you look next?      :::count limit 10       :::groups
 *     - An answer.                         First burst: 10         3 1 1
 *       What I say to it.                  Second burst: 11        2 1
 *       Why.                               The caption.            The caption.
 *     :::                                  :::                     :::
 *
 * `call` is a question before the text answers it. `count` is one row of dots for
 * each number, with a line after the limit. Without a limit a row breaks after 20. `groups` is one column for each number,
 * as many dots high. The numbers have to come from the writeup.
 */
export type Block =
  | { kind: 'call'; ask: string; options: { text: string; reply: string; why: string }[] }
  | { kind: 'count'; limit: number | null; rows: { name: string; n: number }[]; caption: string }
  | { kind: 'groups'; groups: number[][]; caption: string };

const BLOCK = /^:::(\w+)([^\n]*)\n([\s\S]*?)\n:::[ \t]*(?:\n|$)/;
const EVERY_BLOCK = new RegExp(BLOCK.source, 'gm');

const ENTITY: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITY[c]);
const bad = (why: string): never => {
  throw new Error(`A ::: block is wrong: ${why}`);
};

function parse(kind: string, head: string, body: string): Block {
  const lines = body.split('\n').map((line) => line.trimEnd());
  if (kind === 'call') {
    const options = body.split(/^- /m).slice(1).map((option) => {
      const [text, reply, why] = option.trim().split('\n').map((line) => line.trim());
      return text && reply && why ? { text, reply, why } : bad(`"${text}" needs a reply and a reason, one line each.`);
    });
    return head && options.length > 1 ? { kind, ask: head, options } : bad('a call needs a question and two answers or more.');
  }
  if (kind === 'count') {
    const rows = lines.flatMap((line) => {
      const [, name, n] = line.match(/^(.+): (\d+)$/) ?? [];
      return name ? [{ name, n: Number(n) }] : [];
    });
    const limit = head ? Number(head.match(/^limit (\d+)$/)?.[1] ?? bad(`"${head}" is not a limit.`)) : null;
    return { kind, limit, rows, caption: lines.slice(rows.length).join(' ') };
  }
  if (kind === 'groups') {
    const groups = lines.filter((line) => /^[\d ]+$/.test(line)).map((line) => line.split(' ').map(Number));
    return { kind, groups, caption: lines.slice(groups.length).join(' ') };
  }
  return bad(`there is no "${kind}".`);
}

const dots = (n: number) => '<i></i>'.repeat(n);
const figure = (inside: string, caption: string) =>
  `<figure class="fig">${inside}${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;

function html(block: Block): string {
  if (block.kind === 'call') {
    const options = block.options
      .map(
        ({ text, reply, why }, i) =>
          `<details name="call"><summary data-n="${i + 1}"><kbd aria-hidden="true">${i + 1}</kbd>${esc(text)}</summary>` +
          `<p><b>${esc(reply)}</b> ${esc(why)}</p></details>`,
      )
      .join('');
    return (
      `<section class="call" aria-label="Your call"><p>Your call</p><p class="call-ask">${esc(block.ask)}</p>` +
      `${options}<p>Pick one, or just keep reading. The answer is right below.</p></section>`
    );
  }
  if (block.kind === 'groups') {
    const columns = block.groups.map(
      (group) =>
        `<div style="flex-grow:${group.length}"><div aria-hidden="true">${group.map((n) => `<span>${dots(n)}</span>`).join('')}</div><b>${group.length}</b></div>`,
    );
    return figure(`<div class="fig-groups">${columns.join('')}</div>`, block.caption);
  }
  const { limit, rows, caption } = block;
  const most = Math.max(...rows.map((row) => row.n));
  const wide = limit === null ? Math.min(20, most) : Math.max(most, limit + 2);
  return figure(
    `<div class="fig-count" style="--wide:${wide}">${rows
      .map(({ name, n }) => {
        const marks = Array.from({ length: limit === null ? n : wide }, (_, i) => {
          const state = i >= n ? 'off' : limit !== null && i >= limit ? 'over' : '';
          return `<i${state ? ` class="${state}"` : ''}></i>`;
        });
        return `<p>${esc(name)} <b${n ? '' : ' class="none"'}>${n}</b></p><div aria-hidden="true"${n ? '' : ' class="none"'}>${marks.join('')}</div>`;
      })
      .join('')}${limit === null ? '' : `<span class="fig-limit" style="--limit:${limit}">limit ${limit}</span>`}</div>`,
    caption,
  );
}

/** The same drawings for the plain text version. Not with `*`, which means bold there. A question is left out: its answer follows anyway. */
function text(block: Block): string {
  if (block.kind === 'call') return '';
  const width = block.kind === 'count' ? Math.max(...block.rows.map((row) => row.name.length)) : 0;
  const rows =
    block.kind === 'groups'
      ? block.groups.map((group) => `    ${String(group.length).padStart(2)}  ${group.map((n) => 'o'.repeat(n)).join(' ')}`)
      : block.rows.map(({ name, n }) => {
          const row = 'o'.repeat(n);
          const cut = block.limit === null ? row : `${row.slice(0, block.limit).padEnd(block.limit)}|${row.slice(block.limit)}`;
          return `    ${name.padEnd(width)}  ${String(n).padStart(2)}  ${cut}`;
        });
  return `${rows.join('\n')}\n\n    ${block.caption}\n`;
}

export const blocksAsText = (source: string): string =>
  source.replace(EVERY_BLOCK, (_, kind: string, head: string, body: string) => text(parse(kind, head.trim(), body)));

export const withoutBlocks = (source: string): string => source.replace(EVERY_BLOCK, '');

/** For `marked`. */
export const blocks: TokenizerAndRendererExtension = {
  name: 'block',
  level: 'block',
  start: (src) => src.match(/^:::/m)?.index,
  tokenizer(src) {
    const found = BLOCK.exec(src);
    if (!found) return undefined;
    return { type: 'block', raw: found[0], block: parse(found[1], found[2].trim(), found[3]) };
  },
  renderer: (token) => html(token.block as Block),
};

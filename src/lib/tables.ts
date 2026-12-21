/**
 * Wrap each rendered table in a horizontally scrollable, keyboard-focusable
 * box. A wide table (long indicators, hashes) otherwise stretches the page past
 * the viewport and the whole document scrolls sideways on a phone. Table text
 * inside code fences is HTML-escaped, so this only ever matches real tables.
 */
export function scrollableTables(html: string): string {
  return html
    .replace(/<table>/g, '<div class="table-scroll" tabindex="0"><table>')
    .replace(/<\/table>/g, '</table></div>');
}

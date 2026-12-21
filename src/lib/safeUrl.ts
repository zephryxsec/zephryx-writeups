/**
 * Link and image targets allowed in markdown content.
 *
 * `marked` copies a link's href through untouched, so `[x](javascript:…)` would
 * render as a live `javascript:` URL — and this site's CSP keeps
 * `'unsafe-inline'` in `script-src`, which permits it. Content is first-party,
 * but raw HTML is disabled precisely to keep script injection off the board, so
 * the same standard applies to URLs. Throwing makes the build the validator.
 */
const ALLOWED_SCHEME = /^(https?|mailto):/i;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

export function assertSafeUrl(href: string, where: string): string {
  const url = href.trim();
  if (HAS_SCHEME.test(url) && !ALLOWED_SCHEME.test(url)) {
    throw new Error(`${where}: unsafe URL scheme in "${href}" — only http(s), mailto and relative links are allowed.`);
  }
  if (url.startsWith('//')) {
    throw new Error(`${where}: protocol-relative URL "${href}" is not allowed — use https:// or a site-relative path.`);
  }
  return href;
}

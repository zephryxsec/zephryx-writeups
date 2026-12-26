/**
 * Single source of truth for identity, links and metadata.
 * Nothing else in the app should hardcode a link or an email address.
 *
 * Sibling of `zephryx.in`, `zephryx-academy` and `Zephryx-Security`, and
 * deliberately a separate Worker — the four deploy independently so a bad
 * push here can't take the main site down.
 */

export const SITE = {
  /**
   * The brand follows the domain. This site also carries the detection
   * library and the ATT&CK board, not only writeups — the tagline says so,
   * because `writeups.zephryx.in` is the address people will actually type
   * and a name that disagrees with the host reads as a different property.
   */
  name: 'Zephryx Writeups',
  short: 'Writeups',
  aliases: ['Zephryx', 'Zeph'],
  role: 'SOC Analyst',
  craft: 'SOC Analyst by job, pentester by passion',
  parentName: 'Zephryx',
  parentUrl: 'https://zephryx.in',
  domain: 'writeups.zephryx.in',
  url: 'https://writeups.zephryx.in',
  tagline: 'Writeups, detection rules, and the ATT&CK board that ties them together.',
  description:
    "The research half of Zephryx, a SOC analyst whose passion outside the job is penetration testing — CTF boxes, bug bounty and real SOC investigations written up with the dead ends still in, the Sigma detection rules that came out of them, and an ATT&CK coverage board showing which attacks actually have a rule written for them yet.",
  locale: 'en_IN',
} as const;

/**
 * Profile URLs for the schema.org `sameAs` array only.
 *
 * `zephryx.in` carries the full `SOCIALS` list — labels, blurbs, icons — for
 * its contact page. This site has no contact page, so it needs the URLs and
 * nothing else; duplicating the icon paths here would be copy that drifts.
 */
export const PROFILES: readonly string[] = [
  'https://github.com/zephryxsec',
  'https://x.com/zephryxsec',
  'https://www.instagram.com/zephryx.sec',
  'https://www.linkedin.com/in/zephryx/',
  'https://medium.com/@zephryxsec',
  'https://mastodon.social/@zephryx',
  'https://tryhackme.com/p/zephryx',
];

/**
 * Navigation. `primary` items are words in the desktop bar; Home is the
 * wordmark there and Search is the icon button. `external` marks another site,
 * opened in a new tab.
 */
export const NAV = [
  { href: '/', label: 'Home', external: false, primary: false },
  { href: '/writeups/', label: 'Writeups', external: false, primary: true },
  { href: '/detections/', label: 'Detections', external: false, primary: true },
  { href: '/matrix/', label: 'ATT&CK board', external: false, primary: true },
  { href: '/search/', label: 'Search', external: false, primary: false },
  { href: SITE.parentUrl, label: 'zephryx.in', external: true, primary: true },
] as const;

/**
 * Secondary destinations: reachable from the footer, deliberately kept out of
 * the primary nav so it stays legible.
 *
 * `asset: true` marks a static file that lives outside the router — those must
 * be rendered as a plain anchor, because client-side navigation cannot serve
 * them and would 404 into the app shell.
 */
export const FOOTER_LINKS = [
  { href: '/feed.xml', label: 'RSS feed', asset: true },
] as const;

/**
 * The rest of the network, for the footer's cross-site column.
 *
 * Every sibling site links back to the others rather than pretending to be
 * the whole of Zephryx — `zephryx.in` is the hub and the other three are
 * one job each.
 */
export const NETWORK = [
  { href: 'https://zephryx.in', label: 'zephryx.in', blurb: 'Portfolio & tooling' },
  { href: 'https://academy.zephryx.in', label: 'academy.zephryx.in', blurb: 'Training' },
  { href: 'https://security.zephryx.in', label: 'security.zephryx.in', blurb: 'Pentest services' },
] as const;

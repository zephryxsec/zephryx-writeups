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

/** The links in the bar. Home is the wordmark there, and Search is an icon. */
export const NAV = [
  { href: '/writeups/', label: 'Writeups' },
  { href: '/detections/', label: 'Detections' },
  { href: '/matrix/', label: 'ATT&CK board' },
  { href: SITE.parentUrl, label: 'zephryx.in' },
] as const;

/**
 * The footer: the other sites of the network, one job each, and the feed. The feed
 * is a static file outside the router, so these are plain anchors, not `Link`.
 */
export const FOOTER = [
  { href: SITE.parentUrl, label: 'Portfolio' },
  { href: 'https://academy.zephryx.in', label: 'Academy' },
  { href: 'https://security.zephryx.in', label: 'Services' },
  { href: '/feed.xml', label: 'RSS' },
] as const;

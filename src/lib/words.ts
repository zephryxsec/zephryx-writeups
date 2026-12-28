/**
 * Words a reader can tap for their meaning. A writeup marks one with a link,
 * `[SIEM](word:siem)`, and a word that is not here fails the build. `more` is the
 * entry in the Academy glossary, for the words it has.
 */
export const WORDS: Record<string, { name: string; says: string; more?: string }> = {
  siem: {
    name: 'SIEM',
    says: 'The system that collects logs from everywhere into one place, so alerts can run on all of them.',
    more: 'https://academy.zephryx.in/glossary/#siem',
  },
  'password-spraying': {
    name: 'Password spraying',
    says: 'Trying a few common passwords from many places, so no single address gets blocked for too many attempts.',
  },
  'network-block': {
    name: 'Network block',
    says: 'A range of addresses that sit next to each other and usually belong to one company, such as a hosting provider.',
  },
  sigma: {
    name: 'Sigma',
    says: 'An open format for detection rules. You write the rule once and convert it for the SIEM you use.',
    more: 'https://academy.zephryx.in/glossary/#sigma',
  },
  'correlation-rule': {
    name: 'Correlation rule',
    says: 'A rule that looks at many events together. One failed login is normal, but 11 addresses failing on one account is not.',
  },
};

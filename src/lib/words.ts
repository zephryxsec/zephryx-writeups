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
  ioc: {
    name: 'Indicator',
    says: 'A trace that points to an attack, such as an address, a domain or a file hash. Also called an IOC.',
    more: 'https://academy.zephryx.in/glossary/#ioc-indicator-of-compromise',
  },
  'flow-records': {
    name: 'Flow records',
    says: 'A short record of each network connection: who talked to whom, on which port, when and how much. Not what was said.',
  },
  c2: {
    name: 'C2',
    says: 'Command and control: the server an attacker uses to send orders to infected computers.',
    more: 'https://academy.zephryx.in/glossary/#c2-command-and-control',
  },
  nxdomain: {
    name: 'NXDOMAIN',
    says: 'The answer DNS gives when a name does not exist.',
  },
  syn: {
    name: 'SYN',
    says: 'The first packet of a TCP connection. On its own it only shows that someone tried to connect.',
  },
  rat: {
    name: 'RAT',
    says: 'Remote access trojan: malware that lets someone else control the computer from far away. ReverseRAT is one of them.',
  },
  sinkhole: {
    name: 'Sinkhole',
    says: 'A DNS server that gives a false answer for a bad domain on purpose, so that nobody reaches it.',
  },
  'passive-dns': {
    name: 'Passive DNS',
    says: 'A history of which names pointed to which addresses. It can show what else runs on a server.',
  },
  kerberoasting: {
    name: 'Kerberoasting',
    says: 'Asking Active Directory for a ticket that is encrypted with a service account’s password, then guessing that password offline.',
    more: 'https://academy.zephryx.in/glossary/#kerberoasting',
  },
  hash: {
    name: 'Hash',
    says: 'A password turned into a fixed string that cannot be turned back. To crack it, you guess passwords until one gives the same string.',
  },
  'domain-controller': {
    name: 'Domain controller',
    says: 'The server that runs Active Directory and checks the logins of the whole domain.',
    more: 'https://academy.zephryx.in/glossary/#domain-controller-dc',
  },
  spn: {
    name: 'SPN',
    says: 'Service principal name: the label that ties a service to the account it runs as.',
    more: 'https://academy.zephryx.in/glossary/#spn-service-principal-name',
  },
  rc4: {
    name: 'RC4',
    says: 'An old kind of encryption. Guessing the password behind an RC4 ticket is much faster than with AES.',
  },
  ntlm: {
    name: 'NTLM',
    says: 'An older way to log in on Windows. It works with the hash of the password, so a stolen hash is enough.',
    more: 'https://academy.zephryx.in/glossary/#ntlm',
  },
  sysmon: {
    name: 'Sysmon',
    says: 'A free Microsoft tool that logs much more than Windows does by default, such as every program that starts.',
    more: 'https://academy.zephryx.in/glossary/#sysmon',
  },
  krbtgt: {
    name: 'krbtgt',
    says: 'The account whose key protects the Kerberos login tickets of the whole domain. With its hash, an attacker can forge them.',
  },
  enumeration: {
    name: 'Enumeration',
    says: 'Listing what a target has before you attack it: open ports, pages, usernames.',
  },
  'brute-force': {
    name: 'Brute forcing',
    says: 'Letting a tool try one name or password after another until one works.',
  },
  privesc: {
    name: 'Privesc',
    says: 'Privilege escalation: going from a normal user to one with more rights, such as root.',
    more: 'https://academy.zephryx.in/glossary/#privilege-escalation',
  },
  'robots-txt': {
    name: 'robots.txt',
    says: 'A file that asks search engines to skip some pages. Anyone can open it.',
  },
  'reverse-shell': {
    name: 'Reverse shell',
    says: 'A command line on the target that connects back to your machine, instead of you connecting to it.',
  },
  proxy: {
    name: 'Proxy',
    says: 'Here, a tool between your browser and the server. It lets you read and change everything that passes. Burp is one.',
    more: 'https://academy.zephryx.in/glossary/#burp-suite',
  },
  otp: {
    name: 'OTP',
    says: 'One-time password: a short code sent to your mail or phone that works only once.',
  },
  'rate-limit': {
    name: 'Rate limiter',
    says: 'It counts how often you try. After too many tries, the server stops answering you for a while.',
  },
  json: {
    name: 'JSON',
    says: 'A simple text format for data, made of names and values.',
  },
  'signed-token': {
    name: 'Signed token',
    says: 'A piece of text that the server makes and signs. If someone changes it, the signature no longer fits.',
  },
  'broken-access-control': {
    name: 'Broken access control',
    says: 'When an app lets someone see or do something they have no right to.',
  },
  'correlation-rule': {
    name: 'Correlation rule',
    says: 'A rule that looks at many events together. One failed login is normal, but 11 addresses failing on one account is not.',
  },
};

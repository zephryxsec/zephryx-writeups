import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { PROFILES, SITE } from '@/lib/site';
import { clampDescription } from '@/lib/metadata';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import './globals.css';
import './pages.css';
import './home.css';
import './reader.css';

/**
 * Person structured data, with this site declared as a sub-site of the parent.
 *
 * The same Person entity is published on `zephryx.in`; repeating it here with
 * identical `name`/`sameAs` is what lets a search engine resolve the two hosts
 * to one author rather than two similarly-named strangers. Built entirely from
 * first-party constants, so the inline script carries no injection risk.
 */
const personLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE.parentName,
  alternateName: SITE.aliases.filter((a) => a !== SITE.parentName),
  url: SITE.parentUrl,
  jobTitle: SITE.role,
  knowsAbout: [
    'Ethical Hacking',
    'Penetration Testing',
    'Active Directory Security',
    'Adversary Emulation',
    'Offensive Security',
    'Detection Engineering',
    'Threat Hunting',
  ],
  sameAs: PROFILES,
};

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Writeups & Sigma detections`,
    template: `%s — ${SITE.name}`,
  },
  description: clampDescription(SITE.description),
  applicationName: SITE.name,
  authors: [{ name: SITE.parentName, url: SITE.parentUrl }],
  creator: SITE.parentName,
  keywords: [
    'security writeups',
    'CTF writeups',
    'active directory attacks',
    'sigma rules',
    'detection engineering',
    'MITRE ATT&CK coverage',
    'adversary emulation',
    'purple team',
    'Zephryx',
  ],
  openGraph: {
    type: 'website',
    locale: SITE.locale,
    url: SITE.url,
    siteName: SITE.name,
    title: `${SITE.name} — ${SITE.tagline}`,
    description: clampDescription(SITE.description),
  },
  twitter: {
    card: 'summary_large_image',
    site: '@zephryxsec',
    creator: '@zephryxsec',
    title: `${SITE.name} — ${SITE.tagline}`,
    description: clampDescription(SITE.description),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: {
    canonical: SITE.url,
    types: { 'application/rss+xml': `${SITE.url}/feed.xml` },
  },
  formatDetection: { email: false, telephone: false, address: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0a0b0e' },
    { media: '(prefers-color-scheme: light)', color: '#fbfbfc' },
  ],
  width: 'device-width',
  initialScale: 1,
};

/**
 * Puts the reader's choices on <html> before the first paint, so nothing flashes.
 * Runs as the first thing in <body>: a synchronous script blocks painting until it
 * is done. The theme falls back to the visitor's device setting. Stored values are
 * checked against a list, because anything on this origin can write there.
 *
 * `data-js` lets CSS hide the controls that need JavaScript. The names match
 * lib/prefs.ts.
 */
const PREFS_SCRIPT = `
(function () {
  var root = document.documentElement;
  root.setAttribute('data-js', '');
  try {
    var get = function (name, allowed) {
      var value = localStorage.getItem('zephryx-' + name);
      return allowed.indexOf(value) < 0 ? null : value;
    };
    var theme = get('theme', ['light', 'dark']);
    if (theme === 'light' || (!theme && window.matchMedia('(prefers-color-scheme: light)').matches)) root.setAttribute('data-theme', 'light');
    [['ink', ['amber', 'green']], ['size', ['0', '2', '3']], ['keys', ['off']]].forEach(function (p) {
      var value = get(p[0], p[1]);
      if (value) root.setAttribute('data-' + p[0], value);
    });
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }}
        />

        <Nav />

        {/* tabIndex lets the skip link move focus here, not just scroll here —
            without it the next Tab lands back in the nav it was meant to skip. */}
        <main id="main" tabIndex={-1} className="pg">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  );
}

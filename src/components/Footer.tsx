import Link from 'next/link';
import { FOOTER_LINKS, NAV, NETWORK, SITE } from '@/lib/site';

const HEADING = 'mb-3 font-mono text-[15px] font-semibold text-ink';
const LINK = 'inline-block py-1 font-mono text-[14.5px] text-ink-dim transition-colors hover:text-red-blood';

/** `site-foot__in` takes the page gutter from globals.css. */
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line">
      <div className="site-foot__in py-14">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-x-8 gap-y-10">
          <div>
            <p className="font-mono text-[17px] font-bold tracking-tight text-ink">{SITE.domain}</p>
            <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-ink-dim">
              {SITE.tagline} Every attack published here gets checked against what would have caught it. That is what
              the board is for.
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className={HEADING}>Pages</h2>
            <ul>
              {NAV.filter((item) => !item.external).map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={LINK}>
                    {item.label}
                  </Link>
                </li>
              ))}
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={LINK}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="The Zephryx network">
            <h2 className={HEADING}>Network</h2>
            <ul className="space-y-3">
              {NETWORK.map((site) => (
                <li key={site.href}>
                  <a href={site.href} target="_blank" rel="noopener noreferrer external" className="group block">
                    <span className="font-mono text-[14.5px] text-ink-dim transition-colors group-hover:text-red-blood">
                      {site.label}
                    </span>
                    <span className="mt-0.5 block text-[14px] leading-snug text-ink-faint">{site.blurb}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-12 border-t border-line pt-6 text-[14px] text-ink-faint">
          © {year} {SITE.parentName}
        </p>
      </div>
    </footer>
  );
}

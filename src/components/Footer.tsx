import { FOOTER, SITE } from '@/lib/site';

export default function Footer() {
  return (
    <footer className="foot">
      <p>
        Written by {SITE.parentName}, {SITE.role}
      </p>
      <nav aria-label="Other sites">
        {FOOTER.map(({ href, label }) => (
          <a key={href} href={href}>
            {label}
          </a>
        ))}
      </nav>
    </footer>
  );
}

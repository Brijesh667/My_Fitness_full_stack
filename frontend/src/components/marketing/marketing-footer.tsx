import { Logo } from '@/components/logo';
import { IconGitHub, IconLinkedIn, IconMail } from '@/components/ui/footer-blocks-kit';
import { CONTACT_HREF, SITE } from '@/lib/site-links';

const FOOTER_LINKS = [
  { label: 'Contact Us', href: CONTACT_HREF, icon: IconMail, external: false },
  { label: 'GitHub', href: SITE.github, icon: IconGitHub, external: true },
  { label: 'LinkedIn', href: SITE.linkedin, icon: IconLinkedIn, external: true }
];

export function MarketingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      id="contact"
      className="scroll-mt-24 border-t border-white/10 bg-[#060607]"
      aria-labelledby="footer-heading"
    >
      <h2 id="footer-heading" className="sr-only">
        Contact and social links
      </h2>

      <div className="marketing-container">
        <div className="flex flex-col gap-8 py-10 sm:flex-row sm:items-center sm:justify-between">
          <Logo />

          <nav aria-label="Contact and social" className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {FOOTER_LINKS.map(({ label, href, icon: Icon, external }) => (
              <a
                key={label}
                href={href}
                {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                className="group inline-flex items-center gap-2 rounded-md text-sm font-medium text-white/55 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e11d2e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#060607]"
              >
                <Icon className="size-4 text-white/35 transition-colors group-hover:text-[#e11d2e]" />
                {label}
              </a>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/10 py-5 text-[11px] tracking-wide text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} FitZone. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

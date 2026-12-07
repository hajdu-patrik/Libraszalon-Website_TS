import { AppLink } from '@/components/ui/AppLink';
import { GitHubIcon, InstagramIcon, LinkedInIcon } from '@/components/ui/BrandIcons';
import { ContactList } from '@/components/ui/ContactList';
import { CurrentYear } from '@/components/ui/CurrentYear';
import { SmartLink } from '@/components/ui/SmartLink';
import { homeItem, navItems, privacyItem } from '@/content/nav';
import { developer, site } from '@/content/site';
import { ui } from '@/content/ui';

const DEVELOPER_LINKS = [
  { ...developer.github, Icon: GitHubIcon },
  { ...developer.linkedin, Icon: LinkedInIcon },
  { ...developer.instagram, Icon: InstagramIcon },
];

/** Brand, page links and contact details stack cleanly on phones and sit side by side
 *  from `md` / `xl` up, keeping every link target >= 44px tall. */
export function Footer() {
  return (
    <footer className="tone-dark text-meta">
      <div className="container-page pt-10 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pt-12">
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-y-6 xl:grid-cols-[minmax(0,1.1fr)_auto_minmax(0,1.4fr)]">
          <div>
            <AppLink
              href={homeItem.href}
              className="inline-flex min-h-11 items-center font-heading text-[1.75rem] transition-colors hover:text-accent active:text-accent"
            >
              {site.legalName}
            </AppLink>
            <p className="text-subtle">
              {site.owner} · {site.ownerTitle}
            </p>
            <p className="mt-3 max-w-xs font-script text-script leading-snug text-accent">{site.tagline}</p>
          </div>

          <nav aria-label={ui.footerNav}>
            <ul className="grid grid-cols-2 gap-x-6 md:gap-x-10">
              {[homeItem, ...navItems].map((item) => (
                <li key={item.href}>
                  <AppLink
                    href={item.href}
                    className="inline-flex min-h-11 min-w-11 items-center justify-start text-subtle transition-colors hover:text-accent active:text-accent"
                  >
                    {item.label}
                  </AppLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-2 xl:col-span-1">
            <h2 className="sr-only">{ui.contactHeading}</h2>
            <address className="not-italic">
              <ContactList
                items={['phone', 'email', 'address', 'hours', 'facebook']}
                size="compact"
                className="flex flex-col gap-y-0.5 leading-snug text-subtle md:flex-row md:flex-wrap md:gap-x-6"
              />
            </address>
          </div>
        </div>

        {/* Reserve space on the right for the fixed back-to-top button up to ~1300px wide. */}
        <div className="mt-6 flex flex-col gap-3 border-t border-cream-text/15 pt-4 pr-14 md:flex-row md:items-center md:justify-between md:gap-6 min-[81.5rem]:pr-0">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-subtle">
            <p>
              <CurrentYear fallback={new Date().getFullYear()} /> © {site.legalName} · {site.copyright}
            </p>
            <AppLink
              href={privacyItem.href}
              className="inline-flex min-h-11 items-center underline decoration-cream-text/30 underline-offset-4 transition-colors hover:text-accent hover:decoration-gold active:text-accent"
            >
              {privacyItem.label}
            </AppLink>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="mr-1 w-full text-subtle min-[23rem]:w-auto">{developer.heading}</span>
            {DEVELOPER_LINKS.map(({ href, label, Icon }) => (
              <SmartLink
                key={href}
                href={href}
                title={label}
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-cream-text/35 text-gold transition-colors hover:border-gold hover:bg-gold/10 active:scale-95"
              >
                <Icon className="size-5" />
                <span className="sr-only">{label}</span>
              </SmartLink>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

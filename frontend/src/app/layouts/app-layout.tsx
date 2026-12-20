import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { useMe } from '@/features/auth/api';
import { useJourneyState } from '@/features/journeys/api';
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  NavBody,
  NavItems,
  Navbar,
  type NavItem
} from '@/components/ui/resizable-navbar';
import { assetUrl, cn, initials } from '@/lib/utils';

const NAV_ITEMS: NavItem[] = [
  { name: 'Journeys', link: '/journeys' },
  { name: 'Plan', link: '/plan' },
  { name: 'Library', link: '/exercises' },
  { name: 'Progress', link: '/progress' },
  { name: 'Diet', link: '/diet' }
];

function AvatarLink() {
  const { data: user } = useMe();
  return (
    <Link
      to="/profile"
      aria-label="Open profile"
      className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/[0.05] text-sm font-semibold text-white/70 transition-colors hover:border-white/25 hover:text-white"
    >
      {user?.avatarUrl ? (
        <img src={assetUrl(user.avatarUrl) ?? undefined} alt="" className="h-full w-full object-cover" />
      ) : (
        initials(user?.name ?? 'Me')
      )}
    </Link>
  );
}

export function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: journeyState } = useJourneyState();
  const hasActiveJourney = Boolean(journeyState?.activeGuided || journeyState?.gymActive);
  const navItems = NAV_ITEMS.map((item) =>
    item.link === '/journeys' ? { ...item, dot: hasActiveJourney } : item
  );

  const activeLink = location.pathname.startsWith('/workout')
    ? '/plan'
    : NAV_ITEMS.find(
        (item) =>
          location.pathname === item.link || location.pathname.startsWith(`${item.link}/`)
      )?.link;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const goTo = (link: string) => {
    setMenuOpen(false);
    if (location.pathname === link) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(link);
  };

  return (
    <div className="plan-theme min-h-[100dvh]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-xl focus:bg-[#e11d2e] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <Navbar className="border-b border-white/10 bg-[#060607]/90 px-3 backdrop-blur-md sm:px-5 lg:px-[6.5%]">
        <NavBody>
          <Logo to="/dashboard" className="relative z-20 shrink-0" />

          <NavItems
            items={navItems}
            activeLink={activeLink}
            className="[&>a]:px-3"
            onItemClick={(event, item) => {
              event.preventDefault();
              goTo(item.link);
            }}
          />

          <div className="relative z-20 flex shrink-0 items-center gap-1">
            <ThemeToggle onDark />
            <AvatarLink />
          </div>
        </NavBody>

        <MobileNav>
          <MobileNavHeader>
            <Logo to="/dashboard" className="relative z-20 shrink-0" />
            <div className="relative z-20 flex items-center gap-1">
              <ThemeToggle onDark />
              <AvatarLink />
              <MobileNavToggle isOpen={menuOpen} onClick={() => setMenuOpen((open) => !open)} />
            </div>
          </MobileNavHeader>

          <MobileNavMenu
            isOpen={menuOpen}
            onClose={() => setMenuOpen(false)}
            className="max-h-[calc(100dvh-5rem)] overflow-y-auto"
          >
            <nav aria-label="Mobile primary" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active = activeLink === item.link;
                return (
                  <button
                    key={item.link}
                    type="button"
                    onClick={() => goTo(item.link)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-xl px-3 py-3 text-left text-[15px] font-medium transition-colors',
                      active
                        ? 'bg-white/[0.06] text-white'
                        : 'text-white/65 hover:bg-white/[0.05] hover:text-white'
                    )}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.name}
                      {item.dot ? (
                        <span className="size-1.5 rounded-full bg-[#e11d2e]" aria-hidden="true" />
                      ) : null}
                    </span>
                    {active ? (
                      <span className="size-1.5 rounded-full bg-[#e11d2e]" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="mt-2 border-t border-white/10 pt-3">
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex h-11 items-center justify-center rounded-full border border-white/15 text-sm font-medium text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                Profile
              </Link>
            </div>
          </MobileNavMenu>
        </MobileNav>
      </Navbar>

      <main
        id="main-content"
        tabIndex={-1}
        key={location.pathname}
        className="min-w-0 animate-fade-up pb-10 pt-[4.75rem]"
      >
        <Outlet />
      </main>
    </div>
  );
}

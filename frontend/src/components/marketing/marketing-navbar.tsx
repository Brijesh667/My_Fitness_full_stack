import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Logo } from '@/components/logo';
import { useMe } from '@/features/auth/api';
import {
  MobileNav,
  MobileNavHeader,
  MobileNavMenu,
  MobileNavToggle,
  NavBody,
  Navbar,
  NavbarButton,
  NavItems,
  type NavItem
} from '@/components/ui/resizable-navbar';
import { cn } from '@/lib/utils';

const NAV_ITEMS: NavItem[] = [
  { name: 'Home', link: '#home' },
  { name: 'About Us', link: '/about' },
  { name: 'Contact Us', link: '#contact' }
];

export function MarketingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: user } = useMe();
  const isAbout = pathname === '/about';
  const primaryTarget = user ? '/dashboard' : '/signup';
  const activeLink = isAbout ? '/about' : '#home';

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const goTo = (link: string) => {
    setMenuOpen(false);

    if (link === '#home') {
      if (isAbout) {
        navigate('/');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (link === '#contact') {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (link === '/about') {
      if (pathname !== '/about') {
        navigate('/about');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <Navbar className="px-3 sm:px-5 lg:px-[6.5%]">
      <NavBody>
        <Logo className="relative z-20 shrink-0" />

        <NavItems
          items={NAV_ITEMS}
          activeLink={activeLink}
          onItemClick={(event, item) => {
            event.preventDefault();
            goTo(item.link);
          }}
        />

        <div className="relative z-20 flex shrink-0 items-center gap-1">
          {user ? null : (
            <Link
              to="/login"
              className="rounded-full px-3 py-2 text-sm font-medium text-white/60 transition-colors hover:text-white"
            >
              Log in
            </Link>
          )}
          <NavbarButton
            as="button"
            type="button"
            onClick={() => navigate(primaryTarget)}
            className="group"
          >
            {user ? 'Dashboard' : 'Start Now'}
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </NavbarButton>
        </div>
      </NavBody>

      <MobileNav>
        <MobileNavHeader>
          <Logo className="relative z-20 shrink-0" />
          <MobileNavToggle isOpen={menuOpen} onClick={() => setMenuOpen((open) => !open)} />
        </MobileNavHeader>

        <MobileNavMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)}>
          <nav aria-label="Mobile primary" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activeLink === item.link;
              return (
                <button
                  key={item.link}
                  type="button"
                  onClick={() => goTo(item.link)}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center justify-between rounded-xl px-3 py-3 text-left text-[15px] font-medium transition-colors',
                    active ? 'bg-white/[0.06] text-white' : 'text-white/65 hover:bg-white/[0.05] hover:text-white'
                  )}
                >
                  {item.name}
                  {active ? <span className="size-1.5 rounded-full bg-[#e11d2e]" aria-hidden="true" /> : null}
                </button>
              );
            })}
          </nav>

          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
            {user ? null : (
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-11 items-center justify-center rounded-full border border-white/15 text-sm font-medium text-white/80 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                Log in
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate(primaryTarget);
              }}
              className={cn(
                'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#e11d2e] text-sm font-semibold text-white transition-colors hover:bg-[#f12a3d]',
                !user && 'col-start-2'
              )}
            >
              {user ? 'Dashboard' : 'Start Now'}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </MobileNavMenu>
      </MobileNav>
    </Navbar>
  );
}

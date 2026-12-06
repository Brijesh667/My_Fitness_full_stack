import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, Dumbbell, Flame, Scale, Sparkles, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { useMe } from '@/features/auth/api';
import { JOURNEY_DESCRIPTIONS, JOURNEY_LABELS } from '@/lib/dates';
import { CtaSection } from './CtaSection';
import { FeatureSection } from './FeatureSection';
import { HowItWorksSection } from './HowItWorksSection';
import { usePageTitle } from '@/hooks/use-page-title';
import { cn } from '@/lib/utils';

const BRAND_RED = '#e11d2e';

const HIGHLIGHTS = [
  { icon: Dumbbell, label: 'Workout\nTracking' },
  { icon: CalendarDays, label: 'Guided\nJourneys' },
  { icon: Sparkles, label: 'AI Diet\nPlans' }
];

const JOURNEY_CARDS = [
  { type: 'weight_loss', icon: Flame },
  { type: 'weight_gain', icon: TrendingUp },
  { type: 'gym', icon: Dumbbell },
  { type: 'maintain_fitness', icon: Scale }
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { data: user } = useMe();
  usePageTitle('FitZone — Stronger Than Yesterday');
  const primaryTarget = user ? '/dashboard' : '/signup';
  const primaryLabel = user ? 'Go to Dashboard' : 'Start Now';

  return (
    <div className="marketing-theme min-h-[100dvh] bg-[#060607] font-sans text-[#f7f2e8]">
      <MarketingNavbar />

      <main id="home">
        <section className="relative isolate min-h-[100dvh] overflow-hidden bg-[#060607]">
          <picture className="absolute inset-0 -z-20">
            <source srcSet="/landing.webp" type="image/webp" />
            <img
              src="/landing.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[68%_center] sm:object-center"
              draggable={false}
            />
          </picture>

          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(5,5,7,0.94)_0%,rgba(5,5,7,0.82)_26%,rgba(5,5,7,0.46)_52%,rgba(5,5,7,0.1)_76%,rgba(5,5,7,0.22)_100%)]"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(5,5,7,0.78)_0%,rgba(5,5,7,0.12)_34%,rgba(5,5,7,0.22)_64%,rgba(5,5,7,0.9)_100%)]"
            aria-hidden="true"
          />

          <div className="marketing-container relative z-10 flex min-h-[100dvh] flex-col justify-center pb-12 pt-32 sm:pb-16 sm:pt-36">
            <div className="w-full max-w-[42rem] animate-fade-up">
              <h1 className="font-display text-[clamp(3.25rem,8.2vw,7.25rem)] font-extrabold leading-[0.87] tracking-[-0.015em]">
                <span className="block text-[1.14em] leading-[0.84] text-[#f7f2e8]">Stronger</span>
                <span className="mt-1 block italic text-[#e11d2e] sm:mt-1.5">Than Yesterday</span>
              </h1>

              <svg
                className="-mt-1 block h-4 w-[78%] max-w-[34rem] overflow-visible sm:-mt-2 sm:h-5"
                viewBox="0 0 640 26"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M3 19C164 8 395 5 637 11c-181 1-401 6-628 15 132-3 287-8 447-13"
                  fill={BRAND_RED}
                />
              </svg>

              <p className="mt-6 max-w-[36rem] text-[1.05rem] leading-relaxed text-white/80 sm:mt-7 sm:text-xl">
                Track your workouts, build your own fitness plans, and get{' '}
                <span className="whitespace-nowrap">AI-powered</span> diet plans tailored to your goals.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4 sm:mt-9">
                <button
                  type="button"
                  onClick={() => navigate(primaryTarget)}
                  className="group inline-flex h-14 items-center gap-4 rounded-full bg-[#e11d2e] pl-8 pr-2.5 text-base font-semibold tracking-wide text-white shadow-[0_20px_50px_-15px_rgba(225,29,46,0.85)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#f12a3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070708] active:translate-y-0"
                >
                  {primaryLabel}
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-1">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <ul className="mt-9 flex items-stretch sm:mt-14" aria-label="What FitZone gives you">
                {HIGHLIGHTS.map(({ icon: Icon, label }, index) => (
                  <li
                    key={label}
                    className={cn(
                      'flex flex-col items-center px-4 text-center sm:px-6',
                      index > 0 && 'border-l border-white/20',
                      index === 0 && 'pl-0'
                    )}
                  >
                    <Icon className="h-7 w-7 text-white/80 sm:h-8 sm:w-8" strokeWidth={1.6} aria-hidden="true" />
                    <span className="mt-2 whitespace-pre-line text-[11px] font-medium leading-[1.3] tracking-wide text-white/70 sm:text-[13px]">
                      {label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="journeys" className="border-t border-white/10 bg-[#060607] py-20 sm:py-28">
          <div className="marketing-container">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">Choose your journey</p>
              <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4rem)] font-extrabold leading-[0.94] text-[#f7f2e8]">
                One goal. <span className="italic text-[#e11d2e]">One plan.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/50 sm:text-base">
                Aapka target choose karo — calorie target, meal split, diet plan aur workout plan guideline data se
                generate honge.
              </p>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {JOURNEY_CARDS.map(({ type, icon: Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => navigate(user ? '/journey' : '/signup')}
                  className="group text-left"
                >
                  <Card className="flex h-full flex-col p-5 transition-colors group-hover:border-[#e11d2e]/40 group-hover:bg-[#121214]">
                    <span className="grid size-10 place-items-center rounded-xl bg-[#e11d2e]/10 text-[#e11d2e]">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 font-display text-xl font-bold text-[#f7f2e8]">{JOURNEY_LABELS[type]}</h3>
                    <p className="mt-1 flex-1 text-xs leading-relaxed text-white/45">{JOURNEY_DESCRIPTIONS[type]}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e11d2e]">
                      Start <ArrowRight className="size-3.5" />
                    </span>
                  </Card>
                </button>
              ))}
            </div>
          </div>
        </section>

        <FeatureSection />
        <HowItWorksSection />
        <CtaSection />
      </main>

      <MarketingFooter />
    </div>
  );
}

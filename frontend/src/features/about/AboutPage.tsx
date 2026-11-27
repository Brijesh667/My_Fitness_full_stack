import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MarketingFooter } from '@/components/marketing/marketing-footer';
import { MarketingNavbar } from '@/components/marketing/marketing-navbar';
import { AboutBento } from '@/components/ui/about-bento';
import { HoverEffect, type HoverEffectItem } from '@/components/ui/card-hover-effect';
import { CtaSection } from '@/features/landing/CtaSection';
import { usePageTitle } from '@/hooks/use-page-title';

const FACTS = [
  { label: 'Focus', value: 'Consistency' },
  { label: 'Built for', value: 'Lifters who plan' },
  { label: 'Format', value: 'Phone first' },
  { label: 'Diet', value: 'AI assisted' }
];

const PRINCIPLES = [
  {
    number: '01',
    title: 'Keep the loop tight',
    text: 'Plan, train, review. Every screen has a job, and none of them get in the way of the session.'
  },
  {
    number: '02',
    title: 'Show the work',
    text: 'Every logged set is evidence. Progress comes from the data you leave behind, not a motivational quote.'
  },
  {
    number: '03',
    title: 'Build for real weeks',
    text: 'Missed a day? Change the plan. The app bends around life instead of pretending it will not happen.'
  }
];

const APP_FEATURES: HoverEffectItem[] = [
  {
    title: 'Plan the week',
    description:
      'Choose muscles for each day and build a weekly split that fits your schedule, not a template.'
  },
  {
    title: 'Log the work',
    description:
      'Track weight and reps set by set, keep an honest timer, and always know where you left off.'
  },
  {
    title: 'Read the pattern',
    description:
      'See consistency, streaks, muscle completion and the weekday habits that quietly shape your results.'
  },
  {
    title: 'Eat with intent',
    description:
      'Use AI-assisted diet plans and targets that stay aligned with the training you are actually doing.'
  }
];

export default function AboutPage() {
  usePageTitle('About FitZone');

  return (
    <div className="marketing-theme min-h-[100dvh] bg-[#060607] font-sans text-[#f7f2e8]">
      <MarketingNavbar />

      <main>
        <section className="relative isolate overflow-hidden pb-16 pt-32 sm:pb-24 sm:pt-40">
          <div
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(70%_70%_at_75%_-10%,rgba(225,29,46,0.16),transparent_68%)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 -z-10 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent_78%)]"
            aria-hidden="true"
          />

          <div className="marketing-container">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
              About FitZone
            </p>
            <h1 className="mt-5 max-w-5xl font-display text-[clamp(3.3rem,8vw,7rem)] font-extrabold leading-[0.88] tracking-[-0.015em]">
              A training log built around{' '}
              <span className="italic text-[#e11d2e]">the work.</span>
            </h1>

            <div className="mt-10 grid gap-10 lg:grid-cols-[1.08fr_0.62fr] lg:gap-20">
              <div className="max-w-2xl space-y-5 text-base leading-relaxed text-white/65 sm:text-lg">
                <p>
                  FitZone is a fitness tracking app for people who want a plan they can
                  actually follow. Build a weekly split by muscle, log every set on the gym
                  floor, and keep your diet pointed at the same goal.
                </p>
                <p>
                  It is intentionally not a social network, a step counter or a wall of
                  badges. It is the small, useful loop between deciding what to train and
                  knowing that you did it.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <Link
                    to="/signup"
                    className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-[#e11d2e] px-6 text-sm font-semibold text-white shadow-[0_16px_36px_-16px_rgba(225,29,46,0.9)] transition-colors hover:bg-[#f12a3d]"
                  >
                    Start your first week
                    <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                  <a
                    href="#app"
                    className="inline-flex h-12 items-center rounded-full border border-white/15 px-5 text-sm font-medium text-white/65 transition-colors hover:border-white/30 hover:text-white"
                  >
                    See what&apos;s inside
                  </a>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-px self-start overflow-hidden rounded-2xl border border-white/10 bg-white/10">
                {FACTS.map((fact) => (
                  <div key={fact.label} className="bg-[#08080a] p-5 sm:p-6">
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                      {fact.label}
                    </dt>
                    <dd className="mt-2 font-display text-2xl font-bold leading-tight text-[#f7f2e8]">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <div className="border-y border-white/10 bg-[#08080a]">
          <AboutBento />
        </div>

        <section className="marketing-container py-20 sm:py-28">
          <div className="grid gap-12 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
            <div className="self-start lg:sticky lg:top-28">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
                Why we built it
              </p>
              <h2 className="mt-4 font-display text-[clamp(2.6rem,5vw,4.5rem)] font-extrabold leading-[0.95] tracking-[-0.01em] text-[#f7f2e8]">
                The plan was never the hard part.
                <br />
                <span className="italic text-[#e11d2e]">Following it was.</span>
              </h2>
            </div>

            <div>
              <div className="max-w-2xl space-y-5 text-sm leading-relaxed text-white/55 sm:text-base">
                <p>
                  FitZone started as a personal training log. Spreadsheets were brittle,
                  most fitness apps buried the workout behind dashboards and streaks, and
                  diet plans lived somewhere else entirely.
                </p>
                <p>
                  So the goal became simple: build one quiet place that handles the whole
                  week. A plan you can change, a session you can log in seconds, progress
                  you can read at a glance, and diet guidance that knows what you are
                  training for.
                </p>
                <p>
                  FitZone is the result — a full-stack application built for the gym floor,
                  with the API, timer, plans and diet assistant working together.
                </p>
              </div>

              <div className="mt-10 grid gap-5 sm:grid-cols-3">
                {PRINCIPLES.map((principle) => (
                  <div key={principle.number} className="border-t border-white/10 pt-4">
                    <span className="font-display text-sm font-bold tracking-[0.16em] text-[#e11d2e]">
                      {principle.number}
                    </span>
                    <h3 className="mt-2 text-sm font-semibold text-[#f7f2e8]">
                      {principle.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/45">
                      {principle.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="app" className="scroll-mt-24 border-t border-white/10 bg-[#08080a] py-20 sm:py-28">
          <div className="marketing-container">
            <div className="grid gap-6 lg:grid-cols-[1fr_0.62fr] lg:items-end lg:gap-16">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
                  The application
                </p>
                <h2 className="mt-4 max-w-3xl font-display text-[clamp(2.6rem,5.2vw,4.75rem)] font-extrabold leading-[0.95] tracking-[-0.01em] text-[#f7f2e8]">
                  Four tools.{' '}
                  <span className="italic text-[#e11d2e]">One training loop.</span>
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-white/50 sm:text-base">
                Everything in FitZone is connected. Your plan feeds the session, the session
                feeds your progress, and your diet targets follow the work.
              </p>
            </div>

            <HoverEffect items={APP_FEATURES} className="mt-12 lg:grid-cols-2" />
          </div>
        </section>

        <CtaSection />
      </main>

      <MarketingFooter />
    </div>
  );
}

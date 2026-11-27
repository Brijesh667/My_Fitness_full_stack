import { HoverEffect, type HoverEffectItem } from '@/components/ui/card-hover-effect';

const FEATURES: HoverEffectItem[] = [
  {
    title: 'Weekly Workout Plan',
    description:
      'Create a 7-day, muscle-wise training plan and customize exercises for each day.'
  },
  {
    title: 'Workout Tracking',
    description:
      'Log every set, track weight and reps, and follow your routine with a built-in timer.'
  },
  {
    title: 'Progress Insights',
    description:
      'See your consistency, workout streaks and training history in one place.'
  },
  {
    title: 'Diet Planning',
    description:
      'Build a 7-day diet plan, track your daily meals and monitor your nutrition.'
  },
  {
    title: 'AI Diet Assistant',
    description:
      'Get personalized diet plans and meal suggestions based on your goals and preferences.'
  },
  {
    title: 'Your Fitness Hub',
    description:
      'Manage your plan, progress, diet and profile — all in one place.'
  }
];

export function FeatureSection() {
  return (
    <section
      id="features"
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-white/10 bg-[#060607] py-20 sm:py-28"
    >
      <picture className="pointer-events-none absolute inset-0 -z-20" aria-hidden="true">
        <source srcSet="/landing1.webp" type="image/webp" />
        <img
          src="/landing1.png"
          alt=""
          className="h-full w-full object-cover object-left-bottom"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </picture>
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,6,7,0.82)_0%,rgba(6,6,7,0.58)_32%,rgba(6,6,7,0.24)_60%,rgba(6,6,7,0.52)_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,6,7,0.78)_0%,rgba(6,6,7,0.12)_28%,rgba(6,6,7,0.14)_68%,rgba(6,6,7,0.78)_100%)]"
        aria-hidden="true"
      />

      <div className="marketing-container relative z-10 grid gap-12 lg:grid-cols-[0.88fr_1.8fr] lg:gap-10 xl:gap-16">
        <div className="self-start">
          <span className="inline-flex items-center rounded-full border border-[#e11d2e]/40 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            Key Features
          </span>
          <h2 className="mt-6 font-display text-[clamp(2.25rem,3.7vw,3.25rem)] font-extrabold leading-[0.94] tracking-[-0.01em] text-[#f7f2e8]">
            Everything you need
            <br />
            <span className="italic text-[#e11d2e]">between sets.</span>
          </h2>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/50 sm:text-base">
            A complete fitness companion to plan, track and stay consistent with your
            training and nutrition.
          </p>
          <span className="mt-8 block h-[3px] w-16 rounded-full bg-[#e11d2e]" aria-hidden="true" />
        </div>

        <HoverEffect items={FEATURES} className="lg:grid-cols-2 xl:grid-cols-3" />
      </div>
    </section>
  );
}

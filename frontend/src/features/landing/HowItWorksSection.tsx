import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = [
  {
    step: '01',
    title: 'Set up your profile',
    content:
      'Add your goal, body stats and training preferences. This is the context every plan and diet target starts from.'
  },
  {
    step: '02',
    title: 'Build your week',
    content:
      'Pick the muscles for each training day, then add exercises from the library or create your own.'
  },
  {
    step: '03',
    title: 'Train and log every set',
    content:
      'Open the session, start the timer, and log weight and reps as you go. The plan keeps your place.'
  },
  {
    step: '04',
    title: 'Review and adjust',
    content:
      'See streaks, consistency and the muscles you have been skipping. Then adjust next week and keep the loop moving.'
  }
];

const ARC_POSITIONS = [
  'left-0 top-[30px]',
  'left-[37%] top-[173px]',
  'left-[37%] top-[317px]',
  'left-0 top-[460px]'
];

const ARC_PATH = 'M 0 54 Q 44.7 160 44.7 269 Q 44.7 378 0 484';

function StepCircle({ number }: { number: string }) {
  return (
    <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-full border border-white/60 bg-[#f7f2e8] font-display text-sm font-bold tracking-wide text-[#08080a] shadow-[0_0_0_6px_rgba(247,242,232,0.04),0_0_32px_rgba(247,242,232,0.12)]">
      {number}
    </span>
  );
}

function StepCopy({
  title,
  content,
  wide = false
}: {
  title: string;
  content: string;
  wide?: boolean;
}) {
  return (
    <div className="pt-0.5">
      <h3 className="font-display text-2xl font-bold leading-tight tracking-[-0.01em] text-[#f7f2e8] sm:text-[1.75rem]">
        {title}
      </h3>
      <p
        className={cn(
          'mt-1.5 text-sm leading-relaxed text-white/45',
          wide ? 'max-w-none' : 'max-w-[26rem]'
        )}
      >
        {content}
      </p>
    </div>
  );
}

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative scroll-mt-24 overflow-hidden border-t border-white/10 bg-[#060607] py-20 sm:py-28"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_65%_at_78%_46%,rgba(225,29,46,0.07),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="marketing-container relative z-10 mx-auto grid w-full max-w-2xl gap-14 xl:max-w-none xl:grid-cols-[0.72fr_1.48fr] xl:gap-16">
        <div className="self-start">
          <span className="inline-flex items-center rounded-full border border-[#e11d2e]/40 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            How It Works
          </span>
          <h2 className="mt-6 font-display text-[clamp(2.7rem,5vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.01em] text-[#f7f2e8]">
            One loop.
            <br />
            <span className="italic text-[#e11d2e]">Four moves.</span>
          </h2>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/50 sm:text-base">
            FitZone follows the way a real training week works. You set the plan once, then
            spend your energy on the session in front of you.
          </p>
          <Link
            to="/signup"
            className="group mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-[#e11d2e] px-6 text-sm font-semibold text-white shadow-[0_16px_36px_-16px_rgba(225,29,46,0.9)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#f12a3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060607] active:translate-y-0"
          >
            Start Now
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="relative hidden h-[540px] w-full xl:block">
          <svg
            className="pointer-events-none absolute left-6 right-6 top-0 h-[540px]"
            viewBox="0 0 100 540"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="how-it-works-arc" x1="0" y1="54" x2="0" y2="484" gradientUnits="userSpaceOnUse">
                <stop stopColor="rgba(247,242,232,0.05)" />
                <stop offset="0.5" stopColor="rgba(247,242,232,0.3)" />
                <stop offset="1" stopColor="rgba(247,242,232,0.05)" />
              </linearGradient>
            </defs>
            <path
              d={ARC_PATH}
              stroke="url(#how-it-works-arc)"
              strokeWidth="1.5"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {STEPS.map((item, index) => (
            <div
              key={item.step}
              className={cn('absolute flex w-[480px] items-start gap-4', ARC_POSITIONS[index])}
            >
              <StepCircle number={item.step} />
              <StepCopy title={item.title} content={item.content} />
            </div>
          ))}
        </div>

        <ol className="relative xl:hidden">
          <span
            className="absolute bottom-6 left-6 top-6 w-px bg-gradient-to-b from-white/5 via-white/20 to-white/5"
            aria-hidden="true"
          />
          {STEPS.map((item) => (
            <li key={item.step} className="relative flex gap-5 pb-10 last:pb-0">
              <StepCircle number={item.step} />
              <StepCopy title={item.title} content={item.content} wide />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

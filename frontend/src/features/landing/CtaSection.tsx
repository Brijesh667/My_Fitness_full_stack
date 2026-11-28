import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useMe } from '@/features/auth/api';

export function CtaSection() {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const primaryTarget = user ? '/dashboard' : '/signup';

  return (
    <section className="relative isolate overflow-hidden border-t border-white/10">
      <img
        src="/landing.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-[62%_center] opacity-25"
        loading="lazy"
        draggable={false}
      />
      <div
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#060607_0%,rgba(6,6,7,0.72)_35%,rgba(6,6,7,0.92)_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_70%_at_50%_45%,rgba(225,29,46,0.18),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="marketing-container relative py-24 text-center sm:py-32">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
          Start today
        </p>
        <h2 className="mx-auto mt-4 max-w-4xl font-display text-[clamp(2.8rem,6vw,5.5rem)] font-extrabold leading-[0.94] tracking-[-0.01em] text-[#f7f2e8]">
          Your next session starts with{' '}
          <span className="italic text-[#e11d2e]">a plan.</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/55">
          Build the week, show up for the session, and let the app keep the score. Your
          workouts, progress and diet finally live in one place.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate(primaryTarget)}
            className="group inline-flex h-14 items-center gap-4 rounded-full bg-[#e11d2e] pl-8 pr-2.5 text-base font-semibold tracking-wide text-white shadow-[0_20px_50px_-15px_rgba(225,29,46,0.85)] transition-[transform,background-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#f12a3d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060607] active:translate-y-0"
          >
            {user ? 'Go to Dashboard' : 'Start Now'}
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-1">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
          <Link
            to="/about"
            className="inline-flex h-14 items-center rounded-full border border-white/15 px-6 text-sm font-medium text-white/70 transition-colors hover:border-white/30 hover:bg-white/[0.04] hover:text-white"
          >
            Why FitZone
          </Link>
        </div>

        <p className="mt-6 text-xs text-white/35">
          Start with your first week — no spreadsheet required.
        </p>
      </div>
    </section>
  );
}

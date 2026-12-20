import { useNavigate } from 'react-router-dom';
import { useMe } from '@/features/auth/api';
import { useJourneyState } from '@/features/journeys/api';
import { JOURNEY_META, JOURNEY_ORDER } from '@/features/journeys/config';
import { JourneyCard } from '@/features/journeys/components/journey-card';
import type { JourneyType } from '@/features/journeys/types';

export function JourneySection() {
  const navigate = useNavigate();
  const { data: user } = useMe();
  const { data: state } = useJourneyState();
  const primaryActive: JourneyType | null =
    state?.activeGuided ?? (state?.gymActive ? 'gym' : null);

  const handleSelect = (type: JourneyType) => {
    if (!user) {
      navigate('/signup?next=/journeys');
      return;
    }
    const isActive =
      type === primaryActive || (type === 'gym' && state?.gymActive && primaryActive === 'gym');
    if (isActive) {
      navigate(JOURNEY_META[type].dashboardPath);
      return;
    }
    navigate(JOURNEY_META[type].onboardingPath);
  };

  return (
    <section
      id="journeys"
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-white/10 bg-[#060607] py-20 sm:py-28"
    >
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(55%_60%_at_80%_0%,rgba(225,29,46,0.09),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="marketing-container relative z-10">
        <div className="max-w-2xl">
          <span className="inline-flex items-center rounded-full border border-[#e11d2e]/40 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            JOURNEYS
          </span>
          <h2 className="mt-6 font-display text-[clamp(2.4rem,4.6vw,3.75rem)] font-extrabold leading-[0.92] tracking-[-0.01em] text-[#f7f2e8]">
            Choose your <span className="italic text-[#e11d2e]">journey.</span>
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/50 sm:text-base">
            4 goals. Ek plan. Aap decide karo — hum guide karenge.
          </p>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {JOURNEY_ORDER.map((type) => {
            const record = state?.records[type];
            const active =
              type === primaryActive || (type === 'gym' && state?.gymActive && primaryActive === 'gym');
            return (
              <JourneyCard
                key={type}
                type={type}
                active={active}
                activeStatus={record?.status ?? 'in_progress'}
                onSelect={() => handleSelect(type)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

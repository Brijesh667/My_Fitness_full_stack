import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Dumbbell, Flame, Scale, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useJourneyCurrent } from './api';
import { JOURNEY_DESCRIPTIONS, JOURNEY_LABELS } from '@/lib/dates';
import type { JourneyType } from '@/lib/types';

const JOURNEYS: { type: JourneyType; icon: typeof Flame }[] = [
  { type: 'weight_loss', icon: Flame },
  { type: 'weight_gain', icon: TrendingUp },
  { type: 'gym', icon: Dumbbell },
  { type: 'maintain_fitness', icon: Scale }
];

export default function JourneySelectionPage() {
  const navigate = useNavigate();
  const { data: journey, isLoading } = useJourneyCurrent();

  useEffect(() => {
    if (journey?.status === 'active') navigate('/dashboard', { replace: true });
  }, [journey, navigate]);

  if (isLoading) {
    return <div className="container-page py-10 text-sm text-white/40">Loading journeys…</div>;
  }

  return (
    <div className="container-page py-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">Your journey</p>
        <h1 className="mt-2 font-display text-[clamp(2.5rem,6vw,4rem)] font-extrabold leading-[0.92] text-[#f7f2e8]">
          Aaj kya target hai?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/45">
          Ek journey choose karo. Minimum questions ke baad aapka calorie target, diet plan aur workout plan
          guideline data se generate hoga.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {JOURNEYS.map(({ type, icon: Icon }) => (
            <button
              key={type}
              type="button"
              onClick={() => navigate(`/journey/start?type=${type}`)}
              className="group text-left"
            >
              <Card className="flex h-full flex-col p-5 transition-colors group-hover:border-[#e11d2e]/40 group-hover:bg-[#121214] sm:p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-[#e11d2e]/10 text-[#e11d2e]">
                  <Icon className="size-5" />
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold text-[#f7f2e8]">{JOURNEY_LABELS[type]}</h2>
                <p className="mt-1 flex-1 text-sm leading-relaxed text-white/45">{JOURNEY_DESCRIPTIONS[type]}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#e11d2e]">
                  Start journey <ArrowRight className="size-3.5" />
                </span>
              </Card>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

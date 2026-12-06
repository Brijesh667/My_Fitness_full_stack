import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useJourneyCurrent } from './api';
import { useProfileCompletion } from '@/features/auth/api';
import { JOURNEY_LABELS } from '@/lib/dates';

export default function JourneyReviewPage() {
  const navigate = useNavigate();
  const { data: journey, isLoading } = useJourneyCurrent();
  const { data: completion } = useProfileCompletion();

  useEffect(() => {
    if (!isLoading && !journey) navigate('/journey', { replace: true });
  }, [isLoading, journey, navigate]);

  if (isLoading || !journey) {
    return <div className="container-page py-10 text-sm text-white/40">Loading your answers…</div>;
  }

  const inputs = Object.entries(journey.inputs ?? {}).filter(([key]) => key !== 'type');

  return (
    <div className="container-page py-5 sm:py-8">
      <div className="mx-auto max-w-2xl">
        <button
          type="button"
          onClick={() => navigate('/journey/start?type=' + journey.type)}
          className="inline-flex items-center gap-1.5 text-sm text-white/45 hover:text-white"
        >
          <ArrowLeft className="size-4" /> Edit answers
        </button>

        <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e11d2e]">Review</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
          {JOURNEY_LABELS[journey.type]}
        </h1>
        <p className="mt-2 text-sm text-white/45">
          Sab sahi lage to plan generate karo. Targets guideline data se aayenge aur citations ke saath dikhenge.
        </p>

        <Card className="mt-5 p-5">
          <h2 className="font-display text-xl font-bold text-[#f7f2e8]">Your answers</h2>
          <dl className="mt-3 divide-y divide-white/10">
            {inputs.map(([key, value]) => (
              <div key={key} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                <dt className="capitalize text-white/40">{key.replace(/([A-Z])/g, ' $1')}</dt>
                <dd className="text-right font-medium text-[#f7f2e8]">
                  {Array.isArray(value) ? value.join(', ') : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        {completion?.missing?.length ? (
          <Card className="mt-3 border-[#e11d2e]/25 bg-[#e11d2e]/5 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-[#f7f2e8]">
              <Info className="size-4 text-[#e11d2e]" /> Plan better banane ke liye
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/45">
              {completion.missing[0].label} missing hai — {completion.missing[0].why.toLowerCase()}.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 rounded-full"
              onClick={() => navigate('/profile')}
            >
              Add details
            </Button>
          </Card>
        ) : null}

        {journey.warnings?.length ? (
          <Card className="mt-3 border-warning/30 bg-warning/10 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-warning">
              <ShieldAlert className="size-4" /> Warnings
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-white/55">
              {journey.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          </Card>
        ) : null}

        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-white/40">
          {journey.disclaimers?.[0] ??
            'Informational only; this is not medical advice. Consult a qualified professional before changing diet or training.'}
        </p>

        <Button
          type="button"
          className="mt-5 h-12 w-full rounded-full text-sm font-semibold"
          onClick={() => navigate('/journey/generating')}
        >
          Generate my plan <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { AlertTriangle, ShieldAlert, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { GradientButton } from '@/components/ui/gradient-button';
import { cn } from '@/lib/utils';
import type { TriageResult } from '../types';

type InfoKind = 'clinician' | 'why' | 'emergency' | null;

function SafetyInfoSheet({
  kind,
  onClose
}: {
  kind: InfoKind;
  onClose: () => void;
}) {
  const content = (() => {
    if (kind === 'clinician') {
      return {
        title: 'Talk to a clinician',
        description: 'Yellow triage — plan locked until review.',
        body: (
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Apne doctor, dietitian ya clinician ko apni health details dikhayein (conditions,
              medications, pregnancy, weight history). Unse confirm karwayein ki plan aapke liye
              safe hai.
            </p>
            <p>
              Jab tak review complete nahi hota, app koi calorie deficit ya surplus plan nahi
              dikhayega. Aap apne profile me health details update karke dobara triage chala sakte
              hain.
            </p>
            <p className="rounded-xl bg-muted/40 p-3 text-xs">
              Ye app medical advice, diagnosis ya treatment nahi deta. Clinician ki salah hamesha
              priority hogi.
            </p>
          </div>
        )
      };
    }
    if (kind === 'why') {
      return {
        title: 'Learn why',
        description: 'How the safety check works',
        body: (
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Onboarding ke health answers par ek deterministic safety check chalta hai. Kuch
              situations me self-guided plan safe nahi hota — jaise pregnancy, under-18 age,
              eating disorder history, BMI thresholds, ya medical conditions.
            </p>
            <ul className="list-disc space-y-1.5 pl-5 text-xs">
              <li>
                <span className="font-medium text-warning">Yellow</span> — pehle clinician/dietitian
                review chahiye; plan lock rehta hai.
              </li>
              <li>
                <span className="font-medium text-destructive">Red</span> — red-flag symptoms;
                plan hide hota hai aur urgent care ki salah di jati hai.
              </li>
              <li>
                <span className="font-medium text-success">Green</span> — self-guided plan ke saath
                aage badh sakte hain.
              </li>
            </ul>
            <p>
              Ye check clinical diagnosis nahi hai. Agar aapko apni condition ke baare me doubt ho
              to hamesha doctor se milein.
            </p>
          </div>
        )
      };
    }
    if (kind === 'emergency') {
      return {
        title: 'Emergency guidance',
        description: 'Seek urgent medical care',
        body: (
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Agar aapko chest pain, fainting, severe breathlessness, blood in stool, persistent
              vomiting, severe abdominal pain, ya koi aur serious symptom hai — turant medical care
              lein.
            </p>
            <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              Apne local emergency number par call karein ya nearest emergency department jayein. Ye
              app emergency service nahi hai aur yahan koi plan safely continue nahi karna chahiye.
            </p>
            <p>
              Medical help milne ke baad apni health details profile me update karein; tab triage
              dobara check hoga.
            </p>
          </div>
        )
      };
    }
    return null;
  })();

  if (!kind || !content) return null;

  return (
    <ResponsiveSheet
      open={Boolean(kind)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={content.title}
      description={content.description}
      footer={
        <Button variant="outline" className="w-full rounded-full" onClick={onClose}>
          Close
        </Button>
      }
    >
      {content.body}
    </ResponsiveSheet>
  );
}

export function YellowClinicianScreen({
  reasons,
  onBack,
  onSaveExit
}: {
  reasons: string[];
  onBack?: () => void;
  onSaveExit?: () => void;
}) {
  const [sheet, setSheet] = useState<InfoKind>(null);
  return (
    <>
      <div className="mx-auto w-full max-w-2xl rounded-3xl border border-warning/30 bg-[#0a0a0c] p-5 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-warning/30 bg-warning/10 text-warning">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-warning">
              Safety check · Yellow
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-none sm:text-4xl">
              Clinician review needed.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/55">
              Aapke health details dekh ke hum aapko pehle doctor/dietitian se review karwane ki
              salah dete hain. Jab tak review nahi hota, plan locked rahega.
            </p>
          </div>
        </div>

        {reasons.length ? (
          <ul className="mt-5 space-y-2 rounded-2xl border border-warning/20 bg-warning/[0.06] p-4 text-sm leading-relaxed text-white/70">
            {reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span aria-hidden="true" className="text-warning">
                  •
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <GradientButton type="button" onClick={() => setSheet('clinician')}>
            <Stethoscope className="size-4" aria-hidden="true" /> Talk to a clinician
          </GradientButton>
          <Button
            type="button"
            variant="outline"
            className="rounded-full border-white/15 text-white/70 hover:bg-white/[0.05] hover:text-white"
            onClick={() => setSheet('why')}
          >
            Learn why
          </Button>
          {onBack ? (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full text-white/50 hover:bg-white/[0.05] hover:text-white"
              onClick={onBack}
            >
              Edit answers
            </Button>
          ) : null}
          {onSaveExit ? (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full text-white/50 hover:bg-white/[0.05] hover:text-white"
              onClick={onSaveExit}
            >
              Save &amp; exit
            </Button>
          ) : null}
        </div>

        <p className="mt-5 text-[11px] leading-relaxed text-white/30">
          Plan is locked until review. Ye app medical advice nahi deta — clinician ki salah
          priority hogi.
        </p>
      </div>

      <SafetyInfoSheet kind={sheet} onClose={() => setSheet(null)} />
    </>
  );
}

export function RedCareScreen({
  reasons,
  onUnderstand,
  onBack
}: {
  reasons: string[];
  onUnderstand: () => void;
  onBack?: () => void;
}) {
  const [sheet, setSheet] = useState<InfoKind>(null);
  return (
    <>
      <div className="mx-auto w-full max-w-2xl rounded-3xl border border-destructive/35 bg-[#0a0a0c] p-5 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-destructive/35 bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-destructive">
              Safety check · Red
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-extrabold leading-none sm:text-4xl">
              Please seek urgent care.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              Aapke jawab me ek red-flag symptom hai jo serious ho sakta hai. Hum abhi plan nahi
              bana rahe — pehle doctor/urgent care se milein.
            </p>
          </div>
        </div>

        {reasons.length ? (
          <ul className="mt-5 space-y-2 rounded-2xl border border-destructive/25 bg-destructive/[0.07] p-4 text-sm leading-relaxed text-white/75">
            {reasons.map((reason) => (
              <li key={reason} className="flex gap-2">
                <span aria-hidden="true" className="text-destructive">
                  •
                </span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <GradientButton type="button" onClick={() => setSheet('emergency')}>
            Emergency guidance
          </GradientButton>
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-white/15 text-white/70 hover:bg-white/[0.05] hover:text-white"
              onClick={onBack}
            >
              Edit answers
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            className="rounded-full text-white/50 hover:bg-white/[0.05] hover:text-white"
            onClick={onUnderstand}
          >
            I understand
          </Button>
        </div>

        <p className="mt-5 text-[11px] leading-relaxed text-white/30">
          Ye app emergency service nahi hai. Emergency me local emergency number call karein ya
          nearest hospital jayein.
        </p>
      </div>

      <SafetyInfoSheet kind={sheet} onClose={() => setSheet(null)} />
    </>
  );
}

export function SafetyBanner({
  triage,
  onManageProfile
}: {
  triage?: TriageResult;
  onManageProfile?: () => void;
}) {
  const [sheet, setSheet] = useState<InfoKind>(null);
  if (!triage || triage.level === 'green' || !triage.reasons.length) return null;

  const isRed = triage.level === 'red';
  return (
    <>
      <div
        role="alert"
        className={cn(
          'flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between',
          isRed
            ? 'border-destructive/35 bg-destructive/[0.08]'
            : 'border-warning/30 bg-warning/[0.07]'
        )}
      >
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border',
              isRed
                ? 'border-destructive/35 bg-destructive/10 text-destructive'
                : 'border-warning/30 bg-warning/10 text-warning'
            )}
          >
            <AlertTriangle className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p
              className={cn(
                'text-sm font-semibold',
                isRed ? 'text-destructive' : 'text-warning'
              )}
            >
              {isRed
                ? 'Urgent care needed — plan hidden'
                : 'Clinician review pending — plan locked'}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/55">{triage.reasons[0]}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0">
          {isRed ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="rounded-full"
              onClick={() => setSheet('emergency')}
            >
              Emergency guidance
            </Button>
          ) : onManageProfile ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full border-warning/30 text-warning hover:bg-warning/10 hover:text-warning"
              onClick={onManageProfile}
            >
              Update health details
            </Button>
          ) : null}
        </div>
      </div>
      <SafetyInfoSheet kind={sheet} onClose={() => setSheet(null)} />
    </>
  );
}

export function AdvisoryNotes({ notes }: { notes?: string[] }) {
  if (!notes?.length) return null;
  return (
    <div className="rounded-2xl border border-warning/25 bg-warning/[0.06] px-4 py-3 text-xs leading-relaxed text-warning">
      {notes.map((note) => (
        <p key={note}>• {note}</p>
      ))}
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { MacroBar } from '@/components/macro-bar';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useJourneyCurrent } from '@/features/journey/api';
import { useDietLogV2, useDietPlanV2, useSaveDietLogV2 } from './api';
import {
  MEAL_SLOTS,
  MEAL_SLOT_LABELS,
  UNITS,
  dayKeyFromDateKey,
  todayKey
} from '@/lib/dates';
import { getApiError } from '@/lib/api';
import { cn, formatNumber } from '@/lib/utils';
import type { DietEntry, DietSlotLog, MealSlotType } from '@/lib/types';

const emptyDraft = {
  name: '',
  quantity: 100,
  unit: 'g' as (typeof UNITS)[number],
  calories: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  time: '08:00'
};

export default function DietPage() {
  const date = todayKey();
  const journeyQuery = useJourneyCurrent();
  const planQuery = useDietPlanV2();
  const logQuery = useDietLogV2(date);
  const saveLog = useSaveDietLogV2(date);
  const [editingSlot, setEditingSlot] = useState<MealSlotType | null>(null);
  const [draft, setDraft] = useState(emptyDraft);

  const plan = planQuery.data;
  const log = logQuery.data?.log;
  const target = journeyQuery.data?.targets?.calories ?? plan?.dailyTargets?.calories ?? 0;
  const planDay = plan?.days?.find((day) => day.day === dayKeyFromDateKey(date));

  const slots = useMemo(() => {
    const logByType = new Map((log?.slots ?? []).map((slot) => [slot.type, slot]));
    return MEAL_SLOTS.map((type) => {
      const planned = planDay?.slots?.find((slot) => slot.type === type);
      const logged = logByType.get(type);
      return {
        type,
        planned,
        entries: logged?.entries ?? []
      };
    });
  }, [log, planDay]);

  const openAdd = (slot: MealSlotType) => {
    setEditingSlot(slot);
    setDraft(emptyDraft);
  };

  const addEntry = () => {
    if (!editingSlot) return;
    if (draft.name.trim().length < 2) {
      toast.error('Food name do (2+ characters).');
      return;
    }
    const eatenAt = new Date(`${date}T${draft.time}:00`).toISOString();
    const entry: DietEntry = {
      name: draft.name.trim(),
      quantity: Number(draft.quantity),
      unit: draft.unit,
      calories: Number(draft.calories),
      proteinG: Number(draft.proteinG),
      carbsG: Number(draft.carbsG),
      fatG: Number(draft.fatG),
      eatenAt
    };

    const next: DietSlotLog[] = MEAL_SLOTS.map((type) => {
      const existing = (log?.slots ?? []).find((slot) => slot.type === type);
      return {
        type,
        planSlotId: existing?.planSlotId ?? null,
        entries: type === editingSlot ? [...(existing?.entries ?? []), entry] : existing?.entries ?? []
      };
    });

    saveLog.mutate(next, {
      onSuccess: () => {
        toast.success(`${entry.name} added · ${draft.time}`);
        setEditingSlot(null);
      },
      onError: (error) => toast.error(getApiError(error).message)
    });
  };

  const removeEntry = (slot: MealSlotType, index: number) => {
    const next: DietSlotLog[] = MEAL_SLOTS.map((type) => {
      const existing = (log?.slots ?? []).find((item) => item.type === type);
      return {
        type,
        planSlotId: existing?.planSlotId ?? null,
        entries:
          type === slot
            ? (existing?.entries ?? []).filter((_, entryIndex) => entryIndex !== index)
            : existing?.entries ?? []
      };
    });
    saveLog.mutate(next, { onError: (error) => toast.error(getApiError(error).message) });
  };

  if (journeyQuery.isLoading || logQuery.isLoading || planQuery.isLoading) {
    return (
      <div className="container-page space-y-4 py-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );
  }

  const eaten = log?.totals?.calories ?? 0;
  const diff = eaten - target;

  return (
    <div className="container-page space-y-4 py-5 sm:py-7">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e11d2e]">
            Today, {new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(new Date())}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-[#f7f2e8] sm:text-4xl">
            Today&apos;s <span className="italic text-[#e11d2e]">fuel.</span>
          </h1>
          <p className="mt-1 text-sm text-white/40">
            Target {formatNumber(target)} kcal · eaten {formatNumber(eaten)} kcal
          </p>
        </div>
        <Link to="/diet/assistant">
          <Button size="sm" className="rounded-full">
            <Sparkles className="size-4" /> Assistant
          </Button>
        </Link>
      </header>

      <div className="grid gap-3 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-3">
          {slots.map(({ type, planned, entries }) => {
            const slotTotal = entries.reduce((sum, entry) => sum + entry.calories, 0);
            const allotted = plan?.mealSplit?.[type] && target ? Math.round((plan.mealSplit[type] / 100) * target) : 0;
            return (
              <Card key={type} className="p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#f7f2e8]">{MEAL_SLOT_LABELS[type]}</h2>
                    <p className="mt-0.5 text-xs text-white/35">
                      {planned?.timeWindow ? `${planned.timeWindow.start}–${planned.timeWindow.end}` : 'Anytime'}
                      {allotted ? ` · ~${allotted} kcal` : ''}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" className="rounded-full" onClick={() => openAdd(type)}>
                    <Plus className="size-4" /> Add food
                  </Button>
                </div>

                {entries.length ? (
                  <ul className="mt-3 divide-y divide-white/10">
                    {entries.map((entry, index) => (
                      <li key={`${entry.name}-${index}`} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#f7f2e8]">
                            <span className="mr-2 font-mono text-[11px] text-white/30">
                              {new Date(entry.eatenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {entry.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-white/35">
                            {entry.quantity}{entry.unit} · P {entry.proteinG}g · C {entry.carbsG}g · F {entry.fatG}g
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs text-white/45">{entry.calories} kcal</span>
                          <button
                            type="button"
                            aria-label={`Remove ${entry.name}`}
                            className="text-white/25 hover:text-destructive"
                            onClick={() => removeEntry(type, index)}
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-white/30">Kuch log nahi hua. Add food se shuru karo.</p>
                )}

                <p className="mt-3 text-[11px] text-white/30">Slot total: {slotTotal} kcal</p>
              </Card>
            );
          })}
        </div>

        <div className="space-y-3">
          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Balance</p>
            <p className="mt-2 font-display text-4xl font-extrabold text-[#f7f2e8]">
              {diff < 0 ? '-' : '+'}
              {Math.abs(diff)}
              <span className="ml-1 font-sans text-sm text-white/30">kcal</span>
            </p>
            <p className="mt-1 text-xs text-white/40">
              {diff < 0 ? 'deficit' : diff > 0 ? 'excess' : 'on target'} · target {formatNumber(target)}
            </p>
            <Progress
              value={target ? Math.min(100, Math.round((eaten / target) * 100)) : 0}
              label="Calories"
              className="mt-3 h-2 bg-white/10"
              barClassName={cn(diff > 0 ? 'bg-warning' : 'bg-[linear-gradient(90deg,#e11d2e,#ff5a6b)]')}
            />
          </Card>

          <Card className="space-y-3 p-5">
            <MacroBar label="Protein" value={log?.totals.proteinG ?? 0} target={plan?.dailyTargets.proteinG ?? 0} />
            <MacroBar label="Carbs" value={log?.totals.carbsG ?? 0} target={plan?.dailyTargets.carbsG ?? 0} />
            <MacroBar label="Fat" value={log?.totals.fatG ?? 0} target={plan?.dailyTargets.fatG ?? 0} />
          </Card>

          <Card className="p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">Timing</p>
            <p className="mt-2 text-sm leading-relaxed text-white/45">
              Entries timestamp ke saath save hoti hain, isliye aapka meal timing pattern track hota hai.
            </p>
            <div className="mt-3 space-y-2">
              {MEAL_SLOTS.map((type) => {
                const count = (log?.slots ?? []).find((slot) => slot.type === type)?.entries.length ?? 0;
                return (
                  <div key={type} className="flex items-center justify-between text-xs">
                    <span className="text-white/40">{MEAL_SLOT_LABELS[type]}</span>
                    <span className="text-[#f7f2e8]">{count} entries</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <ResponsiveSheet
        open={Boolean(editingSlot)}
        onOpenChange={(open) => {
          if (!open) setEditingSlot(null);
        }}
        title={editingSlot ? `Add to ${MEAL_SLOT_LABELS[editingSlot]}` : 'Add food'}
        description="Entry time ke saath save hogi."
        footer={
          <Button className="w-full rounded-full" onClick={addEntry} disabled={saveLog.isPending}>
            {saveLog.isPending ? 'Saving…' : 'Save entry'}
          </Button>
        }
      >
        <div className="space-y-3">
          <Input placeholder="Food name" value={draft.name} onChange={(event) => setDraft((d) => ({ ...d, name: event.target.value }))} className="h-12" />
          <div className="grid grid-cols-3 gap-2">
            <Input type="number" min={0.1} value={draft.quantity} onChange={(event) => setDraft((d) => ({ ...d, quantity: Number(event.target.value) }))} className="h-12" />
            <Select value={draft.unit} onChange={(event) => setDraft((d) => ({ ...d, unit: event.target.value as typeof draft.unit }))} className="h-12">
              {UNITS.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </Select>
            <Input type="time" value={draft.time} onChange={(event) => setDraft((d) => ({ ...d, time: event.target.value }))} className="h-12" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" min={0} placeholder="Calories" value={draft.calories} onChange={(event) => setDraft((d) => ({ ...d, calories: Number(event.target.value) }))} className="h-12" />
            <Input type="number" min={0} placeholder="Protein g" value={draft.proteinG} onChange={(event) => setDraft((d) => ({ ...d, proteinG: Number(event.target.value) }))} className="h-12" />
            <Input type="number" min={0} placeholder="Carbs g" value={draft.carbsG} onChange={(event) => setDraft((d) => ({ ...d, carbsG: Number(event.target.value) }))} className="h-12" />
            <Input type="number" min={0} placeholder="Fat g" value={draft.fatG} onChange={(event) => setDraft((d) => ({ ...d, fatG: Number(event.target.value) }))} className="h-12" />
          </div>
        </div>
      </ResponsiveSheet>
    </div>
  );
}

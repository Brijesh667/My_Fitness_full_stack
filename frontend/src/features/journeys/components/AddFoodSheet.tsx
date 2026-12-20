import { useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { ResponsiveSheet } from '@/components/ui/responsive-sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useFoodSearch } from '../api';
import { LOG_SECTION_LABELS, LOG_TAGS, newLogItemId } from '../mock';
import type { JourneyLogItem, LogSectionKey, MockFood } from '../types';
import { ScaleButtons, WizardField } from './wizard-shell';

const PORTION_OPTIONS = [
  { value: 0.5, label: '½' },
  { value: 1, label: '1' },
  { value: 1.5, label: '1.5' },
  { value: 2, label: '2' }
];

const CUSTOM_ESTIMATE = { calories: 180, proteinG: 5, portion: '1 serving' };

export function AddFoodSheet({
  open,
  onOpenChange,
  section,
  initial,
  onSave
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  section: LogSectionKey;
  initial?: JourneyLogItem | null;
  onSave: (item: JourneyLogItem) => void;
}) {
  const [query, setQuery] = useState('');
  const [food, setFood] = useState<MockFood | null>(null);
  const [multiplier, setMultiplier] = useState(1);
  const [tags, setTags] = useState<string[]>([]);
  const [hungerBefore, setHungerBefore] = useState<number | undefined>(undefined);
  const [fullnessAfter, setFullnessAfter] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [selectedPortion, setSelectedPortion] = useState(initial?.portion ?? '');

  const searchQuery = useFoodSearch(query, section);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setMultiplier(1);
    setNotes(initial?.notes ?? '');
    setHungerBefore(initial?.hungerBefore);
    setFullnessAfter(initial?.fullnessAfter);
    if (initial) {
      setFood({
        id: 'edit',
        name: initial.name,
        portion: initial.portion,
        calories: initial.calories,
        proteinG: initial.proteinG,
        tags: initial.tags,
        section
      });
      setSelectedPortion(initial.portion);
      setTags(initial.tags);
    } else {
      setFood(null);
      setSelectedPortion('');
      setTags([]);
    }
  }, [open, initial, section]);

  const results = useMemo(() => searchQuery.data ?? [], [searchQuery.data]);

  const calories = food ? Math.round(food.calories * multiplier) : 0;
  const proteinG = food ? Math.round(food.proteinG * multiplier * 10) / 10 : 0;

  const selectFood = (selected: MockFood) => {
    setFood(selected);
    setSelectedPortion(selected.portion);
    setMultiplier(1);
    setTags(selected.tags.filter((tag) => LOG_TAGS.includes(tag) || tag === 'water'));
  };

  const useCustom = () => {
    const name = query.trim();
    if (name.length < 2) return;
    setFood({
      id: 'custom',
      name,
      portion: CUSTOM_ESTIMATE.portion,
      calories: CUSTOM_ESTIMATE.calories,
      proteinG: CUSTOM_ESTIMATE.proteinG,
      tags: [],
      section
    });
    setSelectedPortion(CUSTOM_ESTIMATE.portion);
    setMultiplier(1);
    setTags([]);
  };

  const portionLabel = food
    ? selectedPortion && initial
      ? selectedPortion
      : multiplier === 1
        ? selectedPortion || food.portion
        : `${PORTION_OPTIONS.find((option) => option.value === multiplier)?.label ?? multiplier}× ${selectedPortion || food.portion}`
    : '';

  const submit = () => {
    if (!food || food.name.trim().length < 2) return;
    const item: JourneyLogItem = {
      id: initial?.id ?? newLogItemId(),
      name: food.name.trim(),
      portion: portionLabel || '1 serving',
      calories,
      proteinG,
      tags,
      ...(hungerBefore !== undefined ? { hungerBefore } : {}),
      ...(fullnessAfter !== undefined ? { fullnessAfter } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {})
    };
    onSave(item);
  };

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? 'Edit food' : `Add to ${LOG_SECTION_LABELS[section]}`}
      description="Portions se estimate hota hai — exact hone ka dawa nahi."
      className="plan-theme"
      footer={
        <Button className="w-full rounded-full" onClick={submit} disabled={!food}>
          <Plus className="size-4" aria-hidden="true" /> {initial ? 'Save changes' : 'Save food'}
        </Button>
      }
    >
      <div className="space-y-5">
        <WizardField label="Search food" id="journey-food-search">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/30"
              aria-hidden="true"
            />
            <Input
              id="journey-food-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. poha, dal, banana, samosa"
              className="pl-9"
            />
          </div>
        </WizardField>

        {!food ? (
          <div className="space-y-2">
            {results.map((result) => (
              <button
                key={result.id}
                type="button"
                onClick={() => selectFood(result)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 text-left transition-colors hover:border-[#e11d2e]/40 hover:bg-white/[0.04]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#f7f2e8]">{result.name}</p>
                  <p className="text-[11px] text-white/40">
                    {result.portion} · ~{result.calories} kcal · P {result.proteinG} g
                  </p>
                </div>
                <Plus className="size-4 shrink-0 text-white/30" aria-hidden="true" />
              </button>
            ))}
            {query.trim().length >= 2 && !results.some(
              (result) => result.name.toLowerCase() === query.trim().toLowerCase()
            ) ? (
              <button
                type="button"
                onClick={useCustom}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-white/15 p-3 text-left text-sm text-white/60 transition-colors hover:border-[#e11d2e]/40 hover:text-white"
              >
                <span>Use &ldquo;{query.trim()}&rdquo; as custom food</span>
                <span className="shrink-0 text-[11px] text-white/35">
                  estimate ~{CUSTOM_ESTIMATE.calories} kcal
                </span>
              </button>
            ) : null}
            {searchQuery.isLoading ? (
              <p className="text-xs text-white/35">Searching…</p>
            ) : null}
            <p className="text-[11px] leading-relaxed text-white/30">
              Photo aur voice logging Phase 2 me aayega — abhi search ya custom entry use karein.
            </p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#e11d2e]/25 bg-[#e11d2e]/[0.06] p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#f7f2e8]">{food.name}</p>
                  <p className="mt-0.5 text-xs text-white/45">
                    {food.portion} · ~{food.calories} kcal · P {food.proteinG} g
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-full px-3 text-white/45 hover:bg-white/[0.06] hover:text-white"
                  onClick={() => {
                    setFood(null);
                    setSelectedPortion('');
                  }}
                >
                  Change
                </Button>
              </div>
            </div>

            <WizardField label="Portion">
              <div role="group" className="flex flex-wrap gap-2">
                {PORTION_OPTIONS.map((option) => {
                  const active = multiplier === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setMultiplier(option.value);
                        setSelectedPortion(food.portion);
                      }}
                      className={cn(
                        'min-h-11 min-w-14 rounded-full border px-4 text-sm font-semibold transition-colors',
                        active
                          ? 'border-[#e11d2e] bg-[#e11d2e] text-white'
                          : 'border-white/12 bg-white/[0.02] text-white/55 hover:border-white/25 hover:text-white'
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-white/40">
                {portionLabel} = ~{calories} kcal · P {proteinG} g
              </p>
            </WizardField>

            <WizardField label="Tags" hint="Optional — pattern samajhne ke liye">
              <div className="flex flex-wrap gap-2">
                {LOG_TAGS.map((tag) => {
                  const active = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setTags((current) =>
                          current.includes(tag)
                            ? current.filter((item) => item !== tag)
                            : [...current, tag]
                        )
                      }
                      className={cn(
                        'min-h-9 rounded-full border px-3 text-xs font-medium transition-colors',
                        active
                          ? 'border-[#e11d2e]/50 bg-[#e11d2e]/15 text-[#e11d2e]'
                          : 'border-white/10 bg-white/[0.02] text-white/50 hover:border-white/25 hover:text-white'
                      )}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </WizardField>

            <div className="grid gap-4 sm:grid-cols-2">
              <WizardField label="Hunger before" hint="1 = not hungry, 5 = very hungry">
                <ScaleButtons value={hungerBefore} onChange={setHungerBefore} />
              </WizardField>
              <WizardField label="Fullness after" hint="1 = still hungry, 5 = very full">
                <ScaleButtons value={fullnessAfter} onChange={setFullnessAfter} />
              </WizardField>
            </div>

            <WizardField label="Notes" id="journey-food-notes">
              <Textarea
                id="journey-food-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                maxLength={200}
                placeholder="Optional — e.g. less oil, extra salad"
                className="min-h-[70px] border-white/12 bg-white/[0.03]"
              />
            </WizardField>
          </>
        )}
      </div>
    </ResponsiveSheet>
  );
}

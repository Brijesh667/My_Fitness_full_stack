import type { ReactNode } from 'react';
import type { JourneyAnswers, JourneyType, SnapshotRow, SnapshotTone } from '../types';
import { triageFor } from '../triage';

export interface StepRenderContext {
  answers: JourneyAnswers;
  set: (patch: Partial<JourneyAnswers>) => void;
}

export interface JourneyStepDef {
  key: string;
  title: string;
  helper?: string;
  why?: string;
  render: (ctx: StepRenderContext) => ReactNode;
  snapshot: (answers: JourneyAnswers) => SnapshotRow[];
  validate?: (answers: JourneyAnswers) => string | null;
  continueLabel?: string;
}

export function toggleMulti(current: string[] | undefined, value: string, noneValue = 'none'): string[] {
  const list = current ?? [];
  if (value === noneValue) return [noneValue];
  const withoutNone = list.filter((item) => item !== noneValue);
  if (withoutNone.includes(value)) {
    const next = withoutNone.filter((item) => item !== value);
    return next.length ? next : [noneValue];
  }
  return [...withoutNone, value];
}

export function togglePlain(current: string[] | undefined, value: string): string[] {
  const list = current ?? [];
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function triagePreviewRows(type: JourneyType, answers: JourneyAnswers): SnapshotRow[] {
  const triage = triageFor(type, answers);
  const label =
    triage.level === 'green'
      ? 'Green — plan can continue'
      : triage.level === 'yellow'
        ? 'Yellow — clinician review needed'
        : 'Red — urgent care needed';
  const tone: SnapshotTone =
    triage.level === 'green' ? 'success' : triage.level === 'yellow' ? 'warning' : 'danger';
  const rows: SnapshotRow[] = [{ label: 'Safety status', value: label, tone }];
  if (triage.reasons[0]) rows.push({ label: 'Note', value: triage.reasons[0], tone });
  else if (triage.notes[0]) rows.push({ label: 'Note', value: triage.notes[0], tone: 'warning' });
  return rows;
}

export function dietSnapshotBreakfast(answers: JourneyAnswers): string {
  const allergies = (answers.allergies ?? []).map((value) => value.toLowerCase());
  const diet = answers.dietType ?? 'veg';
  if (diet === 'vegan') {
    return allergies.includes('soy') ? 'Vegetable poha + sprouts' : 'Poha + sprouts + soy milk';
  }
  if (diet === 'eggetarian' || diet === 'non_veg') return '2 eggs + whole-wheat toast';
  if (allergies.includes('dairy')) return 'Vegetable poha + sprouts';
  if (allergies.includes('gluten')) return 'Poha + curd + fruit';
  return 'Paneer bhurji + 2 rotis';
}

export function dietSnapshotSnack(answers: JourneyAnswers): string {
  const allergies = (answers.allergies ?? []).map((value) => value.toLowerCase());
  const diet = answers.dietType ?? 'veg';
  if (allergies.includes('peanuts')) return 'Roasted chana + banana + milk';
  if (allergies.includes('dairy') || diet === 'vegan') return 'Banana + peanut butter + soy milk';
  return 'Banana + peanut butter + milk';
}

export function dietSnapshotMeals(answers: JourneyAnswers): string {
  const meals = answers.mealsPerDay ?? 3;
  if (meals <= 2) return 'Irregular meals — add a protein breakfast';
  if ((answers.snacksPerDay ?? '1') === '3+' || answers.snacksPerDay === '2') {
    return 'Snack portions + sugary drinks';
  }
  if (answers.sugaryDrinks && answers.sugaryDrinks !== '0') return 'Sugary drinks + evening snacks';
  if (answers.eatingOut && answers.eatingOut !== '0-1') return 'Eating out portions + snacks';
  return 'Meals look steady — keep logging';
}

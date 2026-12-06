# Frontend_file1 — Foundation: Design Rules, Bottom Nav, Router, Shared Components

**Order: F1 (backend series complete hone ke baad)**
**Goal:** Naye screens ke liye foundation: **NO CHIPS** design rule enforce karna, mobile bottom navigation + desktop top nav, naye routes register karna, shared components banane (Wizard, RadioCard, SegmentedControl, StatCard, NudgeCard, DayStrip), types/api client extend karna.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/app/layouts/app-layout.tsx` | mobile bottom nav + desktop top nav (existing navbar desktop rakho) |
| `frontend/src/app/router.tsx` | naye lazy routes add |
| `frontend/src/lib/types.ts` | Journey, JourneyPlan, DailyStat, ProgressWeek, Diet v2 types |
| `frontend/src/lib/dates.ts` | SLOT labels, slot helpers |
| `frontend/src/lib/api.ts` | unchanged (reuse) |
| `frontend/src/styles/index.css` | naye utility classes (bottom-nav safe-area, wizard) |
| `frontend/src/features/exercises/LibraryPage.tsx` + `plan/DayEditorPage.tsx` | **chips hatao**: `MuscleChips` ke jagah card-list / dropdown / segmented buttons |
| `frontend/src/components/muscle-chips.tsx` | deprecate (delete after DayEditor replace) |
| **Naya** `frontend/src/components/ui/*` | neeche list |

## 1. Global design rules (har nayi screen)

- **KOI TEXT CHIPS/PILLS NAHI.** Pills/badges sirf status ke liye minimal (text label, pill-style rounded-border nahi). Selection = radio cards / segmented buttons / steppers / dropdowns / card lists.
- Existing `Badge` pills ko naye screens me use mat karo; rows me plain text (`text-xs text-muted-foreground`) use karo.
- Mobile-first 360px; big tap targets (min 44px); bottom nav per tab label + icon.
- Desktop (`lg:`): 2-column grids, side panels, bade charts.

## 2. Naye shared components (sab `frontend/src/components/ui/`)

| Component | Props (essentials) | Behavior |
|---|---|---|
| `RadioCard` | `{ label, description, selected, onSelect, icon? }` | bada selectable card (border highlight red `#e11d2e`), full-width, accessible via `role="radio"`/button + aria-pressed |
| `SegmentedControl` | `{ options: [{value,label}], value, onChange, size }` | equal-width buttons in a row (not chips — solid buttons), `aria-pressed` |
| `NumberStepper` | `{ value, min, max, step, onChange, suffix }` | − / input / + big buttons |
| `Wizard` | `{ steps: [{key,title}], activeIndex, onNext, onBack, children }` | top progress (step dots + labels, not chips), content slot, Next/Back footer, skip prop |
| `StatCard` | `{ label, value, unit?, hint?, icon? }` | dashboard/progress stat tile |
| `NudgeCard` | `{ title, description, actionLabel, onAction, onDismiss }` | soft reminder card ("2 details complete karo") |
| `DayStrip` | `{ days: [{day,date,state}], onSelect, activeDate }` | 7 chhote **cards** (not pills) horizontal scroll mobile / grid desktop |
| `TimePicker` | `{ value, onChange }` | native `<input type="time">` styled |
| `BottomNav` | `{ items, active, onNavigate }` | fixed bottom bar, 5 tabs, safe-area padding, `aria-current` |

Note: `SegmentedControl` replace karta hai existing pill-style source tabs (Library page ke All/Library/Mine) — unko bhi update karo.

## 3. Router + routes (lazy)

`frontend/src/app/router.tsx` me add:

```
/journey            -> JourneySelectionPage   (protected; journey active ho to /dashboard redirect)
/journey/start      -> JourneyStartPage       (protected; selected type session/local state se)
/journey/review     -> JourneyReviewPage      (protected)
/journey/generating -> JourneyGeneratingPage  (protected)
```

Existing routes unchanged; `WorkoutEntryGuard` wahi. ProtectedRoute + PublicOnlyRoute reuse.

## 4. AppLayout — bottom nav (mobile) + top nav (desktop)

- Mobile (`<lg`): fixed `BottomNav` tabs: **Home `/dashboard`, Diet `/diet`, Workout `/workout`, Progress `/progress`, Profile `/profile`**. Content me `pb-24` (bottom nav height + safe-area).
- Workout tab: `/workout` direct access **allowed** ab (journey-based flow me workout page khud session start karega); `WorkoutEntryGuard` ka use hatao — instead WorkoutPage khud handle kare (F7). (Access key logic remove kar sakte ho, sessionStorage flag retire.)
- Desktop (`lg+`): existing top navbar (Plan/Library/Progress/Diet) ko update: **Home, Diet, Workout, Progress** + profile avatar. `/plan` aur `/exercises` legacy pages rakho par nav se hat sakte hain (journey flow ke liye ab zaroori nahi); router me routes retain.
- `plan-theme` wrapper wahi rakho (red/cream dark).

## 5. Types (`frontend/src/lib/types.ts`) add

```ts
export type JourneyType = 'weight_loss' | 'weight_gain' | 'gym' | 'maintain_fitness';
export interface Journey { _id: string; type: JourneyType; status: 'draft'|'generating'|'active'|'finished';
  inputs: Record<string, unknown>; targets: JourneyTargets | null;
  dietPlanId: string | null; workoutPlanId: string | null;
  citations: Citation[]; warnings: string[]; disclaimers: string[]; }
export interface JourneyTargets { calories: number; proteinG: number; carbsG: number; fatG: number;
  mealSplit: { morning: number; afternoon: number; evening: number; night: number };
  stepsTarget: number; weeklyWorkoutDays: number; }
export type MealSlotType = 'morning' | 'afternoon' | 'evening' | 'night';
export interface DietEntry { _id?: string; name: string; quantity: number; unit: Unit; calories: number;
  proteinG: number; carbsG: number; fatG: number; eatenAt: string; }
export interface DietSlotLog { _id?: string; type: MealSlotType; planSlotId?: string | null; entries: DietEntry[]; }
export interface DietLogV2 { date: string; slots: DietSlotLog[]; totals: Totals; balance: { eaten: number; target: number; diff: number; pct: number }; adherencePct: number; }
export interface DailyStat { date: string; steps: number; weightKg?: number; }
export interface ProgressWeek { /* B7 response shape */ }
```

## 6. Dates/labels (`frontend/src/lib/dates.ts`)

```ts
export const MEAL_SLOT_LABELS = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' } as const;
export const JOURNEY_LABELS: Record<JourneyType, string> = { weight_loss: 'Weight Loss', weight_gain: 'Weight Gain', gym: 'Gym (Muscle & Strength)', maintain_fitness: 'Maintain Fitness' };
export const JOURNEY_DESCRIPTIONS: Record<JourneyType, string> = { /* 1-line each */ };
```

## 7. Chips removal (existing screens)

- `LibraryPage`: muscle filter chips → horizontal `<select>` ya "Filter" dropdown (button + sheet) — simple: `Select` component use karo.
- Source tabs (All/Library/Mine) → `SegmentedControl`.
- `DayEditorPage`: `MuscleChips` → grid of toggle cards (2-col mobile, 3-col desktop) with check icon; same max-4 logic.
- `PlanPage` ke muscle chips (group labels) → plain comma text.
- `DietAssistantPage` mode buttons already segmented — fine; allergies input wahi text input.
- Exercise session ke `Failure` badge pill → plain red text label.

## 8. Test cases

Frontend me unit framework nahi hai — checks = typecheck/lint/build + Playwright + manual QA.

| # | Test | Expected |
|---|---|---|
| 1 | `npm --prefix frontend run typecheck` | 0 errors |
| 2 | `npm --prefix frontend run lint` | 0 errors |
| 3 | `npm --prefix frontend run build` | success |
| 4 | Playwright (update existing spec ya naya `e2e/nav.spec.ts`): login ke baad mobile viewport me bottom nav 5 tabs dikhe | Visible |
| 5 | Desktop viewport me bottom nav nahi, top nav dikhe | Bottom nav hidden |
| 6 | Library page: koi `.rounded-full` pill filter buttons nahi (select/segmented) | Manual QA + class check |
| 7 | DayEditor: muscle selection cards work (max 4) | Manual QA |
| 8 | `RadioCard` keyboard + screen-reader friendly (aria-pressed) | Manual QA |
| 9 | Existing pages (plan, library, diet v1 placeholder) typecheck | no break |

## 9. Acceptance criteria

- [ ] Bottom nav mobile + top nav desktop working; naye routes lazy load.
- [ ] Shared components ready (F2–F8 sirf compose karenge).
- [ ] Chips removal in existing screens done.
- [ ] typecheck/lint/build green.

# Frontend_file7 — Workout Page (Steps + Journey Session)

**Order: F7**
**Goal:** Daily workout + steps ek screen: steps card (quick add), aaj ka session (journey WeeklyPlan se), set logging + timer (existing components reuse), week strip cards. Desktop side panel.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/workout/WorkoutPage.tsx` | add steps card + week strip; entry guard hatao (direct nav allowed) |
| `frontend/src/features/workout/ExerciseSessionPage.tsx` | reuse as-is (set logging + rest timer) |
| `frontend/src/features/workout/api.ts` | existing session hooks + `useStats`/`useSaveSteps` hooks |
| **Naya** `frontend/src/features/stats/api.ts` | `useStatsRange`, `useSaveSteps`, `useSaveWeight` |
| `frontend/src/components/ui/DayStrip.tsx` (F1) | week strip cards |
| `frontend/src/app/layouts/app-layout.tsx` | Workout tab now direct (guard removed) |
| `frontend/src/features/workout/access.ts` | retire (delete + usages) |

## 1. Stats hooks (`features/stats/api.ts`)

```ts
useStatsRange(from, to)      // GET /stats?from&to → { steps: [], weights: [] } ['stats', from, to]
useSaveSteps()               // PUT /stats/steps {date, steps} → invalidate ['stats'] + ['progress']
useSaveWeight()              // PUT /stats/weight {date, weightKg}
```

## 2. Page structure (mobile stacked / desktop grid)

1. **Steps card:** today's steps big number + target (journey `targets.stepsTarget`); `NumberStepper` quick edit (ya input + Save); hint "walk / cardio count". Buttons `+500`, `+1000` (plain buttons, chips nahi).
2. **Today's session card** (existing WorkoutPage states reuse):
   - No session + plan preview → "Start workout"
   - In-progress → timer + progress + "Continue"
   - Completed → summary (gym time, sets, failure sets)
   - Rest day → friendly message ("Aaj recovery — walk ya stretch")
3. **Week strip (`DayStrip`):** 7 day cards (Mon–Sun) with state (done/today/upcoming/rest) — cards, not pills; tap → us date ka session (existing date-based flow; sirf today startable).
4. Exercise tiles + `/workout/exercise/:id` — existing flow untouched (reuse `ExerciseSessionPage`).

## 3. Changes vs existing workout page

- `WorkoutEntryGuard` + `grantWorkoutAccess`/`clearWorkoutAccess` **remove** — `/workout` ab protected route hai (nav tab se accessible). Existing calls `features/auth/api.ts`, `DashboardPage`, `PlanPage` se hatao.
- Rest-day message journey-aware (server B6 se text aata hai — frontend wahi dikhata hai).
- Start button date logic wahi (today).

## 4. Desktop side panel (`lg:`)

- Right: steps card + week strip + mini progress (sets completed) + history link.
- Left: session/exercise list (bada).

## 5. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | `/workout` direct nav (no sessionStorage flag) → page loads | Yes |
| 3 | Steps save 8000 → card updates + invalidate | Manual QA |
| 4 | Steps negative → client validation error | Manual QA |
| 5 | Start workout → session flow (existing) | Works |
| 6 | Set completion button flow (existing UI — checkbox nahi) | Works |
| 7 | Week strip 7 cards, today highlighted | Manual QA |
| 8 | Rest day message | Manual QA |
| 9 | Desktop side panel visible | Manual QA |
| 10 | Playwright `e2e/workout.spec.ts` (update full-flow: buttons not checkboxes) | green |
| 11 | Existing session-related tests (backend) untouched | green |

## 6. Acceptance criteria

- [ ] Steps + workout ek page par, mobile simple / desktop rich.
- [ ] No chips; week strip cards hain.
- [ ] Old access-flag logic fully removed.
- [ ] typecheck/lint/build green.

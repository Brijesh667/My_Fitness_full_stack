# Frontend_file8 — Progress Page (Weekly Combined + Diet Health + Suggestions)

**Order: F8 (frontend last)**
**Goal:** Weekly combined insights: calories vs target (excess/deficit), steps, workout consistency, weight trend vs journey goal, diet-health score + RAG-grounded suggestions. Mobile stacked / desktop 2-col grid with bade charts.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/progress/ProgressPage.tsx` | rebuild combined (existing workout charts reuse) |
| **Naya** `frontend/src/features/progress/api.ts` (extend) | `useProgressWeek(date)`, `useProgressSuggestions(date)` |
| `frontend/src/features/journey/api.ts` | `useJourneyCurrent` reuse |
| `frontend/src/components/ui/StatCard.tsx` (F1) | use |
| Recharts | Bar/Line/Radial charts (existing style tokens: RED `#e11d2e`, cream grid) |
| `frontend/src/lib/utils.ts` | `formatNumber`, `formatDurationMin` reuse |

## 1. Hooks

```ts
useProgressWeek(date = todayKey())   // GET /progress/week?date → ['progress-week', date], staleTime 5min
useProgressSuggestions(date)        // POST /progress/suggestions → ['progress-suggestions', date], staleTime 1h
```

## 2. Page sections (mobile order)

1. **Header:** week range ("Nov 30 – Dec 6") + journey line (type + status). (Existing hero style.)
2. **Stat cards row (2×2 mobile / 4×1 desktop):**
   - Calories: `totalEaten / totalTarget` + `totalDiff` (deficit/excess colored)
   - Steps: `avg` vs target + `daysHit`
   - Workouts: `doneDays/plannedDays` + consistency %
   - Weight: `delta` kg + direction arrow + "on track / off track" message
3. **Calories chart:** daily bars (eaten vs target, diff coloring — deficit green / excess warning) — mobile chhota, desktop bada.
4. **Steps chart:** daily bars + target reference line.
5. **Workout consistency card:** existing summary numbers (sets completed/planned + failure sets) — reuse `analytics` UI patterns.
6. **Weight trend:** line chart (entries) + journey goal line (targetWeightKg) — "weight_loss → going down = good" badge (plain text, not pill).
7. **Diet health card:** score (radial/number) + 4 component rows (calorieAdherence, proteinAdequacy, mealRegularity, entrySpread) + `issues` list.
8. **Suggestions list:** `suggestions[]` — text + citation (source + chunk id suffix), disclaimer line. Empty → "Is week aap on track ho 👍" light message.
9. **No-data state:** friendly empty state (existing pattern) + "pehla meal / steps log karo" CTAs.

## 3. Desktop layout (`lg:`)

- Grid `[1.2fr_0.8fr]` rows:
  - Row1: Calories chart | Weight trend
  - Row2: Steps chart | Diet health score
  - Row3: Workout consistency | Suggestions
- Stat cards full-width strip top.

## 4. Weight direction logic (client display)

```ts
directionOk === true  → green text "On track"
directionOk === false → warning text "Goal ke opposite"
directionOk === null  → neutral "Weigh-in add karo" (CTA → /workout ya stats entry)
```

## 5. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | Progress page with data: 4 stat cards + charts | Manual QA |
| 3 | Deficit week → green "deficit -700 kcal" | Manual QA |
| 4 | Excess week → warning color | Manual QA |
| 5 | Steps bars + target line | Manual QA |
| 6 | Weight loss + delta -0.7 → "On track" green | Manual QA |
| 7 | Weight gain + delta -0.7 → "Goal ke opposite" warning | Manual QA |
| 8 | Diet health score + issues list render | Manual QA |
| 9 | Suggestions with citations shown | Manual QA |
| 10 | No data → empty state | Manual QA |
| 11 | Desktop 2-col grid vs mobile stacked | Manual QA |
| 12 | Playwright `e2e/progress.spec.ts` (naya): journey user completes diet+steps → progress shows numbers | green |
| 13 | Existing backend progress/dietHealth tests | green |

## 6. Acceptance criteria

- [ ] Combined weekly view complete — diet + activity + weight + health + suggestions ek page.
- [ ] Suggestions hamesha citations/fallback ke saath.
- [ ] No chips/pills.
- [ ] typecheck/lint/build green → **FULL series verification** (backend test + lint + frontend typecheck/lint/build).

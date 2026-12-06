# Frontend_file5 — Dashboard (Journey home)

**Order: F5**
**Goal:** "Aaj ka sab kuch" — journey banner, calories ring (target vs eaten), 4-slot mini progress, steps, workout status, AI suggestion, nudge cards. Mobile stacked / desktop 2-col grid.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/dashboard/DashboardPage.tsx` | rebuild journey-based |
| `frontend/src/features/journey/api.ts` | `useJourneyCurrent` reuse |
| `frontend/src/features/diet/api.ts` | `useDietLogV2(today)` (F6 me final; yahan light summary query) |
| `frontend/src/features/workout/api.ts` | `useToday(date)` reuse |
| `frontend/src/features/progress/api.ts` | light weekly summary hook (F8 me full) |
| `frontend/src/components/ui/StatCard.tsx`, `NudgeCard.tsx` (F1) | use |
| Recharts | calories ring (`RadialBarChart`) |

## 1. Layout

- **Mobile:** stacked order:
  1. Journey banner (type + status + key target line, e.g. "Weight Loss · 78 kg target")
  2. Calories card (ring: eaten vs target + "X kcal left")
  3. Meal slots mini strip (4 rows with % + eaten)
  4. Steps card (progress + input shortcut)
  5. Workout card (states: rest / ready / in-progress / completed)
  6. AI suggestion card (from `/progress/suggestions` ya dashboard-specific)
  7. Nudge card (profile completion — max 1)
- **Desktop (`lg:`):** grid `[1.2fr_0.8fr]`: left column = calories + slots + workout; right column = steps + suggestion + nudge; journey banner full-width top.

## 2. Data hooks (parallel, single loading skeleton)

```ts
const { data: journey } = useJourneyCurrent();          // null → redirect /journey
const { data: log } = useDietLogV2(todayKey());         // summary for ring/slots
const { data: today } = useToday(todayKey());           // session/preview
const { data: stats } = useTodayStats();                // GET /stats?from=today&to=today
const { data: suggestion } = useDailySuggestion();      // POST /progress/suggestions (cache 1h)
const { data: completion } = useProfileCompletion();
```

- No journey (null) → auto-redirect `/journey` (effect).
- Journey `draft` (wizard adhura) → banner me "Continue setup" → `/journey/start`.

## 3. Card details

- **Calories ring:** `log.balance.eaten/target`; center me remaining ("540 kcal left"); below me 4 slot rows: `Morning 25% · 430/450` style plain text (chips nahi).
- **Steps:** `stats.steps` vs `journey.targets.stepsTarget`; progress bar; tap → inline stepper quick-add (F7 wala flow reuse — ya `/workout` anchor).
- **Workout:** existing DashboardPage ke states reuse (Start today → `/workout`, Continue, Completed summary link, Rest day message).
- **AI suggestion:** text + citation (source name) + disclaimer line; skeleton while loading; error → hide card silently.
- **Nudge:** `completion.missing[0]` → title/why → "Add now" → `/profile` (ya inline) + dismiss (sessionStorage me dismissed key per field per day).

## 4. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | No journey → redirect `/journey` | URL |
| 3 | Journey active: banner + ring + slots + steps + workout visible | Yes |
| 4 | Eaten 600 / target 1800 → ring 33% + "1200 kcal left" | Manual QA |
| 5 | Steps 8000 / target 8000 → 100% bar | Manual QA |
| 6 | Rest day → workout card "Rest day" | Manual QA |
| 7 | Missing profile fields → 1 nudge card; dismiss → hide | Manual QA |
| 8 | Suggestion card with citation shown (mock) | Visible |
| 9 | Mobile: stacked; Desktop: 2-col | Manual QA |
| 10 | Playwright: journey complete user dashboard smoke | green |

## 5. Acceptance criteria

- [ ] Dashboard journey-driven, sab sections single screen par mobile.
- [ ] No chips/pills.
- [ ] typecheck/lint/build green.

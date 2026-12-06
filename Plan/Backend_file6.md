# Backend_file6 — Stats (Steps / Weight) + Journey Workout Plan → Sessions

**Order: B6 (B5 ke baad)**
**Goal:** Daily steps + weight logging API, aur journey ka generated workout plan (WeeklyPlan) existing session flow ke saath integrate karna (snapshot + timer + set logging reuse).

## Existing files to modify/reuse

| File | Action |
|---|---|
| **Naya** `backend/src/validators/stats.js` | steps/weight schemas |
| **Naya** `backend/src/services/statsService.js` | upsert/range |
| **Naya** `backend/src/controllers/statsController.js` | handlers |
| **Naya** `backend/src/routes/stats.js` | `/api/stats` |
| `backend/src/app.js` | mount `/api/stats` |
| `backend/src/services/planService.js` | `weeklyPlanFromJourney(workoutPlan, user)` helper (B4 se call hota hai, yahan final) |
| `backend/src/services/sessionService.js` | minor: REST_DAY message journey-aware |
| `backend/src/models/WorkoutSession.js`, `WeeklyPlan.js` | unchanged (reuse) |

## 1. Endpoints

| Method | Path | Body | Response |
|---|---|---|---|
| `PUT` | `/api/stats/steps` | `{ date: 'YYYY-MM-DD', steps: 8000 }` | `{ stat }` (upsert) |
| `PUT` | `/api/stats/weight` | `{ date: 'YYYY-MM-DD', weightKg: 82.5 }` | `{ stat }` (upsert) |
| `GET` | `/api/stats?from=&to=` | query | `{ steps: [{date, steps}], weights: [{date, weightKg}] }` |

Validation:
- `date`: valid date key (existing), window: last 30 days ↔ +1 day (steps); weight: any past date up to today (history log).
- `steps`: int 0–100000.
- `weightKg`: 20–400 (0.1 step).

`statsService`:
- `upsertSteps(user, date, steps)` / `upsertWeight(user, date, weightKg)` → `DailyStat.findOneAndUpdate({user,date}, {$set}, {upsert, new, setDefaultsOnInsert})`.
- `range(user, from, to)`: sort by date asc; missing dates not padded server-side (frontend pad karega).

## 2. Journey workout plan → WeeklyPlan helper

`planService.weeklyPlanFromJourney(workoutPlan, libraryMap)` (libraryMap = nameLower → Exercise):

- Days array (7) create; har day:
  - `isRest: true` → `muscles: []`
  - warna exercises ko `targetMuscle` se group karo; groups `DAY_KEYS` order nahi — insertion order rakho; **max 4 groups/day** (agar LLM 4 se zyada de to extra groups ke exercises ko skip + warning; retry me fix hota hai).
  - Har exercise → `{ sourceExerciseId: libraryMap[nameLower]._id, name, targetMuscle, description: library.description, sets: normaliseSets([{tag, repetitions: reps}...]), links: [], isCustom: false }`
- Plan create with existing unique user index (delete old plan pehle — journey regenerate par replace).
- Return saved `WeeklyPlan` + set `journey.workoutPlanId`.

## 3. Session flow (existing, reuse as-is)

- `POST /sessions/start {date}` existing — journey WeeklyPlan se snapshot lega (koi code change nahi, kyunki WeeklyPlan wahi shape hai).
- Empty day (rest) → existing `409 REST_DAY` message journey-aware text: `"Aaj ka plan rest day hai — walk karo ya stretch karo."` (string update + test update).
- Timer, set logging, finish, analytics — untouched.

## 4. Test cases — `backend/tests/stats.test.js` (naya) + `journeyPlanMapping.test.js`

| # | Test | Expected |
|---|---|---|
| 1 | PUT steps valid | 200, stat saved; same date again → single doc, steps updated |
| 2 | PUT steps negative | 400 |
| 3 | PUT steps 31 days past | 400 |
| 4 | PUT weight 82.5 | 200; GET range me dikhe |
| 5 | PUT weight 500 | 400 |
| 6 | GET /stats range | dates sorted asc, both arrays |
| 7 | `weeklyPlanFromJourney`: 3 workout days + 4 rest | WeeklyPlan 7 days; workout days me muscles; rest days empty |
| 8 | Mapping: exercise name → `sourceExerciseId` set, sets normalized (Set 1, Set 2...) | True |
| 9 | Mapping: 5 muscle groups in one day (injected) | ≤4 groups saved; extra skipped + warning |
| 10 | Session start on generated plan day | 201, snapshot matches plan |
| 11 | Session start on rest day | 409 REST_DAY (new message) |
| 12 | Existing session tests (11) | green (sirf message assertion update) |

## 5. Acceptance criteria

- [ ] Steps/weight upsert idempotent, unique per user+date.
- [ ] Journey plan → WeeklyPlan mapping test-covered; session flow works unchanged.
- [ ] `npm --prefix backend test` green.

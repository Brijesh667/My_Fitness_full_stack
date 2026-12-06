# Backend_file3 — Journey APIs + Deterministic Safety Checks

**Order: B3 (B2 ke baad)**
**Goal:** 4 journeys ka data model API: draft save, current fetch, finish — aur **AI se pehle** chalne wale deterministic safety checks (unrealistic targets, BMI conflicts, medical disclaimer).

## Existing files to modify/reuse

| File | Action |
|---|---|
| **Naya** `backend/src/validators/journey.js` | per-type request schemas |
| **Naya** `backend/src/services/journeyService.js` | create/current/finish + safety engine |
| **Naya** `backend/src/controllers/journeyController.js` | handlers |
| **Naya** `backend/src/routes/journeys.js` | route group (auth required) |
| `backend/src/app.js` | mount `/api/journeys` |
| `backend/src/services/planService.js` | reuse later (B6) |

## 1. Request schemas (zod, `.strict()`)

Discriminated union on `type`:

```js
// weight_loss & weight_gain
{
  type: enum(['weight_loss','weight_gain']),
  currentWeightKg: number 20-400,
  targetWeightKg: number 20-400,
  weeklyPace: enum(['slow','moderate','aggressive','fast']), // loss only
  activityLevel: enum(ACTIVITY_LEVELS).optional()
}
// gym
{
  type: 'gym',
  goal: enum(['muscle_gain','strength','recomposition']),
  workoutDaysPerWeek: int 2-6,
  equipment: enum(EQUIPMENT).array().min(1).max(6),
  injuries: string[].max(10).optional()
}
// maintain_fitness
{
  type: 'maintain_fitness',
  focus: enum(['general_fitness','steps_first','stay_active']),
  activityLevel: enum(ACTIVITY_LEVELS).optional(),
  injuries: string[].max(10).optional()
}
```

- `weight_gain` me pace nahi — server fixed `moderate` (0.5%/wk) use karega.
- Errors: `400 VALIDATION_ERROR` with `fields`.

## 2. Endpoints

| Method | Path | Body/Purpose |
|---|---|---|
| `GET` | `/api/journeys` | user ke sab journeys (latest first) |
| `GET` | `/api/journeys/current` | active/draft/generating journey + uske targets + plan refs, `null` agar nahi |
| `POST` | `/api/journeys` | wizard inputs validate + safety check + `status:'draft'` me save (duplicate active ko `finished`) |
| `POST` | `/api/journeys/:id/finish` | journey end (status `finished`); old journey active nahi rahegi |
| `POST` | `/api/journeys/generate` | **B4 me implement** — yahan route placeholder 501 mat do; B4 tak ye endpoint register mat karo |

## 3. Safety engine — `journeyService.validateJourneyInputs(type, inputs, profile)`

Return shape:

```js
{
  ok: boolean,          // false = blocker exists
  blockers: [{ code, message }],
  warnings: [{ code, message }],
  disclaimers: [string] // hamesha medical disclaimer include
}
```

Rules (deterministic, pure function — sirf numbers/strings):

| Journey | Check | Result |
|---|---|---|
| weight_loss | `targetWeightKg >= currentWeightKg` | blocker `TARGET_ABOVE_CURRENT` |
| weight_loss | `(current - target) / current > 0.25` (25%+) | blocker `CHANGE_TOO_LARGE` — "professional guidance le lo" |
| weight_loss | implied weeks = `(current-target)/(current * pacePct)`; `> 52` | warning `SLOW_PACE_UNREALISTIC` |
| weight_loss | BMI (needs heightCm): `< 18.5` | blocker `UNDERWEIGHT_LOSS` — "aapko gain consider karna chahiye" |
| weight_loss | BMI `>= 30` | warning `OBESE_LOSS_FAST` — pace `fast` avoid |
| weight_gain | `targetWeightKg <= currentWeightKg` | blocker `TARGET_BELOW_CURRENT` |
| weight_gain | `(target - current) / current > 0.25` | blocker `CHANGE_TOO_LARGE` |
| weight_gain | BMI `>= 30` | warning `OVERWEIGHT_GAIN` |
| gym | `workoutDaysPerWeek < 2` | blocker (zod se bhi) |
| gym | `injuries` non-empty | warning `INJURY_WORKOUT_FILTER` — "affected movements filter honge" |
| maintain | `focus` missing | zod |
| all | `medicalConditions` contains `pregnancy|breastfeeding|eating disorder|diabetes|heart|thyroid|kidney|liver` (case-insensitive substring) | blocker `MEDICAL_BLOCK` — "qualified professional se consult karo, hum plan generate nahi kar sakte" |
| all | `medicalConditions` non-empty (any) | warning + disclaimer |
| all | `age < 18` (agar set ho) | warning `MINOR_WARNING` + disclaimer |

BMI helper `bmi(weightKg, heightCm) = weightKg / ((heightCm/100)^2)` (height missing ho to BMI checks skip — blockers jo BMI par depend hain wahi skip, target checks hamesha chalti hain).

**Har response me disclaimers[0] fixed:**
`"Informational only; this is not medical advice. Consult a qualified professional before changing diet or training."`

## 4. POST /journeys flow

1. `validate(journeySchema)` (zod).
2. `requireAuth` (route-level).
3. `validateJourneyInputs(...)`.
4. Blockers → `422 UNPROCESSABLE_JOURNEY` response:
   ```json
   { "success": false, "error": { "code": "UNSAFE_JOURNEY_INPUTS", "message": "...", "fields": {}, "details": { "blockers": [...], "warnings": [...] } } }
   ```
5. Warnings → journey save karo, `warnings` + `disclaimers` store karo (frontend review screen par dikhayega).
6. Purane `active`/`draft`/`generating` journey → `finished`.
7. `status: 'draft'` save; return serialized journey (`inputs`, `warnings`, `disclaimers`).

## 5. Test cases — `backend/tests/journeys.test.js` (naya)

| # | Test | Expected |
|---|---|---|
| 1 | `POST /journeys` weight_loss, target > current | 422 `UNSAFE_JOURNEY_INPUTS`, blocker `TARGET_ABOVE_CURRENT` |
| 2 | weight_loss 30% bodyweight drop | 422, blocker `CHANGE_TOO_LARGE` |
| 3 | weight_loss user height 170cm weight 48kg (BMI<18.5) | 422, blocker `UNDERWEIGHT_LOSS` |
| 4 | weight_loss valid inputs (85→80, moderate) | 201, status `draft`, `disclaimers` non-empty |
| 5 | weight_gain target <= current | 422 `TARGET_BELOW_CURRENT` |
| 6 | gym with `injuries: ['lower back']` | 201, warnings me `INJURY_WORKOUT_FILTER` |
| 7 | medical `pregnancy` | 422, blocker `MEDICAL_BLOCK` |
| 8 | Naya draft while active exists | Purana journey `finished`, naya draft bana |
| 9 | `GET /journeys/current` bina journey | `{ journey: null }` |
| 10 | `POST /journeys/:id/finish` | status `finished`, current null |
| 11 | Unauth request | 401 |
| 12 | Invalid enum (`type: 'cutting'`) | 400 |
| 13 | Existing tests green | `npm --prefix backend test` |

## 6. Acceptance criteria

- [ ] Safety engine pure function hai (testable bina DB/AI).
- [ ] Sab blockers `422` + details me milte hain; warnings draft ke saath store hote hain.
- [ ] `npm --prefix backend test` green.

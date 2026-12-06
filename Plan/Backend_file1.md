# Backend_file1 — Data Models v2 + Exercise Metadata Seed

**Order: B1 (sabse pehle)**
**Goal:** Journey-based app ke liye data layer ready karna: User profile extension, naya `Journey` model, `DailyStat` (steps/weight), DietPlan/DietLog v2 (4 meal slots + timestamps), aur Exercise library me `equipment` + `contraindications` metadata.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `backend/src/models/User.js` | `gender`, `phone` add; profile me naye optional fields |
| `backend/src/models/DietPlan.js` | v2: `goal` → `journeyType`, meals → **slots** |
| `backend/src/models/DietLog.js` | v2: meals → slots with timestamped **entries** |
| `backend/src/models/dietSubSchemas.js` | slot/entry schemas + constants update |
| `backend/src/models/Exercise.js` | `equipment[]`, `contraindications[]` add |
| `backend/src/models/subSchemas.js` | unchanged |
| `backend/src/seed/exercises.js` | sab 264 exercises me naya metadata |
| `backend/src/validators/profile.js`, `backend/src/validators/diet.js` | naye fields/slots ke zod schemas |
| **Naya** `backend/src/models/Journey.js` | Journey model |
| **Naya** `backend/src/models/DailyStat.js` | steps + weight per day |
| **Naya** `backend/src/models/enums.js` | shared enums (duplication avoid) |

## 1. Shared enums — `backend/src/models/enums.js`

```js
export const GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];
export const JOURNEY_TYPES = ['weight_loss', 'weight_gain', 'gym', 'maintain_fitness'];
export const JOURNEY_STATUSES = ['draft', 'generating', 'active', 'finished'];
export const ACTIVITY_LEVELS = ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extremely_active'];
export const EQUIPMENT = ['bodyweight', 'dumbbells', 'barbell', 'machines', 'resistance_bands', 'cardio_machine'];
export const CONTRAINDICATIONS = ['lower_back', 'knee', 'shoulder', 'wrist', 'neck', 'hip', 'ankle'];
export const MEAL_SLOTS = ['morning', 'afternoon', 'evening', 'night'];
export const GYM_GOALS = ['muscle_gain', 'strength', 'recomposition'];
export const MAINTAIN_FOCUS = ['general_fitness', 'steps_first', 'stay_active'];
export const WEEKLY_PACES = {
  slow: 0.0025,       // 0.25% bodyweight / week
  moderate: 0.005,    // 0.50%
  aggressive: 0.0075, // 0.75%
  fast: 0.01          // 1.00%
};
export const SLOT_WINDOWS = {
  morning:    { start: '05:00', end: '11:59' },
  afternoon:  { start: '12:00', end: '16:59' },
  evening:    { start: '17:00', end: '20:59' },
  night:      { start: '21:00', end: '04:59' }
};
```

`MUSCLES` User.js me pehle se hai — wahi reuse karo.

## 2. User model changes

- `gender`: `{ type: String, enum: GENDERS, required: true }` (signup par required).
- `phone`: `{ type: String, trim: true, sparse: true, unique: true }` (format normalise service me).
- `email` **optional** ho jata hai (pehle required tha) — BUT email ya phone me se koi ek required (zod level par, model level par dono optional with sparse unique).
- `profile` me add:
  - `activityLevel`: enum `ACTIVITY_LEVELS`
  - `injuries`: `[String]`, max 10, each 1–30 chars
  - `medicalConditions`: `[String]`, max 10, each 1–30 chars
  - `equipment`: `[String]` subset of `EQUIPMENT`, max 6
  - `workoutDaysPerWeek`: integer 1–7
- `toPublicJSON` me naye fields include karo (phone? — **nahi**, phone public JSON me bhejna optional hai; bhejo taaki profile page edit kar sake, kyunki user khud ka data hai).

## 3. Journey model — `backend/src/models/Journey.js`

```js
{
  user: { type: ObjectId, ref: 'User', required: true },
  type: { type: String, enum: JOURNEY_TYPES, required: true },
  status: { type: String, enum: JOURNEY_STATUSES, default: 'draft' },
  inputs: { type: Schema.Types.Mixed, default: () => ({}) }, // journey-specific raw inputs (wizard ka output)
  targets: {
    calories: { type: Number, min: 1200, max: 6000 },
    proteinG: { type: Number, min: 30, max: 400 },
    carbsG: { type: Number, min: 50, max: 900 },
    fatG: { type: Number, min: 30, max: 300 },
    mealSplit: {
      morning: { type: Number, min: 0, max: 100 },
      afternoon: { type: Number, min: 0, max: 100 },
      evening: { type: Number, min: 0, max: 100 },
      night: { type: Number, min: 0, max: 100 }
    },
    stepsTarget: { type: Number, min: 3000, max: 20000 },
    weeklyWorkoutDays: { type: Number, min: 1, max: 7 }
  },
  dietPlanId: { type: ObjectId, ref: 'DietPlan', default: null },
  workoutPlanId: { type: ObjectId, ref: 'WeeklyPlan', default: null },
  citations: [{ source: String, chunkId: String }],
  warnings: [String],
  disclaimers: [String]
}
// timestamps: true
```

- **Invariant (service-level):** ek user ka sirf ek journey `active`/`draft`/`generating` ho sakta hai. Naya journey start karne par purane active journey ko `finished` karo.
- Index: `{ user: 1 }`.

## 4. DailyStat model — `backend/src/models/DailyStat.js`

```js
{
  user: { type: ObjectId, ref: 'User', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  steps: { type: Number, default: 0, min: 0, max: 100000 },
  weightKg: { type: Number, min: 20, max: 400 } // optional; latest wins
}
// timestamps: true
// index: { user: 1, date: 1 }, unique
```

## 5. DietPlan v2 (slots)

- `goal` (5-goal enum) → **`journeyType`** enum `JOURNEY_TYPES` (required).
- `days[].meals` → **`days[].slots`**:
  - `type`: enum `MEAL_SLOTS` (required)
  - `timeWindow`: `{ start: 'HH:mm', end: 'HH:mm' }` optional (default `SLOT_WINDOWS[type]`)
  - `notes`: string ≤200
  - `items`: existing `dietItemSchema`, max 15
  - slot ka apna `_id` (existing pattern)
- max 4 slots/day, har slot type ek hi baar.
- Add: `mealSplit` (morning/afternoon/evening/night percentages, sum 100) plan-level.
- `dailyTargets` existing ranges rakho (calories 800–6000 etc.).

## 6. DietLog v2 (timestamped entries)

```js
slots: [{
  _id: true,
  planSlotId: ObjectId | null,
  type: enum MEAL_SLOTS required,
  entries: [{
    _id: true,
    name: required 2-50,
    quantity: 0.1-10000,
    unit: enum UNITS,
    calories: 0-5000, proteinG: 0-1000, carbsG: 0-1000, fatG: 0-1000,
    eatenAt: { type: Date, required: true }
  }]
}]
// max 4 slots/day, max 50 entries per slot, entries sorted by eatenAt on save
// totals: {calories, proteinG, carbsG, fatG} — server computed (skip existing 'meals' shape)
// adherencePct: 0-100
```

- `eatenAt` validation: valid ISO date, `|eatenAt - today| ≤ 7 days` (zod refine), future timestamps allowed up to +12h (user may pre-log next morning slot; frontend limits anyway — backend sirf sanity bound).
- Old `meals`/`status` fields hata do (fresh schema; app pre-launch hai to destructive change documented hai).

## 7. Exercise metadata + seed update

- `Exercise` model me add:
  - `equipment`: `[{ type: String, enum: EQUIPMENT }]`, default `['bodyweight']`
  - `contraindications`: `[{ type: String, enum: CONTRAINDICATIONS }]`, default `[]`
- `backend/src/seed/exercises.js` — har 264 exercise ke liye `extra()` helper me metadata map karo. Rules:
  - Name me `Barbell` / `Bench` (barbell-based) → `barbell`
  - `Dumbbell` → `dumbbells`
  - `Machine`, `Cable`, `Pec Deck`, `Leg Press`, `Smith` → `machines`
  - `Band` → `resistance_bands`
  - `Push-Up`, `Plank`, `Pull-Up`, `Dip`, `Chin-Up`, `Burpee`, `Squat` (bodyweight-only), `Lunge` → `bodyweight`
  - `Run`, `Sprint`, `Bike`, `Row` (cardio), `Swimming`, `Jumping Jacks`, `SkiErg`, `Stair` → `cardio_machine`
  - Compound barbell lifts (`Deadlift`, `Squat`, `Barbell Row`) → `contraindications: ['lower_back']`
  - `Leg Press`, `Lunge`, squat variants → `['knee']`
  - Overhead presses → `['shoulder', 'wrist']`
  - `Wrist Curl` → `['wrist']`
  - Baki sab → `[]`
  - Ek exercise multiple equipment bhi ho sakta hai (e.g., Dumbbell Lunges → dumbbells).
- Seeding idempotent rakho: `bulkWrite` me `$set` se metadata bhi update karo (existing `$setOnInsert` ke saath `$set: { equipment, contraindications }`) taaki existing DB refresh ho jaye.

## 8. Validators update

- `backend/src/validators/profile.js`: activityLevel, injuries, medicalConditions, equipment, workoutDaysPerWeek add (sab optional/nullable, existing pattern).
- `backend/src/validators/diet.js`: slots/entries/`eatenAt` schemas (time `HH:mm` same, entry `eatenAt` ISO).
- **Naya** `backend/src/validators/journey.js` (B3 me full detail; yahan bas placeholder export).

## 9. Test cases — `backend/tests/models-v2.test.js` (naya)

| # | Test | Expected |
|---|---|---|
| 1 | Signup user bina gender (direct model create) | Validation error `gender` |
| 2 | Profile patch `workoutDaysPerWeek: 8` | 400, field error |
| 3 | Profile patch `activityLevel: 'super'` | 400, field error |
| 4 | Profile patch `injuries` with 11 items | 400 |
| 5 | Journey create (type `gym`, inputs `{}`) | 201/persisted, status `draft` |
| 6 | Journey create second `draft` while one `active` exists | Purana `finished` ho jaye, naya save ho (service test) |
| 7 | DailyStat same user+date twice | Second upsert, single doc (unique index) |
| 8 | DailyStat `steps: -5` | Validation error |
| 9 | DietPlan v2 with duplicate slot types in a day | 400 |
| 10 | DietPlan v2 with 5 slots in a day | 400 |
| 11 | DietLog entry without `eatenAt` | 400 |
| 12 | DietLog entry `eatenAt` 30 days future | 400 |
| 13 | Exercise seed run → sample `Barbell Bench Press` has `equipment ['barbell']` and `Deadlift` has `contraindications ['lower_back']` | True |
| 14 | All 264 exercises have `equipment` (non-empty) after seed | True |
| 15 | Existing 119 tests still pass | `npm --prefix backend test` green |

## 10. Acceptance criteria

- [ ] `npm --prefix backend test` green (existing + new).
- [ ] `npm run seed` re-runnable hai bina duplicates ke, metadata update hota hai.
- [ ] Sab naye fields `toPublicJSON` / serialisers me sahi expose hote hain.
- [ ] Koi breaking change frontend ke purane API shapes ko nahi toData hai **jab tak** F-series files update na karein — isliye `DietPlan/DietLog` v2 is file me sirf **model + validators** level par hai; routes/services abhi purane hi chalti rahengi, B5 me switch honge (dual wiring B5 tak mat karo).

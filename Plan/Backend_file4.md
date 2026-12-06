# Backend_file4 — RAG Journey Plan Generation (calories + meal split + diet plan + workout plan)

**Order: B4 (B3 ke baad)**
**Goal:** `POST /api/journeys/generate` — journey inputs + profile se RAG-grounded poora plan: calorie target, macro + meal split, 7-day diet plan (4 slots), workout plan (library exercises sirf), steps target — sab citations ke saath. Mock mode me bhi kaam kare.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `backend/src/routes/journeys.js` | `POST /generate` register |
| `backend/src/controllers/journeyController.js` | generate handler + quota refund |
| **Naya** `backend/src/services/journeyGenerationService.js` | orchestration |
| `backend/src/rag/prompts.js` | journey prompt builder + SYSTEM rules extend |
| `backend/src/rag/ingest.js` + `backend/src/rag/documents/` | naye org documents + metadata |
| `backend/src/llm/mock.js` | journey mock generator |
| `backend/src/validators/assistant.js` ya **naya** `backend/src/validators/journeyPlan.js` | response schemas |
| `backend/src/services/safetyCheck.js` | reuse (allergens, diet preference, calorie sanity) |
| `backend/src/services/assistantQuotaService.js` | reuse quota (journey generation bhi 1 quota leta hai) |
| `backend/src/models/Journey.js`, `DietPlan.js`, `WeeklyPlan.js`, `Exercise.js` | save targets/plans |
| `backend/src/services/planService.js` | WeeklyPlan banana (mapping) |

## 1. Knowledge base — naye documents (legally obtainable, `.txt` + `.meta.json`)

`backend/src/rag/documents/` me add karo (existing 4 docs ke saath). Har doc me `.meta.json` with `sourceName, sourceUrl, year, topic, dietType, license`:

| Recommended source | `topic` (meta) | Use |
|---|---|---|
| WHO — Healthy diet fact sheet | `general` | calorie quality, meal balance |
| WHO — Physical activity guidelines (already) | `general` | steps, cardio, frequency |
| FAO/WHO — Human energy requirements | `energy_balance` | calorie target formulas |
| ICMR-NIN — Dietary Guidelines for Indians | `general`, `protein` | Indian meals, protein sources |
| ACSM/ISSN — Protein for muscle | `protein` | protein 1.2–2.0 g/kg, resistance training |
| ACSM — Resistance training progression | `strength` | sets/reps/volume per goal |
| NIH/CDC — Steps & sedentary behaviour | `physical_activity` | steps target 6k–10k |

**Rules:** topics enum me `energy_balance`, `protein`, `strength`, `physical_activity` add karo (ingest + validators me). Copyrighted text bina permission mat daalo; sample docs ki tarah synthetic placeholders allowed, real sources license ke saath. `.gitignore` sirf `sample-*` track karta hai — naye real docs ka commit decision owner ka hai, code path unki presence ko handle kare (`RAG_MOCK=true` par boot-time seeding existing docs se chalegi).

## 2. Retrieval config per journey

`topicFilter(journeyType)`:

| Journey | `topic: { $in: [...] }` |
|---|---|
| weight_loss | `['energy_balance','general']` |
| weight_gain | `['energy_balance','general','protein']` |
| gym | `['strength','protein','general','physical_activity']` |
| maintain_fitness | `['general','physical_activity']` |

- Reuse existing store: `fetchK = topK*2`, `RAG_MIN_SCORE` threshold, no-chunks → safe fallback (no LLM call, generic conservative message + `fallback: 'no_chunks_above_threshold'`).

## 3. Output schema — `journeyPlanResponseSchema` (zod, strict)

```js
{
  summary: string max 300,
  assumptions: string[].max(10),
  dailyTargets: { calories: 1200-6000, proteinG: 30-400, carbsG: 50-900, fatG: 30-300 },
  mealSplit: { morning: 0-100, afternoon: 0-100, evening: 0-100, night: 0-100 } // sum === 100
    .refine(sum === 100, 'Meal split must total 100'),
  stepsTarget: int 3000-20000,
  weeklyWorkoutDays: int 1-7,
  dietPlan: {
    days: [7 items, each { day: DAY_KEYS, slots: [1-4 each {
      type: MEAL_SLOTS, time: 'HH:mm' optional, notes: max 200 optional,
      items: itemSchema[1-15]  // existing assistant itemSchema
    }] }]
  },
  workoutPlan: {
    days: [1-7, each { day: DAY_KEYS, focus: string max 60, isRest: boolean,
      exercises: [{ name: string 2-50, targetMuscle: MUSCLES, sets: 1-10, reps: 1-1000, tag: 'normal'|'failure' }] max 12,
      note: string max 200 optional }]
  },
  citations: citationSchema[].max(10),
  warnings: string[].max(10),
  disclaimer: string max 500
}
```

Prompt builder `buildJourneyPrompt({ user, inputs, journeyType, chunks, exercisePool, mode })` — blocks:

```
SYSTEM (same grounding/safety rules as existing SYSTEM_PROMPT + journey additions)
USER_PROFILE: <sanitized profile (existing sanitizeProfile + activityLevel/equipment/injuries/medicalConditions)>
JOURNEY_INPUTS: <inputs JSON>
RETRIEVED_CONTEXT: <chunks>
EXERCISE_POOL: [ {name, targetMuscle, equipment} ]   // sirf candidate library exercises
OUTPUT_SCHEMA: <journeyPlanResponseSchema shape>
```

**System prompt additions:**
- Calorie target: energy-requirement guidance se; women ≥ 1200 kcal, men ≥ 1500 kcal floor.
- Protein 1.2–2.0 g/kg (weight available ho to); loss me protein higher end.
- Workout exercises **sirf EXERCISE_POOL ke names** — invent mat karo.
- Rest days total = `7 - weeklyWorkoutDays`, evenly spread.
- stepsTarget physical-activity guidelines se (6k–10k range typical).
- Injuries/equipment constraints ko respect karo (pool pehle hi filtered hai — LLM ko sirf pool dikhta hai).
- Cite sirf supplied chunkIds.

## 4. Generation flow — `journeyGenerationService.generate(user, journey)` 

1. Journey `draft` + safety re-check (B3 engine) — blockers → 422.
2. **Deterministic pre-filters (LLM se pehle):**
   - `activityMultiplier` estimate nahi karna — LLM energy chunks se karega, hum sirf floor enforce karte hain.
   - `equipment` + `contraindications` se **exercise pool** banao: `Exercise.find({ owner: null, equipment: { $in: userEquipment } })` + exclude exercises jinka `contraindications` ∩ user injuries non-empty → pool (max 200 bhejo, top 8 per targetMuscle).
3. Quota: `consumeAssistantQuota(userId)` (same 5/day) — fail → 429.
4. Embed query → store.search(topicFilter, fetchK) → threshold → topK.
5. No chunks → `JOURNEY_GENERATION_FALLBACK` response (safe generic template message, no plan saved, quota refund).
6. `provider.generate` (mock mode me mock provider).
7. `parseJsonText` → `journeyPlanResponseSchema.safeParse` — fail → 1 retry with `VALIDATION_ERRORS` block → still fail → 502 `AI_INVALID_OUTPUT` + refund.
8. **Deterministic post-checks (block ya fix):**
   - Allergens + diet preference on sab diet items (reuse `runSafetyChecks`; plan mode) — conflict → 1 retry with `SAFETY_REVIEW`, then 502 `AI_SAFETY_BLOCKED` + refund.
   - Calorie floor by gender (male ≥ 1500, female ≥ 1200) → below → block (retry).
   - Protein per kg: `weightKg` ho to `proteinG/weightKg` ∈ [1.2, 2.0] — outside → warning (block mat karo, warning add).
   - **Exercise name check:** workoutPlan ke har `name` ko pool ke names se match karo (exact, lowercase) — koi bhi name pool me nahi → 1 retry with `EXERCISE_POOL_ERRORS`; fail → 502 `AI_INVALID_OUTPUT` + refund. **Yeh hard guarantee hai.**
   - `mealSplit` sum 100 (zod se already).
9. Save:
   - `DietPlan.create({ user, name: '<Journey label> plan', journeyType, dailyTargets, mealSplit, days (dietPlan.days → slots), source:'ai', citations })`
   - `WeeklyPlan` banao (B6 me reusable helper `weeklyPlanFromJourney(workoutPlan)`): har non-rest day → muscle groups (exercise.targetMuscle se group, ≤4 muscles/day — LLM ko pool structure se hi ≤4 aayenge; group me ≤12 exercises), plan exercises with sets (normaliseSets), `sourceExerciseId` = library exercise `_id` (name match se lookup).
   - `Journey` update: `status:'active'`, `targets`, `dietPlanId`, `workoutPlanId`, `citations`, `warnings`, `disclaimers` (safety + response warnings merge).
10. Response: full plan (targets, dietPlan, workoutPlan, citations, warnings, disclaimer, meta {provider, chunks, topK, minScore, droppedByThreshold}).

## 5. Mock provider — `backend/src/llm/mock.js` extend

`generateJourney(input)` deterministic:
- Templates per journey type:
  - weight_loss: calories 1800 (male) / 1500 (female), protein 1.8g/kg (weight se), split 25/35/30/10, steps 8000, 3 workout days (full-body + cardio days)
  - weight_gain: calories 2600/2200, protein 1.6g/kg, split 20/30/35/15, steps 6000, 4 days (upper/lower)
  - gym: calories 2400/2000, protein 1.8g/kg, split 20/30/35/15, steps 7000, `weeklyWorkoutDays` ke hisaab se split (2=full-body×2, 3=FB×3, 4=U/L×2, 5=U/L/PPL mix, 6=PPL×2)
  - maintain_fitness: calories 2200/1800, protein 1.4g/kg, split 25/30/30/15, steps 9000, 3 mixed days
- Diet items: existing BASE_TEMPLATES ko 4 slots me map (morning=breakfast, afternoon=lunch, evening=dinner+snack, night=post_workout light), vegan overrides + safe allergen fallback (existing `safeItem` reuse).
- Workout exercises: pool me se fixed names per muscle (e.g. chest: `Barbell Bench Press` agar pool me ho, warna pool ka pehla chest exercise) — **pool se hi choose** taaki post-check hamesha pass ho.
- citations: `[]` (service retrieved citations add karta hai).

## 6. Test cases — `backend/tests/journeyGenerate.test.js` (naya) + mock-based

Test setup: user signup + profile (weight, height, dietPreference, equipment, injuries) + `ingestDocuments()` (memory store) + mock provider.

| # | Test | Expected |
|---|---|---|
| 1 | Generate for valid weight_loss draft | 200; `targets.calories` 1200–6000; `mealSplit` sum 100; 7 days × ≤4 slots; citations non-empty; journey status `active` |
| 2 | dietPlan har slot type MEAL_SLOTS me, per day unique | True |
| 3 | workoutPlan rest days = 7 - weeklyWorkoutDays | True |
| 4 | workoutPlan har exercise name library me hai | True (DB lookup) |
| 5 | pool me nahi hone wala name (mock se forced via injected provider) | Post-check retry → `AI_INVALID_OUTPUT` 502 + quota refund |
| 6 | Allergen conflict (peanut allergy + mock normal plan me peanut nahi; injected provider output me peanut item) | Retry → pass ya `AI_SAFETY_BLOCKED` + refund |
| 7 | Female user: calorie < 1200 injected | Block/retry — final result ≥ 1200 |
| 8 | No chunks (empty store) | `JOURNEY_GENERATION_FALLBACK`, quota refund, journey draft hi rehta hai |
| 9 | Quota: 5 generate ke baad 6th | 429 (existing quota tests green) |
| 10 | WeeklyPlan bana with ≤4 muscles/day | True |
| 11 | Citations source/chunkId shape + disclaimer present | True |
| 12 | Existing tests (assistant, rag, quota) green | `npm --prefix backend test` |

## 7. Acceptance criteria

- [ ] Mock mode (RAG_MOCK=true) me bina keys poora generation flow green.
- [ ] Exercise names ka hard guarantee (pool-only) test-covered hai.
- [ ] DietPlan v2 + WeeklyPlan + Journey atomically save hote hain (koi bhi step fail ho to plan save nahi hota — save sirf sab checks ke baad).
- [ ] `npm --prefix backend test` green.

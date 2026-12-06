# Backend_file7 — Weekly Combined Progress + Diet Health Score + RAG Suggestions

**Order: B7 (B6 ke baad, backend last)**
**Goal:** `GET /api/progress/week` — calories vs target, steps, workout consistency, weight trend vs journey goal, diet-health score, aur simple RAG-grounded suggestions.

## Existing files to modify/reuse

| File | Action |
|---|---|
| **Naya** `backend/src/validators/progress.js` | query schema |
| **Naya** `backend/src/services/progressService.js` | combined compute |
| **Naya** `backend/src/services/dietHealthService.js` | score + rules (pure functions) |
| **Naya** `backend/src/controllers/progressController.js` + `backend/src/routes/progress.js` | endpoints |
| `backend/src/app.js` | mount `/api/progress` |
| `backend/src/services/analyticsService.js` | reuse (workout consistency numbers) |
| `backend/src/services/assistantService.js` + `backend/src/rag/prompts.js` | suggestions mode (optional RAG call) |
| `backend/src/services/assistantQuotaService.js` | suggestions quota (same daily limit share, optional — final decision: suggestions **free** honge, sirf generation quota leta hai; RAG fail → rule fallback) |

## 1. Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/progress/week?date=YYYY-MM-DD` | combined weekly view (default date = today) |
| `POST` | `/api/progress/suggestions` | `{ date }` → RAG-grounded suggestions list (quota-free, fallback-safe) |

## 2. GET /progress/week response

```json
{
  "range": { "from": "2026-11-30", "to": "2026-12-06" },
  "journey": { "type": "weight_loss", "status": "active", "targetWeightKg": 78 },
  "calories": {
    "days": [{ "date": "...", "eaten": 1700, "target": 1800, "diff": -100 }],
    "totalEaten": 11900, "totalTarget": 12600, "totalDiff": -700, "avgPct": 94
  },
  "steps": {
    "days": [{ "date": "...", "steps": 8120 }],
    "avg": 7600, "target": 8000, "daysHit": 4
  },
  "workouts": {
    "plannedDays": 4, "doneDays": 3, "consistencyPct": 75,
    "setsCompleted": 82, "setsPlanned": 96
  },
  "weight": {
    "entries": [{ "date": "...", "weightKg": 84.1 }],
    "start": 84.1, "end": 83.4, "delta": -0.7,
    "directionOk": true,   // journey weight_loss → downward good; weight_gain → upward good; gym/maintain → neutral (null)
    "message": "On track — this week 0.7 kg down."
  },
  "dietHealth": {
    "score": 72,           // 0-100
    "components": {
      "calorieAdherence": 85,   // 0-100
      "proteinAdequacy": 60,    // 0-100
      "mealRegularity": 75,     // 0-100 (slot/timing spread)
      "entrySpread": 68         // 0-100 (entries across the day, timestamp-based)
    },
    "issues": [ "Protein below 1.2 g/kg on 3 days", "Only 2 meals on Tuesday" ]
  },
  "suggestions": [
    { "id": "s1", "text": "Dinner ke baad wale snack ko protein source se replace karo.", "citation": { "source": "ICMR-NIN Dietary Guidelines", "chunkId": "icmr:12" } }
  ],
  "meta": { "generatedAt": "..." }
}
```

## 3. Formulas (deterministic, `dietHealthService` — unit-testable)

Week = Monday–Sunday of anchor (existing `startOfWeek`).

| Component | Formula |
|---|---|
| calorieAdherence | `100 - min(100, abs(totalDiff)/totalTarget*100)` (target 0 → 0) |
| proteinAdequacy | per-day: `p = proteinG/weightKg` (weight se), score 100 agar 1.2–2.0, linear fall to 0 outside [0.8, 2.5]; avg over logged days (weight missing → skip, component 0 + issue) |
| mealRegularity | per-day: filled slots / 4 * 100; avg over week |
| entrySpread | per-day: entries timestamps ka spread — `uniqueSlots/4*100` (slot filled hota hai to regular maan lo) + bonus agar ≥3 alag slots; avg |
| dietHealth.score | `round(0.4*calorieAdherence + 0.25*proteinAdequacy + 0.2*mealRegularity + 0.15*entrySpread)` |
| issues | rules: calorieAdherence<70 → "Calories target se door hain"; proteinAdequacy<50 → "Protein low"; mealRegularity<50 → "Meals skip ho rahe hain"; entrySpread<40 → "Din bhar entries cluster hain" |
| weight.directionOk | weight_loss → delta<0; weight_gain → delta>0; gym/maintain → null; weight missing → null + message "Weigh-in add karo" |
| workouts | reuse `analyticsService` numbers for the week |

## 4. POST /progress/suggestions

1. Week ka diet + steps + workout summary collect karo (upar wale numbers).
2. Rule-based base suggestions banao (issues → simple text, citation null).
3. **RAG attempt (optional, non-blocking):** top 3 issues ko ek prompt me bhejo (`buildProgressSuggestionsPrompt`) with retrieved general/nutrition chunks; LLM 1–3 sentences de + chunk citations; zod validate (`answer`-like schema); fail/timeout → rule-based base return karo (never 5xx from AI here — suggestions advisory hain).
4. Quota **free** (no consume); `LLM_NOT_CONFIGURED`/mock → rule-based fallback (mock provider me simple template).
5. Response: `{ suggestions: [{id, text, citation|null}] }` max 5.

## 5. Test cases — `backend/tests/progress.test.js` + `dietHealth.test.js`

| # | Test | Expected |
|---|---|---|
| 1 | dietHealth.score with perfect week (calories on target, protein 1.6g/kg, 4 slots daily) | score ≥ 80 |
| 2 | calorieAdherence: eaten 2× target | component 0, issue "Calories target se door hain" |
| 3 | proteinAdequacy weight missing | component 0 + issue |
| 4 | mealRegularity 2/4 slots daily | ≈50 |
| 5 | entrySpread all entries same slot | <50 + issue |
| 6 | GET /progress/week no data | empty arrays + zeros + issues `[]`, weight.directionOk null |
| 7 | weight_loss + delta -0.7 | `directionOk: true`, message "on track" |
| 8 | weight_gain + delta -0.7 | `directionOk: false` |
| 9 | workouts consistency reuses analytics (4 planned, 3 done) | 75 |
| 10 | POST suggestions (mock/RAG_MOCK) | ≤5 suggestions, non-empty, no 5xx |
| 11 | POST suggestions with RAG error injected | falls back to rule-based, 200 |
| 12 | Existing tests green | `npm --prefix backend test` |

## 6. Acceptance criteria

- [ ] Sab formulas pure functions hain (DB/AI ke bina testable).
- [ ] Suggestions endpoint kabhi AI failure par 5xx nahi deta.
- [ ] `npm --prefix backend test` green — backend series complete.

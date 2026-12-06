# Backend_file5 — Diet v2 APIs (4 slots + timestamped entries)

**Order: B5 (B4 ke baad)**
**Goal:** Diet endpoints ko v2 shape par switch karna: plan me 4 slots, log me timestamped food entries. Server sab totals + calorie balance compute karega. (Is file se pehle frontend purane shape use karta hai — F6 tak old UI temporary break hoga, documented hai; final state consistent hoga.)

## Existing files to modify/reuse

| File | Action |
|---|---|
| `backend/src/validators/diet.js` | slots/entries/eatenAt schemas (B1 me base hai, yahan finalize) |
| `backend/src/services/dietService.js` | v2 normalise/save/totals/balance/adherence |
| `backend/src/controllers/dietController.js` | minor (shape wahi routes) |
| `backend/src/models/dietSubSchemas.js` | slot totals + entry helpers |
| `backend/src/models/DietPlan.js`, `DietLog.js` | already v2 (B1) — yahan wiring |
| `backend/tests/diet.test.js` | v2 shape ke liye update (spec change — document karo) |

## 1. API contract (routes same, shapes naye)

### GET /api/diet/plan
```json
{ "success": true, "data": { "plan": {
  "_id": "...", "name": "Weight loss plan", "journeyType": "weight_loss",
  "dailyTargets": { "calories": 1800, "proteinG": 130, "carbsG": 200, "fatG": 55 },
  "mealSplit": { "morning": 25, "afternoon": 35, "evening": 30, "night": 10 },
  "days": [{ "day": "mon", "slots": [{ "_id": "...", "type": "morning",
    "timeWindow": { "start": "05:00", "end": "11:59" },
    "notes": "...", "items": [item] }] }],
  "source": "ai", "citations": []
}}}
```

### PUT /api/diet/plan (upsert, wahi route)
Body = plan shape (name, journeyType, dailyTargets, mealSplit optional, days[].slots[]). Validation: slots max 4, unique types, items max 15.

### GET /api/diet/log?date=YYYY-MM-DD
```json
{ "success": true, "data": { "log": {
  "date": "2026-12-06",
  "slots": [{ "_id": "...", "type": "morning", "planSlotId": null,
    "entries": [{ "_id": "...", "name": "Chai", "quantity": 1, "unit": "cup",
      "calories": 60, "proteinG": 1, "carbsG": 8, "fatG": 2,
      "eatenAt": "2026-12-06T08:45:00.000Z" }] }],
  "totals": { "calories": 60, "proteinG": 1, "carbsG": 8, "fatG": 2 },
  "balance": { "eaten": 60, "target": 1800, "diff": -1740, "pct": 3 },
  "adherencePct": 25
}, "exists": true }}
```
- No log → `{ log: { date, slots: [], totals: zero, balance: {eaten:0,target: <currentTarget>, diff, pct}, adherencePct: 0 }, exists: false }`.

### PUT /api/diet/log?date=...
Body: `{ slots: [{ type, planSlotId?, entries: [{ name, quantity, unit, calories, proteinG, carbsG, fatG, eatenAt }] }] }`
- Server: entries sort by `eatenAt`; per-slot totals; daily totals (rounded); `balance` (target = current journey `targets.calories` ?? diet plan `dailyTargets.calories` ?? 0); `adherencePct` = planned slots wale din me se jitne slots me ≥1 entry hai uska % (4 slots base).

## 2. Service rules

- `normaliseSlot(slot)`: entries map with `eatenAt: new Date(eatenAt)` validate (zod already).
- `sumEntries(entries)` → slot totals.
- `totalOfSlots(slots)` → daily totals.
- `balanceFor(user, date, totals)`: `target` from `Journey` (active) → `targets.calories`, else `DietPlan.dailyTargets.calories`, else 0. `diff = eaten - target`, `pct = target>0 ? round(eaten/target*100) : 0`.
- `adherenceFor(date, slots)`: plan slots count for weekday (from diet plan), `filled = slots.filter(s => s.entries.length > 0).length`, `round(filled/4*100)` (4 slots fixed; plan khali ho to bhi 4-slot base).
- `eatenAt` bounds: `>= (date - 7d)` aur `<= (date + 1d)` (zod superRefine).
- Max: 4 slots/day, 50 entries/slot, 15 items per **plan** slot (log entries are items themselves).

## 3. Diet analytics (existing `/api/diet/analytics`)

Slot-agnostic (totals per log) — same response shape rakho, bas log read v2 se. Tests update accordingly.

## 4. Test cases — update `backend/tests/diet.test.js` (v2) + naya `diet-v2.test.js`

| # | Test | Expected |
|---|---|---|
| 1 | PUT plan with 4 slots unique types | 200, plan returned |
| 2 | PUT plan with duplicate slot types | 400 |
| 3 | PUT log with 2 entries different `eatenAt` | 200; entries sorted by time; totals sum correct |
| 4 | Entry without `eatenAt` | 400 |
| 5 | `eatenAt` 30 days future | 400 |
| 6 | `eatenAt` 8 days past | 400 |
| 7 | Balance: target 1800 (journey active), eaten 600 | `balance = { eaten:600, target:1800, diff:-1200, pct:33 }` |
| 8 | No journey/plan → balance target 0 | `balance.target = 0` |
| 9 | Adherence: 3 of 4 slots me entries | `adherencePct = 75` |
| 10 | Log upsert same date | Single doc, updated (unique index) |
| 11 | Totals server-computed — client sends garbage totals | Server ignores, computes from entries |
| 12 | GET log no existing | `exists: false`, empty shape |
| 13 | Diet analytics v2 | averages correct over week |
| 14 | Existing non-diet tests + diet plan creation flow | green |

## 5. Acceptance criteria

- [ ] Purane diet tests v2 shape par update + pass (spec change documented).
- [ ] Timestamps preserved exactly (ISO) — koi timezone shift nahi (store as Date, return `.toISOString()`).
- [ ] `npm --prefix backend test` green.

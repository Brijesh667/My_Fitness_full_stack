# Frontend_file6 — Diet Page (Today + 4 slots + timestamped entries)

**Order: F6**
**Goal:** Diet tracking v2 — header "Today, Sunday" + target calories, 4 slot cards (Morning/Afternoon/Evening/Night), har food entry ke saath timestamp, balance (deficit/excess), desktop side panel with hourly intake chart.

## Existing files to modify/reuse

| File | Action |
|---|---|
| `frontend/src/features/diet/api.ts` | v2 hooks (`useDietLogV2`, `useSaveDietLogV2`, `useDietPlanV2`) |
| `frontend/src/features/diet/DietPage.tsx` | rebuild v2 |
| **Naya** `frontend/src/features/diet/AddEntrySheet.tsx` | entry add/edit sheet |
| `frontend/src/components/ui/responsive-sheet.tsx` | reuse |
| `frontend/src/lib/schemas/diet.ts` | entry schema (with eatenAt) |
| Recharts | hourly intake chart (desktop) |
| `frontend/src/lib/dates.ts` | `MEAL_SLOT_LABELS`, `formatTime` |

## 1. API hooks

```ts
useDietLogV2(date)      // GET /diet/log?date  → DietLogV2 (['diet-log-v2', date])
useSaveDietLogV2(date)  // PUT /diet/log?date  → upsert slots+entries
useDietPlanV2()         // GET /diet/plan (slot templates ke liye)
```

- Save pattern: optimistic nahi (entries chhote hain) — mutation → `setQueryData` (existing pattern).

## 2. Page structure

- **Header card:** date long ("Today, Sunday" — `formatDateLong`), target calories (journey/diet plan se), eaten total, `balance.diff` big number with color (deficit = red accent? Use success/warning tokens: diff < 0 → `success` green "deficit", diff > 0 → `warning` "excess"), mini progress bar.
- **4 slot cards** (order: Morning, Afternoon, Evening, Night):
  - Header: slot label + timeWindow (e.g. "5:00–11:59") + allotted calories (mealSplit % × target) + slot eaten total.
  - Entries list: har row = `time` (bold mono) + name + qty + kcal. Sorted by `eatenAt`. Empty state: "+ Add food".
  - Tap entry → edit sheet; swipe/delete icon → remove.
- **"+ Add" button har card me** → `AddEntrySheet`.

## 3. AddEntrySheet (Vaul mobile / modal desktop)

Fields:
- Food name (input, 2–50)
- Quantity + Unit (stepper + select: g/ml/piece/cup/tbsp/tsp/serving)
- Calories (number) + P/C/F macros (numbers) — quick add pattern existing
- **Time** (`<input type="time">`, default = abhi) — server me `eatenAt` ISO banti hai (date + time combine)
- Save → PUT log → toast "Added · 08:45"
- (Future: common foods search — is file me nahi.)

## 4. Desktop side panel (`lg:`)

- Right column: hourly intake bar chart (entries ko hour buckets me group karo) + macro bars (P/C/F vs dailyTargets) + adherence %.
- Mobile: chart hidden, sirf totals.

## 5. Test cases

| # | Test | Expected |
|---|---|---|
| 1 | typecheck/lint/build | green |
| 2 | Header shows "Today, Sunday" + target | Manual QA |
| 3 | 4 slot cards with timeWindows visible | Yes |
| 4 | Add entry with time 08:45 → row sorted + time shown | Manual QA |
| 5 | Totals update after add (server-computed) | Manual QA |
| 6 | Deficit green / excess warning color | Manual QA |
| 7 | Entry edit + delete | Works |
| 8 | Empty day → empty states per slot + balance 0 | Manual QA |
| 9 | Desktop side panel chart | Visible |
| 10 | Mobile: single column, sticky add button nahi (cards me inline add) | Manual QA |
| 11 | Playwright `e2e/diet.spec.ts` (naya): add entry in Morning with time → totals increase | green |
| 12 | Existing old diet page tests/spec — old spec update (v1 shape replaced) | green |

## 6. Acceptance criteria

- [ ] Timestamps har entry ke saath, UI me visible + sorted.
- [ ] Balance deficit/excess clearly communicated.
- [ ] No chips/pills; slots cards hain.
- [ ] typecheck/lint/build green.
